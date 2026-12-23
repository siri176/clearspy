import { useRef, useState } from "react";
import { AlertCircle } from "lucide-react";
import { AmbientBackground } from "./components/AmbientBackground.tsx";
import { AnalyzingState } from "./components/AnalyzingState.tsx";
import { InputWorkspace } from "./components/InputWorkspace.tsx";
import { OriginalRequestPanel } from "./components/OriginalRequestPanel.tsx";
import { StructuredAuditPanel } from "./components/StructuredAuditPanel.tsx";
import { TopBar } from "./components/TopBar.tsx";
import type {
  ActiveHighlight,
  AuditResult,
  EditableBriefState,
  SamplePreset,
} from "./types.ts";
import { buildInitialBrief } from "./utils/briefFormatters.ts";

const MIN_SCAN_DURATION_MS = 1500;

export default function App() {
  const [inputText, setInputText] = useState("");
  const [originalText, setOriginalText] = useState("");
  const [scanningText, setScanningText] = useState("");
  const [scanProgress, setScanProgress] = useState(0);
  const [audit, setAudit] = useState<AuditResult | null>(null);
  const [auditRunId, setAuditRunId] = useState(0);
  const [brief, setBrief] = useState<EditableBriefState | null>(null);
  const [activeHighlight, setActiveHighlight] =
    useState<ActiveHighlight | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const scanFrameRef = useRef<number | null>(null);
  const runTokenRef = useRef(0);

  function stopProgressLoop() {
    if (scanFrameRef.current !== null) {
      window.cancelAnimationFrame(scanFrameRef.current);
      scanFrameRef.current = null;
    }
  }

  async function runAnalysis(textToAnalyse: string) {
    const trimmed = textToAnalyse.trim();
    if (!trimmed) return;

    stopProgressLoop();
    const currentRun = ++runTokenRef.current;

    setIsLoading(true);
    setError(null);
    setActiveHighlight(null);
    setScanningText(trimmed);
    setScanProgress(0);

    const startTime = performance.now();
    let apiDone = false;

    // Smooth animated 0% -> 96% counter over 1.5s while Gemini runs in parallel
    const stepProgress = (now: number) => {
      if (runTokenRef.current !== currentRun) return;
      const elapsed = now - startTime;
      if (elapsed < MIN_SCAN_DURATION_MS) {
        const t = elapsed / MIN_SCAN_DURATION_MS;
        const eased = 1 - Math.pow(1 - t, 2.1);
        setScanProgress(Math.min(95, Math.round(eased * 95)));
        scanFrameRef.current = window.requestAnimationFrame(stepProgress);
      } else if (!apiDone) {
        // Gently creep from 95% to 98% if network takes longer than 1.5s
        const extra = Math.min(3, Math.floor((elapsed - MIN_SCAN_DURATION_MS) / 800));
        setScanProgress(95 + extra);
        scanFrameRef.current = window.requestAnimationFrame(stepProgress);
      }
    };
    scanFrameRef.current = window.requestAnimationFrame(stepProgress);

    const minDelayPromise = new Promise<void>((resolve) => {
      window.setTimeout(resolve, MIN_SCAN_DURATION_MS);
    });

    try {
      const apiPromise = (async () => {
        const response = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ requestText: trimmed }),
        });

        const payload = (await response.json().catch(() => null)) as
          | (AuditResult & { error?: string })
          | null;

        if (!response.ok || !payload) {
          throw new Error(
            payload?.error ||
              "Unable to analyse this request right now. Please try again."
          );
        }
        return payload;
      })();

      const [payload] = await Promise.all([apiPromise, minDelayPromise]);
      apiDone = true;

      if (runTokenRef.current !== currentRun) return;

      stopProgressLoop();
      setScanProgress(100);

      // Brief beat at 100% so the completion ring reads crisply before cascading in
      await new Promise<void>((resolve) => window.setTimeout(resolve, 140));
      if (runTokenRef.current !== currentRun) return;

      setOriginalText(trimmed);
      setInputText(trimmed);
      setAudit(payload);
      setBrief(buildInitialBrief(payload));
      setAuditRunId((n) => n + 1);
    } catch (err) {
      apiDone = true;
      if (runTokenRef.current !== currentRun) return;
      stopProgressLoop();
      const message =
        err instanceof Error
          ? err.message
          : "Something went wrong while analysing the request.";
      setError(message);
    } finally {
      if (runTokenRef.current === currentRun) {
        setIsLoading(false);
        setScanningText("");
      }
    }
  }

  function handleSelectPreset(preset: SamplePreset) {
    stopProgressLoop();
    runTokenRef.current += 1;
    setInputText(preset.text);
    setOriginalText("");
    setScanningText("");
    setScanProgress(0);
    setAudit(null);
    setBrief(null);
    setActiveHighlight(null);
    setError(null);
    setIsLoading(false);
  }

  function handleReset() {
    stopProgressLoop();
    runTokenRef.current += 1;
    setInputText("");
    setOriginalText("");
    setScanningText("");
    setScanProgress(0);
    setAudit(null);
    setBrief(null);
    setActiveHighlight(null);
    setError(null);
    setIsLoading(false);
  }

  function handleReauditWithReply(replyText: string) {
    const combined = `${originalText.trim()}\n\nClient Reply:\n${replyText.trim()}`;
    void runAnalysis(combined);
  }

  const isReviewMode = !isLoading && audit !== null && brief !== null;

  return (
    <div className="relative min-h-screen text-navy">
      <AmbientBackground />

      <TopBar
        onSelectPreset={handleSelectPreset}
        onReset={handleReset}
        canReset={Boolean(inputText || audit)}
        isLoading={isLoading}
      />

      {isLoading ? (
        <AnalyzingState text={scanningText} progress={scanProgress} />
      ) : !isReviewMode ? (
        <InputWorkspace
          value={inputText}
          onChange={(val) => {
            setInputText(val);
            if (error) setError(null);
          }}
          onAnalyse={() => void runAnalysis(inputText)}
          onSelectPreset={handleSelectPreset}
          isLoading={isLoading}
          error={error}
        />
      ) : (
        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
          {error && (
            <div
              role="alert"
              className="mb-6 flex items-start gap-2.5 rounded-xl border border-missing-border bg-missing-wash px-4 py-3 text-sm text-missing-text"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <p>{error}</p>
            </div>
          )}

          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-8">
            <OriginalRequestPanel
              key={`orig-${auditRunId}`}
              originalText={originalText}
              vagueTerms={audit.vague_terms}
              unclearItems={audit.unclear}
              activeHighlight={activeHighlight}
              onHighlightChange={setActiveHighlight}
              onReanalyse={(updated) => void runAnalysis(updated)}
              isLoading={isLoading}
            />

            <StructuredAuditPanel
              key={`audit-${auditRunId}`}
              originalText={originalText}
              audit={audit}
              brief={brief}
              onBriefChange={setBrief}
              activeHighlight={activeHighlight}
              onHighlightChange={setActiveHighlight}
              onReauditWithReply={handleReauditWithReply}
              isLoading={isLoading}
            />
          </div>
        </main>
      )}
    </div>
  );
}
