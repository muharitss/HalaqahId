import React from "react";
import {
  HERO_ATTENDANCE_SUMMARY,
  HERO_WEEKLY_MEMORIZATION,
  type HeroAttendanceSegment,
} from "./hero-data";

const ATTENDANCE_TONE_CLASS: Record<HeroAttendanceSegment["tone"], string> = {
  primary: "bg-[var(--pub-vivid)]",
  soft: "bg-[var(--pub-bar-soft)]",
  muted: "bg-[var(--pub-border)]",
};

const MAX_WEEKLY_PAGES = Math.max(
  ...HERO_WEEKLY_MEMORIZATION.map((bar) => bar.pages)
);

/**
 * Weekly memorization bar chart and attendance breakdown inside the hero dashboard mockup.
 */
export const HeroDashboardAnalytics: React.FC = () => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
      {/* Weekly memorization bar chart */}
      <div className="sm:col-span-7 rounded-[12px] border border-[var(--pub-border)] bg-[var(--pub-bg)] p-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[12px] leading-[16px] font-semibold text-[var(--pub-ink)]">
            Setoran Pekanan
          </span>
          <span className="text-[12px] leading-[16px] font-semibold text-[var(--pub-moss)] tabular-nums">
            42 hal
          </span>
        </div>

        <div className="h-[100px] pt-2 flex items-end justify-between gap-2">
          {HERO_WEEKLY_MEMORIZATION.map((bar) => {
            const heightPct = Math.round((bar.pages / MAX_WEEKLY_PAGES) * 100);
            return (
              <div
                key={bar.id}
                className="flex-1 flex flex-col items-center gap-1 h-full justify-end"
              >
                <div className="w-full flex-1 flex items-end justify-center">
                  <div
                    style={{ height: `${heightPct}%` }}
                    className={
                      bar.isHighlight
                        ? "w-full max-w-[18px] rounded-t-[4px] bg-[var(--pub-vivid)]"
                        : "w-full max-w-[18px] rounded-t-[4px] bg-[var(--pub-meadow)] border border-[var(--pub-bar-soft)]"
                    }
                  />
                </div>
                <span
                  className={
                    bar.isHighlight
                      ? "text-[11px] leading-[16px] font-semibold text-[var(--pub-ink)]"
                      : "text-[11px] leading-[16px] font-medium text-[var(--pub-slate)]"
                  }
                >
                  {bar.day}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Attendance summary */}
      <div className="sm:col-span-5 rounded-[12px] border border-[var(--pub-border)] bg-[var(--pub-bg)] p-3 flex flex-col justify-between gap-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[12px] leading-[16px] font-semibold text-[var(--pub-ink)]">
            Rekap Hadir
          </span>
          <span className="text-[12px] leading-[16px] font-semibold text-[var(--pub-ink)] tabular-nums">
            96%
          </span>
        </div>

        <div className="h-2 w-full rounded-full overflow-hidden flex gap-1">
          {HERO_ATTENDANCE_SUMMARY.map((segment) => (
            <div
              key={segment.label}
              style={{ width: `${segment.percentage}%` }}
              className={`h-full rounded-full ${ATTENDANCE_TONE_CLASS[segment.tone]}`}
            />
          ))}
        </div>

        <div className="space-y-1">
          {HERO_ATTENDANCE_SUMMARY.map((segment) => (
            <div
              key={segment.label}
              className="flex items-center justify-between text-[12px] leading-[16px]"
            >
              <span className="text-[var(--pub-slate)]">{segment.label}</span>
              <span className="font-semibold text-[var(--pub-ink)] tabular-nums">
                {segment.percentage}%
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
