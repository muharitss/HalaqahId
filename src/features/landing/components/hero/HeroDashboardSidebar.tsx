import React from "react";
import {
  BookMarked,
  BookOpen,
  CalendarCheck,
  Clock,
  GraduationCap,
  LayoutDashboard,
  Users,
  type LucideIcon,
} from "lucide-react";
import { HERO_SIDEBAR_ITEMS, type HeroSidebarIconKey } from "./hero-data";

const SIDEBAR_ICON_MAP: Record<HeroSidebarIconKey, LucideIcon> = {
  overview: LayoutDashboard,
  halaqah: Users,
  students: GraduationCap,
  memorization: BookMarked,
  attendance: CalendarCheck,
  schedule: Clock,
};

/**
 * Minimalist application sidebar rendered inside the hero dashboard mockup.
 */
export const HeroDashboardSidebar: React.FC = () => {
  return (
    <aside className="hidden sm:flex w-[142px] shrink-0 flex-col justify-between bg-[#FAFBF9] border-r border-[#E9EDE6] p-3.5 text-left select-none">
      <div className="space-y-4">
        <div className="flex items-center gap-2 px-1">
          <div className="w-6 h-6 rounded-lg bg-[#60A50E] flex items-center justify-center shrink-0">
            <BookOpen className="w-3.5 h-3.5 text-[#FFFFFF]" />
          </div>
          <span className="font-hero-heading font-bold text-xs tracking-tight text-[#202820]">
            Halaqah ID
          </span>
        </div>

        <nav aria-label="Menu mockup dashboard" className="space-y-1">
          {HERO_SIDEBAR_ITEMS.map((item) => {
            const Icon = SIDEBAR_ICON_MAP[item.icon];
            return (
              <div
                key={item.id}
                className={
                  item.active
                    ? "flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold bg-[#EAF2E2] text-[#202820]"
                    : "flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-[#737B70]"
                }
              >
                <Icon
                  className={
                    item.active
                      ? "w-3.5 h-3.5 shrink-0 text-[#60A50E]"
                      : "w-3.5 h-3.5 shrink-0 text-[#737B70]"
                  }
                />
                <span className="truncate">{item.label}</span>
              </div>
            );
          })}
        </nav>
      </div>

      <div className="rounded-xl bg-[#FFFFFF] border border-[#E9EDE6] p-2.5 space-y-1">
        <div className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-[#60A50E] shrink-0" />
          <span className="text-[10px] font-semibold text-[#202820]">
            Sesi Sore
          </span>
        </div>
        <div className="text-[10px] text-[#737B70] leading-snug">
          16:00 WIB · 3 Halaqah
        </div>
      </div>
    </aside>
  );
};
