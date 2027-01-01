import { useCallback, useEffect, useRef, useState } from "react";
import type { UseFormReturn } from "react-hook-form";
import axios from "axios";
import { toast } from "sonner";
import type { KategoriSetoranResponse } from "@/features/sekolah";
import type { RubrikKriteria } from "@/features/rubrik/types";
import { findJuzBySurahAndAyah } from "../modules/form/utils/findJuz";
import { syncTaqwimWithMistakes } from "../utils/workspaceHelpers";
import { voiceSetoranService } from "../api/services/voiceSetoranService";
import { parseLocalVoiceCommand } from "../utils/localVoiceTextParser";
import { useVoiceRecorder, type RecordedAudioResult } from "./useVoiceRecorder";
import type {
  MushafSelection,
  SetoranFormFields,
  SetoranKesalahanAyatInput,
  WorkspaceSantriItem,
} from "../types";
import type {
  VoiceBatchQueueItem,
  VoiceDirtyGuardState,
  VoiceFieldHighlightMap,
  VoiceFormSnapshot,
  VoiceOperationalMode,
  VoiceParseFields,
  VoiceParseResponseData,
  VoiceState,
  VoiceWarningItem,
} from "../types/voice.types";

const HIGHLIGHT_FLASH_MS = 1_200;

export interface UseVoiceSetoranOptions {
  form: UseFormReturn<SetoranFormFields>;
  santriList: WorkspaceSantriItem[];
  kategoriList: KategoriSetoranResponse[];
  rubrikKriteria: RubrikKriteria[];
  selectedHalaqahId: number | null;
  selectedSesiId?: number;
  selectedKategoriId?: number;
  selectedTanggal?: string;
  selectedSantriId?: number;
  selectedSantriName?: string | null;
  taqwim: number;
  mistakes: SetoranKesalahanAyatInput[];
  rubrikScores: Record<number, number>;
  mushafSelection: MushafSelection | null;
  isOnline: boolean;
  onTaqwimChange: (next: number) => void;
  onMistakesChange: (next: SetoranKesalahanAyatInput[]) => void;
  onRubrikScoresChange: (next: Record<number, number>) => void;
  onMushafSelectionChange: (sel: MushafSelection | null) => void;
  onOpenMushafMistakes?: () => void;
  onSaveDraftBeforeSwitch?: () => void;
}

