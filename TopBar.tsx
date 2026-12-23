import { useEffect, useRef, useState } from "react";
import { ChevronDown, RotateCcw } from "lucide-react";
import { SAMPLE_PRESETS } from "../presets.ts";
import type { SamplePreset } from "../types.ts";

interface TopBarProps {
  onSelectPreset: (preset: SamplePreset) => void;
  onReset: () => void;
  canReset: boolean;
  isLoading: boolean;
}

export function TopBar({
  onSelectPreset,
  onReset,
  canReset,
  isLoading,
}: TopBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;

    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-30 border-b border-[#E2E8F0]/90 bg-[#FDFBF7]/85 backdrop-blur-md">
      <div className="mx-auto flex h-[72px] max-w-6xl items-center justify-between gap-6 px-5 sm:px-6 lg:px-8">
        {/* Left: Custom Optical Lens 'C' Mark + Dual-Tone Wordmark + Badge + Subtitle */}
        <button
          type="button"
          onClick={onReset}
          className="group flex min-w-0 items-center gap-3.5 rounded-xl py-1.5 pr-3 text-left transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCFBFA]"
          title="ClearSpy — Spot the gaps before you build."
        >
          {/* Custom inline vector geometric mark: Interlocking optical 'C' + gap-spotter */}
          <span className="relative flex h-10 w-10 shrink-0 items-center justify-center">
            <svg
              width="38"
              height="38"
              viewBox="0 0 40 40"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              className="transition-transform duration-200 ease-out group-hover:scale-[1.03]"
            >
              <defs>
                <linearGradient
                  id="cs-arc-forest"
                  x1="6"
                  y1="6"
                  x2="30"
                  y2="32"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop offset="0%" stopColor="#15803D" />
                  <stop offset="100%" stopColor="#16A34A" />
                </linearGradient>
                <linearGradient
                  id="cs-arc-sage"
                  x1="12"
                  y1="11"
                  x2="27"
                  y2="29"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop offset="0%" stopColor="#86EFAC" />
                  <stop offset="100%" stopColor="#22C55E" />
                </linearGradient>
                <linearGradient
                  id="cs-stem"
                  x1="26.5"
                  y1="26.5"
                  x2="35"
                  y2="35"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop offset="0%" stopColor="#16A34A" />
                  <stop offset="100%" stopColor="#14532D" />
                </linearGradient>
              </defs>

              {/* Soft optical glass halo behind lens */}
              <circle
                cx="18.5"
                cy="18.5"
                r="14.5"
                fill="#F0FDF4"
                stroke="#DCFCE7"
                strokeWidth="1"
              />

              {/* Outer precision arc forming abstract open 'C' / scanning lens */}
              <path
                d="M27.3 11.4A11.4 11.4 0 1 0 26.8 26.2"
                stroke="url(#cs-arc-forest)"
                strokeWidth="3.2"
                strokeLinecap="round"
              />

              {/* Inner interlocking curved precision arc in fresh sage green */}
              <path
                d="M23.2 24.1A7.1 7.1 0 1 1 24.1 13.7"
                stroke="url(#cs-arc-sage)"
                strokeWidth="2.35"
                strokeLinecap="round"
              />

              {/* Subtle spy-lens stem / scan handle */}
              <path
                d="M28.2 28.2L34.4 34.4"
                stroke="url(#cs-stem)"
                strokeWidth="3.2"
                strokeLinecap="round"
              />

              {/* Precise focal target halo + core dot spotting the open gap */}
              <circle
                cx="28.6"
                cy="18.5"
                r="4.3"
                fill="#86EFAC"
                fillOpacity="0.5"
                className="logo-focal-pulse"
              />
              <circle cx="28.6" cy="18.5" r="2.1" fill="#15803D" />
            </svg>
          </span>

          <span className="flex min-w-0 flex-col">
            <span className="text-[19px] font-bold leading-none tracking-[-0.03em] whitespace-nowrap">
              <span className="text-[#0F172A]">Clear</span>
              <span className="text-[#15803D]">Spy</span>
            </span>
            <span className="mt-1 hidden truncate text-[11px] font-normal leading-none tracking-[0.005em] text-[#64748B] sm:block">
              Spot the gaps before you build
            </span>
          </span>
        </button>

        {/* Right: Actions */}
        <div className="flex shrink-0 items-center gap-2">
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              disabled={isLoading}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((prev) => !prev)}
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-stone-border bg-white px-3 text-[13px] font-medium text-navy shadow-[0_1px_2px_rgba(17,24,39,0.04)] transition-all hover:border-hairline-strong hover:bg-ivory-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest focus-visible:ring-offset-2 focus-visible:ring-offset-ivory disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span className="hidden sm:inline">Try Sample Request</span>
              <span className="sm:hidden">Samples</span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-navy-muted transition-transform duration-150 ${
                  menuOpen ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
            </button>

            {menuOpen && (
              <div
                role="menu"
                aria-label="Sample project requests"
                className="absolute right-0 mt-2 w-80 overflow-hidden rounded-xl border border-stone-border bg-white shadow-[0_8px_28px_-6px_rgba(17,24,39,0.12),0_2px_6px_rgba(17,24,39,0.04)]"
              >
                <div className="border-b border-hairline bg-ivory/70 px-3.5 py-2 text-[11px] font-medium text-navy-muted">
                  Choose a sample client request
                </div>
                <div className="p-1.5">
                  {SAMPLE_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        onSelectPreset(preset);
                      }}
                      className="flex w-full flex-col gap-0.5 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-sage/70 focus-visible:bg-sage/70 focus-visible:outline-none"
                    >
                      <span className="text-[13px] font-semibold tracking-[-0.01em] text-navy">
                        {preset.label}
                      </span>
                      <span className="line-clamp-2 text-xs leading-relaxed text-navy-soft">
                        &ldquo;{preset.text}&rdquo;
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onReset}
            disabled={!canReset && !isLoading}
            className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-transparent px-3 text-[13px] font-medium text-navy-soft transition-colors hover:border-stone-border hover:bg-white hover:text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest focus-visible:ring-offset-2 focus-visible:ring-offset-ivory disabled:cursor-not-allowed disabled:opacity-40"
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Clear / New Review</span>
            <span className="sm:hidden">Clear</span>
          </button>
        </div>
      </div>
    </header>
  );
}
