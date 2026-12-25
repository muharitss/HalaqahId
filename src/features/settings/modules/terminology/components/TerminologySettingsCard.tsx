import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, CheckCircle2, Info, Undo2 } from "lucide-react";
import { TerminologyItemCard } from "./TerminologyItemCard";
import type { TerminologyConfigItem } from "../types";

interface TerminologySettingsCardProps {
  entityConfigs: TerminologyConfigItem[];
  savedLabels: Record<string, string>;
  customLabels: Record<string, string>;
  hasChanges: boolean;
  savingKey: string | null;
  isSavingAll: boolean;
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
  handleLabelChange,
  handleResetItem,
  handleSaveAll,
  onDiscardChanges,
}: TerminologySettingsCardProps) {
  const isBusy = isSavingAll || Boolean(savingKey);

  return (
    <form onSubmit={handleSaveAll}>
      <Card className="overflow-hidden shadow-xs border">
        {/* ── 2-COLUMN GRID ── */}
        <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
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

        {/* ── SINGLE ACTION FOOTER AT THE BOTTOM ── */}
        <div className="p-3.5 bg-muted/30 border-t flex flex-col sm:flex-row items-center justify-between gap-3">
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
    </form>
  );
}
