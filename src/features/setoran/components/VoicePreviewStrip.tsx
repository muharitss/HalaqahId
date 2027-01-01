import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Mic,
  RotateCcw,
  Sparkles,
  Undo2,
  X,
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type {
  VoiceDirtyGuardState,
  VoiceParseResponseData,
  VoiceState,
  VoiceWarningItem,
} from "../types/voice.types";

export interface VoicePreviewStripProps {
  voiceState: VoiceState;
  result: VoiceParseResponseData | null;
  errorMessage: string | null;
  dirtyGuard: VoiceDirtyGuardState | null;
  onSelectSantri: (idSantri: number) => void;
  onApplyWarningFix: (warning: VoiceWarningItem) => void;
  onUndo: () => void;
  onDiscard: () => void;
  onRetryMic: () => void;
  onOpenQuickText: () => void;
  onOpenMushafMistakes?: () => void;
  onConfirmDiscardAndSwitch: () => void;
  onConfirmSaveDraftAndSwitch: () => void;
  onCancelSwitch: () => void;
}

const FIELD_LABELS: Record<string, string> = {
  id_santri: "Santri",
  id_kategori: "Kategori",
  surat_mulai: "Surah Awal",
  ayat_mulai: "Ayat Awal",
  surat_selesai: "Surah Akhir",
  ayat_selesai: "Ayat Akhir",
  taqwim: "Taqwim",
  nilai_kriteria: "Rubrik",
  keterangan: "Catatan",
};

