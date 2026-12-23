import { type CSSProperties } from "react";
import {
  AlertCircle,
  ArrowRight,
  Briefcase,
  Calendar,
  Check,
  Croissant,
  Loader2,
  Quote,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { SAMPLE_PRESETS } from "../presets.ts";
import type { SamplePreset } from "../types.ts";

interface InputWorkspaceProps {
  value: string;
  onChange: (value: string) => void;
  onAnalyse: () => void;
  onSelectPreset: (preset: SamplePreset) => void;
  isLoading: boolean;
  error: string | null;
}

const PRESET_STYLES: Record<
  string,
  {
    className: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  "campus-event-app": {
    className:
      "border-[#BAE6FD] bg-[#E0F2FE]/90 text-[#0369A1] hover:bg-[#BAE6FD]/80 hover:border-[#38BDF8]",
    icon: Calendar,
  },
  "bakery-website": {
    className:
      "border-[#FDE68A] bg-[#FEF3C7]/90 text-[#B45309] hover:bg-[#FDE68A]/85 hover:border-[#F59E0B]",
    icon: Croissant,
  },
  "freelance-portfolio": {
    className:
      "border-[#86EFAC] bg-[#DCFCE7]/90 text-[#15803D] hover:bg-[#BBF7D0]/90 hover:border-[#22C55E]",
    icon: Briefcase,
  },
};

export function InputWorkspace({
  value,
  onChange,
  onAnalyse,
  onSelectPreset,
  isLoading,
  error,
}: InputWorkspaceProps) {
  const canSubmit = value.trim().length > 0 && !isLoading;

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && canSubmit) {
      e.preventDefault();
      onAnalyse();
    }
  }

  return (
    <main className="relative mx-auto max-w-3xl overflow-visible px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
      {/* Artistic Oversized Logo Watermark & Floating Pastel Accents Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[560px] w-[560px] -translate-x-1/2 -translate-y-1/2 sm:h-[680px] sm:w-[680px]"
      >
        {/* Subtle rotating dashed orbit rings */}
        <svg
          viewBox="0 0 600 600"
          fill="none"
          className="orbit-ring-slow absolute inset-0 h-full w-full opacity-55"
        >
          <circle
            cx="300"
            cy="300"
            r="268"
            stroke="#0EA5E9"
            strokeOpacity="0.22"
            strokeWidth="1.25"
            strokeDasharray="6 14"
          />
          <circle cx="300" cy="32" r="4" fill="#38BDF8" fillOpacity="0.45" />
          <circle cx="568" cy="300" r="3.5" fill="#16A34A" fillOpacity="0.4" />
        </svg>

        <svg
          viewBox="0 0 600 600"
          fill="none"
          className="orbit-ring-reverse absolute inset-0 h-full w-full opacity-50"
        >
          <circle
            cx="300"
            cy="300"
            r="212"
            stroke="#16A34A"
            strokeOpacity="0.22"
            strokeWidth="1.25"
            strokeDasharray="3 12"
          />
          <circle cx="88" cy="300" r="3.5" fill="#F59E0B" fillOpacity="0.45" />
        </svg>

        {/* Large semi-transparent angled ClearSpy optical-lens 'C' watermark (~7.5% opacity) */}
        <svg
          viewBox="0 0 120 120"
          fill="none"
          className="absolute left-1/2 top-1/2 h-[380px] w-[380px] -translate-x-1/2 -translate-y-1/2 -rotate-12 opacity-[0.075] sm:h-[460px] sm:w-[460px]"
        >
          <defs>
            <linearGradient
              id="wm-arc-forest"
              x1="15"
              y1="15"
              x2="92"
              y2="98"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#15803D" />
              <stop offset="100%" stopColor="#0284C7" />
            </linearGradient>
            <linearGradient
              id="wm-arc-sage"
              x1="34"
              y1="30"
              x2="80"
              y2="88"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#16A34A" />
              <stop offset="100%" stopColor="#38BDF8" />
            </linearGradient>
          </defs>
          <circle cx="56" cy="56" r="44" fill="#DCFCE7" fillOpacity="0.45" />
          <path
            d="M82.4 34.4A34.4 34.4 0 1 0 80.9 79.1"
            stroke="url(#wm-arc-forest)"
            strokeWidth="9.5"
            strokeLinecap="round"
          />
          <path
            d="M70.1 72.8A21.4 21.4 0 1 1 72.8 41.3"
            stroke="url(#wm-arc-sage)"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <path
            d="M85.2 85.2L104.5 104.5"
            stroke="#15803D"
            strokeWidth="9.5"
            strokeLinecap="round"
          />
          <circle cx="86.5" cy="56" r="11" fill="#16A34A" fillOpacity="0.45" />
          <circle cx="86.5" cy="56" r="5.5" fill="#15803D" />
        </svg>

        {/* Floating soft pastel icon accents (visible cleanly on sm+) */}
        <div
          className="hero-float-accent hidden sm:flex absolute left-[2%] top-[18%] h-10 w-10 items-center justify-center rounded-xl border border-[#BAE6FD] bg-[#E0F2FE]/80 text-[#0284C7] shadow-sm backdrop-blur-xs"
          style={
            {
              ["--f-dur" as string]: "6.5s",
              ["--f-delay" as string]: "-0.5s",
              ["--f-rot" as string]: "-8deg",
            } as CSSProperties
          }
        >
          <Search className="h-4 w-4" />
        </div>

        <div
          className="hero-float-accent hidden sm:flex absolute right-[3%] top-[22%] h-10 w-10 items-center justify-center rounded-xl border border-[#86EFAC] bg-[#DCFCE7]/85 text-[#15803D] shadow-sm backdrop-blur-xs"
          style={
            {
              ["--f-dur" as string]: "7.2s",
              ["--f-delay" as string]: "-2.2s",
              ["--f-rot" as string]: "8deg",
            } as CSSProperties
          }
        >
          <Check className="h-4 w-4 stroke-[2.5]" />
        </div>

        <div
          className="hero-float-accent hidden sm:flex absolute left-[4%] bottom-[22%] h-9 w-9 items-center justify-center rounded-xl border border-[#FDE68A] bg-[#FEF3C7]/85 text-[#D97706] shadow-sm backdrop-blur-xs"
          style={
            {
              ["--f-dur" as string]: "5.8s",
              ["--f-delay" as string]: "-1.4s",
              ["--f-rot" as string]: "6deg",
            } as CSSProperties
          }
        >
          <Quote className="h-4 w-4" />
        </div>

        <div
          className="hero-float-accent hidden sm:flex absolute right-[4%] bottom-[20%] h-9 w-9 items-center justify-center rounded-xl border border-[#FECDD3] bg-[#FFE4E6]/85 text-[#E11D48] shadow-sm backdrop-blur-xs"
          style={
            {
              ["--f-dur" as string]: "6.8s",
              ["--f-delay" as string]: "-3.1s",
              ["--f-rot" as string]: "-6deg",
            } as CSSProperties
          }
        >
          <Sparkles className="h-4 w-4" />
        </div>
      </div>

      {/* Centered Hero */}
      <div className="mb-9 text-center">
        <div className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-[#BAE6FD] bg-gradient-to-r from-[#DCFCE7]/90 via-[#E0F2FE]/90 to-[#FEF3C7]/80 px-3.5 py-1 text-xs font-semibold tracking-[-0.01em] text-[#0F172A] shadow-xs">
          <Sparkles className="h-3 w-3 text-[#15803D]" aria-hidden="true" />
          <span>Quote-Backed Brief Audit</span>
        </div>

        <h1 className="mx-auto max-w-2xl text-3xl font-bold leading-[1.12] tracking-[-0.035em] text-[#0F172A] sm:text-[2.85rem] [text-wrap:balance]">
          Turn vague requests into{" "}
          <span className="bg-gradient-to-r from-[#15803D] via-[#0D9488] to-[#0284C7] bg-clip-text text-transparent">
            quote-backed briefs.
          </span>
        </h1>
        <p className="mx-auto mt-3.5 max-w-xl text-[15px] leading-relaxed text-[#475569]">
          Paste any client message to surface confirmed quotes, ambiguous terms,
          and missing scope before you quote or build.
        </p>
      </div>

      {/* Frosted Elevated Input Card with Colorful Top Border Accent Strip */}
      <section
        aria-label="Client request input"
        className="surface-card-elevated relative overflow-hidden rounded-2xl"
      >
        <div
          aria-hidden="true"
          className="h-1 w-full bg-gradient-to-r from-[#16A34A] via-[#38BDF8] to-[#F59E0B]"
        />

        <div className="p-5 sm:p-6">
          <div className="mb-2.5 flex items-center justify-between gap-4">
            <label
              htmlFor="client-request-input"
              className="text-[13px] font-semibold text-[#0F172A]"
            >
              Client or stakeholder message
            </label>
            <span className="rounded-full bg-[#F0F9FF] px-2 py-0.5 text-[11px] font-medium tabular-nums text-[#0284C7]">
              {value.length.toLocaleString()} chars
            </span>
          </div>

          <textarea
            id="client-request-input"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isLoading}
            rows={6}
            placeholder='Paste a message here — e.g. "Need a simple campus event app ASAP where students can register and get updates."'
            className="w-full resize-y rounded-xl border border-[#CBD5E1]/90 bg-white/85 px-4 py-3.5 text-[15px] leading-relaxed text-[#0F172A] placeholder:text-[#64748B]/75 transition-all focus:border-[#16A34A] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#DCFCE7] disabled:cursor-not-allowed disabled:opacity-70"
          />

          {/* Unique Pastel Sample Request Pills (fills textarea only — never auto-runs) */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="mr-0.5 text-xs font-medium text-[#64748B]">
              Try a sample:
            </span>
            {SAMPLE_PRESETS.map((preset) => {
              const style = PRESET_STYLES[preset.id] || {
                className:
                  "border-[#BAE6FD] bg-[#E0F2FE] text-[#0284C7] hover:bg-[#BAE6FD]",
                icon: Sparkles,
              };
              const Icon = style.icon;
              return (
                <button
                  key={preset.id}
                  type="button"
                  disabled={isLoading}
                  onClick={() => onSelectPreset(preset)}
                  className={`inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-xs font-semibold transition-all duration-150 hover:-translate-y-0.5 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] disabled:cursor-not-allowed disabled:opacity-50 ${style.className}`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{preset.label}</span>
                </button>
              );
            })}
          </div>

          {error && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#FECDD3] bg-[#FFF1F2] px-3.5 py-2.5 text-[13px] text-[#E11D48]"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <p className="leading-snug">{error}</p>
            </div>
          )}

          {/* Shimmering Emerald-to-Teal Gradient Primary CTA */}
          <button
            type="button"
            onClick={onAnalyse}
            disabled={!canSubmit}
            className="btn-gradient-primary mt-5 inline-flex h-12 w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl px-6 text-sm font-semibold tracking-[-0.01em] text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Analysing Request…</span>
              </>
            ) : (
              <>
                <span>Analyse Request</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </button>

          {/* Subtle Inline Privacy Note */}
          <p className="mt-3.5 flex items-center justify-center gap-1.5 text-center text-xs text-[#64748B]">
            <ShieldCheck
              className="h-3.5 w-3.5 shrink-0 text-[#16A34A]"
              aria-hidden="true"
            />
            <span>
              Processed in memory only—nothing is saved. Please avoid pasting
              passwords or sensitive personal data.
            </span>
          </p>
        </div>
      </section>

      {/* Colorful 3-Column Summary Cards */}
      <section
        aria-label="How ClearSpy classifies requests"
        className="mt-8 grid grid-cols-1 gap-3.5 sm:grid-cols-3"
      >
        <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4]/85 p-4 backdrop-blur-xs">
          <p className="text-[13px] font-semibold text-[#15803D]">Confirmed</p>
          <p className="mt-1 text-xs leading-relaxed text-[#475569]">
            Backed by an exact verbatim quote from the client&rsquo;s message.
          </p>
        </div>
        <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB]/90 p-4 backdrop-blur-xs">
          <p className="text-[13px] font-semibold text-[#B45309]">Unclear</p>
          <p className="mt-1 text-xs leading-relaxed text-[#475569]">
            Flags subjective words like &ldquo;simple&rdquo; or
            &ldquo;ASAP&rdquo; with scope risk notes.
          </p>
        </div>
        <div className="rounded-xl border border-[#FECDD3] bg-[#FFF1F2]/90 p-4 backdrop-blur-xs">
          <p className="text-[13px] font-semibold text-[#E11D48]">Missing</p>
          <p className="mt-1 text-xs leading-relaxed text-[#475569]">
            Unstated details stay &ldquo;To be confirmed&rdquo; so nothing is
            assumed.
          </p>
        </div>
      </section>
    </main>
  );
}
