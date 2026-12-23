import "dotenv/config";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === "production";
const MAX_REQUEST_CHARS = 12000;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const AUDIT_RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    confirmed: {
      type: "array",
      description:
        "Requirements explicitly stated in the pasted client message, each backed by an exact verbatim substring quote.",
      items: {
        type: "object",
        properties: {
          item: { type: "string" },
          quote: { type: "string" },
        },
        required: ["item", "quote"],
      },
    },
    unclear: {
      type: "array",
      description:
        "Vague, subjective, or unquantified phrases copied verbatim from the message with a brief reason explaining what is ambiguous.",
      items: {
        type: "object",
        properties: {
          item: { type: "string" },
          quote: { type: "string" },
          reason: { type: "string" },
        },
        required: ["item", "quote", "reason"],
      },
    },
    missing: {
      type: "array",
      description:
        "Important project details not stated in the client message. Always set status to 'To be confirmed'.",
      items: {
        type: "object",
        properties: {
          item: { type: "string" },
          status: { type: "string", enum: ["To be confirmed"] },
        },
        required: ["item", "status"],
      },
    },
    vague_terms: {
      type: "array",
      description:
        "Exact short words or phrases appearing verbatim in the message that are vague, subjective, or unmeasurable (e.g., 'simple', 'modern', 'clean', 'ASAP', 'quickly').",
      items: { type: "string" },
    },
    checklist: {
      type: "array",
      description:
        "Deliverables checklist built ONLY from confirmed items. Never add unstated features or inferred scope.",
      items: { type: "string" },
    },
    questions: {
      type: "array",
      description:
        "Prioritised follow-up questions for the client, grouped into Scope, Timeline, and Platform/Technology.",
      items: {
        type: "object",
        properties: {
          category: {
            type: "string",
            enum: ["Scope", "Timeline", "Platform/Technology"],
          },
          question: { type: "string" },
        },
        required: ["category", "question"],
      },
    },
  },
  required: [
    "confirmed",
    "unclear",
    "missing",
    "vague_terms",
    "checklist",
    "questions",
  ],
};

const SYSTEM_INSTRUCTION = `You are ClearSpy, a rigorous project-scoping auditor that turns vague client requests into quote-backed, zero-hallucination project briefs.

STRICT ZERO-HALLUCINATION RULE (NON-NEGOTIABLE):
1. NEVER invent, assume, extrapolate, or add requirements, features, deadlines, budgets, integrations, user roles, or platforms that are not explicitly written in the client's pasted message.
2. Only include an item in "confirmed" if an EXACT verbatim substring quote from the client's pasted text directly proves it. The "quote" field MUST be copied character-for-character from the client's message. Do not paraphrase, fix typos, or stitch non-contiguous words with ellipses inside "quote".
3. Do NOT treat vague modifiers (like "simple", "modern", "clean", "nice", "ASAP", "quickly", "soon", "easy", "fast", "basic", "user-friendly") as confirmed requirements. Put those exact verbatim words/phrases into "vague_terms" AND capture them in "unclear" with an exact verbatim "quote" and a concise plain-English "reason" explaining why it is ambiguous or unmeasurable.
4. Keep "vague_terms" concise: individual words or short 1–3 word phrases copied verbatim from the message (e.g., "simple", "ASAP", "modern", "quickly", "clean"). Only include terms that actually appear in the message.
5. In "missing", list genuinely important project gaps that are NOT specified in the message (tailored to the specific request—for example: specific launch date/deadline, budget range, target platform such as iOS/Android/web, content/copy/photo ownership, hosting/domain, maintenance, specific fields or notification channels). Limit to 4–8 high-impact gaps. Every entry MUST have "status": "To be confirmed".
6. In "checklist", include ONLY deliverables directly justified by the "confirmed" items. Keep each item short, clear, and factual. NEVER slip in assumed extras (do not add admin dashboards, logins, analytics, SEO, payments, push notifications, or CMS unless explicitly written in the client message). If nothing concrete is confirmed, return an empty checklist.
7. In "questions", write 6–9 sharp, practical, friendly client questions prioritised by risk, using ONLY the categories "Scope", "Timeline", and "Platform/Technology". Try to include at least 2 questions in Scope, 1–2 in Timeline, and 1–2 in Platform/Technology where relevant. Ask about concrete decisions (deadlines, deliverables, platforms, ownership) without inventing requirements.
8. Tone: calm, objective, plain British/international English (no jargon, no hype, no filler). Never mention AI or yourself.`;

interface ConfirmedItem {
  item: string;
  quote: string;
}

interface UnclearItem {
  item: string;
  quote: string;
  reason: string;
}

interface MissingItem {
  item: string;
  status: "To be confirmed";
}

type QuestionCategory = "Scope" | "Timeline" | "Platform/Technology";

interface AuditQuestion {
  category: QuestionCategory;
  question: string;
}

