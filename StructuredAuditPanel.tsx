import { type CSSProperties, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Download,
  HelpCircle,
  MessageSquarePlus,
  PencilLine,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import type {
  ActiveHighlight,
  AuditResult,
  EditableBriefState,
} from "../types.ts";
import {
  formatBriefForClipboard,
  formatQuestionsForClipboard,
  groupQuestions,
} from "../utils/briefFormatters.ts";

type ClassificationFilter = "all" | "confirmed" | "unclear" | "missing";

interface StructuredAuditPanelProps {
  originalText: string;
  audit: AuditResult;
  brief: EditableBriefState;
  onBriefChange: (updated: EditableBriefState) => void;
  activeHighlight: ActiveHighlight | null;
  onHighlightChange: (highlight: ActiveHighlight | null) => void;
  onReauditWithReply: (replyText: string) => void;
  isLoading: boolean;
}

function getSampleReply(originalText: string): string {
  const lower = originalText.toLowerCase();
  if (lower.includes("campus") || lower.includes("student")) {
    return "Launch date is October 15 before orientation week. It should be a mobile-friendly web app where students sign up with their university email, see event schedules, and receive email reminders. We will provide all event details and logos. No ticketing or payments needed in v1.";
  }
  if (lower.includes("bakery") || lower.includes("menu")) {
    return "We want to launch by November 1 ahead of the holiday season. Mobile-responsive website with 4 pages: Home, Menu (prices and allergens provided by us), About, and a Contact form sending inquiries to hello@ourbakery.com. Online ordering is not needed yet.";
  }
  if (lower.includes("portfolio")) {
    return "Target launch is 3 weeks from today. Clean single-page responsive website with 6 case studies (images and copy ready), an About section, downloadable PDF resume, and a contact form. Hosted on our existing domain.";
  }
  return "Target launch date is 4 weeks from today. Responsive web app using our existing brand assets and copy. Core v1 scope only — user login, analytics, and admin dashboards are not needed for this phase. Budget is confirmed once you share the final estimate.";
}

export function StructuredAuditPanel({
  originalText,
  audit,
  brief,
  onBriefChange,
  activeHighlight,
  onHighlightChange,
  onReauditWithReply,
  isLoading,
}: StructuredAuditPanelProps) {
  const [filter, setFilter] = useState<ClassificationFilter>("all");
  const [newItemText, setNewItemText] = useState("");
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [copiedTarget, setCopiedTarget] = useState<"brief" | "questions" | null>(
    null
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyText, setReplyText] = useState("");

  const toastTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const totalItems =
    audit.confirmed.length + audit.unclear.length + audit.missing.length;
  const clarityScore =
    totalItems === 0
      ? 0
      : Math.round((audit.confirmed.length / totalItems) * 100);

  // Live animated Clarity Score fill-up from 0% to target percentage
  const [displayScore, setDisplayScore] = useState(0);
  const [barReady, setBarReady] = useState(false);

  useEffect(() => {
    setDisplayScore(0);
    setBarReady(false);

    const rafStart = window.requestAnimationFrame(() => {
      setBarReady(true);
    });

    const duration = 780;
    const start = performance.now();
    let frameId = 0;

    function tick(now: number) {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / duration);
      // Ease-out cubic
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayScore(Math.round(eased * clarityScore));
      if (t < 1) {
        frameId = window.requestAnimationFrame(tick);
      }
    }

    frameId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafStart);
      window.cancelAnimationFrame(frameId);
    };
  }, [clarityScore]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const sampleReply = useMemo(
    () => getSampleReply(originalText),
    [originalText]
  );

  function showToast(message: string) {
    setToastMessage(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 2800);
  }

  const groupedQuestions = groupQuestions(audit.questions);

  async function handleCopy(kind: "brief" | "questions", text: string) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }
    setCopiedTarget(kind);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedTarget(null);
      copyTimerRef.current = null;
    }, 2400);

    if (kind === "questions") {
      showToast("Copied to clipboard — ready for WhatsApp or email.");
    } else {
      showToast("Brief copied to clipboard!");
    }
  }

  function handleDownloadBrief() {
    const content = formatBriefForClipboard(brief, audit.missing);
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "clearspy-brief.txt";
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
    showToast("Downloaded clearspy-brief.txt.");
  }

  function handleToggleChecklist(id: string) {
    onBriefChange({
      ...brief,
      checklist: brief.checklist.map((item) =>
        item.id === id ? { ...item, checked: !item.checked } : item
      ),
    });
  }

  function handleUpdateChecklistText(id: string, text: string) {
    onBriefChange({
      ...brief,
      checklist: brief.checklist.map((item) =>
        item.id === id ? { ...item, text } : item
      ),
    });
  }

  function handleRemoveChecklistItem(id: string) {
    onBriefChange({
      ...brief,
      checklist: brief.checklist.filter((item) => item.id !== id),
    });
  }

  function handleAddChecklistItem(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = newItemText.trim();
    if (!cleaned) return;
    onBriefChange({
      ...brief,
      checklist: [
        ...brief.checklist,
        {
          id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          text: cleaned,
          checked: false,
        },
      ],
    });
    setNewItemText("");
  }

  function handleSubmitReply() {
    const trimmed = replyText.trim();
    if (!trimmed || isLoading) return;
    onReauditWithReply(trimmed);
  }

  const clarityMeta =
    clarityScore >= 70
      ? {
          label: "Ready to Build",
          barClass: "bg-gradient-to-r from-[#15803D] via-[#16A34A] to-[#0D9488]",
          glowColor: "rgba(22, 163, 74, 0.4)",
          textClass: "text-[#15803D]",
          pillClass: "border-[#86EFAC] bg-[#DCFCE7] text-[#15803D]",
        }
      : clarityScore >= 40
        ? {
            label: "Ready with Caution",
            barClass: "bg-gradient-to-r from-[#D97706] via-[#F59E0B] to-[#38BDF8]",
            glowColor: "rgba(217, 119, 6, 0.36)",
            textClass: "text-[#B45309]",
            pillClass: "border-[#FCD34D] bg-[#FEF3C7] text-[#B45309]",
          }
        : {
            label: "High Risk of Rework",
            barClass: "bg-gradient-to-r from-[#E11D48] via-[#FB7185] to-[#F59E0B]",
            glowColor: "rgba(225, 29, 72, 0.3)",
            textClass: "text-[#E11D48]",
            pillClass: "border-[#FECDD3] bg-[#FFE4E6] text-[#E11D48]",
          };

  const progressStyle: CSSProperties = {
    width: barReady ? `${clarityScore}%` : "0%",
    ["--bar-glow" as string]: clarityMeta.glowColor,
  };

  const normalizedOriginal = originalText.toLowerCase();
  const readyCount = brief.checklist.filter((i) => i.checked).length;
  const checklistPct =
    brief.checklist.length === 0
      ? 0
      : Math.round((readyCount / brief.checklist.length) * 100);

  const isTimelineTbc =
    !brief.timeline.trim() ||
    brief.timeline.trim().toLowerCase() === "to be confirmed";
  const isPlatformTbc =
    !brief.platform.trim() ||
    brief.platform.trim().toLowerCase() === "to be confirmed";
  const isSummaryTbc =
    !brief.summary.trim() ||
    brief.summary.trim().toLowerCase() === "to be confirmed";

  const showConfirmed = filter === "all" || filter === "confirmed";
  const showUnclear = filter === "all" || filter === "unclear";
  const showMissing = filter === "all" || filter === "missing";

  return (
    <div className="space-y-6">
      {/* a) Colorful Soft-Tinted KPI Strip + Live Animated Clarity Score Meter */}
      <div
        className="cascade-reveal space-y-3"
        style={{ animationDelay: "0ms" }}
      >
        <section
          aria-label="Audit metrics summary"
          className="grid grid-cols-2 gap-3 sm:grid-cols-4"
        >
          {/* Clarity Score */}
          <div className="surface-card surface-card-interactive rounded-xl border border-[#BAE6FD] border-t-[3px] border-t-[#0284C7] bg-[#F0F9FF]/90 p-3.5">
            <p className="text-[11px] font-semibold text-[#0284C7]">
              Clarity Score
            </p>
            <p className="mt-1 text-2xl font-bold leading-none tracking-[-0.03em] tabular-nums text-[#0F172A]">
              {displayScore}%
            </p>
            <p className={`mt-2 text-[11px] font-medium ${clarityMeta.textClass}`}>
              {clarityScore >= 70
                ? "Ready"
                : clarityScore >= 40
                  ? "Caution"
                  : "High risk"}
            </p>
          </div>

          {/* Confirmed */}
          <div className="surface-card surface-card-interactive rounded-xl border border-[#BBF7D0] border-t-[3px] border-t-[#16A34A] bg-[#F0FDF4]/92 p-3.5">
            <div className="flex items-center justify-between gap-1">
              <p className="text-[11px] font-semibold text-[#15803D]">
                Confirmed
              </p>
              <CheckCircle2
                className="badge-icon-pulse h-3.5 w-3.5 text-[#16A34A]"
                aria-hidden="true"
              />
            </div>
            <p className="mt-1 text-2xl font-bold leading-none tracking-[-0.03em] tabular-nums text-[#15803D]">
              {audit.confirmed.length}
            </p>
            <p className="mt-2 text-[11px] text-[#166534]/80">Quote-backed</p>
          </div>

          {/* Unclear */}
          <div className="surface-card surface-card-interactive rounded-xl border border-[#FDE68A] border-t-[3px] border-t-[#D97706] bg-[#FFFBEB]/95 p-3.5">
            <div className="flex items-center justify-between gap-1">
              <p className="text-[11px] font-semibold text-[#B45309]">
                Unclear
              </p>
              <AlertTriangle
                className="badge-icon-pulse h-3.5 w-3.5 text-[#D97706]"
                style={{ animationDelay: "0.4s" }}
                aria-hidden="true"
              />
            </div>
            <p className="mt-1 text-2xl font-bold leading-none tracking-[-0.03em] tabular-nums text-[#B45309]">
              {audit.unclear.length}
            </p>
            <p className="mt-2 text-[11px] text-[#92400E]/80">Needs criteria</p>
          </div>

          {/* Missing */}
          <div className="surface-card surface-card-interactive rounded-xl border border-[#FECDD3] border-t-[3px] border-t-[#E11D48] bg-[#FFF1F2]/95 p-3.5">
            <div className="flex items-center justify-between gap-1">
              <p className="text-[11px] font-semibold text-[#E11D48]">
                Missing
              </p>
              <HelpCircle
                className="h-3.5 w-3.5 text-[#FB7185]"
                aria-hidden="true"
              />
            </div>
            <p className="mt-1 text-2xl font-bold leading-none tracking-[-0.03em] tabular-nums text-[#E11D48]">
              {audit.missing.length}
            </p>
            <p className="mt-2 text-[11px] text-[#9F1239]/80">To be confirmed</p>
          </div>
        </section>

        {/* Live Animated Clarity Meter Bar */}
        <section
          aria-label="Clarity Score Meter"
          className="surface-card surface-card-interactive rounded-2xl p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-[16px] font-semibold tracking-[-0.02em] text-navy">
                Clarity Score:{" "}
                <span className="tabular-nums">{displayScore}%</span>{" "}
                <span className="font-normal text-navy-muted">—</span>{" "}
                <span className={clarityMeta.textClass}>
                  {clarityMeta.label}
                </span>
              </h2>
            </div>

          <span
            className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${clarityMeta.pillClass}`}
          >
            {clarityScore >= 70
              ? "Low Rework Risk"
              : clarityScore >= 40
                ? "Moderate Risk"
                : "Needs Clarification"}
          </span>
        </div>

        {/* Glowing Animated Progress Bar */}
        <div
          role="progressbar"
          aria-label="Request clarity percentage"
          aria-valuenow={clarityScore}
          aria-valuemin={0}
          aria-valuemax={100}
          className="mt-3.5 h-2.5 w-full overflow-hidden rounded-full bg-ivory-muted"
        >
          <div
            className={`clarity-bar-glow h-full rounded-full transition-[width] duration-[850ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${clarityMeta.barClass}`}
            style={progressStyle}
          />
        </div>

        {/* Pulsing Badge Counts */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-sage-border bg-sage px-2.5 py-1 text-xs font-semibold tabular-nums text-sage-text">
            <CheckCircle2
              className="badge-icon-pulse h-3.5 w-3.5 text-[#16A34A]"
              aria-hidden="true"
            />
            {audit.confirmed.length} Confirmed
          </span>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-border bg-amber-wash px-2.5 py-1 text-xs font-semibold tabular-nums text-amber-text">
            <AlertTriangle
              className="badge-icon-pulse h-3.5 w-3.5 text-[#D97706]"
              style={{ animationDelay: "0.4s" }}
              aria-hidden="true"
            />
            {audit.unclear.length} Unclear
          </span>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-missing-border bg-missing-wash px-2.5 py-1 text-xs font-semibold tabular-nums text-missing-text">
            <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
            {audit.missing.length} Missing
          </span>
        </div>
      </section>
      </div>

      {/* b) Classification Summary with Filter Tabs & Left Accent Stripes */}
      <section
        aria-label="Classification Summary"
        className="surface-card surface-card-interactive cascade-reveal rounded-2xl p-5 sm:p-6"
        style={{ animationDelay: "110ms" }}
      >
        <div className="flex flex-col gap-3 border-b border-hairline pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-[15px] font-semibold tracking-[-0.02em] text-navy">
              Classification Summary
            </h2>
            <p className="mt-0.5 text-xs text-navy-muted">
              Every confirmed requirement is verified against the pasted request.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter classification items"
            className="inline-flex flex-wrap items-center gap-0.5 rounded-lg border border-stone-border bg-ivory p-0.5"
          >
            {(
              [
                { key: "all", label: "All", count: totalItems },
                {
                  key: "confirmed",
                  label: "Confirmed",
                  count: audit.confirmed.length,
                },
                { key: "unclear", label: "Unclear", count: audit.unclear.length },
                { key: "missing", label: "Missing", count: audit.missing.length },
              ] as const
            ).map((tab) => {
              const active = filter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(tab.key)}
                  className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest ${
                    active
                      ? "bg-white text-navy shadow-[0_1px_2px_rgba(17,24,39,0.06)]"
                      : "text-navy-soft hover:text-navy"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className="tabular-nums text-[11px] text-navy-muted">
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4 space-y-2.5">
          {showConfirmed &&
            audit.confirmed.map((entry, idx) => {
              const isSelected =
                activeHighlight?.kind === "confirmed" &&
                activeHighlight.quote === entry.quote;
              const normalizedQuote = entry.quote.trim().toLowerCase();
              const isVerifiedQuote =
                normalizedQuote.length > 0 &&
                normalizedOriginal.includes(normalizedQuote);

              return (
                <article
                  key={`confirmed-${idx}`}
                  className="rounded-xl border border-stone-border border-l-[3px] border-l-forest bg-white/95 p-3.5 transition-all duration-150 hover:border-sage-border hover:shadow-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex min-w-0 flex-1 items-start gap-2">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-sage-text"
                        aria-hidden="true"
                      />
                      <p className="min-w-0 text-[13.5px] font-medium leading-snug text-navy">
                        {entry.item}
                      </p>
                    </div>
                    {isVerifiedQuote ? (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-sage-border bg-sage px-2 py-0.5 text-[11px] font-medium text-sage-text">
                        <span aria-hidden="true">&#10003;</span>
                        Verified quote
                      </span>
                    ) : (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-border bg-amber-wash px-2 py-0.5 text-[11px] font-medium text-amber-text">
                        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                        Check quote
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onHighlightChange(
                        isSelected
                          ? null
                          : { quote: entry.quote, kind: "confirmed" }
                      )
                    }
                    className={`mt-2.5 flex w-full items-center rounded-lg border px-3 py-2 text-left text-xs leading-relaxed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest ${
                      isSelected
                        ? "border-sage-border bg-sage text-sage-text font-medium"
                        : "border-stone-border/80 bg-ivory/75 text-navy-soft hover:border-sage-border hover:bg-sage/50 hover:text-sage-text"
                    }`}
                  >
                    <span>&ldquo;{entry.quote}&rdquo;</span>
                  </button>
                </article>
              );
            })}

          {showUnclear &&
            audit.unclear.map((entry, idx) => {
              const isSelected =
                activeHighlight?.kind === "unclear" &&
                activeHighlight.quote === entry.quote;
              return (
                <article
                  key={`unclear-${idx}`}
                  className="rounded-xl border border-stone-border border-l-[3px] border-l-amber-underline bg-white/95 p-3.5 transition-all duration-150 hover:border-amber-border hover:shadow-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex min-w-0 flex-1 items-start gap-2">
                      <AlertTriangle
                        className="mt-0.5 h-4 w-4 shrink-0 text-amber-text"
                        aria-hidden="true"
                      />
                      <p className="min-w-0 text-[13.5px] font-medium leading-snug text-navy">
                        {entry.item}
                      </p>
                    </div>
                    <span className="inline-flex shrink-0 items-center rounded-full border border-amber-border bg-amber-wash px-2 py-0.5 text-[11px] font-medium text-amber-text">
                      Unclear
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onHighlightChange(
                        isSelected
                          ? null
                          : { quote: entry.quote, kind: "unclear" }
                      )
                    }
                    className={`mt-2.5 flex w-full items-center rounded-lg border px-3 py-2 text-left text-xs leading-relaxed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest ${
                      isSelected
                        ? "border-amber-underline/60 bg-amber-mark text-[#78350f] font-medium"
                        : "border-stone-border/80 bg-ivory/75 text-navy-soft hover:border-amber-border hover:bg-amber-wash hover:text-amber-text"
                    }`}
                  >
                    <span>&ldquo;{entry.quote}&rdquo;</span>
                  </button>
                  <p className="mt-2 text-xs leading-relaxed text-navy-muted">
                    {entry.reason}
                  </p>
                </article>
              );
            })}

          {showMissing &&
            audit.missing.map((entry, idx) => (
              <article
                key={`missing-${idx}`}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-border border-l-[3px] border-l-missing-bar bg-white/95 px-3.5 py-3 transition-all duration-150 hover:border-missing-border hover:shadow-xs"
              >
                <div className="flex min-w-0 flex-1 items-start gap-2">
                  <HelpCircle
                    className="mt-0.5 h-4 w-4 shrink-0 text-missing-text"
                    aria-hidden="true"
                  />
                  <p className="min-w-0 text-[13.5px] font-medium leading-snug text-navy">
                    {entry.item}
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center rounded-full border border-missing-border bg-missing-wash px-2.5 py-0.5 text-[11px] font-medium text-missing-text">
                  {entry.status}
                </span>
              </article>
            ))}

          {showConfirmed &&
            filter === "confirmed" &&
            audit.confirmed.length === 0 && (
              <p className="py-6 text-center text-sm text-navy-muted">
                No requirements were explicitly confirmed in the pasted message.
              </p>
            )}
          {showUnclear && filter === "unclear" && audit.unclear.length === 0 && (
            <p className="py-6 text-center text-sm text-navy-muted">
              No vague or ambiguous wording was flagged.
            </p>
          )}
          {showMissing && filter === "missing" && audit.missing.length === 0 && (
            <p className="py-6 text-center text-sm text-navy-muted">
              No missing project details were identified.
            </p>
          )}
        </div>
      </section>

      {/* c) Editable Brief & Deliverables Checklist */}
      <section
        aria-label="Editable Brief and Deliverables Checklist"
        className="surface-card surface-card-interactive cascade-reveal rounded-2xl p-5 sm:p-6"
        style={{ animationDelay: "220ms" }}
      >
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-hairline pb-4">
          <div>
            <h2 className="text-[15px] font-semibold tracking-[-0.02em] text-navy">
              Editable Brief &amp; Deliverables Checklist
            </h2>
            <p className="mt-0.5 text-xs text-navy-muted">
              Built strictly from confirmed items. Unresolved fields stay
              &ldquo;To be confirmed&rdquo;.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                handleCopy("brief", formatBriefForClipboard(brief, audit.missing))
              }
              className={`inline-flex h-8.5 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 text-xs font-medium shadow-[0_1px_2px_rgba(17,24,39,0.03)] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest ${
                copiedTarget === "brief"
                  ? "border-sage-border bg-sage text-sage-text"
                  : "border-stone-border bg-white text-navy hover:border-hairline-strong hover:bg-ivory"
              }`}
            >
              {copiedTarget === "brief" ? (
                <span className="animate-check-pop inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-[#15803D]" aria-hidden="true" />
                  <span>Copied to clipboard!</span>
                </span>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-navy-soft" aria-hidden="true" />
                  <span>Copy Brief</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadBrief}
              className="inline-flex h-8.5 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-stone-border bg-white px-3 text-xs font-medium text-navy shadow-[0_1px_2px_rgba(17,24,39,0.03)] transition-all hover:border-hairline-strong hover:bg-ivory focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest"
            >
              <Download className="h-3.5 w-3.5 text-navy-soft" aria-hidden="true" />
              <span>Download .txt</span>
            </button>
          </div>
        </div>

        {/* Soft form-like brief fields */}
        <div className="mt-4 space-y-4 rounded-xl border border-stone-border/80 bg-ivory/65 p-4">
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="brief-summary"
                className="text-xs font-medium text-navy-soft"
              >
                Confirmed Scope Summary
              </label>
              {isSummaryTbc && (
                <span className="rounded-full border border-amber-border bg-amber-wash px-2 py-0.5 text-[10px] font-medium text-amber-text">
                  To be confirmed
                </span>
              )}
            </div>
            <textarea
              id="brief-summary"
              rows={2}
              value={brief.summary}
              onChange={(e) =>
                onBriefChange({ ...brief, summary: e.target.value })
              }
              className="w-full resize-y rounded-lg border border-stone-border bg-white px-3 py-2 text-sm leading-relaxed text-navy transition-colors focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/15"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor="brief-timeline"
                  className="text-xs font-medium text-navy-soft"
                >
                  Timeline / Deadline
                </label>
                {isTimelineTbc && (
                  <span className="rounded-full border border-amber-border bg-amber-wash px-2 py-0.5 text-[10px] font-medium text-amber-text">
                    To be confirmed
                  </span>
                )}
              </div>
              <input
                id="brief-timeline"
                type="text"
                placeholder="To be confirmed"
                value={brief.timeline}
                onChange={(e) =>
                  onBriefChange({ ...brief, timeline: e.target.value })
                }
                className={`w-full rounded-lg border px-3 py-2 text-sm font-medium transition-colors focus:border-forest focus:bg-white focus:text-navy focus:outline-none focus:ring-2 focus:ring-forest/15 ${
                  isTimelineTbc
                    ? "border-amber-border bg-amber-wash/55 text-amber-text"
                    : "border-stone-border bg-white text-navy"
                }`}
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor="brief-platform"
                  className="text-xs font-medium text-navy-soft"
                >
                  Platform / Technology
                </label>
                {isPlatformTbc && (
                  <span className="rounded-full border border-amber-border bg-amber-wash px-2 py-0.5 text-[10px] font-medium text-amber-text">
                    To be confirmed
                  </span>
                )}
              </div>
              <input
                id="brief-platform"
                type="text"
                placeholder="To be confirmed"
                value={brief.platform}
                onChange={(e) =>
                  onBriefChange({ ...brief, platform: e.target.value })
                }
                className={`w-full rounded-lg border px-3 py-2 text-sm font-medium transition-colors focus:border-forest focus:bg-white focus:text-navy focus:outline-none focus:ring-2 focus:ring-forest/15 ${
                  isPlatformTbc
                    ? "border-amber-border bg-amber-wash/55 text-amber-text"
                    : "border-stone-border bg-white text-navy"
                }`}
              />
            </div>
          </div>
        </div>

        {/* Interactive Deliverables Checklist */}
        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between gap-3">
            <h3 className="text-xs font-semibold text-navy">
              Deliverables Checklist
            </h3>
            <span className="text-xs font-medium tabular-nums text-navy-muted">
              {readyCount} / {brief.checklist.length} ready
            </span>
          </div>

          {brief.checklist.length > 0 && (
            <div className="mb-3 h-1 w-full overflow-hidden rounded-full bg-ivory-muted">
              <div
                className="h-full rounded-full bg-forest transition-all duration-300 ease-out"
                style={{ width: `${checklistPct}%` }}
              />
            </div>
          )}

          {brief.checklist.length === 0 ? (
            <p className="rounded-xl border border-dashed border-stone-border bg-ivory/60 px-3.5 py-3 text-xs leading-relaxed text-navy-muted">
              No concrete deliverables were confirmed in the original request.
              Add items once the client confirms them.
            </p>
          ) : (
            <ul className="divide-y divide-hairline rounded-xl border border-stone-border bg-white px-3.5">
              {brief.checklist.map((item) => {
                const isEditing = editingItemId === item.id;
                return (
                  <li
                    key={item.id}
                    className="group flex items-start gap-2.5 py-2.5"
                  >
                    <input
                      type="checkbox"
                      checked={item.checked}
                      onChange={() => handleToggleChecklist(item.id)}
                      aria-label={`Mark "${item.text}" as ready`}
                      className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded border-hairline-strong accent-forest"
                    />
                    {isEditing ? (
                      <input
                        type="text"
                        autoFocus
                        value={item.text}
                        onChange={(e) =>
                          handleUpdateChecklistText(item.id, e.target.value)
                        }
                        onBlur={() => setEditingItemId(null)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === "Escape") {
                            e.preventDefault();
                            setEditingItemId(null);
                          }
                        }}
                        aria-label="Edit deliverable item"
                        className="min-w-0 flex-1 rounded-md border border-forest bg-white px-2 py-0.5 text-sm leading-snug text-navy focus:outline-none focus:ring-2 focus:ring-forest/15"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => setEditingItemId(item.id)}
                        className={`min-w-0 flex-1 cursor-text text-left text-[13.5px] leading-snug break-words rounded px-1 py-0.5 -mx-1 transition-colors hover:bg-ivory-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest ${
                          item.checked
                            ? "text-navy-muted line-through"
                            : "text-navy"
                        }`}
                      >
                        {item.text}
                      </button>
                    )}
                    <div className="flex shrink-0 items-center gap-0.5">
                      {!isEditing && (
                        <button
                          type="button"
                          onClick={() => setEditingItemId(item.id)}
                          aria-label={`Edit "${item.text}"`}
                          className="rounded-md p-1 text-navy-muted opacity-0 transition-opacity hover:bg-ivory-muted hover:text-navy group-hover:opacity-100 focus-visible:opacity-100"
                        >
                          <PencilLine className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemoveChecklistItem(item.id)}
                        aria-label={`Remove "${item.text}"`}
                        className="rounded-md p-1 text-navy-muted opacity-0 transition-opacity hover:bg-missing-wash hover:text-missing-text group-hover:opacity-100 focus-visible:opacity-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          <form
            onSubmit={handleAddChecklistItem}
            className="mt-3 flex items-center gap-2"
          >
            <input
              type="text"
              value={newItemText}
              onChange={(e) => setNewItemText(e.target.value)}
              placeholder="Add confirmed deliverable…"
              aria-label="Add confirmed deliverable"
              className="min-w-0 flex-1 rounded-lg border border-stone-border bg-ivory/50 px-3 py-2 text-xs text-navy placeholder:text-navy-muted/80 focus:border-forest focus:bg-white focus:outline-none focus:ring-2 focus:ring-forest/15"
            />
            <button
              type="submit"
              disabled={!newItemText.trim()}
              className="inline-flex h-8.5 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-stone-border bg-white px-3 text-xs font-medium text-navy transition-colors hover:bg-ivory-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add</span>
            </button>
          </form>
        </div>
      </section>

      {/* d) Prioritised Client Questions + Smooth Accordion "Add Client Reply & Re-Audit" */}
      <section
        aria-label="Prioritised Client Questions"
        className="surface-card surface-card-interactive cascade-reveal rounded-2xl p-5 sm:p-6"
        style={{ animationDelay: "330ms" }}
      >
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-hairline pb-4">
          <div>
            <h2 className="text-[15px] font-semibold tracking-[-0.02em] text-navy">
              Prioritised Client Questions
            </h2>
            <p className="mt-0.5 text-xs text-navy-muted">
              Grouped by Scope, Timeline, and Platform/Technology · Ready for
              WhatsApp or email.
            </p>
          </div>

          <button
            type="button"
            disabled={audit.questions.length === 0}
            onClick={() =>
              handleCopy("questions", formatQuestionsForClipboard(audit.questions))
            }
            className={`inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 text-xs font-semibold shadow-[0_1px_2px_rgba(17,24,39,0.08)] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest focus-visible:ring-offset-2 disabled:opacity-50 ${
              copiedTarget === "questions"
                ? "bg-[#15803D] text-white"
                : "bg-forest text-white hover:bg-forest-hover"
            }`}
          >
            {copiedTarget === "questions" ? (
              <span className="animate-check-pop inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copied to clipboard!</span>
              </span>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copy Questions</span>
              </>
            )}
          </button>
        </div>

        {groupedQuestions.length === 0 ? (
          <p className="py-6 text-center text-sm text-navy-muted">
            No follow-up questions were generated for this request.
          </p>
        ) : (
          <div className="mt-5 space-y-5">
            {groupedQuestions.map((group) => {
              const headingClass =
                group.category === "Scope"
                  ? "border-[#BBF7D0] bg-[#DCFCE7]/80 text-[#15803D]"
                  : group.category === "Timeline"
                    ? "border-[#FDE68A] bg-[#FEF3C7]/90 text-[#B45309]"
                    : "border-[#BAE6FD] bg-[#E0F2FE]/90 text-[#0284C7]";
              return (
                <div key={group.category}>
                  <h3
                    className={`mb-2 inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-[-0.01em] ${headingClass}`}
                  >
                    {group.category}
                  </h3>
                  <div
                    role="list"
                    className="divide-y divide-hairline rounded-xl border border-stone-border bg-white/80 px-4"
                  >
                    {group.items.map((entry) => (
                      <p
                        key={entry.index}
                        role="listitem"
                        className="py-3 text-[13.5px] leading-relaxed text-navy"
                      >
                        <span className="font-mono text-xs font-medium tabular-nums text-navy-muted">
                          {String(entry.index).padStart(2, "0")}.
                        </span>{" "}
                        {entry.question}
                      </p>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Secondary Accordion Panel: Add Client Reply & Re-Audit */}
        <div className="mt-6 border-t border-hairline pt-4">
          <button
            type="button"
            aria-expanded={replyOpen}
            onClick={() => setReplyOpen((prev) => !prev)}
            className="flex w-full items-center justify-between gap-3 rounded-xl border border-stone-border bg-ivory/70 px-4 py-3 text-left transition-colors hover:border-sage-border hover:bg-sage/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest"
          >
            <span className="flex items-center gap-2.5 text-[13px] font-semibold text-navy">
              <MessageSquarePlus
                className="h-4 w-4 shrink-0 text-forest"
                aria-hidden="true"
              />
              <span>Add Client Reply &amp; Re-Audit</span>
            </span>
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-navy-muted transition-transform duration-200 ${
                replyOpen ? "rotate-180" : ""
              }`}
              aria-hidden="true"
            />
          </button>

          <div className="accordion-grid" data-open={replyOpen}>
            <div className="accordion-inner">
              <div className="mt-3 rounded-xl border border-stone-border bg-white p-4">
                <p className="text-xs leading-relaxed text-navy-muted">
                  Paste the client&rsquo;s answers below to append them to the
                  original request and watch your Clarity Score update with
                  newly verified quotes.
                </p>

                <textarea
                  rows={3}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  disabled={isLoading}
                  placeholder="Paste the client's reply to your questions here…"
                  aria-label="Client reply text"
                  className="mt-3 w-full resize-y rounded-lg border border-stone-border bg-ivory/50 px-3 py-2.5 text-sm leading-relaxed text-navy placeholder:text-navy-muted/75 focus:border-forest focus:bg-white focus:outline-none focus:ring-2 focus:ring-forest/15 disabled:opacity-60"
                />

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2.5">
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => setReplyText(sampleReply)}
                    className="inline-flex h-7 items-center whitespace-nowrap rounded-full border border-sage-border bg-sage px-3 text-xs font-medium text-sage-text transition-colors hover:bg-[#dcebe1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest disabled:opacity-50"
                  >
                    Insert sample client reply
                  </button>

                  <button
                    type="button"
                    disabled={!replyText.trim() || isLoading}
                    onClick={handleSubmitReply}
                    className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg bg-forest px-4 text-xs font-semibold text-white shadow-[0_1px_2px_rgba(17,24,39,0.08)] transition-colors hover:bg-forest-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Re-Audit with Reply</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="animate-toast-in fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border border-sage-border bg-forest px-4 py-2.5 text-xs font-medium text-white shadow-[0_8px_24px_-4px_rgba(15,23,42,0.25)]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#86EFAC]" aria-hidden="true" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
