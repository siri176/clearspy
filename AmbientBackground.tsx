import type { CSSProperties } from "react";

const PARTICLES: Array<{
  left: string;
  top: string;
  size: number;
  dur: string;
  delay: string;
  color: string;
}> = [
  { left: "7%", top: "22%", size: 6, dur: "18s", delay: "0s", color: "rgba(22, 163, 74, 0.28)" },
  { left: "16%", top: "74%", size: 5, dur: "21s", delay: "-4s", color: "rgba(14, 165, 233, 0.28)" },
  { left: "29%", top: "36%", size: 4, dur: "15s", delay: "-7s", color: "rgba(251, 146, 60, 0.26)" },
  { left: "44%", top: "84%", size: 5, dur: "23s", delay: "-2s", color: "rgba(56, 189, 248, 0.24)" },
  { left: "61%", top: "19%", size: 5, dur: "19s", delay: "-9s", color: "rgba(34, 197, 94, 0.24)" },
  { left: "74%", top: "66%", size: 6, dur: "24s", delay: "-5s", color: "rgba(251, 113, 133, 0.22)" },
  { left: "86%", top: "30%", size: 4, dur: "16s", delay: "-11s", color: "rgba(245, 158, 11, 0.26)" },
  { left: "92%", top: "76%", size: 5, dur: "20s", delay: "-3s", color: "rgba(14, 165, 233, 0.24)" },
];

export function AmbientBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#FDFBF7]"
    >
      {/* Pastel mint aurora blob */}
      <div
        className="ambient-blob-1 absolute -left-[12%] -top-[18%] h-[62vw] w-[62vw] max-h-[780px] max-w-[780px] rounded-full opacity-90 blur-3xl"
        style={{
          background:
            "radial-gradient(circle at 42% 42%, rgba(187, 247, 208, 0.62) 0%, rgba(220, 252, 231, 0.42) 45%, rgba(253, 251, 247, 0) 76%)",
        }}
      />

      {/* Soft sky blue aurora blob */}
      <div
        className="ambient-blob-2 absolute -right-[14%] top-[4%] h-[58vw] w-[58vw] max-h-[740px] max-w-[740px] rounded-full opacity-90 blur-3xl"
        style={{
          background:
            "radial-gradient(circle at 58% 45%, rgba(186, 230, 253, 0.6) 0%, rgba(224, 242, 254, 0.4) 44%, rgba(253, 251, 247, 0) 76%)",
        }}
      />

      {/* Soft apricot / peach aurora blob */}
      <div
        className="ambient-blob-3 absolute bottom-[-22%] left-[18%] h-[58vw] w-[58vw] max-h-[720px] max-w-[720px] rounded-full opacity-85 blur-3xl"
        style={{
          background:
            "radial-gradient(circle at 50% 50%, rgba(254, 215, 170, 0.56) 0%, rgba(254, 243, 199, 0.36) 46%, rgba(253, 251, 247, 0) 78%)",
        }}
      />

      {/* Delicate translucent wireframe grid */}
      <div
        className="absolute inset-0 opacity-[0.42]"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(2, 132, 199, 0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(21, 128, 61, 0.045) 1px, transparent 1px)",
          backgroundSize: "72px 72px",
          maskImage:
            "radial-gradient(ellipse 80% 70% at 50% 35%, rgba(0,0,0,0.9), transparent 100%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 80% 70% at 50% 35%, rgba(0,0,0,0.9), transparent 100%)",
        }}
      />

      {/* Subtle sweeping horizontal wireframe scan line */}
      <div
        className="ambient-wireframe-line absolute inset-x-0 top-0 h-px"
        style={{
          background:
            "linear-gradient(90deg, transparent 0%, rgba(22, 163, 74, 0.16) 28%, rgba(56, 189, 248, 0.28) 52%, rgba(245, 158, 11, 0.18) 74%, transparent 100%)",
        }}
      />

      {/* Slow-drifting floating pastel particles */}
      {PARTICLES.map((p, idx) => {
        const style: CSSProperties = {
          left: p.left,
          top: p.top,
          width: `${p.size}px`,
          height: `${p.size}px`,
          backgroundColor: p.color,
          ["--p-dur" as string]: p.dur,
          ["--p-delay" as string]: p.delay,
        };
        return (
          <span
            key={idx}
            className="ambient-particle absolute rounded-full"
            style={style}
          />
        );
      })}
    </div>
  );
}
