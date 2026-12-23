import type {
  ActiveHighlight,
  AuditQuestion,
  AuditResult,
  EditableBriefState,
  MissingItem,
  QuestionCategory,
} from "../types.ts";

export interface TextSegment {
  text: string;
  kind: "plain" | "vague" | "active-confirmed" | "active-unclear" | "active-vague";
  termKey?: string;
}

const QUESTION_GROUP_ORDER: QuestionCategory[] = [
  "Scope",
  "Timeline",
  "Platform/Technology",
];

function createId(index: number): string {
  return `item-${index}-${Math.random().toString(36).slice(2, 7)}`;
}

export function buildInitialBrief(audit: AuditResult): EditableBriefState {
  const confirmedSummary =
    audit.confirmed.length > 0
      ? audit.confirmed.map((c) => c.item).join("; ") + "."
      : "To be confirmed";

  const checklistSource =
    audit.checklist.length > 0
      ? audit.checklist
      : audit.confirmed.map((c) => c.item);

  return {
    summary: confirmedSummary,
    timeline: "To be confirmed",
    platform: "To be confirmed",
    checklist: checklistSource
      .map((text) => text.trim().replace(/^[-*•]\s+/, "").trim())
      .filter(Boolean)
      .map((text, index) => ({
        id: createId(index),
        text,
        checked: false,
      })),
  };
}

export function formatBriefForClipboard(
  brief: EditableBriefState,
  missing: MissingItem[]
): string {
  const lines: string[] = [];
  lines.push("PROJECT BRIEF (ClearSpy)");
  lines.push("------------------------");
  lines.push(`Confirmed Scope: ${brief.summary.trim() || "To be confirmed"}`);
  lines.push(`Timeline: ${brief.timeline.trim() || "To be confirmed"}`);
  lines.push(`Platform / Technology: ${brief.platform.trim() || "To be confirmed"}`);
  lines.push("");
  lines.push("Deliverables Checklist (Confirmed Only):");
  if (brief.checklist.length === 0) {
    lines.push("- To be confirmed");
  } else {
    for (const item of brief.checklist) {
      const box = item.checked ? "[x]" : "[ ]";
      lines.push(`${box} ${item.text.trim()}`);
    }
  }

  if (missing.length > 0) {
    lines.push("");
    lines.push("Still To Be Confirmed:");
    for (const m of missing) {
      lines.push(`- ${m.item}: ${m.status}`);
    }
  }

  return lines.join("\n");
}

export function groupQuestions(
  questions: AuditQuestion[]
): Array<{ category: QuestionCategory; items: Array<{ index: number; question: string }> }> {
  let runningIndex = 1;
  const result: Array<{
    category: QuestionCategory;
    items: Array<{ index: number; question: string }>;
  }> = [];

  for (const category of QUESTION_GROUP_ORDER) {
    const matching = questions.filter((q) => q.category === category);
    if (matching.length === 0) continue;
    result.push({
      category,
      items: matching.map((m) => ({
        index: runningIndex++,
        question: m.question.trim().replace(/^\d+[\.\)]\s+/, "").trim(),
      })),
    });
  }

  return result;
}

export function formatQuestionsForClipboard(questions: AuditQuestion[]): string {
  const groups = groupQuestions(questions);
  const lines: string[] = [];
  lines.push(
    "Thanks for sharing your project idea! To make sure we quote accurately and build exactly what you need, could you clarify a few quick points?"
  );
  lines.push("");

  for (const group of groups) {
    lines.push(`*${group.category}*`);
    for (const item of group.items) {
      lines.push(`${item.index}. ${item.question}`);
    }
    lines.push("");
  }

  lines.push("Once you confirm these details, I'll send over a clear scope and timeline.");
  return lines.join("\n").trim();
}

interface Range {
  start: number;
  end: number;
  kind: TextSegment["kind"];
  priority: number;
  termKey?: string;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isWordChar(ch: string | undefined): boolean {
  if (!ch) return false;
  return /[a-zA-Z0-9]/.test(ch);
}

export function buildHighlightedSegments(
  sourceText: string,
  vagueTerms: string[],
  activeHighlight: ActiveHighlight | null
): TextSegment[] {
  if (!sourceText) return [];

  const ranges: Range[] = [];

  // Add vague term ranges (priority 1)
  const sortedTerms = [...vagueTerms]
    .map((t) => t.trim())
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);

  for (const term of sortedTerms) {
    const regex = new RegExp(escapeRegExp(term), "gi");
    let match: RegExpExecArray | null;
    while ((match = regex.exec(sourceText)) !== null) {
      const start = match.index;
      const end = start + match[0].length;
      // Avoid matching inside larger unrelated words for short single-word terms
      if (!/\s/.test(term)) {
        const before = sourceText[start - 1];
        const after = sourceText[end];
        if (isWordChar(before) || isWordChar(after)) {
          continue;
        }
      }
      ranges.push({
        start,
        end,
        kind: "vague",
        priority: 1,
        termKey: term.toLowerCase(),
      });
    }
  }

  // Add active highlight range (priority 2 — wins over passive vague underline)
  if (activeHighlight && activeHighlight.quote.trim()) {
    const target = activeHighlight.quote.trim();
    const lowerSource = sourceText.toLowerCase();
    const lowerTarget = target.toLowerCase();
    const idx = lowerSource.indexOf(lowerTarget);
    if (idx !== -1) {
      const kind: TextSegment["kind"] =
        activeHighlight.kind === "confirmed"
          ? "active-confirmed"
          : activeHighlight.kind === "unclear"
            ? "active-unclear"
            : "active-vague";
      ranges.push({
        start: idx,
        end: idx + target.length,
        kind,
        priority: 2,
        termKey: lowerTarget,
      });
    }
  }

  if (ranges.length === 0) {
    return [{ text: sourceText, kind: "plain" }];
  }

  // Sort by highest priority first, then earliest start, then longest match
  const prioritized = [...ranges].sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    if (a.start !== b.start) return a.start - b.start;
    return b.end - a.end;
  });

  const accepted: Range[] = [];
  for (const candidate of prioritized) {
    const overlaps = accepted.some(
      (existing) => candidate.start < existing.end && candidate.end > existing.start
    );
    if (!overlaps) {
      accepted.push(candidate);
    }
  }

  accepted.sort((a, b) => a.start - b.start);

  const segments: TextSegment[] = [];
  let cursor = 0;

  for (const r of accepted) {
    if (r.start > cursor) {
      segments.push({
        text: sourceText.slice(cursor, r.start),
        kind: "plain",
      });
    }
    segments.push({
      text: sourceText.slice(r.start, r.end),
      kind: r.kind,
      termKey: r.termKey,
    });
    cursor = r.end;
  }

  if (cursor < sourceText.length) {
    segments.push({
      text: sourceText.slice(cursor),
      kind: "plain",
    });
  }

  return segments;
}
