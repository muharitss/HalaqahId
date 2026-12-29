import { evaluasiService } from "@/features/evaluasi/api/evaluasiService";
import { AiRequestError, setoranService } from "@/features/setoran/api/services/setoranService";
import type {
  Ayah,
  MatchedPassage,
  MutasyabihatMatch,
  TahfidzAiErrorState,
  TranscriptionEngine,
} from "../types";

export class PipelineError extends Error implements TahfidzAiErrorState {
  status?: number;
  canRetryAudio: boolean;
  isDegradedMode?: boolean;

  constructor(state: TahfidzAiErrorState) {
    super(state.message);
    this.name = "PipelineError";
    this.status = state.status;
    this.canRetryAudio = state.canRetryAudio;
    this.isDegradedMode = state.isDegradedMode;
  }
}

export interface TranscribeDeps {
  verifyAi?: typeof setoranService.verifyAi;
  aiTranscribe?: typeof setoranService.aiTranscribe;
  blobToDataUri?: (blob: Blob) => Promise<string>;
}

const FALLBACK_STATUSES = new Set([502, 503, 504]);
const MAX_MUTASYABIHAT_QUERY_CHARS = 450;
const MAX_MUTASYABIHAT_AYAHS = 6;
const MAX_MATCH_TEXT_CHARS = 2000;

function defaultBlobToDataUri(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Gagal mengonversi audio menjadi base64"));
      }
    };
    reader.onerror = () => reject(new Error("Gagal membaca file audio"));
    reader.readAsDataURL(blob);
  });
}

function extractStatus(err: unknown): number | undefined {
  if (err instanceof AiRequestError) return err.status;
  if (typeof err === "object" && err !== null && "status" in err) {
    const s = (err as { status?: unknown }).status;
    return typeof s === "number" ? s : undefined;
  }
  return undefined;
}

export async function transcribeWithFallback(
  audioBlob: Blob,
  deps: TranscribeDeps = {}
): Promise<{ text: string; engine: Exclude<TranscriptionEngine, "manual"> }> {
  const verifyAi = deps.verifyAi ?? setoranService.verifyAi;
  const aiTranscribe = deps.aiTranscribe ?? setoranService.aiTranscribe;
  const blobToDataUri = deps.blobToDataUri ?? defaultBlobToDataUri;

  let shouldFallback = false;
  let primaryError: unknown = null;

  try {
    const primary = await verifyAi(audioBlob);
    const text = primary.data?.text?.trim() ?? "";
    if (text) {
      return { text, engine: "whisper" };
    }
    shouldFallback = true;
  } catch (err) {
    const status = extractStatus(err);
    primaryError = err;

    // Never fall back to Gemini on 403 (feature off) or 429 (rate limit)
    if (status === 403) {
      throw new PipelineError({
        status: 403,
        canRetryAudio: false,
        isDegradedMode: true,
        message:
          "Fitur verifikasi suara AI belum aktif untuk lembaga ini. Pencarian teks Arab manual tetap dapat digunakan.",
      });
    }
    if (status === 429) {
      throw new PipelineError({
        status: 429,
        canRetryAudio: true,
        message:
          "Batas permintaan AI sementara tercapai. Tunggu beberapa saat lalu tekan Coba Proses Ulang — rekaman Anda tetap tersimpan.",
      });
    }

    if (status !== undefined && FALLBACK_STATUSES.has(status)) {
      shouldFallback = true;
    } else {
      throw new PipelineError({
        status,
        canRetryAudio: true,
        message:
          err instanceof Error ? err.message : "Gagal memverifikasi audio AI",
      });
    }
  }

  if (!shouldFallback) {
    throw new PipelineError({
      canRetryAudio: true,
      message: "Transkrip suara kosong. Pastikan mikrofon aktif dan baca lebih jelas.",
    });
  }

  try {
    const dataUri = await blobToDataUri(audioBlob);
    const fallback = await aiTranscribe(dataUri, audioBlob.type || "audio/webm");
    const fallbackText = fallback.data?.text?.trim() ?? "";
    if (!fallbackText) {
      throw new PipelineError({
        canRetryAudio: true,
        message:
          "Transkrip suara kosong dari kedua mesin AI. Coba baca lebih jelas atau perbaiki secara manual.",
      });
    }
    return { text: fallbackText, engine: "gemini" };
  } catch (fallbackErr) {
    if (fallbackErr instanceof PipelineError) throw fallbackErr;
    const status = extractStatus(fallbackErr) ?? extractStatus(primaryError);
    throw new PipelineError({
      status,
      canRetryAudio: true,
      message:
        fallbackErr instanceof Error
          ? fallbackErr.message
          : "Layanan transkripsi AI sedang sibuk. Rekaman tetap tersimpan untuk dicoba ulang.",
    });
  }
}

export async function disambiguatePassages(
  transcript: string,
  candidates: MatchedPassage[],
  aiMatchFn: typeof setoranService.aiMatch = setoranService.aiMatch
): Promise<number> {
  if (candidates.length <= 1) return 0;
  try {
    const payload = candidates.slice(0, 5).map((p, index) => ({
      index,
      text: p.ayahs
        .map((a) => a.text)
        .join(" ")
        .slice(0, MAX_MATCH_TEXT_CHARS),
      surah: p.startSurahName.slice(0, 100),
      ayah: p.startAyah,
    }));
    const res = await aiMatchFn(transcript.slice(0, MAX_MATCH_TEXT_CHARS), payload);
    const idx = res.data?.bestIndex;
    if (typeof idx === "number" && Number.isInteger(idx) && idx >= 0 && idx < payload.length) {
      return idx;
    }
  } catch {
    // Graceful degradation: retain top local matcher score
  }
  return 0;
}

export async function fetchCuratedMutasyabihat(
  ayahs: Ayah[],
  searchFn: typeof evaluasiService.searchMutasyabihat = evaluasiService.searchMutasyabihat
): Promise<MutasyabihatMatch[]> {
  const seen = new Set<string>();
  const matches: MutasyabihatMatch[] = [];
  const targets = ayahs.slice(0, MAX_MUTASYABIHAT_AYAHS);

  const responses = await Promise.allSettled(
    targets.map((ayah) => {
      // Strictly send canonical Arabic text (never Latin surah name) capped <= 450 chars
      const query = (ayah.normalizedText || ayah.text).trim().slice(0, MAX_MUTASYABIHAT_QUERY_CHARS);
      if (!query) return Promise.resolve([]);
      return searchFn(query);
    })
  );

  for (const res of responses) {
    if (res.status !== "fulfilled" || !Array.isArray(res.value)) continue;
    for (const item of res.value) {
      const key = `${item.surahId}:${item.ayat}`;
      if (seen.has(key)) continue;
      seen.add(key);
      matches.push({
        surah: item.surah,
        surahId: item.surahId,
        ayat: item.ayat,
        text: item.text,
        similarity: item.similarity,
        catatanPerbedaan: item.catatanPerbedaan,
        source: item.source ?? "CURATED_OR_EXACT_MATCH",
      });
    }
  }

  return matches;
}