export function VoicePreviewStrip({
  voiceState,
  result,
  errorMessage,
  dirtyGuard,
  onSelectSantri,
  onApplyWarningFix,
  onUndo,
  onDiscard,
  onRetryMic,
  onOpenQuickText,
  onOpenMushafMistakes,
  onConfirmDiscardAndSwitch,
  onConfirmSaveDraftAndSwitch,
  onCancelSwitch,
}: VoicePreviewStripProps) {
  if (voiceState === "MIC_DENIED") {
    return (
      <Alert className="border-amber-500/40 bg-amber-500/5 py-2.5">
        <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
        <AlertDescription className="text-xs space-y-2">
          <p className="font-medium text-foreground">
            Izin mikrofon belum aktif. Ikuti 2 langkah cepat:
          </p>
          <ol className="list-decimal list-inside text-muted-foreground space-y-0.5">
            <li>Klik ikon gembok/kamera di bilah alamat browser lalu pilih &quot;Izinkan Mikrofon&quot;.</li>
            <li>Muat ulang halaman atau gunakan mode ketik cepat / dikte keyboard OS.</li>
          </ol>
          <div className="flex items-center gap-2 pt-0.5">
            <Button type="button" size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={onOpenQuickText}>
              Ketik Cepat 1 Baris
            </Button>
            <Button type="button" size="sm" variant="ghost" className="h-7 text-xs" onClick={onDiscard}>
              Tutup
            </Button>
          </div>
        </AlertDescription>
      </Alert>
    );
  }

  if (voiceState === "TOO_QUIET" || (voiceState === "OFFLINE_FALLBACK" && !result && errorMessage)) {
    return (
      <Alert className="border-amber-500/40 bg-amber-500/5 py-2">
        <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
        <AlertDescription className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span>{errorMessage}</span>
          <div className="flex items-center gap-1.5">
            {voiceState === "TOO_QUIET" ? (
              <Button type="button" size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={onRetryMic}>
                <Mic className="h-3 w-3" />
                Ulangi
              </Button>
            ) : (
              <Button type="button" size="sm" variant="outline" className="h-7 text-xs" onClick={onOpenQuickText}>
                Ketik Cepat
              </Button>
            )}
            <Button type="button" size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={onDiscard} aria-label="Tutup">
              <X className="h-3.5 w-3.5" />
            </Button>
          </div>
        </AlertDescription>
      </Alert>
    );
  }

  if (!result && !dirtyGuard) return null;

  return (
    <div className="rounded-xl border border-border bg-card p-3 space-y-2.5">
      {/* Dirty Form Switch Guard */}
      {dirtyGuard ? (
        <div className="rounded-lg border border-amber-500/50 bg-amber-500/10 p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <span>
              Ada perubahan belum tersimpan untuk <strong>{dirtyGuard.currentSantriName}</strong>.
              Pindah ke <strong>{dirtyGuard.incomingSantriName}</strong>?
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <Button type="button" size="sm" variant="outline" className="h-7 text-xs bg-background" onClick={onConfirmSaveDraftAndSwitch}>
              Simpan draf &amp; pindah
            </Button>
            <Button type="button" size="sm" variant="default" className="h-7 text-xs" onClick={onConfirmDiscardAndSwitch}>
              Abaikan &amp; pindah
            </Button>
            <Button type="button" size="sm" variant="ghost" className="h-7 text-xs" onClick={onCancelSwitch}>
              Batal
            </Button>
          </div>
        </div>
      ) : null}

      {result ? (
        <>
          {/* Transcript Header */}
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-primary shrink-0" />
                <span className="text-xs font-medium text-foreground">
                  &ldquo;{result.raw_transcript || "—"}&rdquo;
                </span>
                {result.self_corrected && result.correction_summary ? (
                  <Badge
                    variant="outline"
                    className="text-[10px] h-5 bg-primary/10 text-primary border-primary/30"
                  >
                    Dikoreksi otomatis: {result.correction_summary}
                  </Badge>
                ) : null}
                <Badge variant="secondary" className="text-[10px] h-5 tabular-nums font-normal">
                  {result.provider_used === "local-offline-parser"
                    ? "Parser Lokal"
                    : `${(result.latency_ms / 1000).toFixed(1)} dtk`}
                </Badge>
              </div>

              {/* Per-Field Confidence Pills */}
              <div className="flex flex-wrap items-center gap-1">
                {Object.entries(result.confidence)
                  .filter(([k]) => FIELD_LABELS[k])
                  .map(([field, conf]) => (
                    <Badge
                      key={field}
                      variant="outline"
                      className={cn(
                        "text-[10px] h-5 px-1.5 gap-1 font-medium",
                        conf.level === "HIGH" &&
                          "border-primary/30 bg-primary/10 text-primary",
                        (conf.level === "MEDIUM" || conf.level === "AMBIGUOUS") &&
                          "border-amber-500/60 bg-amber-500/10 text-amber-800 dark:text-amber-300",
                        conf.level === "LOW" &&
                          "border-destructive/50 bg-destructive/10 text-destructive",
                      )}
                    >
                      {conf.level === "HIGH" ? (
                        <CheckCircle2 className="h-2.5 w-2.5" />
                      ) : (
                        <AlertTriangle className="h-2.5 w-2.5" />
                      )}
                      <span>{FIELD_LABELS[field]}</span>
                      {conf.level === "MEDIUM" || conf.level === "AMBIGUOUS" ? (
                        <span className="opacity-80">· Perlu cek</span>
                      ) : null}
                    </Badge>
                  ))}
              </div>
            </div>

            {/* Undo & Re-record Controls */}
            <div className="flex items-center gap-1 shrink-0">
              <Button type="button" size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={onUndo}>
                <Undo2 className="h-3 w-3" />
                Undo
              </Button>
              <Button type="button" size="sm" variant="ghost" className="h-7 text-xs gap-1" onClick={onRetryMic}>
                <RotateCcw className="h-3 w-3" />
                Ulang
              </Button>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="h-7 w-7 text-muted-foreground"
                onClick={onDiscard}
                aria-label="Tutup ringkasan suara"
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          {/* 1-Tap Santri Disambiguation Chips */}
          {result.ambiguities.some((a) => a.code === "SANTRI_AMBIGUOUS") &&
          result.candidates.santri.length > 0 ? (
            <div className="rounded-lg border border-amber-500/40 bg-amber-500/5 p-2 space-y-1.5">
              <p className="text-[11px] font-medium text-amber-900 dark:text-amber-200">
                {result.ambiguities.find((a) => a.code === "SANTRI_AMBIGUOUS")?.message}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {result.candidates.santri.map((cand) => (
                  <Button
                    key={cand.id_santri}
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => onSelectSantri(cand.id_santri)}
                    className="h-auto py-1.5 px-2.5 text-left flex flex-col items-start gap-0.5 bg-background hover:border-primary hover:bg-primary/5"
                  >
                    <span className="text-xs font-semibold text-foreground">{cand.nama_santri}</span>
                    <span className="text-[10px] text-muted-foreground font-normal">
                      {[
                        cand.name_halaqah,
                        cand.absensi_status === "HADIR" ? "Hadir" : cand.absensi_status,
                        cand.sudah_setor ? "Sudah setor" : "Belum setor",
                        cand.last_setoran_label ? `Terakhir ${cand.last_setoran_label}` : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </Button>
                ))}
              </div>
            </div>
          ) : null}

          {/* Warnings & 1-Tap Fix Buttons */}
          {result.warnings.length > 0 ? (
            <div className="space-y-1.5">
              {result.warnings.map((w, idx) => (
                <div
                  key={`${w.code}-${idx}`}
                  className={cn(
                    "flex flex-wrap items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-[11px]",
                    w.code === "AYAT_OUT_OF_RANGE" || w.code === "INVALID_RANGE_ORDER"
                      ? "border-destructive/40 bg-destructive/5 text-destructive"
                      : "border-amber-500/40 bg-amber-500/5 text-amber-900 dark:text-amber-200",
                  )}
                >
                  <span className="flex items-center gap-1.5">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    {w.message}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {w.suggested_fix ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-6 text-[11px] bg-background"
                        onClick={() => onApplyWarningFix(w)}
                      >
                        {w.suggested_fix.label}
                      </Button>
                    ) : null}
                    {w.code === "MISTAKE_NO_AYAH" && onOpenMushafMistakes ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-6 text-[11px] bg-background gap-1"
                        onClick={onOpenMushafMistakes}
                      >
                        <BookOpen className="h-3 w-3" />
                        Tandai ayat di Mushaf
                      </Button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