export function useVoiceSetoran(opts: UseVoiceSetoranOptions) {
  const [voiceState, setVoiceState] = useState<VoiceState>("IDLE");
  const [operationalMode, setOperationalMode] = useState<VoiceOperationalMode>("single");
  const [lastResult, setLastResult] = useState<VoiceParseResponseData | null>(null);
  const [fieldHighlights, setFieldHighlights] = useState<VoiceFieldHighlightMap>({});
  const [flashActive, setFlashActive] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [quickTextOpen, setQuickTextOpen] = useState(false);
  const [dirtyGuard, setDirtyGuard] = useState<VoiceDirtyGuardState | null>(null);
  const [batchQueue, setBatchQueue] = useState<VoiceBatchQueueItem[]>([]);

  const undoSnapshotRef = useRef<VoiceFormSnapshot | null>(null);
  const appliedAtRef = useRef<number>(0);
  const disambiguationTapsRef = useRef<number>(0);
  const appliedFieldsRef = useRef<Record<string, unknown>>({});
  const abortRef = useRef<AbortController | null>(null);
  const flashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const captureSnapshot = useCallback((): VoiceFormSnapshot => {
    const vals = opts.form.getValues();
    return {
      id_santri: vals.id_santri,
      id_sesi: vals.id_sesi,
      id_kategori: vals.id_kategori,
      tanggal_setoran: vals.tanggal_setoran,
      juz: vals.juz,
      surat_mulai: vals.surat_mulai,
      ayat_mulai: vals.ayat_mulai,
      surat_selesai: vals.surat_selesai,
      ayat_selesai: vals.ayat_selesai,
      judul_materi: vals.judul_materi,
      keterangan: vals.keterangan,
      taqwim: opts.taqwim,
      mistakes: [...opts.mistakes],
      rubrikScores: { ...opts.rubrikScores },
      mushafSelection: opts.mushafSelection,
    };
  }, [opts.form, opts.taqwim, opts.mistakes, opts.rubrikScores, opts.mushafSelection]);

  const triggerHighlightFlash = useCallback((result: VoiceParseResponseData) => {
    const nextHighlights: VoiceFieldHighlightMap = {};
    for (const [field, conf] of Object.entries(result.confidence)) {
      nextHighlights[field] = conf.level;
    }
    setFieldHighlights(nextHighlights);
    setFlashActive(true);
    if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    flashTimerRef.current = setTimeout(() => {
      setFlashActive(false);
    }, HIGHLIGHT_FLASH_MS);
  }, []);

  const applyParsedFields = useCallback(
    (result: VoiceParseResponseData, bypassDirtyGuard = false) => {
      const f = result.fields;
      const c = result.confidence;
      const isPartial = result.intent_mode === "PARTIAL_UPDATE";

      // Dirty Form Protection when switching santri with unsaved edits
      if (
        !bypassDirtyGuard &&
        !isPartial &&
        f.id_santri !== null &&
        opts.selectedSantriId !== undefined &&
        f.id_santri !== opts.selectedSantriId &&
        opts.form.formState.isDirty
      ) {
        const incomingName =
          opts.santriList.find((s) => s.id_santri === f.id_santri)?.nama_santri ??
          `Santri #${f.id_santri}`;
        setDirtyGuard({
          currentSantriName: opts.selectedSantriName ?? "santri saat ini",
          incomingSantriName: incomingName,
          incomingResult: result,
        });
        setVoiceState("PREVIEW_AUTOFILLED");
        return;
      }

      if (!undoSnapshotRef.current) {
        undoSnapshotRef.current = captureSnapshot();
      }
      appliedAtRef.current = Date.now();
      disambiguationTapsRef.current = 0;

      const snapshotApplied: Record<string, unknown> = {};
      const shouldSet = (key: string) => c[key]?.level !== "LOW";

      if (f.id_santri !== null && shouldSet("id_santri")) {
        opts.form.setValue("id_santri", f.id_santri, { shouldDirty: true });
        snapshotApplied.id_santri = f.id_santri;
      }
      if (f.id_sesi && shouldSet("id_sesi")) {
        opts.form.setValue("id_sesi", f.id_sesi, { shouldDirty: true });
        snapshotApplied.id_sesi = f.id_sesi;
      }
      if (f.id_kategori && (!isPartial || c.id_kategori)) {
        opts.form.setValue("id_kategori", f.id_kategori, { shouldDirty: true });
        snapshotApplied.id_kategori = f.id_kategori;
      }
      if (f.tanggal_setoran && shouldSet("tanggal_setoran")) {
        opts.form.setValue("tanggal_setoran", f.tanggal_setoran, { shouldDirty: true });
        snapshotApplied.tanggal_setoran = f.tanggal_setoran;
      }
      if (!isPartial) {
        if (f.surat_mulai && shouldSet("surat_mulai")) {
          opts.form.setValue("surat_mulai", f.surat_mulai, { shouldDirty: true });
          snapshotApplied.surat_mulai = f.surat_mulai;
        }
        if (typeof f.ayat_mulai === "number" && shouldSet("ayat_mulai")) {
          opts.form.setValue("ayat_mulai", f.ayat_mulai, { shouldDirty: true });
          snapshotApplied.ayat_mulai = f.ayat_mulai;
        }
        if (f.surat_selesai && shouldSet("surat_selesai")) {
          opts.form.setValue("surat_selesai", f.surat_selesai, { shouldDirty: true });
          snapshotApplied.surat_selesai = f.surat_selesai;
        }
        if (typeof f.ayat_selesai === "number" && shouldSet("ayat_selesai")) {
          opts.form.setValue("ayat_selesai", f.ayat_selesai, { shouldDirty: true });
          snapshotApplied.ayat_selesai = f.ayat_selesai;
        }
        if (typeof f.juz === "number") {
          opts.form.setValue("juz", f.juz, { shouldDirty: true });
          snapshotApplied.juz = f.juz;
        } else if (f.surat_mulai && typeof f.ayat_mulai === "number") {
          const calcJuz = findJuzBySurahAndAyah(f.surat_mulai, f.ayat_mulai);
          opts.form.setValue("juz", calcJuz, { shouldDirty: true });
          snapshotApplied.juz = calcJuz;
        }
        if (f.judul_materi) {
          opts.form.setValue("judul_materi", f.judul_materi, { shouldDirty: true });
          snapshotApplied.judul_materi = f.judul_materi;
        }
        if (
          typeof f.start_page === "number" &&
          typeof f.end_page === "number" &&
          f.start_surat_id &&
          f.end_surat_id &&
          f.surat_mulai &&
          f.surat_selesai &&
          f.ayat_mulai &&
          f.ayat_selesai
        ) {
          opts.onMushafSelectionChange({
            startSurahNumber: f.start_surat_id,
            startSurahName: f.surat_mulai,
            startAyah: f.ayat_mulai,
            startPage: f.start_page,
            startLine: f.start_line ?? 1,
            endSurahNumber: f.end_surat_id,
            endSurahName: f.surat_selesai,
            endAyah: f.ayat_selesai,
            endPage: f.end_page,
            endLine: f.end_line ?? 15,
            totalBaris: f.total_baris ?? Math.max(1, (f.end_page - f.start_page + 1) * 15),
          });
        }
      }

      const incomingMistakes: SetoranKesalahanAyatInput[] = Array.isArray(f.kesalahan_ayat)
        ? f.kesalahan_ayat.map((k) => ({
            id_ayat_global: k.id_ayat_global,
            jenis_kesalahan: k.jenis_kesalahan,
            surah_name: k.surah_name,
            nomor_ayat: k.nomor_ayat,
            catatan: k.catatan ?? null,
          }))
        : [];

      if (incomingMistakes.length > 0 || (!isPartial && Array.isArray(f.kesalahan_ayat))) {
        opts.onMistakesChange(incomingMistakes);
        snapshotApplied.kesalahan_ayat = incomingMistakes.length;
      }
      if (typeof f.taqwim === "number" && shouldSet("taqwim")) {
        const synced = syncTaqwimWithMistakes(
          f.taqwim,
          incomingMistakes.length > 0 ? incomingMistakes.length : opts.mistakes.length,
        );
        opts.onTaqwimChange(synced);
        opts.form.setValue("taqwim", synced, { shouldDirty: true });
        snapshotApplied.taqwim = synced;
      }
      if (f.nilai_kriteria && Object.keys(f.nilai_kriteria).length > 0) {
        const merged: Record<number, number> = { ...opts.rubrikScores };
        for (const [k, v] of Object.entries(f.nilai_kriteria)) {
          const numKey = Number(k);
          if (Number.isInteger(numKey) && Number.isFinite(v)) {
            merged[numKey] = v;
          }
        }
        opts.onRubrikScoresChange(merged);
        opts.form.setValue("nilai_kriteria", merged, { shouldDirty: true });
        snapshotApplied.nilai_kriteria = merged;
      }
      if (f.keterangan) {
        const existingNote = (opts.form.getValues("keterangan") || "").trim();
        const nextNote =
          isPartial && existingNote && !existingNote.toLowerCase().includes(f.keterangan.toLowerCase())
            ? `${existingNote}; ${f.keterangan}`.slice(0, 500)
            : f.keterangan.slice(0, 500);
        opts.form.setValue("keterangan", nextNote, { shouldDirty: true });
        snapshotApplied.keterangan = nextNote;
      }

      appliedFieldsRef.current = snapshotApplied;
      setLastResult(result);
      setErrorMessage(null);
      setDirtyGuard(null);
      setVoiceState("PREVIEW_AUTOFILLED");
      triggerHighlightFlash(result);
    },
    [opts, captureSnapshot, triggerHighlightFlash],
  );

  const handleRecordedAudio = useCallback(
    async (recorded: RecordedAudioResult) => {
      if (recorded.tooShort) {
        setVoiceState("IDLE");
        setErrorMessage(null);
        return;
      }
      if (recorded.tooQuiet) {
        setVoiceState("TOO_QUIET");
        setErrorMessage("Suara terlalu pelan, dekatkan mikrofon & tahan tombol saat bicara.");
        return;
      }
      if (!opts.isOnline || (typeof navigator !== "undefined" && !navigator.onLine)) {
        setVoiceState("OFFLINE_FALLBACK");
        setQuickTextOpen(true);
        setErrorMessage("Sedang offline. Gunakan dikte keyboard atau ketik cepat 1 baris.");
        return;
      }

      if (abortRef.current) abortRef.current.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setVoiceState("PROCESSING");
      setErrorMessage(null);

      try {
        const res = await voiceSetoranService.parseVoiceAudio(
          {
            audioBlob: recorded.blob,
            id_halaqah: opts.selectedHalaqahId,
            id_sesi: opts.selectedSesiId,
            id_kategori: opts.selectedKategoriId,
            tanggal_setoran: opts.selectedTanggal,
            current_santri_id: opts.selectedSantriId,
            mode: operationalMode,
            client_duration_ms: recorded.durationMs,
          },
          controller.signal,
        );
        if (controller.signal.aborted) return;
        if (!res.data) {
          throw new Error("Respons suara kosong");
        }
        applyParsedFields(res.data);
      } catch (err) {
        if (controller.signal.aborted || axios.isCancel(err)) {
          setVoiceState("IDLE");
          return;
        }
        const status = axios.isAxiosError(err) ? err.response?.status : undefined;
        const serverMsg = axios.isAxiosError(err)
          ? (err.response?.data as { message?: string } | undefined)?.message
          : undefined;
        if (status === 400 || status === 403 || status === 413 || status === 429) {
          setVoiceState("IDLE");
          setErrorMessage(serverMsg ?? "Permintaan input suara gagal diproses.");
          toast.error(serverMsg ?? "Permintaan input suara gagal diproses.");
          return;
        }
        // Network error / timeout (> 6s) / 502 / 503 / 504 -> offline quick-text fallback
        setVoiceState("OFFLINE_FALLBACK");
        setQuickTextOpen(true);
        setErrorMessage(
          serverMsg ?? "Koneksi atau layanan suara sedang lambat. Gunakan ketik cepat 1 baris.",
        );
      }
    },
    [opts, operationalMode, applyParsedFields],
  );

  const recorder = useVoiceRecorder({
    onComplete: handleRecordedAudio,
    onPermissionDenied: () => {
      setVoiceState("MIC_DENIED");
      setQuickTextOpen(true);
      setErrorMessage("Izin mikrofon ditolak atau perangkat tidak memiliki mikrofon.");
    },
    onCancelled: () => {
      setVoiceState("IDLE");
    },
  });

  const startVoiceCapture = useCallback(
    async (locked = false) => {
      setErrorMessage(null);
      setVoiceState("REQUESTING_MIC");
      const ok = await recorder.startRecording(locked);
      if (ok) {
        setVoiceState("RECORDING");
      }
    },
    [recorder],
  );

  const stopVoiceCapture = useCallback(() => {
    recorder.stopRecording();
  }, [recorder]);

  const cancelVoice = useCallback(() => {
    if (recorder.isRecording || recorder.isRequestingMic) {
      recorder.cancelRecording();
    }
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setVoiceState("IDLE");
    setErrorMessage(null);
  }, [recorder]);

  const parseQuickText = useCallback(
    (text: string) => {
      const parsed = parseLocalVoiceCommand(text, {
        santriList: opts.santriList,
        kategoriList: opts.kategoriList,
        defaultKategoriId: opts.selectedKategoriId,
        currentSantriId: opts.selectedSantriId,
        rubrikKriteria: opts.rubrikKriteria,
      });
      applyParsedFields(parsed);
      setQuickTextOpen(false);
    },
    [opts.santriList, opts.kategoriList, opts.selectedKategoriId, opts.selectedSantriId, opts.rubrikKriteria, applyParsedFields],
  );

  const selectSantriCandidate = useCallback(
    (idSantri: number) => {
      disambiguationTapsRef.current += 1;
      opts.form.setValue("id_santri", idSantri, { shouldDirty: true });
      setFieldHighlights((prev) => ({ ...prev, id_santri: "HIGH" }));
      setLastResult((prev) =>
        prev
          ? {
              ...prev,
              fields: { ...prev.fields, id_santri: idSantri },
              confidence: { ...prev.confidence, id_santri: { score: 1, level: "HIGH" } },
              ambiguities: prev.ambiguities.filter((a) => a.field !== "id_santri"),
            }
          : prev,
      );
      setDirtyGuard(null);
    },
    [opts.form],
  );

  const selectKategoriCandidate = useCallback(
    (idKategori: number) => {
      disambiguationTapsRef.current += 1;
      opts.form.setValue("id_kategori", idKategori, { shouldDirty: true });
      setFieldHighlights((prev) => ({ ...prev, id_kategori: "HIGH" }));
      setLastResult((prev) =>
        prev
          ? {
              ...prev,
              fields: { ...prev.fields, id_kategori: idKategori },
              confidence: { ...prev.confidence, id_kategori: { score: 1, level: "HIGH" } },
            }
          : prev,
      );
    },
    [opts.form],
  );

  const applyWarningFix = useCallback(
    (warning: VoiceWarningItem) => {
      if (!warning.suggested_fix) return;
      disambiguationTapsRef.current += 1;
      const patch: Partial<VoiceParseFields> = warning.suggested_fix.patch;
      if (patch.surat_mulai) opts.form.setValue("surat_mulai", patch.surat_mulai, { shouldDirty: true });
      if (typeof patch.ayat_mulai === "number") {
        opts.form.setValue("ayat_mulai", patch.ayat_mulai, { shouldDirty: true });
      }
      if (patch.surat_selesai) opts.form.setValue("surat_selesai", patch.surat_selesai, { shouldDirty: true });
      if (typeof patch.ayat_selesai === "number") {
        opts.form.setValue("ayat_selesai", patch.ayat_selesai, { shouldDirty: true });
      }
      setFieldHighlights((prev) => ({
        ...prev,
        ...(patch.surat_mulai ? { surat_mulai: "HIGH" } : {}),
        ...(typeof patch.ayat_mulai === "number" ? { ayat_mulai: "HIGH" } : {}),
        ...(patch.surat_selesai ? { surat_selesai: "HIGH" } : {}),
        ...(typeof patch.ayat_selesai === "number" ? { ayat_selesai: "HIGH" } : {}),
      }));
      setLastResult((prev) =>
        prev
          ? {
              ...prev,
              fields: { ...prev.fields, ...patch },
              warnings: prev.warnings.filter((w) => w.code !== warning.code),
            }
          : prev,
      );
      toast.success(`Diperbaiki: ${warning.suggested_fix.label}`);
    },
    [opts.form],
  );

  const sendTelemetry = useCallback(
    (action: "submitted" | "discarded" | "undone") => {
      if (!lastResult || lastResult.provider_used === "local-offline-parser") return;
      const editedFields: string[] = [];
      if (action === "submitted") {
        const vals = opts.form.getValues();
        for (const [key, appliedVal] of Object.entries(appliedFieldsRef.current)) {
          if (key === "taqwim" && opts.taqwim !== appliedVal) editedFields.push("taqwim");
          else if (key === "kesalahan_ayat" && opts.mistakes.length !== appliedVal) {
            editedFields.push("kesalahan_ayat");
          } else if (key === "id_santri" && vals.id_santri !== appliedVal) {
            editedFields.push("id_santri");
          } else if (key === "surat_mulai" && vals.surat_mulai !== appliedVal) {
            editedFields.push("surat_mulai");
          } else if (key === "ayat_mulai" && vals.ayat_mulai !== appliedVal) {
            editedFields.push("ayat_mulai");
          } else if (key === "ayat_selesai" && vals.ayat_selesai !== appliedVal) {
            editedFields.push("ayat_selesai");
          } else if (key === "keterangan" && vals.keterangan !== appliedVal) {
            editedFields.push("keterangan");
          }
        }
      }
      voiceSetoranService.sendVoiceTelemetry({
        voice_parse_id: lastResult.voice_parse_id,
        action,
        edited_fields: editedFields,
        disambiguation_taps: disambiguationTapsRef.current,
        time_to_confirm_ms: appliedAtRef.current ? Date.now() - appliedAtRef.current : 0,
      });
    },
    [lastResult, opts.form, opts.taqwim, opts.mistakes.length],
  );

  const undoLastApply = useCallback(() => {
    const snap = undoSnapshotRef.current;
    if (snap) {
      opts.form.reset({
        ...opts.form.getValues(),
        ...(snap.id_santri !== undefined ? { id_santri: snap.id_santri } : {}),
        ...(snap.id_sesi !== undefined ? { id_sesi: snap.id_sesi } : {}),
        ...(snap.id_kategori !== undefined ? { id_kategori: snap.id_kategori } : {}),
        ...(snap.tanggal_setoran !== undefined ? { tanggal_setoran: snap.tanggal_setoran } : {}),
        juz: snap.juz ?? 1,
        surat_mulai: snap.surat_mulai ?? "",
        ayat_mulai: snap.ayat_mulai,
        surat_selesai: snap.surat_selesai ?? "",
        ayat_selesai: snap.ayat_selesai,
        judul_materi: snap.judul_materi ?? "",
        keterangan: snap.keterangan ?? "",
        taqwim: snap.taqwim,
        nilai_kriteria: snap.rubrikScores,
      });
      opts.onTaqwimChange(snap.taqwim);
      opts.onMistakesChange(snap.mistakes);
      opts.onRubrikScoresChange(snap.rubrikScores);
      opts.onMushafSelectionChange(snap.mushafSelection);
      undoSnapshotRef.current = null;
    }
    sendTelemetry("undone");
    setLastResult(null);
    setFieldHighlights({});
    setFlashActive(false);
    setDirtyGuard(null);
    setVoiceState("IDLE");
    toast.info("Perubahan dari input suara dibatalkan.");
  }, [opts, sendTelemetry]);

  const discardPreview = useCallback(() => {
    sendTelemetry("discarded");
    undoSnapshotRef.current = null;
    setLastResult(null);
    setFieldHighlights({});
    setFlashActive(false);
    setDirtyGuard(null);
    setVoiceState("IDLE");
  }, [sendTelemetry]);

  const notifySetoranSaved = useCallback(() => {
    if (lastResult) {
      sendTelemetry("submitted");
    }
    undoSnapshotRef.current = null;
    setLastResult(null);
    setFieldHighlights({});
    setFlashActive(false);
    setDirtyGuard(null);
    setVoiceState(operationalMode === "batch" ? "CONFIRMED_SAVED" : "IDLE");
  }, [lastResult, operationalMode, sendTelemetry]);

  const queueCurrentForLater = useCallback(() => {
    if (!lastResult) return;
    const santriId = lastResult.fields.id_santri;
    const santriName = santriId
      ? opts.santriList.find((s) => s.id_santri === santriId)?.nama_santri ?? `Santri #${santriId}`
      : "Perlu pilih santri";
    setBatchQueue((prev) => [
      ...prev,
      {
        id: lastResult.voice_parse_id,
        createdAt: Date.now(),
        result: lastResult,
        santriName,
      },
    ]);
    undoSnapshotRef.current = null;
    setLastResult(null);
    setFieldHighlights({});
    setVoiceState("IDLE");
    toast.info(`Disimpan ke daftar tunda: ${santriName}`);
  }, [lastResult, opts.santriList]);

  const loadQueuedItem = useCallback(
    (id: string) => {
      const target = batchQueue.find((q) => q.id === id);
      if (!target) return;
      setBatchQueue((prev) => prev.filter((q) => q.id !== id));
      applyParsedFields(target.result, true);
    },
    [batchQueue, applyParsedFields],
  );

  const removeQueuedItem = useCallback((id: string) => {
    setBatchQueue((prev) => prev.filter((q) => q.id !== id));
  }, []);

  const confirmDiscardAndSwitch = useCallback(() => {
    if (!dirtyGuard) return;
    applyParsedFields(dirtyGuard.incomingResult, true);
  }, [dirtyGuard, applyParsedFields]);

  const confirmSaveDraftAndSwitch = useCallback(() => {
    if (!dirtyGuard) return;
    opts.onSaveDraftBeforeSwitch?.();
    applyParsedFields(dirtyGuard.incomingResult, true);
  }, [dirtyGuard, opts, applyParsedFields]);

  const cancelSwitch = useCallback(() => {
    setDirtyGuard(null);
  }, []);

  useEffect(() => {
    return () => {
      if (abortRef.current) abortRef.current.abort();
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    };
  }, []);

  return {
    voiceState,
    operationalMode,
    setOperationalMode,
    lastResult,
    fieldHighlights,
    flashActive,
    errorMessage,
    setErrorMessage,
    quickTextOpen,
    setQuickTextOpen,
    dirtyGuard,
    batchQueue,
    recorder,
    startVoiceCapture,
    stopVoiceCapture,
    cancelVoice,
    parseQuickText,
    selectSantriCandidate,
    selectKategoriCandidate,
    applyWarningFix,
    undoLastApply,
    discardPreview,
    notifySetoranSaved,
    queueCurrentForLater,
    loadQueuedItem,
    removeQueuedItem,
    confirmDiscardAndSwitch,
    confirmSaveDraftAndSwitch,
    cancelSwitch,
    openMushafMistakes: opts.onOpenMushafMistakes,
  };
}
