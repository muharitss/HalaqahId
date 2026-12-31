import { Check, Minus } from "lucide-react";
import { cn } from "@/lib/utils";
import type { WeekDayStripItem } from "../types";

interface SevenDayMutabaahStripProps {
  days: WeekDayStripItem[];
  compact?: boolean;
}

export function SevenDayMutabaahStrip({ days, compact = false }: SevenDayMutabaahStripProps) {
  return (
    <div
      className={cn(
        "grid grid-cols-7",
        compact ? "gap-1" : "gap-1.5"
      )}
      aria-label="Riwayat simakan 7 hari terakhir"
    >
      {days.map((day) => (
        <div
          key={day.date_str}
          className={cn(
            "flex flex-col items-center justify-center rounded-lg border py-1.5 px-1 transition-colors",
            day.checked
              ? "bg-[#e2f6d4] border-[#cceab8] text-[#336400]"
              : "bg-muted/40 border-border text-muted-foreground",
            day.is_today && !day.checked && "border-foreground/30"
          )}
          title={
            day.checked
              ? `${day.label} (${day.date_str}): Sudah disimak`
              : `${day.label} (${day.date_str}): Belum tercatat`
          }
        >
          <span className={cn("text-xs", day.checked ? "font-semibold" : "font-normal")}>
            {day.label}
          </span>
          {day.checked ? (
            <Check className="h-3.5 w-3.5 mt-0.5 text-[#336400]" aria-label="Disimak" />
          ) : (
            <Minus className="h-3.5 w-3.5 mt-0.5 text-muted-foreground/60" aria-label="Belum" />
          )}
        </div>
      ))}
    </div>
  );
}
