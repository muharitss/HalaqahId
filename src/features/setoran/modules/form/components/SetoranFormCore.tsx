import { useEffect, useMemo, useState } from "react";
import type { UseFormReturn } from "react-hook-form";
import { BookOpen, Sparkles, Save, ArrowRight, Loader2 } from "lucide-react";
import { Form } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { RubrikScoring } from "../../../components/RubrikScoring";
import { JuzSelector } from "./JuzSelector";
import { RangeInput } from "./RangeInput";
import { DynamicFields } from "./DynamicFields";
import { KeteranganInput } from "./KeteranganInput";
import { FormFooter } from "./FormFooter";
import { NonQuranMateriFields } from "./NonQuranMateriFields";
import { TaqwimMistakesSection } from "./TaqwimMistakesSection";
import { SetoranAudioField, type PendingAudioClip } from "./SetoranAudioField";
import type {
  JenisKontenSetoran,
  MushafSelection,
  SetoranAudioRecord,
  SetoranKesalahanAyatInput,
} from "../../../types";
import type { RubrikKriteria, RubrikTemplate } from "@/features/rubrik/types";
import type { VoiceFieldHighlightMap } from "../../../types/voice.types";
import { useFeature } from "@/lib/hooks/useFeature";

export interface SetoranFormCoreProps {
  mode: "workspace" | "edit-sheet";
  formId: string;
  form: UseFormReturn<any>;
  jenisKonten: JenisKontenSetoran;
  customFields: Array<{
    id: string;
    type: string;
    label: string;
    required?: boolean;
    options?: string[];
    placeholder?: string;
    defaultValue?: any;
  }>;
  mushafSelection: MushafSelection | null;
  setMushafSelection: (sel: MushafSelection | null) => void;
  activeRubrik?: RubrikTemplate | null;
  rubrikScores: Record<number, number>;
  onRubrikScoresChange: (scores: Record<number, number>) => void;
  taqwim: number;
  onTaqwimChange: (next: number) => void;
  mistakes: SetoranKesalahanAyatInput[];
  onMistakesChange: (next: SetoranKesalahanAyatInput[]) => void;
  setoranId?: number | null;
  existingAudio: SetoranAudioRecord[];
  removedAudioIds: number[];
  onToggleRemoveExistingAudio: (idAudio: number) => void;
  pendingAudioClips: PendingAudioClip[];
  onAddPendingAudioClip: (clip: PendingAudioClip) => void;
  onRemovePendingAudioClip: (id: string) => void;
  audioStorageConfigured?: boolean;
  isOffline?: boolean;
  isSessionValid: boolean;
  sesiName?: string;
  isEditMode?: boolean;
  isSubmitting?: boolean;
  onSubmitForm: (values: any) => void;
  onSubmitAndAdvance?: () => void;
  canAdvance?: boolean;
  nextSantriName?: string | null;
  onOpenMushafRange?: () => void;
  onOpenMushafMistakes?: () => void;
  onOpenTahfidzAi?: () => void;
  userId?: number | null;
  topSlot?: React.ReactNode;
  voiceFieldHighlights?: VoiceFieldHighlightMap;
  voiceFlashActive?: boolean;
}

