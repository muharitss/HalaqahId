import { useMemo, useState } from "react";
import { Plus, X } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { cn } from "@/lib/utils";
import {
  appendFeedbackChip,
  getSuggestedFeedbackChips,
  loadCustomFeedbackPresets,
  saveCustomFeedbackPresets,
} from "../../../utils/ustadzWorkflowHelpers";
import type { SetoranKesalahanAyatInput } from "../../../types";
import type { VoiceConfidenceLevel } from "../../../types/voice.types";

interface KeteranganInputProps {
  form: any;
  taqwim?: number;
  mistakes?: SetoranKesalahanAyatInput[];
  isQuran?: boolean;
  userId?: number | null;
  voiceHighlightLevel?: VoiceConfidenceLevel;
  voiceFlashActive?: boolean;
}

export function KeteranganInput({
  form,
  taqwim = 0,
  mistakes = [],
  isQuran = true,
  userId,
  voiceHighlightLevel,
  voiceFlashActive = false,
}: KeteranganInputProps) {
  const [customPresets, setCustomPresets] = useState<string[]>(() =>
    loadCustomFeedbackPresets(userId)
  );
  const [addingPreset, setAddingPreset] = useState(false);
  const [presetDraft, setPresetDraft] = useState("");

  const suggestedChips = useMemo(
    () => getSuggestedFeedbackChips(taqwim, mistakes, isQuran),
    [taqwim, mistakes, isQuran]
  );

  const handleAddPreset = () => {
    const trimmed = presetDraft.trim();
    if (!trimmed) return;
    const next = saveCustomFeedbackPresets([...customPresets, trimmed], userId);
    setCustomPresets(next);
    setPresetDraft("");
    setAddingPreset(false);
  };

  const handleRemovePreset = (text: string) => {
    const next = saveCustomFeedbackPresets(
      customPresets.filter((p) => p !== text),
      userId
    );
    setCustomPresets(next);
  };

  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-3 rounded-xl border border-border bg-card p-4 transition-colors duration-500",
        voiceHighlightLevel === "HIGH" && voiceFlashActive && "bg-primary/10 border-primary/40",
        (voiceHighlightLevel === "MEDIUM" || voiceHighlightLevel === "AMBIGUOUS") && "border-amber-500/60 bg-amber-500/5",
        voiceHighlightLevel === "LOW" && "border-destructive bg-destructive/5",
      )}
    >
      <FormField
        control={form.control}
        name="keterangan"
        render={({ field }) => {
          const currentVal = typeof field.value === "string" ? field.value : "";

          const applyChip = (chipText: string) => {
            const nextVal = appendFeedbackChip(currentVal, chipText);
            field.onChange(nextVal);
          };

          return (
            <FormItem className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <FormLabel className="text-xs font-semibold text-foreground mb-0">
                  Catatan &amp; Feedback Ustadz
                </FormLabel>
                {!addingPreset ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-6 px-2 text-[11px] text-muted-foreground hover:text-foreground gap-1"
                    onClick={() => setAddingPreset(true)}
                  >
                    <Plus className="h-3 w-3" />
                    Preset Saya
                  </Button>
                ) : null}
              </div>

              {/* Contextual quick feedback chips */}
              <div className="flex flex-wrap items-center gap-1.5">
                {suggestedChips.map((chip) => {
                  const isUsed = currentVal
                    .toLowerCase()
                    .includes(chip.text.toLowerCase());
                  return (
                    <button
                      key={chip.text}
                      type="button"
                      onClick={() => applyChip(chip.text)}
                      className={cn(
                        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        isUsed
                          ? "bg-primary/10 border-primary/30 text-primary"
                          : chip.tone === "warning"
                            ? "bg-amber-500/5 border-amber-500/20 text-amber-800 dark:text-amber-300 hover:bg-amber-500/10"
                            : "bg-muted/50 border-border text-foreground hover:bg-muted"
                      )}
                      title={chip.text}
                    >
                      {chip.label}
                    </button>
                  );
                })}

                {customPresets.map((preset) => {
                  const isUsed = currentVal
                    .toLowerCase()
                    .includes(preset.toLowerCase());
                  return (
                    <span
                      key={preset}
                      className={cn(
                        "inline-flex items-center rounded-full border text-[11px] font-medium overflow-hidden",
                        isUsed
                          ? "bg-primary/10 border-primary/30 text-primary"
                          : "bg-background border-border text-foreground"
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => applyChip(preset)}
                        className="px-2.5 py-0.5 hover:bg-muted/60 transition-colors"
                      >
                        {preset}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemovePreset(preset)}
                        className="pr-1.5 pl-0.5 py-0.5 text-muted-foreground hover:text-destructive"
                        aria-label={`Hapus preset ${preset}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  );
                })}
              </div>

              {addingPreset ? (
                <div className="flex items-center gap-1.5">
                  <Input
                    value={presetDraft}
                    onChange={(e) => setPresetDraft(e.target.value)}
                    placeholder="Frasa cepat baru (mis. Perbaiki panjang mad)..."
                    maxLength={80}
                    className="h-8 text-xs"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddPreset();
                      }
                    }}
                  />
                  <Button
                    type="button"
                    size="sm"
                    className="h-8 text-xs shrink-0"
                    onClick={handleAddPreset}
                    disabled={!presetDraft.trim()}
                  >
                    Simpan
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-8 text-xs shrink-0"
                    onClick={() => {
                      setAddingPreset(false);
                      setPresetDraft("");
                    }}
                  >
                    Batal
                  </Button>
                </div>
              ) : null}

              <FormControl>
                <Textarea
                  rows={2}
                  placeholder="Pilih chip saran di atas atau ketik catatan tambahan (opsional)..."
                  className="text-xs resize-none"
                  {...field}
                  value={currentVal}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          );
        }}
      />
    </div>
  );
}
