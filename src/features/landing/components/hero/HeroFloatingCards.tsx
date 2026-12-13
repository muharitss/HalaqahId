import React from "react";
import { CheckCircle2 } from "lucide-react";

/**
 * Layered floating UI cards that frame the hero dashboard mockup on tablet/desktop.
 */
export const HeroFloatingCards: React.FC = () => {
  const ringRadius = 15;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashOffset = ringCircumference * (1 - 0.82);

  return (
    <>
      {/* Top-right floating verification card */}
      <div
        className="hero-float hidden md:flex absolute -top-4 -right-3 xl:-right-5 bg-[var(--hero-surface-float)] backdrop-blur-md border border-[var(--hero-border)] rounded-2xl px-3.5 py-2.5 items-center gap-2.5"
        style={{ boxShadow: "var(--hero-float-shadow)" }}
      >
        <div className="w-8 h-8 rounded-full bg-[var(--hero-soft-green)] flex items-center justify-center shrink-0">
          <CheckCircle2 className="w-4 h-4 text-[var(--hero-brand)]" />
        </div>
        <div className="text-left">
          <div className="text-[11px] font-semibold text-[var(--hero-text)] leading-tight">
            Setoran Terverifikasi
          </div>
          <div className="text-[10px] text-[var(--hero-text-muted)] leading-tight mt-0.5">
            Juz 30 · Mutqin
          </div>
        </div>
      </div>

      {/* Bottom-left floating progress ring card */}
      <div
        className="hero-float-alt hidden md:flex absolute -bottom-5 -left-3 xl:-left-5 bg-[var(--hero-surface-float)] backdrop-blur-md border border-[var(--hero-border)] rounded-2xl px-3.5 py-3 items-center gap-3"
        style={{ boxShadow: "var(--hero-float-shadow)" }}
      >
        <div className="relative w-10 h-10 shrink-0 flex items-center justify-center">
          <svg
            width="40"
            height="40"
            viewBox="0 0 40 40"
            className="-rotate-90"
            aria-hidden="true"
          >
            <circle
              cx="20"
              cy="20"
              r={ringRadius}
              fill="none"
              stroke="var(--hero-soft-green)"
              strokeWidth="4"
            />
            <circle
              cx="20"
              cy="20"
              r={ringRadius}
              fill="none"
              stroke="var(--hero-brand)"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={ringCircumference}
              strokeDashoffset={ringDashOffset}
            />
          </svg>
          <span className="absolute text-[10px] font-bold text-[var(--hero-text)] tabular-nums">
            82%
          </span>
        </div>
        <div className="text-left">
          <div className="text-[11px] font-semibold text-[var(--hero-text)] leading-tight">
            Target Semester
          </div>
          <div className="text-[10px] text-[var(--hero-text-muted)] leading-tight mt-0.5">
            Rata-rata capaian kelas
          </div>
        </div>
      </div>
    </>
  );
};
