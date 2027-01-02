import React from "react";
import { HERO_SIDEBAR_ITEMS } from "./hero-data";

/**
 * Minimalist application sidebar rendered inside the hero dashboard mockup.
 */
export const HeroDashboardSidebar: React.FC = () => {
  return (
    <aside className="hidden sm:flex w-[136px] shrink-0 flex-col justify-between bg-[var(--pub-surface)] border-r border-[var(--pub-border)] p-3 text-left select-none">
      <div className="space-y-1">
        <div className="px-2 pb-2 text-[12px] leading-[16px] font-semibold text-[var(--pub-ink)]">
          HalaqahId
        </div>

        <nav aria-label="Menu mockup dashboard" className="space-y-1">
          {HERO_SIDEBAR_ITEMS.map((item) => (
            <div
              key={item.id}
              className={
                item.active
                  ? "flex items-center rounded-[8px] px-3 py-2 text-[12px] leading-[16px] font-semibold bg-[var(--pub-meadow)] text-[var(--pub-moss)]"
                  : "flex items-center rounded-[8px] px-3 py-2 text-[12px] leading-[16px] font-medium text-[var(--pub-slate)]"
              }
            >
              <span className="truncate">{item.label}</span>
            </div>
          ))}
        </nav>
      </div>

      <div className="rounded-[8px] bg-[var(--pub-bg)] border border-[var(--pub-border)] p-3 space-y-1">
        <div className="text-[12px] leading-[16px] font-semibold text-[var(--pub-moss)]">
          Sesi Sore
        </div>
        <div className="text-[12px] leading-[16px] text-[var(--pub-slate)]">
          16:00 · 3 Halaqah
        </div>
      </div>
    </aside>
  );
};
