import React from "react";
import { HeroDashboardAnalytics } from "./HeroDashboardAnalytics";
import { HeroDashboardSidebar } from "./HeroDashboardSidebar";
import { HERO_KPI_METRICS, HERO_MEMORIZATION_PROGRESS } from "./hero-data";

/**
 * Quiet Classroom dashboard preview displayed in the hero right column.
 */
export const HeroDashboardMockup: React.FC = () => {
  return (
    <div
      className="relative mx-auto w-full max-w-[638px] lg:max-w-none"
      role="img"
      aria-label="Ilustrasi antarmuka dashboard manajemen HalaqahId"
    >
      <div
        className="rounded-[16px] bg-[var(--pub-bg)] border border-[var(--pub-border)] overflow-hidden"
        style={{ boxShadow: "var(--pub-card-shadow)" }}
      >
        {/* Window top bar */}
        <div className="h-10 bg-[var(--pub-surface)] border-b border-[var(--pub-border)] px-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2" aria-hidden="true">
            <span className="w-2.5 h-2.5 rounded-full bg-[var(--pub-border)]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[var(--pub-border)]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[var(--pub-border)]" />
          </div>
          <span className="text-[12px] leading-[16px] font-medium text-[var(--pub-slate)] truncate">
            halaqah.id/ringkasan
          </span>
          <span className="bg-[var(--pub-meadow)] text-[var(--pub-moss)] text-[12px] leading-[16px] font-medium px-3 py-1 rounded-full shrink-0">
            Contoh Data
          </span>
        </div>

        {/* Window body split */}
        <div className="flex">
          <HeroDashboardSidebar />

          <div className="flex-1 min-w-0 p-4 bg-[var(--pub-bg)] space-y-3 text-left">
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[14px] leading-[20px] font-semibold text-[var(--pub-ink)]">
                  Ringkasan Halaqah
                </div>
                <div className="text-[12px] leading-[16px] text-[var(--pub-slate)] mt-0.5">
                  Pantauan santri, kehadiran &amp; hafalan
                </div>
              </div>
              <span className="text-[12px] leading-[16px] font-medium text-[var(--pub-slate)] bg-[var(--pub-surface)] border border-[var(--pub-border)] rounded-full px-3 py-1 shrink-0 hidden sm:inline-flex">
                Semester Genap
              </span>
            </div>

            {/* KPI cards */}
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              {HERO_KPI_METRICS.map((metric) => (
                <div
                  key={metric.id}
                  className="rounded-[12px] bg-[var(--pub-surface)] border border-[var(--pub-border)] p-2.5 sm:p-3 space-y-1 min-w-0"
                >
                  <div className="text-[11px] sm:text-[12px] leading-[16px] font-medium text-[var(--pub-slate)] truncate">
                    {metric.label}
                  </div>
                  <div className="text-[18px] sm:text-[20px] leading-[24px] sm:leading-[28px] font-semibold text-[var(--pub-ink)] tabular-nums">
                    {metric.value}
                  </div>
                  <div
                    className={
                      metric.accent
                        ? "text-[11px] sm:text-[12px] leading-[16px] font-medium text-[var(--pub-moss)] truncate"
                        : "text-[11px] sm:text-[12px] leading-[16px] font-medium text-[var(--pub-slate)] truncate"
                    }
                  >
                    {metric.detail}
                  </div>
                </div>
              ))}
            </div>

            {/* Analytics */}
            <HeroDashboardAnalytics />

            {/* Memorization progress list */}
            <div className="rounded-[12px] border border-[var(--pub-border)] bg-[var(--pub-surface)] p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] leading-[16px] font-semibold text-[var(--pub-ink)]">
                  Progres Hafalan Terbaru
                </span>
                <span className="text-[12px] leading-[16px] font-medium text-[var(--pub-moss)]">
                  Lihat semua
                </span>
              </div>

              <div className="space-y-2">
                {HERO_MEMORIZATION_PROGRESS.map((student) => (
                  <div
                    key={student.id}
                    className="rounded-[8px] bg-[var(--pub-bg)] border border-[var(--pub-border)] px-3 py-2 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2 text-[12px] leading-[16px]">
                      <span className="font-semibold text-[var(--pub-ink)] truncate">
                        {student.name}
                      </span>
                      <span className="text-[var(--pub-slate)] truncate hidden sm:inline">
                        {student.surah}
                      </span>
                      <span className="font-semibold text-[var(--pub-moss)] tabular-nums shrink-0">
                        {student.progress}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[var(--pub-meadow)] overflow-hidden">
                      <div
                        style={{ width: `${student.progress}%` }}
                        className="h-full rounded-full bg-[var(--pub-vivid)]"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
