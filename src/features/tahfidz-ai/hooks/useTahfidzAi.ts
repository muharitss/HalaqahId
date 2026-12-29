import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import axiosClient from "@/lib/axiosClient";
import { setoranService } from "@/features/setoran/api/services/setoranService";
import { surahNameToNumber, surahNumberToName } from "@/utils/mushafUtils";
import type {
  Ayah,
  ManualWordTag,
  MatchedPassage,
  MutasyabihatMatch,
  SessionHistoryItem,
  TahfidzAiErrorState,
  TahfidzAiMode,
  TahfidzAiViewStyle,
  TargetConfig,
  TranscriptionEngine,
  WordEvaluationSummary,
} from "../types";
import { formatPassageLabel } from "../types";
import { normalizeArabic } from "../utils/normalize";
import { createPassageIndex, searchPassages, type PassageIndex } from "../utils/passageMatcher";
import { alignRecitationWords, buildSetoranNote } from "../utils/wordAligner";
import {
  PipelineError,
  disambiguatePassages,
  fetchCuratedMutasyabihat,
  transcribeWithFallback,
} from "../utils/aiPipeline";
import { useAudioRecorder } from "./useAudioRecorder";

interface CorpusResponse {
  success?: boolean;
  data?: {
    surahs?: Array<{
      number: number;
      englishName: string;
      ayahs: Array<{
        text: string;
        numberInSurah: number;
        juz?: number;
        page?: number;
      }>;
    }>;
  };
}

export interface SurahOption {
  number: number;
  name: string;
  ayahCount: number;
}

const MAX_HISTORY_ITEMS = 10;

let cachedAyahs: Ayah[] | null = null;
let cachedIndex: PassageIndex | null = null;
let cachedSurahs: SurahOption[] | null = null;

function buildTargetPassage(
  ayahs: Ayah[],
  surahNumber: number,
  startAyah: number,
  endAyah: number
): MatchedPassage | null {
  const safeStart = Math.max(1, startAyah);
  const safeEnd = Math.max(safeStart, endAyah);
  const slice = ayahs.filter(
    (a) =>
      a.surahNumber === surahNumber &&
      a.numberInSurah >= safeStart &&
      a.numberInSurah <= safeEnd
  );
  if (slice.length === 0) return null;
  const first = slice[0];
  const last = slice[slice.length - 1];
  return {
    id: `target:${first.surahNumber}:${first.numberInSurah}-${last.numberInSurah}`,
    startSurahNumber: first.surahNumber,
    startSurahName: first.surahName,
    startAyah: first.numberInSurah,
    endSurahNumber: last.surahNumber,
    endSurahName: last.surahName,
    endAyah: last.numberInSurah,
    juz: first.juz,
    page: first.page,
    ayahs: slice,
    score: 1,
    confidence: 100,
  };
}

