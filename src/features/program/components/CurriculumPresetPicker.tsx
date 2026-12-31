import { useState } from "react";
import { CheckCircle2, Layers, Target, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useCurriculumPresets, useProgramMutations } from "../api";
import {
  formatPresetJuzRange,
  isPresetAlreadyApplied,
} from "../utils/preset-helpers";

interface CurriculumPresetPickerProps {
  existingProgramNames: string[];
  onApplied?: (programId: number) => void;
  compact?: boolean;
}

export function CurriculumPresetPicker({
  existingProgramNames,
  onApplied,
  compact = false,
}: CurriculumPresetPickerProps) {
  const { data: presets = [], isLoading, isError, refetch } = useCurriculumPresets();
  const { applyPresetMutation } = useProgramMutations();
  const [includeTarget, setIncludeTarget] = useState(true);
  const [applyingCode, setApplyingCode] = useState<string | null>(null);

  const handleApply = async (code: string) => {
    setApplyingCode(code);
    try {
      const res = await applyPresetMutation.mutateAsync({
        preset_code: code,
        include_target: includeTarget,
      });
      if (res.data?.program?.id_program) {
        onApplied?.(res.data.program.id_program);
      }
    } catch {
      // Toast handled by mutation onError
    } finally {
      setApplyingCode(null);
    }
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="rounded-xl border p-5 space-y-3 bg-card">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-8 w-full" />
          </div>
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-xl border border-dashed p-6 text-center space-y-3 bg-card">
        <p className="text-sm text-destructive font-medium">
          Gagal memuat preset kurikulum.
        </p>
        <Button variant="outline" size="sm" onClick={() => refetch()}>
          Coba Lagi
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground max-w-[65ch]">
          Pilih satu struktur kurikulum awal untuk langsung membuat program, jenjang level, dan target setoran harian dalam sekali klik.
        </p>
        <div className="flex items-center gap-2 shrink-0">
          <Checkbox
            id="preset-include-target"
            checked={includeTarget}
            onCheckedChange={(checked) => setIncludeTarget(checked === true)}
          />
          <Label
            htmlFor="preset-include-target"
            className="text-xs font-normal text-foreground cursor-pointer"
          >
            Sertakan target setoran harian bawaan
          </Label>
        </div>
      </div>

      <div className={`grid grid-cols-1 ${compact ? "lg:grid-cols-3" : "md:grid-cols-3"} gap-4`}>
        {presets.map((preset) => {
          const alreadyApplied = isPresetAlreadyApplied(
            preset.nama_program,
            existingProgramNames
          );
          const isBusy = applyingCode === preset.code && applyPresetMutation.isPending;
          const juzRange = formatPresetJuzRange(preset.levels);

          return (
            <div
              key={preset.code}
              className="flex flex-col justify-between rounded-xl border bg-card p-5 shadow-sm transition-colors hover:border-foreground/20 space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <h3 className="text-sm font-semibold text-foreground leading-snug">
                      {preset.nama_program}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      {preset.cocok_untuk}
                    </p>
                  </div>
                  {alreadyApplied && (
                    <Badge variant="secondary" className="text-[11px] gap-1 shrink-0">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      Sudah Diterapkan
                    </Badge>
                  )}
                </div>

                <p className="text-xs text-muted-foreground leading-relaxed">
                  {preset.deskripsi}
                </p>

                <div className="flex flex-wrap gap-1.5">
                  <Badge variant="outline" className="text-[11px] font-normal gap-1">
                    <Layers className="h-3 w-3" aria-hidden="true" />
                    {preset.levels.length} Level
                  </Badge>
                  <Badge variant="outline" className="text-[11px] font-normal">
                    {juzRange}
                  </Badge>
                </div>

                {!compact && (
                  <ul className="space-y-1 pt-2 border-t text-xs text-muted-foreground">
                    {preset.levels.map((lvl) => (
                      <li key={lvl.urutan} className="flex items-center gap-2">
                        <span className="text-[10px] font-medium text-muted-foreground tabular-nums w-4">
                          {lvl.urutan}.
                        </span>
                        <span className="truncate">{lvl.nama_level}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {includeTarget && preset.default_target && (
                  <div className="rounded-lg bg-muted/50 px-3 py-2 text-xs text-muted-foreground flex items-start gap-2">
                    <Target className="h-3.5 w-3.5 text-foreground shrink-0 mt-0.5" aria-hidden="true" />
                    <span>
                      <strong className="font-medium text-foreground">
                        {preset.default_target.nilai_target}{" "}
                        {preset.default_target.satuan.toLowerCase()}/hari
                      </strong>{" "}
                      ({preset.default_target.arah.toLowerCase()})
                    </span>
                  </div>
                )}
              </div>

              <Button
                type="button"
                size="sm"
                variant={alreadyApplied ? "outline" : "default"}
                className="w-full gap-1.5"
                disabled={alreadyApplied || applyPresetMutation.isPending}
                onClick={() => handleApply(preset.code)}
              >
                {alreadyApplied ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Sudah Diterapkan
                  </>
                ) : isBusy ? (
                  "Menerapkan..."
                ) : (
                  <>
                    Terapkan Preset
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </>
                )}
              </Button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
