import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import type { PpdbHalaqahCapacity } from "../types/ppdb.types";
import { formatSeatLabel } from "../api/ppdb.api";

export function HalaqahRecommendationCard({
  halaqah,
  selected,
  onSelect,
  subtitle,
}: {
  halaqah: PpdbHalaqahCapacity;
  selected?: boolean;
  onSelect?: () => void;
  subtitle?: string;
}) {
  const occupied = halaqah.santri_aktif + halaqah.terreservasi_ppdb;
  const pct =
    halaqah.kapasitas_maks && halaqah.kapasitas_maks > 0
      ? Math.min(100, Math.round((occupied / halaqah.kapasitas_maks) * 100))
      : 0;
  const isFull = halaqah.sisa_kursi !== null && halaqah.sisa_kursi <= 0;
  const genderLabel =
    halaqah.gender_hint === "LAKI_LAKI"
      ? "Putra"
      : halaqah.gender_hint === "PEREMPUAN"
        ? "Putri"
        : "Umum";

  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "w-full text-left rounded-xl border p-3.5 transition-colors space-y-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        selected
          ? "border-[#5ea500] bg-[#e2f6d4]/30 dark:bg-primary/10 dark:border-primary"
          : "border-border bg-card hover:bg-muted/40"
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold text-foreground truncate">
          {halaqah.name_halaqah}
        </span>
        <Badge
          variant="secondary"
          className={cn(
            "shrink-0 text-[11px] font-medium",
            selected && "bg-[#e2f6d4] text-[#336400] dark:bg-primary/20 dark:text-primary"
          )}
        >
          {genderLabel}
        </Badge>
      </div>
      <p className="text-xs text-muted-foreground truncate">
        {subtitle || `${halaqah.muhafiz_name || "Belum ditetapkan"} · ${halaqah.jenis}`}
      </p>
      {halaqah.kapasitas_maks !== null && (
        <div className="space-y-1.5 pt-0.5">
          <Progress value={pct} className="h-1.5" />
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">
              Terisi {occupied} dari {halaqah.kapasitas_maks}
            </span>
            <span
              className={cn(
                "font-semibold",
                isFull ? "text-destructive" : "text-[#336400] dark:text-primary"
              )}
            >
              {formatSeatLabel(halaqah.sisa_kursi, halaqah.kapasitas_maks)}
            </span>
          </div>
        </div>
      )}
    </button>
  );
}
