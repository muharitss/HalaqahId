import { useEffect, useState } from "react";
import {
  Sparkles,
  Mic,
  Square,
  RotateCcw,
  Loader2,
  X,
  ArrowLeft,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useTahfidzAi } from "@/features/tahfidz-ai/hooks/useTahfidzAi";
import { buildSetoranNote } from "@/features/tahfidz-ai/utils/wordAligner";
import { formatPassageLabel } from "@/features/tahfidz-ai/types";
import {
  computeGlobalAyahId,
  mapAiManualTagToJenisKesalahan,
} from "../utils/workspaceHelpers";
import type { SetoranKesalahanAyatInput } from "../types";
import type { PendingAudioClip } from "../modules/form/components/SetoranAudioField";
import { cn } from "@/lib/utils";

export interface TahfidzAiApplyPayload {
  startSurahName: string;
  startAyah: number;
  endSurahName: string;
  endAyah: number;
  note: string;
  noteMode: "append" | "replace";
  mistakes: SetoranKesalahanAyatInput[];
  audioClip?: PendingAudioClip;
}

interface TahfidzAiPanelProps {
  selectedSantriId: number | null;
  hasManualRange?: boolean;
  initialSurahId?: number | null;
  initialStartAyah?: number | null;
  initialEndAyah?: number | null;
  audioStorageConfigured?: boolean;
  onApply: (payload: TahfidzAiApplyPayload) => void;
  onClose?: () => void;
  isDrawer?: boolean;
}