export function SetoranFormCore({
  mode,
  formId,
  form,
  jenisKonten,
  customFields,
  mushafSelection,
  setMushafSelection,
  activeRubrik,
  rubrikScores,
  onRubrikScoresChange,
  taqwim,
  onTaqwimChange,
  mistakes,
  onMistakesChange,
  setoranId,
  existingAudio,
  removedAudioIds,
  onToggleRemoveExistingAudio,
  pendingAudioClips,
  onAddPendingAudioClip,
  onRemovePendingAudioClip,
  audioStorageConfigured = true,
  isOffline = false,
  isSessionValid,
  sesiName,
  isEditMode = false,
  isSubmitting = false,
  onSubmitForm,
  onSubmitAndAdvance,
  canAdvance = false,
  nextSantriName,
  onOpenMushafRange,
  onOpenMushafMistakes,
  onOpenTahfidzAi,
  userId,
  topSlot,
  voiceFieldHighlights,
  voiceFlashActive = false,
}: SetoranFormCoreProps) {
  const isQuran = jenisKonten === "QURAN";
  const isRubrikEnabled = useFeature("RUBRIK");
  const isAiEnabled = useFeature("AI_VERIFIKASI");
  const rubrikKriteria: RubrikKriteria[] = useMemo(
    () => activeRubrik?.kriteria || [],
    [activeRubrik]
  );
  const hasRubrik = isRubrikEnabled && rubrikKriteria.length > 0;
  const [hasSubmittedOnce, setHasSubmittedOnce] = useState(false);

  useEffect(() => {
    setHasSubmittedOnce(false);
  }, [setoranId, mode]);

  const handleWrappedSubmit = form.handleSubmit(
    (values) => {
      onSubmitForm(values);
    },
    () => {
      setHasSubmittedOnce(true);
    }
  );

  return (
    <Form {...form}>
      <form
        id={formId}
        onSubmit={handleWrappedSubmit}
        className="space-y-4"
        data-invalid-after-submit={hasSubmittedOnce ? "true" : "false"}
      >
        {topSlot}

        {/* Session off-schedule warning */}
        <FormFooter isValid={isSessionValid} sesiName={sesiName} />

        {/* Adaptive Material Fields */}
        {isQuran ? (
          <div className="rounded-xl border border-border bg-card p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-foreground">
                  Materi Hafalan Al-Quran
                </span>
                {mushafSelection ? (
                  <Badge
                    variant="outline"
                    className="text-[10px] px-2 py-0 h-5 bg-primary/10 text-primary border-primary/20 tabular-nums"
                  >
                    Hal. {mushafSelection.startPage}
                    {mushafSelection.startPage !== mushafSelection.endPage
                      ? `–${mushafSelection.endPage}`
                      : ""}{" "}
                    · {mushafSelection.totalBaris} baris
                  </Badge>
                ) : null}
              </div>

              <div className="flex items-center gap-2">
                {onOpenMushafRange ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 text-xs gap-1.5"
                    onClick={onOpenMushafRange}
                    data-tour="setoran-mushaf-toolbar"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    Pilih dari Mushaf
                  </Button>
                ) : null}
                {isAiEnabled && onOpenTahfidzAi ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 text-xs gap-1.5"
                    onClick={onOpenTahfidzAi}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Tahfidz AI
                  </Button>
                ) : null}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <JuzSelector form={form} setMushafSelection={setMushafSelection} />
            </div>

            <RangeInput
              form={form}
              setMushafSelection={setMushafSelection}
              voiceFieldHighlights={voiceFieldHighlights}
              voiceFlashActive={voiceFlashActive}
            />

            {mushafSelection?.isPartialAyah && mushafSelection.startWordText ? (
              <div className="text-[11px] text-muted-foreground border-t border-border pt-2 flex flex-col gap-0.5">
                <span className="font-medium text-primary">Sebagian Ayat (Word range):</span>
                <span className="italic font-serif text-right text-sm" dir="rtl">
                  Dari &quot;{mushafSelection.startWordText}&quot; s.d. &quot;{mushafSelection.endWordText}&quot;
                </span>
              </div>
            ) : null}
          </div>
        ) : (
          <NonQuranMateriFields form={form} jenisKonten={jenisKonten} />
        )}

        {/* Taqwim & Ayat-level Mistakes */}
        <TaqwimMistakesSection
          taqwim={taqwim}
          onTaqwimChange={onTaqwimChange}
          isQuran={isQuran}
          mistakes={mistakes}
          onMistakesChange={onMistakesChange}
          onOpenMushafMistakeMode={isQuran ? onOpenMushafMistakes : undefined}
          voiceHighlightLevel={voiceFieldHighlights?.taqwim}
          voiceFlashActive={voiceFlashActive}
        />

        {/* Rubrik Scoring */}
        {hasRubrik && activeRubrik ? (
          <div
            className={cn(
              "rounded-xl transition-colors duration-500",
              voiceFieldHighlights?.nilai_kriteria === "HIGH" &&
                voiceFlashActive &&
                "border border-primary/40 bg-primary/10 p-1",
              (voiceFieldHighlights?.nilai_kriteria === "MEDIUM" ||
                voiceFieldHighlights?.nilai_kriteria === "AMBIGUOUS") &&
                "border border-amber-500/60 bg-amber-500/5 p-1 space-y-1",
              voiceFieldHighlights?.nilai_kriteria === "LOW" &&
                "border border-destructive bg-destructive/5 p-1",
            )}
          >
            {voiceFieldHighlights?.nilai_kriteria === "MEDIUM" ||
            voiceFieldHighlights?.nilai_kriteria === "AMBIGUOUS" ? (
              <div className="flex justify-end px-2 pt-1">
                <Badge
                  variant="outline"
                  className="text-[10px] px-1.5 py-0 h-4 border-amber-500/60 bg-amber-500/10 text-amber-800 dark:text-amber-300"
                >
                  Perlu cek
                </Badge>
              </div>
            ) : null}
            <RubrikScoring
              rubrikId={activeRubrik.id_rubrik}
              rubrikNama={activeRubrik.nama}
              kriteria={rubrikKriteria}
              values={rubrikScores}
              onChange={(nextScores) => {
                onRubrikScoresChange(nextScores);
                form.setValue("nilai_kriteria", nextScores);
              }}
            />
          </div>
        ) : null}

        {/* Audio Attachment */}
        <SetoranAudioField
          setoranId={setoranId}
          existingAudio={existingAudio}
          removedAudioIds={removedAudioIds}
          onToggleRemoveExisting={onToggleRemoveExistingAudio}
          pendingClips={pendingAudioClips}
          onAddPendingClip={onAddPendingAudioClip}
          onRemovePendingClip={onRemovePendingAudioClip}
          audioStorageConfigured={audioStorageConfigured}
          isOffline={isOffline}
        />

        {/* Dynamic Custom Fields */}
        {customFields.length > 0 ? (
          <DynamicFields form={form} customFields={customFields} />
        ) : null}

        {/* Keterangan */}
        <KeteranganInput
          form={form}
          taqwim={taqwim}
          mistakes={mistakes}
          isQuran={isQuran}
          userId={userId}
          voiceHighlightLevel={voiceFieldHighlights?.keterangan}
          voiceFlashActive={voiceFlashActive}
        />

        {/* Action Footer for workspace mode */}
        {mode === "workspace" ? (
          <div className="sticky bottom-0 z-10 -mx-1 px-1 pt-3 pb-1 bg-background/95 backdrop-blur border-t border-border flex flex-wrap items-center justify-end gap-2">
            <span className="hidden sm:inline text-[11px] text-muted-foreground mr-auto">
              Pintasan: <kbd className="px-1.5 py-0.5 text-[10px] border border-border rounded bg-muted">Ctrl+Enter</kbd> simpan
            </span>
            <Button
              type="submit"
              variant={canAdvance && !isEditMode ? "outline" : "default"}
              size="sm"
              className="h-9 text-xs font-semibold gap-1.5"
              disabled={!isSessionValid || isSubmitting}
            >
              {isSubmitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              {isEditMode ? "Simpan Perubahan" : "Simpan"}
            </Button>
            {onSubmitAndAdvance && !isEditMode ? (
              <Button
                type="button"
                size="sm"
                className="h-9 text-xs font-semibold gap-1.5"
                disabled={!isSessionValid || isSubmitting || !canAdvance}
                onClick={onSubmitAndAdvance}
                title={nextSantriName ? `Lanjut ke ${nextSantriName}` : "Tidak ada santri berikutnya"}
              >
                {isSubmitting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <ArrowRight className="h-3.5 w-3.5" />
                )}
                Simpan &amp; Lanjut
              </Button>
            ) : null}
          </div>
        ) : null}
      </form>
    </Form>
  );
}