export function useTahfidzAi() {
  const [isDataLoaded, setIsDataLoaded] = useState(Boolean(cachedIndex));
  const [corpusAyahs, setCorpusAyahs] = useState<Ayah[]>(cachedAyahs ?? []);
  const [surahOptions, setSurahOptions] = useState<SurahOption[]>(cachedSurahs ?? []);
  const [mode, setMode] = useState<TahfidzAiMode>("detect");
  const [viewStyle, setViewStyle] = useState<TahfidzAiViewStyle>("highlight");
  const [selectedSantriId, setSelectedSantriId] = useState<number | null>(null);
  const [targetConfig, setTargetConfig] = useState<TargetConfig>({
    santriId: null,
    surahNumber: 67,
    startAyah: 1,
    endAyah: 5,
    hideText: false,
  });

  const [transcript, setTranscript] = useState("");
  const [engineUsed, setEngineUsed] = useState<TranscriptionEngine | null>(null);
  const [activePassage, setActivePassage] = useState<MatchedPassage | null>(null);
  const [alternatives, setAlternatives] = useState<MatchedPassage[]>([]);
  const [manualTags, setManualTags] = useState<Record<string, ManualWordTag>>({});
  const [mutasyabihat, setMutasyabihat] = useState<MutasyabihatMatch[]>([]);
  const [isMutasyabihatLoading, setIsMutasyabihatLoading] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStage, setProcessingStage] = useState<string>("");
  const [error, setError] = useState<TahfidzAiErrorState | null>(null);
  const [isDegradedMode, setIsDegradedMode] = useState(false);
  const [isOffline, setIsOffline] = useState(
    typeof navigator !== "undefined" ? !navigator.onLine : false
  );
  const [sessionHistory, setSessionHistory] = useState<SessionHistoryItem[]>([]);
  const [isLoadingLastSetoran, setIsLoadingLastSetoran] = useState(false);
  const [lastSetoranNote, setLastSetoranNote] = useState<string | null>(null);

  const isMountedRef = useRef(true);
  const indexRef = useRef<PassageIndex | null>(cachedIndex);
  const modeRef = useRef(mode);
  const targetConfigRef = useRef(targetConfig);
  const corpusAyahsRef = useRef(corpusAyahs);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);
  useEffect(() => {
    targetConfigRef.current = targetConfig;
  }, [targetConfig]);
  useEffect(() => {
    corpusAyahsRef.current = corpusAyahs;
  }, [corpusAyahs]);

  // Network status listener
  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Load & cache verified Quran corpus
  useEffect(() => {
    isMountedRef.current = true;
    const abortController = new AbortController();

    const loadCorpus = async () => {
      if (cachedAyahs && cachedIndex && cachedSurahs) {
        setCorpusAyahs(cachedAyahs);
        setSurahOptions(cachedSurahs);
        indexRef.current = cachedIndex;
        setIsDataLoaded(true);
        return;
      }

      try {
        const res = await axiosClient.get<CorpusResponse>("/quran/corpus", {
          signal: abortController.signal,
        });
        const surahs = res.data?.data?.surahs ?? [];
        const flat: Ayah[] = [];
        const opts: SurahOption[] = [];
        let globalIdx = 0;

        for (const s of surahs) {
          opts.push({
            number: s.number,
            name: s.englishName || surahNumberToName(s.number),
            ayahCount: s.ayahs.length,
          });
          for (const a of s.ayahs) {
            flat.push({
              globalIndex: globalIdx++,
              text: a.text,
              surahNumber: s.number,
              surahName: s.englishName || surahNumberToName(s.number),
              numberInSurah: a.numberInSurah,
              juz: a.juz,
              page: a.page,
              normalizedText: normalizeArabic(a.text),
            });
          }
        }

        if (flat.length > 0) {
          const builtIndex = createPassageIndex(flat);
          cachedAyahs = flat;
          cachedIndex = builtIndex;
          cachedSurahs = opts;
          if (!isMountedRef.current) return;
          indexRef.current = builtIndex;
          setCorpusAyahs(flat);
          setSurahOptions(opts);
          setIsDataLoaded(true);
        }
      } catch (err) {
        if (abortController.signal.aborted || !isMountedRef.current) return;
        console.error("Gagal memuat korpus Al-Qur'an:", err);
        setError({
          message: "Gagal memuat korpus mushaf Al-Qur'an. Periksa koneksi internet Anda.",
          canRetryAudio: false,
        });
      }
    };

    void loadCorpus();
    return () => {
      isMountedRef.current = false;
      abortController.abort();
    };
  }, []);

  const loadMutasyabihatForPassage = useCallback(async (passage: MatchedPassage | null) => {
    if (!passage || passage.ayahs.length === 0) {
      setMutasyabihat([]);
      return;
    }
    setIsMutasyabihatLoading(true);
    try {
      const results = await fetchCuratedMutasyabihat(passage.ayahs);
      if (isMountedRef.current) {
        setMutasyabihat(results);
      }
    } finally {
      if (isMountedRef.current) {
        setIsMutasyabihatLoading(false);
      }
    }
  }, []);

  const evaluatePassage = useCallback(
    (passage: MatchedPassage, rawText: string, tags: Record<string, ManualWordTag>) => {
      return alignRecitationWords(rawText, passage.ayahs, tags);
    },
    []
  );

  const pushHistory = useCallback(
    (item: Omit<SessionHistoryItem, "id" | "timestamp">) => {
      const entry: SessionHistoryItem = {
        ...item,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: Date.now(),
      };
      setSessionHistory((prev) => [entry, ...prev].slice(0, MAX_HISTORY_ITEMS));
    },
    []
  );

  const runLocalMatching = useCallback(
    async (
      rawText: string,
      engine: TranscriptionEngine,
      opts?: { audioUrl?: string; durationSec?: number; allowRemoteDisambiguation?: boolean }
    ) => {
      const cleaned = rawText.trim();
      setTranscript(cleaned);
      setEngineUsed(engine);
      setError(null);
      setNotFound(false);

      if (!cleaned) {
        setActivePassage(null);
        setAlternatives([]);
        setMutasyabihat([]);
        setNotFound(true);
        return;
      }

      if (modeRef.current === "target") {
        const cfg = targetConfigRef.current;
        const target = buildTargetPassage(
          corpusAyahsRef.current,
          cfg.surahNumber,
          cfg.startAyah,
          cfg.endAyah
        );
        if (!target) {
          setError({
            message: "Rentang ayat target tidak valid.",
            canRetryAudio: false,
          });
          return;
        }
        setManualTags({});
        setActivePassage(target);
        setAlternatives([]);
        const summary = evaluatePassage(target, cleaned, {});
        pushHistory({
          mode: "target",
          passage: target,
          transcript: cleaned,
          accuracyPercent: summary.accuracyPercent,
          audioUrl: opts?.audioUrl,
          durationSec: opts?.durationSec,
        });
        void loadMutasyabihatForPassage(target);
        return;
      }

      // Default Detect Mode: multi-ayah sliding window match
      const idx = indexRef.current;
      if (!idx) {
        setError({
          message: "Korpus Al-Qur'an belum selesai dimuat. Tunggu beberapa detik.",
          canRetryAudio: true,
        });
        return;
      }

      setProcessingStage("Mencocokkan ayat dalam mushaf...");
      const searchRes = searchPassages(idx, cleaned, { maxWindowAyahs: 10, maxResults: 5 });
      if (!searchRes.primary) {
        setActivePassage(null);
        setAlternatives([]);
        setMutasyabihat([]);
        setNotFound(true);
        return;
      }

      let allCandidates = [searchRes.primary, ...searchRes.alternatives];
      if (
        searchRes.needsDisambiguation &&
        opts?.allowRemoteDisambiguation &&
        !isOffline &&
        !isDegradedMode
      ) {
        setProcessingStage("Memilih kandidat ayat terbaik...");
        const bestIdx = await disambiguatePassages(cleaned, allCandidates);
        if (!isMountedRef.current) return;
        if (bestIdx > 0 && bestIdx < allCandidates.length) {
          const best = allCandidates[bestIdx];
          allCandidates = [best, ...allCandidates.filter((_, i) => i !== bestIdx)];
        }
      }

      const primary = allCandidates[0];
      const others = allCandidates.slice(1, 5);
      setManualTags({});
      setActivePassage(primary);
      setAlternatives(others);

      const summary = evaluatePassage(primary, cleaned, {});
      pushHistory({
        mode: "detect",
        passage: primary,
        transcript: cleaned,
        accuracyPercent: summary.accuracyPercent,
        audioUrl: opts?.audioUrl,
        durationSec: opts?.durationSec,
      });
      void loadMutasyabihatForPassage(primary);
    },
    [evaluatePassage, isDegradedMode, isOffline, loadMutasyabihatForPassage, pushHistory]
  );

  const processAudioBlob = useCallback(
    async (blob: Blob, durationSec: number) => {
      if (!isMountedRef.current) return;
      if (!navigator.onLine) {
        setError({
          message:
            "Sedang offline. Rekaman tetap tersimpan; tekan Coba Proses Ulang saat terhubung atau cari via teks Arab.",
          canRetryAudio: true,
        });
        return;
      }

      setError(null);
      setNotFound(false);
      setIsProcessing(true);
      setProcessingStage("Mentranskripsi bacaan...");

      try {
        const result = await transcribeWithFallback(blob);
        if (!isMountedRef.current) return;
        await runLocalMatching(result.text, result.engine, {
          durationSec,
          allowRemoteDisambiguation: true,
        });
      } catch (err) {
        if (!isMountedRef.current) return;
        if (err instanceof PipelineError) {
          if (err.isDegradedMode) {
            setIsDegradedMode(true);
          }
          setError({
            message: err.message,
            status: err.status,
            canRetryAudio: err.canRetryAudio,
            isDegradedMode: err.isDegradedMode,
          });
        } else {
          setError({
            message:
              err instanceof Error
                ? err.message
                : "Gagal memverifikasi audio AI. Rekaman tetap tersimpan.",
            canRetryAudio: true,
          });
        }
      } finally {
        if (isMountedRef.current) {
          setIsProcessing(false);
          setProcessingStage("");
        }
      }
    },
    [runLocalMatching]
  );

  const handleRecorderError = useCallback((message: string) => {
    setError({ message, canRetryAudio: false });
  }, []);

  const audio = useAudioRecorder({
    onRecordingComplete: (blob, durationSec) => {
      void processAudioBlob(blob, durationSec);
    },
    onError: handleRecorderError,
  });

  const retryLastAudio = useCallback(() => {
    if (!audio.lastAudioBlob) return;
    void processAudioBlob(audio.lastAudioBlob, audio.audioDurationSec);
  }, [audio.audioDurationSec, audio.lastAudioBlob, processAudioBlob]);

  const rematchFromTranscript = useCallback(
    async (editedText: string) => {
      setIsProcessing(true);
      setProcessingStage("Mencocokkan ulang teks...");
      try {
        await runLocalMatching(editedText, "manual", {
          allowRemoteDisambiguation: false,
        });
      } finally {
        if (isMountedRef.current) {
          setIsProcessing(false);
          setProcessingStage("");
        }
      }
    },
    [runLocalMatching]
  );

  const selectCandidate = useCallback(
    (candidate: MatchedPassage) => {
      setAlternatives((prev) => {
        const list = activePassage ? [activePassage, ...prev] : prev;
        return list.filter((p) => p.id !== candidate.id).slice(0, 4);
      });
      setActivePassage(candidate);
      setManualTags({});
      void loadMutasyabihatForPassage(candidate);
    },
    [activePassage, loadMutasyabihatForPassage]
  );

  const toggleWordTag = useCallback((wordKey: string, tag: ManualWordTag | null) => {
    setManualTags((prev) => {
      const next = { ...prev };
      if (!tag || next[wordKey] === tag) {
        delete next[wordKey];
      } else {
        next[wordKey] = tag;
      }
      return next;
    });
  }, []);

  const updateTargetConfig = useCallback(
    (patch: Partial<TargetConfig>) => {
      setTargetConfig((prev) => {
        const next = { ...prev, ...patch };
        if (patch.santriId !== undefined) {
          setSelectedSantriId(patch.santriId);
        }
        const surahMeta = surahOptions.find((s) => s.number === next.surahNumber);
        const maxAyah = surahMeta?.ayahCount ?? 286;
        next.startAyah = Math.max(1, Math.min(maxAyah, next.startAyah));
        next.endAyah = Math.max(next.startAyah, Math.min(maxAyah, next.endAyah));
        return next;
      });
    },
    [surahOptions]
  );

  // Sync displayed target passage automatically when switching into Target Mode
  useEffect(() => {
    if (mode !== "target" || corpusAyahs.length === 0) return;
    const preview = buildTargetPassage(
      corpusAyahs,
      targetConfig.surahNumber,
      targetConfig.startAyah,
      targetConfig.endAyah
    );
    if (preview) {
      setActivePassage(preview);
      setAlternatives([]);
      setNotFound(false);
      void loadMutasyabihatForPassage(preview);
    }
  }, [
    corpusAyahs,
    loadMutasyabihatForPassage,
    mode,
    targetConfig.endAyah,
    targetConfig.startAyah,
    targetConfig.surahNumber,
  ]);

  const applyLastSetoran = useCallback(
    async (santriId: number, strategy: "same" | "next" = "same") => {
      setIsLoadingLastSetoran(true);
      setLastSetoranNote(null);
      try {
        const latest = await setoranService.getLatestSetoranBySantri(santriId);
        if (!isMountedRef.current) return;
        if (!latest) {
          setLastSetoranNote("Santri belum memiliki riwayat setoran.");
          return;
        }
        const rawSurah =
          latest.end_surat_id ??
          surahNameToNumber(latest.surat?.split(" - ").pop()?.trim() ?? "") ??
          0;
        const surahNum = rawSurah >= 1 && rawSurah <= 114 ? rawSurah : 67;
        const maxAyah = surahOptions.find((s) => s.number === surahNum)?.ayahCount ?? 286;
        const startAyah = latest.start_ayat ?? 1;
        const endAyah = latest.end_ayat ?? startAyah;

        if (strategy === "next") {
          const nextStart = endAyah + 1 <= maxAyah ? endAyah + 1 : 1;
          const nextSurah = endAyah + 1 <= maxAyah ? surahNum : Math.min(114, surahNum + 1);
          const nextMax = surahOptions.find((s) => s.number === nextSurah)?.ayahCount ?? 286;
          updateTargetConfig({
            santriId,
            surahNumber: nextSurah,
            startAyah: nextStart,
            endAyah: Math.min(nextMax, nextStart + 4),
          });
          setLastSetoranNote(`Target diatur ke lanjutan setelah ${surahNumberToName(surahNum)} : ${endAyah}`);
        } else {
          updateTargetConfig({
            santriId,
            surahNumber: surahNum,
            startAyah,
            endAyah,
          });
          setLastSetoranNote(`Target diisi dari setoran terakhir: ${surahNumberToName(surahNum)} : ${startAyah}–${endAyah}`);
        }
      } catch {
        if (isMountedRef.current) {
          setLastSetoranNote("Gagal memuat setoran terakhir santri.");
        }
      } finally {
        if (isMountedRef.current) {
          setIsLoadingLastSetoran(false);
        }
      }
    },
    [surahOptions, updateTargetConfig]
  );

  const evaluation: WordEvaluationSummary | null = useMemo(() => {
    if (!activePassage) return null;
    if (!transcript.trim()) return null;
    return evaluatePassage(activePassage, transcript, manualTags);
  }, [activePassage, evaluatePassage, manualTags, transcript]);

  const contextAyahs = useMemo(() => {
    if (!activePassage || corpusAyahs.length === 0) {
      return { prev: null as Ayah | null, next: null as Ayah | null };
    }
    const firstIdx = activePassage.ayahs[0]?.globalIndex ?? -1;
    const lastIdx = activePassage.ayahs[activePassage.ayahs.length - 1]?.globalIndex ?? -1;
    return {
      prev: firstIdx > 0 ? corpusAyahs[firstIdx - 1] ?? null : null,
      next: lastIdx >= 0 && lastIdx + 1 < corpusAyahs.length ? corpusAyahs[lastIdx + 1] ?? null : null,
    };
  }, [activePassage, corpusAyahs]);

  const loadHistoryItem = useCallback(
    (item: SessionHistoryItem) => {
      setMode(item.mode);
      setActivePassage(item.passage);
      setTranscript(item.transcript);
      setAlternatives([]);
      setManualTags({});
      setError(null);
      setNotFound(false);
      if (item.audioUrl) {
        audio.setExternalAudioUrl(item.audioUrl, item.durationSec ?? 0);
      }
      void loadMutasyabihatForPassage(item.passage);
    },
    [audio, loadMutasyabihatForPassage]
  );

  const resetSession = useCallback(() => {
    audio.clearAudio();
    setTranscript("");
    setEngineUsed(null);
    setAlternatives([]);
    setManualTags({});
    setMutasyabihat([]);
    setNotFound(false);
    setError(null);
    if (modeRef.current === "detect") {
      setActivePassage(null);
    }
  }, [audio]);

  const buildSetoranHandoffUrl = useCallback(
    (basePath: string): string => {
      if (!activePassage) return `${basePath}/setoran`;
      const params = new URLSearchParams();
      params.set("surahId", String(activePassage.startSurahNumber));
      params.set("ayatMulai", String(activePassage.startAyah));
      params.set("surahAkhirId", String(activePassage.endSurahNumber));
      params.set("ayatSelesai", String(activePassage.endAyah));
      if (selectedSantriId) {
        params.set("santriId", String(selectedSantriId));
      }
      if (evaluation) {
        params.set("catatan", buildSetoranNote(evaluation, formatPassageLabel(activePassage)));
      }
      return `${basePath}/setoran?${params.toString()}`;
    },
    [activePassage, evaluation, selectedSantriId]
  );

  return {
    // Data & modes
    isDataLoaded,
    surahOptions,
    mode,
    setMode,
    viewStyle,
    setViewStyle,
    selectedSantriId,
    setSelectedSantriId,
    targetConfig,
    updateTargetConfig,
    // Results & analysis
    transcript,
    engineUsed,
    activePassage,
    alternatives,
    evaluation,
    manualTags,
    mutasyabihat,
    isMutasyabihatLoading,
    contextAyahs,
    notFound,
    isProcessing,
    processingStage,
    error,
    isDegradedMode,
    isOffline,
    sessionHistory,
    isLoadingLastSetoran,
    lastSetoranNote,
    // Audio state
    audio,
    // Actions
    retryLastAudio,
    rematchFromTranscript,
    selectCandidate,
    toggleWordTag,
    applyLastSetoran,
    loadHistoryItem,
    resetSession,
    buildSetoranHandoffUrl,
  };
}
