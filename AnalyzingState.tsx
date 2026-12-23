import { useMemo } from "react";

interface AnalyzingStateProps {
  text: string;
  progress: number;
}

const KNOWN_VAGUE_WORDS = [
  "simple",
  "asap",
  "quickly",
  "modern",
  "clean",
  "soon",
  "basic",
  "easy",
  "fast",
  "nice",
  "professional",
  "user-friendly",
  "intuitive",
  "sleek",
  "affordable",
  "cheap",
  "good",
];

const VAGUE_PATTERN = new RegExp(
  `\\b(${KNOWN_VAGUE_WORDS.join("|")})\\b`,
  "gi"
);

export function AnalyzingState({ text, progress }: AnalyzingStateProps) {
  const tokens = useMemo(() => {
    const parts: Array<{ value: string; isVague: boolean; order: number }> = [];
    let lastIndex = 0;
    let vagueOrder = 0;
    const regex = new RegExp(VAGUE_PATTERN.source, "gi");
    let match: RegExpExecArray | null;

    while ((match = regex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        parts.push({
          value: text.slice(lastIndex, match.index),
          isVague: false,
          order: -1,
        });
      }
      parts.push({
        value: match[0],
        isVague: true,
        order: vagueOrder++,
      });
      lastIndex = match.index + match[0].length;
    }

    if (lastIndex < text.length) {
      parts.push({
        value: text.slice(lastIndex),
        isVague: false,
        order: -1,
      });
    }

    return parts;
  }, [text]);

  const totalVague = useMemo(
    () => tokens.filter((t) => t.isVague).length,
    [tokens]
  );

  const statusText =
    progress < 38
      ? "Scanning quotes & identifying ambiguity..."
      : progress < 76
        ? "Verifying exact verbatim substrings..."
        : "Structuring brief & client questions...";

  const ringRadius = 46;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - Math.min(100, progress) / 100);

  const clampedProgress = Math.round(Math.min(100, Math.max(0, progress)));

  return (
    <main
      aria-live="polite"
      aria-busy="true"
      className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8"
    >
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-8">
        {/* Left Panel: Original Text with Horizontal Laser-Scan Bar */}
        <section
          aria-label="Scanning original request"
          className="surface-card rounded-2xl p-5 sm:p-6"
        >
          <div className="flex items-center justify-between border-b border-hairline pb-4">
            <div>
              <h2 className="text-[15px] font-semibold tracking-[-0.02em] text-navy">
                Original Request
              </h2>
              <p className="mt-0.5 text-xs text-navy-muted">
                Scanning word-for-word for ambiguity…
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-sage-border bg-sage px-2.5 py-0.5 text-[11px] font-medium text-sage-text">
              <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A] badge-icon-pulse" />
              Live scan
            </span>
          </div>

          <div className="relative mt-4 overflow-hidden rounded-xl border border-sage-border/80 bg-[#FBFDFB] px-4 py-5 sm:px-5 sm:py-6">
            {/* Animated horizontal laser-scan bar */}
            <div
              aria-hidden="true"
              className="scan-laser-bar pointer-events-none absolute inset-x-0 z-10 h-14 -translate-y-full"
              style={{
                background:
                  "linear-gradient(to bottom, rgba(134, 239, 172, 0) 0%, rgba(134, 239, 172, 0.16) 72%, rgba(22, 163, 74, 0.42) 96%, rgba(21, 128, 61, 0.9) 100%)",
              }}
            >
              <div className="absolute bottom-0 inset-x-0 h-[2px] bg-[#16A34A] shadow-[0_0_12px_2px_rgba(22,163,74,0.55)]" />
            </div>

            <p className="relative z-0 whitespace-pre-wrap break-words text-[15px] leading-[1.9] text-navy">
              {tokens.map((tok, idx) => {
                if (!tok.isVague) {
                  return <span key={idx}>{tok.value}</span>;
                }
                const threshold =
                  totalVague <= 1
                    ? 28
                    : 20 + Math.round((tok.order / totalVague) * 58);
                const lit = progress >= threshold;
                return (
                  <span
                    key={idx}
                    className={
                      lit
                        ? "highlight-vague-lit"
                        : "rounded-md px-0.5 transition-colors"
                    }
                  >
                    {tok.value}
                  </span>
                );
              })}
            </p>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-navy-muted">
            <span>Detected so far:</span>
            {tokens
              .filter((t) => t.isVague)
              .filter(
                (t, i, arr) =>
                  arr.findIndex(
                    (x) => x.value.toLowerCase() === t.value.toLowerCase()
                  ) === i
              )
              .map((tok) => {
                const threshold =
                  totalVague <= 1
                    ? 28
                    : 20 + Math.round((tok.order / totalVague) * 58);
                const lit = progress >= threshold;
                if (!lit) return null;
                return (
                  <span
                    key={tok.value}
                    className="animate-check-pop inline-flex items-center rounded-full border border-amber-border bg-amber-wash px-2.5 py-0.5 text-[11px] font-medium text-amber-text"
                  >
                    {tok.value}
                  </span>
                );
              })}
            {progress < 25 && (
              <span className="italic text-navy-muted/80">reading text…</span>
            )}
          </div>
        </section>

        {/* Right Panel: Glowing Circular Scanner Ring + Live Percentage */}
        <section
          aria-label="Analysis progress"
          className="surface-card-elevated flex min-h-[380px] flex-col items-center justify-center rounded-2xl p-8 text-center sm:p-10"
        >
          <div className="relative flex h-36 w-36 items-center justify-center">
            {/* Soft outer glowing halo */}
            <div
              aria-hidden="true"
              className="scanner-ring-halo absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(134,239,172,0.42)_0%,rgba(22,163,74,0.12)_52%,transparent_72%)]"
            />

            {/* Subtle rotating optic scan arc */}
            <svg
              className="scanner-ring-spin absolute inset-0 h-full w-full"
              viewBox="0 0 120 120"
              fill="none"
              aria-hidden="true"
            >
              <circle
                cx="60"
                cy="60"
                r="54"
                stroke="#DCFCE7"
                strokeWidth="1.5"
                strokeDasharray="6 8"
              />
              <path
                d="M60 6 A54 54 0 0 1 114 60"
                stroke="#86EFAC"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </svg>

            {/* Progress ring */}
            <svg
              className="relative h-28 w-28 -rotate-90"
              viewBox="0 0 112 112"
              fill="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="cs-progress-grad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#15803D" />
                  <stop offset="100%" stopColor="#4ADE80" />
                </linearGradient>
              </defs>
              <circle
                cx="56"
                cy="56"
                r={ringRadius}
                stroke="#E8F3EC"
                strokeWidth="6"
              />
              <circle
                cx="56"
                cy="56"
                r={ringRadius}
                stroke="url(#cs-progress-grad)"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                className="transition-[stroke-dashoffset] duration-100 ease-out"
              />
            </svg>

            {/* Live percentage counter */}
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-bold tracking-[-0.03em] tabular-nums text-[#0F172A]">
                {clampedProgress}%
              </span>
            </div>
          </div>

          <h3 className="mt-6 text-lg font-semibold tracking-[-0.02em] text-[#0F172A]">
            Analyzing Request...
          </h3>
          <p className="mt-1.5 max-w-sm text-sm text-[#64748B]">{statusText}</p>

          {/* Subtle shimmer progress skeleton previewing cascading cards */}
          <div className="mt-8 w-full max-w-sm space-y-2.5 text-left">
            <div className="flex items-center justify-between text-[11px] font-medium text-navy-muted">
              <span className={progress >= 25 ? "text-[#15803D]" : ""}>
                {progress >= 25 ? "✓ " : ""}Verbatim quote scan
              </span>
              <span className={progress >= 55 ? "text-[#15803D]" : ""}>
                {progress >= 55 ? "✓ " : ""}Ambiguity flags
              </span>
              <span className={progress >= 85 ? "text-[#15803D]" : ""}>
                {progress >= 85 ? "✓ " : ""}Brief &amp; questions
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-ivory-muted">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#15803D] via-[#16A34A] to-[#86EFAC] transition-[width] duration-100 ease-out"
                style={{ width: `${clampedProgress}%` }}
              />
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