export function TahfidzAiPanel({
  selectedSantriId,
  hasManualRange = false,
  initialSurahId,
  initialStartAyah,
  initialEndAyah,
  audioStorageConfigured = true,
  onApply,
  onClose,
  isDrawer = false,
}: TahfidzAiPanelProps) {
  const ai = useTahfidzAi();
  const [attachAudio, setAttachAudio] = useState(true);
  const [noteMode, setNoteMode] = useState<"append" | "replace">("append");

  useEffect(() => {
    if (selectedSantriId) {
      ai.setSelectedSantriId(selectedSantriId);
    }
  }, [selectedSantriId]);

  useEffect(() => {
    if (hasManualRange && initialSurahId && initialStartAyah) {
      ai.setMode("target");
      ai.updateTargetConfig({
        surahNumber: initialSurahId,
        startAyah: initialStartAyah,
        endAyah: initialEndAyah ?? initialStartAyah,
      });
    }
  }, [hasManualRange, initialSurahId, initialStartAyah, initialEndAyah]);

  const handleApplyToForm = () => {
    if (!ai.activePassage) return;
    const passage = ai.activePassage;
    const label = formatPassageLabel(passage);
    const note = ai.evaluation ? buildSetoranNote(ai.evaluation, label) : "";

    const extractedMistakes: SetoranKesalahanAyatInput[] = [];
    const seenMistakes = new Set<string>();
    const taggedWords = ai.evaluation?.words?.filter((w) => Boolean(w.manualTag)) ?? [];

    if (taggedWords.length > 0) {
      for (const word of taggedWords) {
        const surahNum = word.ayahRef.surahNumber;
        const ayahNum = word.ayahRef.numberInSurah;
        const jenis = mapAiManualTagToJenisKesalahan(String(word.manualTag));
        const globalId = computeGlobalAyahId(surahNum, ayahNum);
        const dedupeKey = `${globalId}:${jenis}`;
        if (globalId && !seenMistakes.has(dedupeKey)) {
          seenMistakes.add(dedupeKey);
          extractedMistakes.push({
            id_ayat_global: globalId,
            jenis_kesalahan: jenis,
            surah_name: word.ayahRef.surahName,
            nomor_ayat: ayahNum,
            catatan: "Dari Tahfidz AI",
          });
        }
      }
    } else {
      for (const [key, tag] of Object.entries(ai.manualTags || {})) {
        if (!tag) continue;
        const parts = key.split(":");
        const surahNum = Number(parts[0]) || passage.startSurahNumber;
        const ayahNum = Number(parts[1]) || passage.startAyah;
        const jenis = mapAiManualTagToJenisKesalahan(String(tag));
        const globalId = computeGlobalAyahId(surahNum, ayahNum);
        const dedupeKey = `${globalId}:${jenis}`;
        if (globalId && !seenMistakes.has(dedupeKey)) {
          seenMistakes.add(dedupeKey);
          extractedMistakes.push({
            id_ayat_global: globalId,
            jenis_kesalahan: jenis,
            surah_name: passage.startSurahName,
            nomor_ayat: ayahNum,
            catatan: "Dari Tahfidz AI",
          });
        }
      }
    }

    let audioClip: PendingAudioClip | undefined;
    if (attachAudio && audioStorageConfigured && ai.audio.lastAudioBlob) {
      const blob = ai.audio.lastAudioBlob;
      const ext = blob.type.includes("mp4") ? "m4a" : blob.type.includes("ogg") ? "ogg" : "webm";
      audioClip = {
        id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        blob,
        fileName: `tahfidz-ai-${Date.now()}.${ext}`,
        durationSec: Math.round(ai.audio.audioDurationSec || 0),
        source: "ai",
        previewUrl: URL.createObjectURL(blob),
      };
    }

    onApply({
      startSurahName: passage.startSurahName,
      startAyah: passage.startAyah,
      endSurahName: passage.endSurahName,
      endAyah: passage.endAyah,
      note,
      noteMode,
      mistakes: extractedMistakes,
      audioClip,
    });
  };

  return (
    <div
      className={cn(
        "flex flex-col bg-card overflow-hidden",
        isDrawer
          ? "h-full w-full"
          : "rounded-xl border border-border w-full lg:w-[400px] xl:w-[430px] shrink-0 lg:sticky lg:top-4 h-[calc(100vh-140px)] min-h-[580px]"
      )}
    >
      {/* Header */}
      <div className="px-3.5 py-2.5 border-b border-border flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Sparkles className="h-4 w-4 text-primary shrink-0" />
          <span className="text-xs font-bold text-foreground truncate">Tahfidz AI</span>
          <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4">
            {ai.mode === "target" ? "Mode Target" : "Deteksi Otomatis"}
          </Badge>
        </div>
        {onClose ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-muted-foreground"
            onClick={onClose}
            aria-label="Tutup panel Tahfidz AI"
          >
            <X className="h-4 w-4" />
          </Button>
        ) : null}
      </div>

      {/* Mode toggle */}
      <div className="px-3 py-2 border-b border-border grid grid-cols-2 gap-1 bg-muted/20 shrink-0">
        <Button
          type="button"
          size="sm"
          variant={ai.mode === "detect" ? "default" : "ghost"}
          className="h-7 text-[11px]"
          onClick={() => ai.setMode("detect")}
        >
          Deteksi Ayat
        </Button>
        <Button
          type="button"
          size="sm"
          variant={ai.mode === "target" ? "default" : "ghost"}
          className="h-7 text-[11px]"
          onClick={() => ai.setMode("target")}
        >
          Sesuai Target Form
        </Button>
      </div>

      <ScrollArea className="flex-1 min-h-0">
        <div className="p-3.5 space-y-3">
          {!ai.isDataLoaded ? (
            <div className="py-8 flex flex-col items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
              Memuat korpus Al-Quran...
            </div>
          ) : (
            <>
              {/* Recorder CTA */}
              <div className="rounded-xl border border-border bg-muted/20 p-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-foreground">
                    Rekam Bacaan Santri
                  </span>
                  <span className="text-xs font-mono text-muted-foreground tabular-nums">
                    {Math.floor(ai.audio.elapsedSec / 60)}:
                    {String(ai.audio.elapsedSec % 60).padStart(2, "0")}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {ai.audio.recorderStatus === "recording" ? (
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      className="flex-1 h-9 text-xs font-semibold gap-1.5"
                      onClick={ai.audio.stopRecording}
                    >
                      <Square className="h-3.5 w-3.5 fill-current" />
                      Hentikan Rekaman
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      className="flex-1 h-9 text-xs font-semibold gap-1.5"
                      disabled={ai.isProcessing || ai.isOffline}
                      onClick={() => void ai.audio.startRecording()}
                    >
                      <Mic className="h-3.5 w-3.5" />
                      Mulai Rekam
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-9 w-9 shrink-0"
                    onClick={ai.resetSession}
                    title="Reset sesi AI"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </Button>
                </div>
                {ai.isProcessing ? (
                  <div className="flex items-center gap-2 text-[11px] text-primary">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>{ai.processingStage || "Memproses bacaan..."}</span>
                  </div>
                ) : null}
                {ai.error ? (
                  <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-2 text-[11px] text-destructive">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                    <span>{ai.error.message}</span>
                  </div>
                ) : null}
              </div>

              {/* Transcript preview */}
              {ai.transcript ? (
                <div className="rounded-lg border border-border bg-background p-2.5 space-y-1">
                  <div className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                    Transkripsi Terdeteksi
                  </div>
                  <p className="text-sm text-right leading-relaxed font-serif" dir="rtl">
                    {ai.transcript}
                  </p>
                </div>
              ) : null}

              {/* Active Passage & Score */}
              {ai.activePassage ? (
                <div className="rounded-xl border border-primary/25 bg-primary/5 p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[10px] font-medium text-primary uppercase tracking-wider">
                        Ayat Terdeteksi
                      </div>
                      <div className="text-xs font-bold text-foreground truncate">
                        {formatPassageLabel(ai.activePassage)}
                      </div>
                    </div>
                    {ai.evaluation ? (
                      <Badge className="bg-primary text-primary-foreground text-xs tabular-nums shrink-0">
                        {Math.round(ai.evaluation.accuracyPercent)}%
                      </Badge>
                    ) : null}
                  </div>

                  {/* Alternatives */}
                  {ai.alternatives.length > 1 ? (
                    <div className="flex flex-wrap gap-1 pt-1">
                      {ai.alternatives.slice(0, 3).map((alt) => (
                        <Button
                          key={alt.id}
                          type="button"
                          variant={alt.id === ai.activePassage?.id ? "default" : "outline"}
                          size="sm"
                          className="h-6 text-[10px] px-2"
                          onClick={() => ai.selectCandidate(alt)}
                        >
                          {formatPassageLabel(alt)}
                        </Button>
                      ))}
                    </div>
                  ) : null}

                  {/* Note merge option */}
                  <div className="space-y-2 pt-2 border-t border-primary/15">
                    <div className="flex items-center gap-3 text-[11px]">
                      <span className="text-muted-foreground">Catatan:</span>
                      <label className="inline-flex items-center gap-1 cursor-pointer">
                        <input
                          type="radio"
                          name="ai-note-mode"
                          checked={noteMode === "append"}
                          onChange={() => setNoteMode("append")}
                        />
                        Gabungkan
                      </label>
                      <label className="inline-flex items-center gap-1 cursor-pointer">
                        <input
                          type="radio"
                          name="ai-note-mode"
                          checked={noteMode === "replace"}
                          onChange={() => setNoteMode("replace")}
                        />
                        Ganti
                      </label>
                    </div>

                    {ai.audio.lastAudioBlob ? (
                      <div className="flex items-center gap-2">
                        <Checkbox
                          id="ai-attach-audio"
                          checked={attachAudio && audioStorageConfigured}
                          disabled={!audioStorageConfigured}
                          onCheckedChange={(v) => setAttachAudio(!!v)}
                        />
                        <Label
                          htmlFor="ai-attach-audio"
                          className="text-[11px] font-medium cursor-pointer"
                        >
                          Lampirkan rekaman ini sebagai audio setoran
                        </Label>
                      </div>
                    ) : null}
                  </div>
                </div>
              ) : null}
            </>
          )}
        </div>
      </ScrollArea>

      {/* Footer Apply */}
      <div className="p-3 border-t border-border bg-muted/10 shrink-0">
        <Button
          type="button"
          className="w-full h-9 text-xs font-semibold gap-1.5"
          disabled={!ai.activePassage}
          onClick={handleApplyToForm}
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Terapkan ke Form Setoran
        </Button>
      </div>
    </div>
  );
}