interface AuditResult {
  confirmed: ConfirmedItem[];
  unclear: UnclearItem[];
  missing: MissingItem[];
  vague_terms: string[];
  checklist: string[];
  questions: AuditQuestion[];
}

const VALID_CATEGORIES = new Set<QuestionCategory>([
  "Scope",
  "Timeline",
  "Platform/Technology",
]);

function normalizeQuoteCandidate(value: string): string {
  return value.trim().replace(/^["'“”‘’]+|["'“”‘’]+$/g, "").trim();
}

function findExactSubstring(source: string, rawCandidate: string): string | null {
  const candidate = normalizeQuoteCandidate(rawCandidate);
  if (!candidate) return null;

  const exactIndex = source.indexOf(candidate);
  if (exactIndex !== -1) {
    return source.slice(exactIndex, exactIndex + candidate.length);
  }

  const lowerSource = source.toLowerCase();
  const lowerCandidate = candidate.toLowerCase();
  const ciIndex = lowerSource.indexOf(lowerCandidate);
  if (ciIndex !== -1) {
    return source.slice(ciIndex, ciIndex + candidate.length);
  }

  // Fallback for collapsed whitespace differences only (preserves exact source substring)
  const parts = candidate.split(/\s+/).filter(Boolean);
  if (parts.length > 1) {
    const escaped = parts.map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    const pattern = new RegExp(escaped.join("\\s+"), "i");
    const match = source.match(pattern);
    if (match && match[0]) {
      return match[0];
    }
  }

  return null;
}

function verifyAuditResult(sourceText: string, raw: unknown): AuditResult {
  const data = (raw && typeof raw === "object" ? raw : {}) as Record<
    string,
    unknown
  >;

  const confirmed: ConfirmedItem[] = [];
  const unclear: UnclearItem[] = [];
  const missing: MissingItem[] = [];
  const missingKeys = new Set<string>();

  const pushMissing = (itemText: string) => {
    const cleaned = itemText.trim();
    if (!cleaned) return;
    const key = cleaned.toLowerCase();
    if (missingKeys.has(key)) return;
    missingKeys.add(key);
    missing.push({ item: cleaned, status: "To be confirmed" });
  };

  const rawConfirmed = Array.isArray(data.confirmed) ? data.confirmed : [];
  for (const entry of rawConfirmed) {
    if (!entry || typeof entry !== "object") continue;
    const obj = entry as Record<string, unknown>;
    const item = typeof obj.item === "string" ? obj.item.trim() : "";
    const quote = typeof obj.quote === "string" ? obj.quote : "";
    if (!item) continue;

    const verifiedQuote = findExactSubstring(sourceText, quote);
    if (verifiedQuote) {
      confirmed.push({ item, quote: verifiedQuote });
    } else {
      // Strictly enforce Zero-Hallucination Rule: unverified quotes become Missing / To be confirmed
      pushMissing(item);
    }
  }

  const rawUnclear = Array.isArray(data.unclear) ? data.unclear : [];
  for (const entry of rawUnclear) {
    if (!entry || typeof entry !== "object") continue;
    const obj = entry as Record<string, unknown>;
    const item = typeof obj.item === "string" ? obj.item.trim() : "";
    const quote = typeof obj.quote === "string" ? obj.quote : "";
    const reason = typeof obj.reason === "string" ? obj.reason.trim() : "";
    if (!item) continue;

    const verifiedQuote = findExactSubstring(sourceText, quote);
    if (verifiedQuote) {
      unclear.push({
        item,
        quote: verifiedQuote,
        reason: reason || "Needs measurable criteria or specific boundaries.",
      });
    } else {
      pushMissing(item);
    }
  }

  const rawMissing = Array.isArray(data.missing) ? data.missing : [];
  for (const entry of rawMissing) {
    if (!entry || typeof entry !== "object") continue;
    const obj = entry as Record<string, unknown>;
    const item = typeof obj.item === "string" ? obj.item.trim() : "";
    pushMissing(item);
  }

  const vagueTerms: string[] = [];
  const seenTerms = new Set<string>();
  const rawTerms = Array.isArray(data.vague_terms) ? data.vague_terms : [];
  for (const entry of rawTerms) {
    if (typeof entry !== "string") continue;
    const verifiedTerm = findExactSubstring(sourceText, entry);
    if (!verifiedTerm) continue;
    const key = verifiedTerm.toLowerCase();
    if (seenTerms.has(key)) continue;
    seenTerms.add(key);
    vagueTerms.push(verifiedTerm);
  }

  const checklist: string[] = [];
  const seenChecklist = new Set<string>();
  const rawChecklist = Array.isArray(data.checklist) ? data.checklist : [];
  if (confirmed.length > 0) {
    for (const entry of rawChecklist) {
      if (typeof entry !== "string") continue;
      const cleaned = entry.trim().replace(/^[-*•]\s+/, "").trim();
      if (!cleaned) continue;
      const key = cleaned.toLowerCase();
      if (seenChecklist.has(key)) continue;
      seenChecklist.add(key);
      checklist.push(cleaned);
    }
  }

  const questions: AuditQuestion[] = [];
  const seenQuestions = new Set<string>();
  const rawQuestions = Array.isArray(data.questions) ? data.questions : [];
  for (const entry of rawQuestions) {
    if (!entry || typeof entry !== "object") continue;
    const obj = entry as Record<string, unknown>;
    const category =
      typeof obj.category === "string"
        ? (obj.category.trim() as QuestionCategory)
        : null;
    const question =
      typeof obj.question === "string"
        ? obj.question.trim().replace(/^\d+[\.\)]\s+/, "").trim()
        : "";
    if (!category || !VALID_CATEGORIES.has(category) || !question) continue;
    const key = question.toLowerCase();
    if (seenQuestions.has(key)) continue;
    seenQuestions.add(key);
    questions.push({ category, question });
  }

  return {
    confirmed,
    unclear,
    missing,
    vague_terms: vagueTerms,
    checklist,
    questions,
  };
}

function getFriendlyApiError(err: unknown): { status: number; message: string } {
  const errorObj = err as {
    status?: number;
    code?: number | string;
    message?: string;
  };
  const msg = typeof errorObj?.message === "string" ? errorObj.message : "";
  const status =
    typeof errorObj?.status === "number"
      ? errorObj.status
      : typeof errorObj?.code === "number"
        ? errorObj.code
        : 500;

  if (
    status === 401 ||
    status === 403 ||
    /API_KEY_INVALID|PERMISSION_DENIED|api key/i.test(msg)
  ) {
    return {
      status: 502,
      message:
        "The analysis service could not authenticate. Please check the server API key configuration in Settings > Secrets.",
    };
  }

  if (status === 429 || /RESOURCE_EXHAUSTED|quota|rate limit/i.test(msg)) {
    return {
      status: 429,
      message:
        "The analysis service is temporarily rate-limited. Please wait a moment and try again.",
    };
  }

  if (status >= 500 || /fetch failed|timeout|ECONNRESET|ETIMEDOUT/i.test(msg)) {
    return {
      status: 503,
      message:
        "The analysis service is temporarily unavailable. Please try again shortly.",
    };
  }

  return {
    status: 500,
    message: msg || "Unable to analyse this request right now. Please try again.",
  };
}

async function callGeminiAudit(requestText: string): Promise<string> {
  const prompt = `Analyse the following raw client project message strictly according to the Zero-Hallucination Rule. Return only the structured JSON object.\n\nCLIENT MESSAGE:\n"""\n${requestText}\n"""`;

  const interaction = await ai.interactions.create({
    model: "gemini-helium",
    input: prompt,
    system_instruction: SYSTEM_INSTRUCTION,
    store: false,
    generation_config: {
      thinking_level: "low",
    },
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: AUDIT_RESPONSE_SCHEMA,
    },
  });

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error("The model returned an empty response.");
  }
  return text;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "64kb" }));

  app.post("/api/analyze", async (req, res) => {
    try {
      const body = req.body as { requestText?: unknown };
      if (!body || typeof body.requestText !== "string") {
        res.status(400).json({ error: "Please paste a client request to analyse." });
        return;
      }

      const requestText = body.requestText.trim();
      if (requestText.length === 0) {
        res.status(400).json({ error: "Please paste a client request to analyse." });
        return;
      }

      if (requestText.length > MAX_REQUEST_CHARS) {
        res.status(400).json({
          error: `Please keep the request under ${MAX_REQUEST_CHARS.toLocaleString()} characters.`,
        });
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({
          error:
            "Server API key is not configured. Please check GEMINI_API_KEY in Settings > Secrets.",
        });
        return;
      }

      let rawOutput: string;
      try {
        rawOutput = await callGeminiAudit(requestText);
      } catch (firstErr) {
        const firstInfo = firstErr as { status?: number; message?: string };
        const isTransient =
          (typeof firstInfo?.status === "number" && firstInfo.status >= 500) ||
          /timeout|ECONNRESET|ETIMEDOUT|fetch failed/i.test(
            firstInfo?.message || ""
          );
        if (!isTransient) throw firstErr;
        await new Promise((r) => setTimeout(r, 700));
        rawOutput = await callGeminiAudit(requestText);
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(rawOutput);
      } catch {
        const match = rawOutput.match(/\{[\s\S]*\}/);
        if (!match) {
          throw new Error("The analysis output was not valid JSON.");
        }
        parsed = JSON.parse(match[0]);
      }

      const verified = verifyAuditResult(requestText, parsed);
      res.setHeader("Cache-Control", "no-store");
      res.json(verified);
    } catch (err) {
      const friendly = getFriendlyApiError(err);
      res.status(friendly.status).json({ error: friendly.message });
    }
  });

  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`ClearSpy server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
