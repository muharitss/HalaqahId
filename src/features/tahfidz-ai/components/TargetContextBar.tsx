import { Eye, EyeOff, Loader2, RotateCcw, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Santri } from "@/features/santri/types";
import type { SurahOption } from "../hooks/useTahfidzAi";
import type { TargetConfig } from "../types";

export interface TargetContextBarProps {
  santriList: Santri[];
  surahOptions: SurahOption[];
  config: TargetConfig;
  onUpdateConfig: (patch: Partial<TargetConfig>) => void;
  onApplyLastSetoran: (santriId: number, strategy: "same" | "next") => void;
  isLoadingLastSetoran: boolean;
  lastSetoranNote: string | null;
}

export function TargetContextBar({
  santriList,
  surahOptions,
  config,
  onUpdateConfig,
  onApplyLastSetoran,
  isLoadingLastSetoran,
  lastSetoranNote,
}: TargetContextBarProps) {
  const currentSurah = surahOptions.find((s) => s.number === config.surahNumber);
  const maxAyah = currentSurah?.ayahCount ?? 286;

  return (
    <div className="space-y-2 rounded-[10px] border border-border bg-card px-3 py-2.5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {/* Santri */}
          <Select
            value={config.santriId ? String(config.santriId) : "none"}
            onValueChange={(val) =>
              onUpdateConfig({ santriId: val === "none" ? null : Number(val) })
            }
          >
            <SelectTrigger className="h-8 w-[180px] bg-muted/40 text-xs font-medium">
              <SelectValue placeholder="Pilih Santri" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Tanpa santri</SelectItem>
              {santriList.map((s) => (
                <SelectItem key={s.id_santri} value={String(s.id_santri)}>
                  {s.nama_santri}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Surah */}
          <Select
            value={String(config.surahNumber)}
            onValueChange={(val) =>
              onUpdateConfig({
                surahNumber: Number(val),
                startAyah: 1,
                endAyah: Math.min(
                  surahOptions.find((s) => s.number === Number(val))?.ayahCount ?? 5,
                  5
                ),
              })
            }
          >
            <SelectTrigger className="h-8 w-[170px] bg-muted/40 text-xs font-medium">
              <SelectValue placeholder="Pilih Surah" />
            </SelectTrigger>
            <SelectContent>
              {surahOptions.map((s) => (
                <SelectItem key={s.number} value={String(s.number)}>
                  {s.number}. {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Ayat range */}
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-muted-foreground font-medium">Ayat</span>
            <Input
              type="number"
              min={1}
              max={maxAyah}
              value={config.startAyah}
              onChange={(e) => {
                const n = Number(e.target.value);
                if (Number.isInteger(n) && n >= 1) {
                  onUpdateConfig({ startAyah: Math.min(n, maxAyah) });
                }
              }}
              className="h-8 w-16 bg-muted/40 text-center text-xs tabular-nums"
              aria-label="Ayat mulai"
            />
            <span className="text-muted-foreground">–</span>
            <Input
              type="number"
              min={config.startAyah}
              max={maxAyah}
              value={config.endAyah}
              onChange={(e) => {
                const n = Number(e.target.value);
                if (Number.isInteger(n) && n >= 1) {
                  onUpdateConfig({ endAyah: Math.min(Math.max(config.startAyah, n), maxAyah) });
                }
              }}
              className="h-8 w-16 bg-muted/40 text-center text-xs tabular-nums"
              aria-label="Ayat selesai"
            />
          </div>

          {/* Quick fill from last setoran */}
          {config.santriId && (
            <div className="flex items-center gap-1">
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={isLoadingLastSetoran}
                className="h-8 gap-1 bg-[#e2f6d4] px-2.5 text-xs font-semibold text-[#336400] hover:bg-[#d3efbe] dark:bg-primary/20 dark:text-primary"
                onClick={() => onApplyLastSetoran(config.santriId!, "same")}
              >
                {isLoadingLastSetoran ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <RotateCcw className="h-3 w-3" />
                )}
                <span>Isi Setoran Terakhir</span>
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isLoadingLastSetoran}
                className="h-8 gap-1 px-2.5 text-xs font-medium"
                onClick={() => onApplyLastSetoran(config.santriId!, "next")}
                title="Atur target ke ayat berikutnya setelah setoran terakhir"
              >
                <span>Lanjut</span>
                <ArrowRight className="h-3 w-3" />
              </Button>
            </div>
          )}
        </div>

        {/* Hide text toggle */}
        <Button
          type="button"
          size="sm"
          variant={config.hideText ? "default" : "secondary"}
          className="h-8 gap-1.5 text-xs font-medium"
          onClick={() => onUpdateConfig({ hideText: !config.hideText })}
        >
          {config.hideText ? (
            <>
              <Eye className="h-3.5 w-3.5" />
              <span>Tampilkan Teks</span>
            </>
          ) : (
            <>
              <EyeOff className="h-3.5 w-3.5" />
              <span>Sembunyikan Teks</span>
            </>
          )}
        </Button>
      </div>

      {lastSetoranNote && (
        <p className="text-[11px] font-medium text-muted-foreground">
          {lastSetoranNote}
        </p>
      )}
    </div>
  );
}
