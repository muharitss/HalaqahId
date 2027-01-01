import { Minus, Plus, Trash2, AlertTriangle, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { JenisKesalahan, SetoranKesalahanAyatInput } from "../../../types";
import type { VoiceConfidenceLevel } from "../../../types/voice.types";

export const KESALAHAN_META: Record<
  JenisKesalahan,
  { label: string; badgeClass: string; dotClass: string }
> = {
  LUPA: {
    label: "Lupa",
    badgeClass: "bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20",
    dotClass: "bg-red-500",
  },
  TAJWID: {
    label: "Tajwid",
    badgeClass: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20",
    dotClass: "bg-amber-500",
  },
  MAKHRAJ: {
    label: "Makhraj",
    badgeClass: "bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/20",
    dotClass: "bg-purple-500",
  },
  HARAKAT: {
    label: "Harakat",
    badgeClass: "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20",
    dotClass: "bg-blue-500",
  },
  WAQAF: {
    label: "Waqaf",
    badgeClass: "bg-teal-500/10 text-teal-700 dark:text-teal-400 border-teal-500/20",
    dotClass: "bg-teal-500",
  },
};

export const JENIS_KESALAHAN_LIST: JenisKesalahan[] = [
  "LUPA",
  "TAJWID",
  "MAKHRAJ",
  "HARAKAT",
  "WAQAF",
];

interface TaqwimMistakesSectionProps {
  taqwim: number;
  onTaqwimChange: (next: number) => void;
  isQuran: boolean;
  mistakes: SetoranKesalahanAyatInput[];
  onMistakesChange: (next: SetoranKesalahanAyatInput[]) => void;
  onOpenMushafMistakeMode?: () => void;
  voiceHighlightLevel?: VoiceConfidenceLevel;
  voiceFlashActive?: boolean;
}

export function TaqwimMistakesSection({
  taqwim,
  onTaqwimChange,
  isQuran,
  mistakes,
  onMistakesChange,
  onOpenMushafMistakeMode,
  voiceHighlightLevel,
  voiceFlashActive = false,
}: TaqwimMistakesSectionProps) {
  const safeTaqwim = Number.isFinite(taqwim) && taqwim >= 0 ? Math.floor(taqwim) : 0;
  const minAllowed = mistakes.length;

  const handleStep = (delta: number) => {
    const next = Math.max(minAllowed, safeTaqwim + delta);
    onTaqwimChange(next);
  };

  const handleUpdateMistake = (
    idx: number,
    patch: Partial<SetoranKesalahanAyatInput>
  ) => {
    const next = mistakes.map((item, i) => (i === idx ? { ...item, ...patch } : item));
    onMistakesChange(next);
  };

  const handleRemoveMistake = (idx: number) => {
    const next = mistakes.filter((_, i) => i !== idx);
    onMistakesChange(next);
  };

  return (
    <div
      className={cn(
        "rounded-xl border border-border bg-card p-4 space-y-3 transition-colors duration-500",
        voiceHighlightLevel === "HIGH" && voiceFlashActive && "bg-primary/10 border-primary/40",
        (voiceHighlightLevel === "MEDIUM" || voiceHighlightLevel === "AMBIGUOUS") && "border-amber-500/60 bg-amber-500/5",
        voiceHighlightLevel === "LOW" && "border-destructive bg-destructive/5",
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-foreground">
              Taqwim (Jumlah Kesalahan)
            </span>
            {safeTaqwim === 0 ? (
              <Badge
                variant="outline"
                className="text-[10px] px-1.5 py-0 h-4 bg-primary/10 text-primary border-primary/20"
              >
                Lancar
              </Badge>
            ) : (
              <Badge
                variant="outline"
                className="text-[10px] px-1.5 py-0 h-4 bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20"
              >
                {safeTaqwim} kesalahan
              </Badge>
            )}
          </div>
          <p className="text-[11px] text-muted-foreground">
            {isQuran
              ? "Tersinkron otomatis dengan penanda kesalahan per ayat di Mushaf."
              : "Catat jumlah koreksi atau kesalahan pada setoran ini."}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center rounded-lg border border-border bg-background">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-r-none"
              onClick={() => handleStep(-1)}
              disabled={safeTaqwim <= minAllowed}
              aria-label="Kurangi jumlah kesalahan"
            >
              <Minus className="h-3.5 w-3.5" />
            </Button>
            <Input
              type="number"
              min={minAllowed}
              value={safeTaqwim}
              onChange={(e) => {
                const parsed = parseInt(e.target.value, 10);
                if (Number.isNaN(parsed)) {
                  onTaqwimChange(minAllowed);
                  return;
                }
                onTaqwimChange(Math.max(minAllowed, parsed));
              }}
              className="h-8 w-14 border-0 border-x border-border rounded-none text-center text-sm font-semibold tabular-nums focus-visible:ring-0"
              aria-label="Jumlah kesalahan"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-l-none"
              onClick={() => handleStep(1)}
              aria-label="Tambah jumlah kesalahan"
            >
              <Plus className="h-3.5 w-3.5" />
            </Button>
          </div>

          {isQuran && onOpenMushafMistakeMode ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 text-xs gap-1.5"
              onClick={onOpenMushafMistakeMode}
            >
              <BookOpen className="h-3.5 w-3.5" />
              Tandai di Mushaf
            </Button>
          ) : null}
        </div>
      </div>

      {isQuran && mistakes.length > 0 && (
        <div className="space-y-2 pt-2 border-t border-border">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
            <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
            Daftar Kesalahan per Ayat ({mistakes.length})
          </div>
          <div className="space-y-1.5">
            {mistakes.map((item, idx) => {
              const meta = KESALAHAN_META[item.jenis_kesalahan] ?? KESALAHAN_META.LUPA;
              const labelAyat =
                item.surah_name && item.nomor_ayat
                  ? `${item.surah_name} : ${item.nomor_ayat}`
                  : `Ayat Global #${item.id_ayat_global}`;
              return (
                <div
                  key={`${item.id_ayat_global}-${idx}`}
                  className="flex flex-col sm:flex-row sm:items-center gap-2 rounded-lg border border-border bg-muted/20 p-2"
                >
                  <div className="flex items-center gap-2 min-w-[140px]">
                    <span className={`h-2 w-2 rounded-full shrink-0 ${meta.dotClass}`} />
                    <span className="text-xs font-medium text-foreground truncate">
                      {labelAyat}
                    </span>
                  </div>
                  <Select
                    value={item.jenis_kesalahan}
                    onValueChange={(v) =>
                      handleUpdateMistake(idx, { jenis_kesalahan: v as JenisKesalahan })
                    }
                  >
                    <SelectTrigger className="h-7 w-[120px] text-[11px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {JENIS_KESALAHAN_LIST.map((j) => (
                        <SelectItem key={j} value={j} className="text-xs">
                          {KESALAHAN_META[j].label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input
                    value={item.catatan ?? ""}
                    onChange={(e) => handleUpdateMistake(idx, { catatan: e.target.value })}
                    placeholder="Catatan singkat (opsional)..."
                    maxLength={300}
                    className="h-7 text-xs flex-1"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-muted-foreground hover:text-destructive shrink-0"
                    onClick={() => handleRemoveMistake(idx)}
                    aria-label="Hapus tanda kesalahan"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
