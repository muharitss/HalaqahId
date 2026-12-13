import React from "react";
import { Progress } from "@/components/ui/progress";
import { HeroDashboardAnalytics } from "./HeroDashboardAnalytics";
import { HeroDashboardSidebar } from "./HeroDashboardSidebar";
import { HeroFloatingCards } from "./HeroFloatingCards";
import { HERO_KPI_METRICS, HERO_MEMORIZATION_PROGRESS } from "./hero-data";

/**
 * Custom HTML/CSS/SVG application dashboard preview displayed in the hero right column.
 */
export const HeroDashboardMockup: React.FC = () => {
  return (
    <div
      className="relative mx-auto w-full max-w-[640px] lg:max-w-none"
      role="img"
      aria-label="Ilustrasi antarmuka dashboard manajemen Halaqah ID"
    >
      {/* Subtle radial lighting backdrop behind dashboard */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-6 sm:-inset-10 rounded-[36px]"
        style={{ background: "var(--hero-mockup-glow)" }}
      />

      {/* Main application window */}
      <div
        className="relative rounded-[22px] bg-[var(--hero-surface)] border border-[var(--hero-border)] overflow-hidden transition-colors duration-300"
        style={{ boxShadow: "var(--hero-window-shadow)" }}
      >
        {/* Window top bar */}
        <div className="bg-[var(--hero-surface-subtle)] border-b border-[var(--hero-border)] px-4 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="w-2 h-2 rounded-full bg-[var(--hero-dot)]" />
            <span className="w-2 h-2 rounded-full bg-[var(--hero-dot)]" />
            <span className="w-2 h-2 rounded-full bg-[var(--hero-dot)]" />
          </div>
          <span className="text-[11px] font-medium text-[var(--hero-text-muted)] truncate">
            halaqah.id / ringkasan
          </span>
          <span className="bg-[var(--hero-soft-green)] text-[var(--hero-brand)] text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0">
            Contoh Data
          </span>
        </div>

        <div className="flex">
          <HeroDashboardSidebar />

          {/* Main dashboard canvas */}
          <div className="flex-1 min-w-0 p-4 sm:p-5 bg-[var(--hero-surface)] space-y-3.5 text-left transition-colors duration-300">
            {/* Overview header */}
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-hero-heading font-bold text-sm text-[var(--hero-text)] leading-tight">
                  Ringkasan Halaqah
                </div>
                <div className="text-[11px] text-[var(--hero-text-muted)] mt-0.5">
                  Pantauan santri, kehadiran &amp; hafalan
                </div>
              </div>
              <span className="text-[10px] font-medium text-[var(--hero-text-muted)] bg-[var(--hero-surface-subtle)] border border-[var(--hero-border)] rounded-full px-2.5 py-0.5 shrink-0">
                Semester Genap
              </span>
            </div>

            {/* KPI cards grid */}
            <div className="grid grid-cols-3 gap-2.5">
              {HERO_KPI_METRICS.map((metric) => (
                <div
                  key={metric.id}
                  className="rounded-xl bg-[var(--hero-surface-subtle)] border border-[var(--hero-border)] p-2.5 sm:p-3 space-y-1"
                >
                  <div className="text-[10px] font-medium text-[var(--hero-text-muted)] truncate">
                    {metric.label}
                  </div>
                  <div className="font-hero-heading font-extrabold text-base sm:text-lg text-[var(--hero-text)] tabular-nums leading-none">
                    {metric.value}
                  </div>
                  <div
                    className={
                      metric.accent
                        ? "text-[10px] font-medium text-[var(--hero-brand)] truncate"
                        : "text-[10px] font-medium text-[var(--hero-text-muted)] truncate"
                    }
                  >
                    {metric.detail}
                  </div>
                </div>
              ))}
            </div>

            <HeroDashboardAnalytics />

            {/* Quran memorization progress list */}
            <div className="rounded-xl border border-[var(--hero-border)] bg-[var(--hero-surface-subtle)] p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[var(--hero-text)]">
                  Progres Hafalan Santri
                </span>
                <span className="text-[10px] font-medium text-[var(--hero-text-muted)]">
                  Terbaru
                </span>
              </div>

              <div className="space-y-2">
                {HERO_MEMORIZATION_PROGRESS.map((student) => (
                  <div
                    key={student.id}
                    className="rounded-lg bg-[var(--hero-surface)] border border-[var(--hero-border)] px-2.5 py-2 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-6 h-6 rounded-full bg-[var(--hero-soft-green)] text-[var(--hero-text)] text-[10px] font-bold flex items-center justify-center shrink-0">
                          {student.initials}
                        </span>
                        <div className="min-w-0">
                          <div className="text-[11px] font-semibold text-[var(--hero-text)] truncate leading-tight">
                            {student.name}
                          </div>
                          <div className="text-[9px] text-[var(--hero-text-muted)] truncate leading-tight">
                            {student.halaqah}
                          </div>
                        </div>
                      </div>
                      <span className="text-[10px] font-medium text-[var(--hero-text-muted)] shrink-0">
                        {student.surah}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Progress
                        value={student.progress}
                        aria-label={`Progres hafalan ${student.name}`}
                        className="h-1.5 bg-[var(--hero-soft-green)] [&_[data-slot=progress-indicator]]:bg-[var(--hero-brand)]"
                      />
                      <span className="text-[10px] font-bold text-[var(--hero-brand)] tabular-nums w-7 text-right shrink-0">
                        {student.progress}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <HeroFloatingCards />
    </div>
  );
};
