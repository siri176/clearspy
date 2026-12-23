import { useMemo, useState } from "react";
import { Loader2, PencilLine, X } from "lucide-react";
import type { ActiveHighlight, UnclearItem } from "../types.ts";
import { buildHighlightedSegments } from "../utils/briefFormatters.ts";

interface OriginalRequestPanelProps {
  originalText: string;
  vagueTerms: string[];
  unclearItems: UnclearItem[];
  activeHighlight: ActiveHighlight | null;
  onHighlightChange: (highlight: ActiveHighlight | null) => void;
  onReanalyse: (updatedText: string) => void;
  isLoading: boolean;
}

export function OriginalRequestPanel({
  originalText,
  vagueTerms,
  unclearItems,
  activeHighlight,
  onHighlightChange,
  onReanalyse,
  isLoading,
}: OriginalRequestPanelProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(originalText);
  const [readingMode, setReadingMode] = useState<"sans" | "mono">("sans");

  const segments = useMemo(
    () => buildHighlightedSegments(originalText, vagueTerms, activeHighlight),
    [originalText, vagueTerms, activeHighlight]
  );

  const activeReason = useMemo(() => {
    if (!activeHighlight) return null;
    const target = activeHighlight.quote.toLowerCase();
    const matched = unclearItems.find(
      (u) =>
        u.quote.toLowerCase() === target ||
        u.quote.toLowerCase().includes(target) ||
        target.includes(u.quote.toLowerCase())
    );
    return matched ? matched.reason : null;
  }, [activeHighlight, unclearItems]);

  function openEditor() {
    setDraft(originalText);
    setIsEditing(true);
  }

  function handleSaveReanalyse() {
    if (!draft.trim() || isLoading) return;
    setIsEditing(false);
    onReanalyse(draft.trim());
  }

  return (
    <section
      aria-label="Original Request"
      className="surface-card surface-card-interactive cascade-reveal rounded-2xl p-5 sm:p-6 lg:sticky lg:top-22"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-hairline pb-4">
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold tracking-[-0.02em] text-navy">
            Original Request
          </h2>
          <p className="mt-0.5 text-xs text-navy-muted">
            Exact wording ·{" "}
            <span className="tabular-nums">
              {vagueTerms.length} vague{" "}
              {vagueTerms.length === 1 ? "term" : "terms"} flagged
            </span>
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {!isEditing && (
            <div
              role="group"
              aria-label="Text font style"
              className="inline-flex items-center rounded-lg border border-stone-border bg-ivory p-0.5"
            >
              <button
                type="button"
                onClick={() => setReadingMode("sans")}
                aria-pressed={readingMode === "sans"}
                className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                  readingMode === "sans"
                    ? "bg-white text-navy shadow-[0_1px_2px_rgba(17,24,39,0.06)]"
                    : "text-navy-muted hover:text-navy"
                }`}
              >
                Clean
              </button>
              <button
                type="button"
                onClick={() => setReadingMode("mono")}
                aria-pressed={readingMode === "mono"}
                className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                  readingMode === "mono"
                    ? "bg-white text-navy shadow-[0_1px_2px_rgba(17,24,39,0.06)]"
                    : "text-navy-muted hover:text-navy"
                }`}
              >
                Mono
              </button>
            </div>
          )}

          {!isEditing ? (
            <button
              type="button"
              onClick={openEditor}
              disabled={isLoading}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-stone-border bg-white px-2.5 text-xs font-medium text-navy-soft transition-colors hover:border-hairline-strong hover:bg-ivory hover:text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest disabled:opacity-50"
            >
              <PencilLine className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Edit</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              disabled={isLoading}
              className="inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2 text-xs font-medium text-navy-muted transition-colors hover:bg-ivory-muted hover:text-navy"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Cancel</span>
            </button>
          )}
        </div>
      </div>

      {isEditing ? (
        <div className="mt-4">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={6}
            className="w-full resize-y rounded-xl border border-stone-border bg-ivory/60 px-3.5 py-3 text-sm leading-relaxed text-navy focus:border-forest focus:bg-white focus:outline-none focus:ring-2 focus:ring-forest/15"
            aria-label="Edit client request"
          />
          <div className="mt-3 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="inline-flex h-9 items-center rounded-lg px-3.5 text-xs font-medium text-navy-soft hover:bg-ivory-muted"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!draft.trim() || isLoading}
              onClick={handleSaveReanalyse}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-forest px-4 text-xs font-semibold text-white transition-colors hover:bg-forest-hover disabled:opacity-50"
            >
              {isLoading && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              )}
              <span>Re-analyse</span>
            </button>
          </div>
        </div>
      ) : (
        <>
          <div
            className={`mt-4 rounded-xl border border-stone-border/80 bg-ivory/65 px-4 py-4 text-navy sm:px-5 sm:py-5 ${
              readingMode === "mono"
                ? "font-mono text-[13.5px] leading-[1.9]"
                : "text-[15px] leading-[1.85]"
            }`}
          >
            <p className="whitespace-pre-wrap break-words">
              {segments.map((seg, idx) => {
                if (seg.kind === "plain") {
                  return <span key={idx}>{seg.text}</span>;
                }

                if (seg.kind === "active-confirmed") {
                  return (
                    <mark key={idx} className="highlight-quote-active">
                      {seg.text}
                    </mark>
                  );
                }

                if (
                  seg.kind === "active-unclear" ||
                  seg.kind === "active-vague"
                ) {
                  return (
                    <mark
                      key={idx}
                      className="highlight-vague highlight-vague-active"
                      onClick={() => onHighlightChange(null)}
                    >
                      {seg.text}
                    </mark>
                  );
                }

                return (
                  <mark
                    key={idx}
                    className="highlight-vague"
                    title="Flagged vague term — click to inspect"
                    onClick={() =>
                      onHighlightChange(
                        activeHighlight?.quote.toLowerCase() ===
                          seg.text.toLowerCase()
                          ? null
                          : { quote: seg.text, kind: "vague" }
                      )
                    }
                  >
                    {seg.text}
                  </mark>
                );
              })}
            </p>
          </div>

          {activeHighlight && (
            <div className="mt-3 flex items-start justify-between gap-3 rounded-xl border border-stone-border bg-ivory px-3.5 py-2.5 text-xs leading-relaxed text-navy-soft">
              <div className="min-w-0">
                <span className="font-semibold text-navy">
                  {activeHighlight.kind === "confirmed"
                    ? "Verified source quote:"
                    : "Flagged phrase:"}
                </span>{" "}
                <span className="text-navy">
                  &ldquo;{activeHighlight.quote}&rdquo;
                </span>
                {activeReason && (
                  <p className="mt-1 text-navy-soft">{activeReason}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => onHighlightChange(null)}
                aria-label="Clear highlight"
                className="shrink-0 rounded-md p-1 text-navy-muted transition-colors hover:bg-white hover:text-navy"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          {vagueTerms.length > 0 && (
            <div className="mt-4 border-t border-hairline pt-4">
              <p className="text-[11px] font-medium text-navy-muted">
                Flagged vague terms
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {vagueTerms.map((term) => {
                  const isSelected =
                    activeHighlight?.quote.toLowerCase() === term.toLowerCase();
                  return (
                    <button
                      key={term}
                      type="button"
                      onClick={() =>
                        onHighlightChange(
                          isSelected ? null : { quote: term, kind: "vague" }
                        )
                      }
                      className={`inline-flex h-7 items-center rounded-full border px-2.5 text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest ${
                        isSelected
                          ? "border-[#d9a038] bg-[#fde3a3] text-[#78350f] shadow-[0_1px_2px_rgba(146,64,14,0.08)]"
                          : "border-amber-border bg-amber-wash text-amber-text hover:bg-amber-mark"
                      }`}
                    >
                      {term}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <p className="mt-4 border-t border-hairline pt-3.5 text-[11px] leading-relaxed text-navy-muted">
            Click any quote on the right to spotlight its exact source here.
            Processed in memory only—nothing is saved.
          </p>
        </>
      )}
    </section>
  );
}
