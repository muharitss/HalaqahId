import React from "react";
import {
  HERO_ATTENDANCE_SUMMARY,
  HERO_WEEKLY_MEMORIZATION,
  type HeroAttendanceSegment,
} from "./hero-data";

const ATTENDANCE_TONE_CLASS: Record<HeroAttendanceSegment["tone"], string> = {
  primary: "bg-[var(--hero-brand)]",
  soft: "bg-[var(--hero-bar-soft)]",
  muted: "bg-[var(--hero-border)]",
};

const MAX_WEEKLY_PAGES = Math.max(
  ...HERO_WEEKLY_MEMORIZATION.map((bar) => bar.pages)
);

/**
 * Weekly memorization chart and attendance breakdown inside the hero dashboard mockup.
 */
export const HeroDashboardAnalytics: React.FC = () => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
      {/* Weekly memorization bar chart */}
      <div className="sm:col-span-7 rounded-xl border border-[var(--hero-border)] bg-[var(--hero-surface)] p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-[var(--hero-text)]">
            Setoran Pekanan
          </span>
          <span className="text-[11px] font-semibold text-[var(--hero-brand)] tabular-nums">
            42 hal
          </span>
        </div>

        <div className="relative h-20 pt-2 flex items-end justify-between gap-1.5">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-2 bottom-5 flex flex-col justify-between"
          >
            <span className="border-b border-dashed border-[var(--hero-border)] w-full" />
            <span className="border-b border-dashed border-[var(--hero-border)] w-full" />
            <span className="border-b border-[var(--hero-border)] w-full" />
          </div>

          {HERO_WEEKLY_MEMORIZATION.map((bar) => {
            const heightPct = Math.round((bar.pages / MAX_WEEKLY_PAGES) * 100);
            return (
              <div
                key={bar.day}
                className="relative z-10 flex-1 flex flex-col items-center gap-1 h-full justify-end"
              >
                <div className="w-full flex-1 flex items-end justify-center">
                  <div
                    style={{ height: `${heightPct}%` }}
                    className={
                      bar.isHighlight
                        ? "w-full max-w-[16px] rounded-t-md bg-[var(--hero-brand)]"
                        : "w-full max-w-[16px] rounded-t-md bg-[var(--hero-soft-green)] border-t-2 border-[var(--hero-brand)]/45"
                    }
                  />
                </div>
                <span className="text-[9px] font-medium text-[var(--hero-text-muted)]">
                  {bar.day}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Attendance overview */}
      <div className="sm:col-span-5 rounded-xl border border-[var(--hero-border)] bg-[var(--hero-surface)] p-3 flex flex-col justify-between gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-[var(--hero-text)]">
            Kehadiran
          </span>
          <span className="text-xs font-bold text-[var(--hero-text)] tabular-nums">
            96%
          </span>
        </div>

        <div className="h-2 w-full rounded-full overflow-hidden bg-[var(--hero-border)] flex gap-0.5">
          {HERO_ATTENDANCE_SUMMARY.map((segment) => (
            <div
              key={segment.label}
              style={{ width: `${segment.percentage}%` }}
              className={`h-full ${ATTENDANCE_TONE_CLASS[segment.tone]}`}
            />
          ))}
        </div>

        <div className="space-y-1">
          {HERO_ATTENDANCE_SUMMARY.map((segment) => (
            <div
              key={segment.label}
              className="flex items-center justify-between text-[10px]"
            >
              <span className="flex items-center gap-1.5 text-[var(--hero-text-muted)]">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${ATTENDANCE_TONE_CLASS[segment.tone]}`}
                />
                {segment.label}
              </span>
              <span className="font-semibold text-[var(--hero-text)] tabular-nums">
                {segment.percentage}%
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
