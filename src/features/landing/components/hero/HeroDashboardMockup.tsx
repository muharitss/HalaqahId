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
        style={{
          background:
            "radial-gradient(ellipse at 55% 45%, rgba(96, 165, 14, 0.12) 0%, rgba(234, 242, 226, 0.55) 42%, rgba(255, 255, 255, 0) 74%)",
        }}
      />

      {/* Main application window */}
      <div className="relative rounded-[22px] bg-[#FFFFFF] border border-[#E9EDE6] shadow-[0_28px_70px_-20px_rgba(32,40,32,0.14),0_8px_24px_-12px_rgba(96,165,14,0.10)] overflow-hidden">
        {/* Window top bar */}
        <div className="bg-[#FAFBF9]/80 border-b border-[#E9EDE6] px-4 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="w-2 h-2 rounded-full bg-[#DCE3D7]" />
            <span className="w-2 h-2 rounded-full bg-[#DCE3D7]" />
            <span className="w-2 h-2 rounded-full bg-[#DCE3D7]" />
          </div>
          <span className="text-[11px] font-medium text-[#737B70] truncate">
            halaqah.id / ringkasan
          </span>
          <span className="bg-[#EAF2E2] text-[#60A50E] text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0">
            Contoh Data
          </span>
        </div>

        <div className="flex">
          <HeroDashboardSidebar />

          {/* Main dashboard canvas */}
          <div className="flex-1 min-w-0 p-4 sm:p-5 bg-[#FFFFFF] space-y-3.5 text-left">
            {/* Overview header */}
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-hero-heading font-bold text-sm text-[#202820] leading-tight">
                  Ringkasan Halaqah
                </div>
                <div className="text-[11px] text-[#737B70] mt-0.5">
                  Pantauan santri, kehadiran &amp; hafalan
                </div>
              </div>
              <span className="text-[10px] font-medium text-[#737B70] bg-[#FAFBF9] border border-[#E9EDE6] rounded-full px-2.5 py-0.5 shrink-0">
                Semester Genap
              </span>
            </div>

            {/* KPI cards grid */}
            <div className="grid grid-cols-3 gap-2.5">
              {HERO_KPI_METRICS.map((metric) => (
                <div
                  key={metric.id}
                  className="rounded-xl bg-[#FAFBF9] border border-[#E9EDE6] p-2.5 sm:p-3 space-y-1"
                >
                  <div className="text-[10px] font-medium text-[#737B70] truncate">
                    {metric.label}
                  </div>
                  <div className="font-hero-heading font-extrabold text-base sm:text-lg text-[#202820] tabular-nums leading-none">
                    {metric.value}
                  </div>
                  <div
                    className={
                      metric.accent
                        ? "text-[10px] font-medium text-[#60A50E] truncate"
                        : "text-[10px] font-medium text-[#737B70] truncate"
                    }
                  >
                    {metric.detail}
                  </div>
                </div>
              ))}
            </div>

            <HeroDashboardAnalytics />

            {/* Quran memorization progress list */}
            <div className="rounded-xl border border-[#E9EDE6] bg-[#FAFBF9]/60 p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[#202820]">
                  Progres Hafalan Santri
                </span>
                <span className="text-[10px] font-medium text-[#737B70]">
                  Terbaru
                </span>
              </div>

              <div className="space-y-2">
                {HERO_MEMORIZATION_PROGRESS.map((student) => (
                  <div
                    key={student.id}
                    className="rounded-lg bg-[#FFFFFF] border border-[#E9EDE6]/80 px-2.5 py-2 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-6 h-6 rounded-full bg-[#EAF2E2] text-[#202820] text-[10px] font-bold flex items-center justify-center shrink-0">
                          {student.initials}
                        </span>
                        <div className="min-w-0">
                          <div className="text-[11px] font-semibold text-[#202820] truncate leading-tight">
                            {student.name}
                          </div>
                          <div className="text-[9px] text-[#737B70] truncate leading-tight">
                            {student.halaqah}
                          </div>
                        </div>
                      </div>
                      <span className="text-[10px] font-medium text-[#737B70] shrink-0">
                        {student.surah}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Progress
                        value={student.progress}
                        aria-label={`Progres hafalan ${student.name}`}
                        className="h-1.5 bg-[#EAF2E2] [&_[data-slot=progress-indicator]]:bg-[#60A50E]"
                      />
                      <span className="text-[10px] font-bold text-[#60A50E] tabular-nums w-7 text-right shrink-0">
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
