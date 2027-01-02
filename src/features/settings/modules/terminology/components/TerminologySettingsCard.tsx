import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2, CheckCircle2, Info, Undo2 } from "lucide-react";
import { TerminologyItemCard } from "./TerminologyItemCard";
import { resolveTerminologyPreview } from "../constants/terminology.constants";
import type { TerminologyConfigItem } from "../types";

interface TerminologySettingsCardProps {
  entityConfigs: TerminologyConfigItem[];
  savedLabels: Record<string, string>;
  customLabels: Record<string, string>;
  hasChanges: boolean;
  savingKey: string | null;
  isSavingAll: boolean;
  hideFooter?: boolean;
  handleLabelChange: (code: string, val: string) => void;
  handleResetItem: (code: string) => void;
  handleSaveAll: (e?: React.FormEvent) => void;
  onDiscardChanges: () => void;
}

export function TerminologySettingsCard({
  entityConfigs,
  savedLabels,
  customLabels,
  hasChanges,
  savingKey,
  isSavingAll,
  hideFooter = false,
  handleLabelChange,
  handleResetItem,
  handleSaveAll,
  onDiscardChanges,
}: TerminologySettingsCardProps) {
  const isBusy = isSavingAll || Boolean(savingKey);
  const preview = resolveTerminologyPreview(customLabels);

  return (
    <form onSubmit={handleSaveAll} className="space-y-5">
      {/* ── 2x2 ENTITY CARDS GRID (Artboard 11) ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {entityConfigs.map((item) => {
          const currentVal = customLabels[item.code] ?? "";

          return (
            <TerminologyItemCard
              key={item.code}
              config={item}
              value={currentVal}
              hasSavedCustom={Boolean(savedLabels[item.code])}
              isSaving={savingKey === item.code}
              disabled={isBusy}
              onChange={(val) => handleLabelChange(item.code, val)}
              onReset={() => handleResetItem(item.code)}
            />
          );
        })}
      </div>

      {/* ── PRATINJAU KALIMAT APLIKASI (Artboard 11) ── */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-base">
              Pratinjau Kalimat Aplikasi
            </CardTitle>
            <Badge
              variant="outline"
              className="text-xs border-transparent bg-sidebar-accent text-sidebar-accent-foreground font-semibold"
            >
              Pratinjau Langsung
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-2">
            <p className="text-sm leading-relaxed text-foreground">
              &ldquo;
              <span className="font-semibold underline decoration-primary/40 underline-offset-4">
                {preview.muhafiz}
              </span>{" "}
              Ahmad Fauzi membimbing 18{" "}
              <span className="font-semibold underline decoration-primary/40 underline-offset-4">
                {preview.santri}
              </span>{" "}
              di{" "}
              <span className="font-semibold underline decoration-primary/40 underline-offset-4">
                {preview.halaqah}
              </span>{" "}
              Abu Bakar As-Siddiq &mdash;{" "}
              <span className="font-semibold underline decoration-primary/40 underline-offset-4">
                {preview.sekolah}
              </span>{" "}
              Darul Quran.&rdquo;
            </p>
            <p className="text-xs text-muted-foreground max-w-[65ch]">
              Istilah otomatis diterapkan pada menu navigasi, judul halaman, formulir setoran, notifikasi wali, dan kop rapor PDF.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* ── OPTIONAL INLINE ACTION FOOTER (hidden when sticky UnsavedChangesBar is active) ── */}
      {!hideFooter && (
        <Card className="overflow-hidden shadow-xs border">
          <div className="p-3.5 bg-muted/30 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-muted-foreground text-xs w-full sm:w-auto">
              <Info className="h-4 w-4 text-primary shrink-0" />
              <span>
                {hasChanges
                  ? "Ada perubahan yang belum disimpan."
                  : `${entityConfigs.length} istilah siap disinkronisasi ke sistem.`}
              </span>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!hasChanges || isBusy}
                onClick={onDiscardChanges}
                className="h-8 px-3 text-xs gap-1.5"
              >
                <Undo2 className="h-3.5 w-3.5" />
                <span>Batal Perubahan</span>
              </Button>

              <Button
                type="submit"
                size="sm"
                disabled={!hasChanges || isBusy}
                className="h-8 px-4 text-xs font-semibold gap-1.5 shadow-2xs"
              >
                {isSavingAll ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                )}
                <span>
                  {isSavingAll ? "Menyimpan..." : "Simpan Semua Istilah"}
                </span>
              </Button>
            </div>
          </div>
        </Card>
      )}
    </form>
  );
}
