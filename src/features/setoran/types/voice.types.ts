import type {
  JenisKesalahan,
  MushafSelection,
  SetoranKesalahanAyatInput,
} from "./index";

export type VoiceConfidenceLevel = "HIGH" | "MEDIUM" | "AMBIGUOUS" | "LOW";

export type VoiceIntentMode =
  | "FULL_ENTRY"
  | "CONTINUE_LAST"
  | "PAGE_RANGE"
  | "JUZ_RANGE"
  | "PARTIAL_UPDATE"
  | "UNRECOGNIZED";

export type VoiceRequestMode = "single" | "batch" | "partial_update";

export type VoiceState =
  | "IDLE"
  | "REQUESTING_MIC"
  | "MIC_DENIED"
  | "RECORDING"
  | "TOO_QUIET"
  | "PROCESSING"
  | "OFFLINE_FALLBACK"
  | "PREVIEW_AUTOFILLED"
  | "CONFIRMED_SAVED";

export type VoiceOperationalMode = "single" | "batch";

export interface VoiceFieldConfidence {
  score: number;
  level: VoiceConfidenceLevel;
}

export interface VoiceMistakeSummaryItem {
  jenis_kesalahan: JenisKesalahan;
  count: number;
  ayat_numbers: number[];
}

export interface VoiceKesalahanAyatItem {
  id_ayat_global: number;
  jenis_kesalahan: JenisKesalahan;
  surah_name?: string;
  nomor_ayat?: number;
  catatan?: string | null;
}

export interface VoiceSantriCandidate {
  id_santri: number;
  nama_santri: string;
  name_halaqah: string | null;
  absensi_status: string | null;
  sudah_setor: boolean;
  last_setoran_label: string | null;
  score: number;
}

export interface VoiceSurahCandidate {
  id_surat: number;
  nama_surat: string;
  score: number;
}

export interface VoiceKategoriCandidate {
  id_kategori: number;
  nama_kategori: string;
  jenis_kategori: string;
  score: number;
}

export interface VoiceParseFields {
  id_santri: number | null;
  id_sesi?: number | null;
  id_kategori?: number | null;
  tanggal_setoran?: string | null;
  juz?: number | null;
  surat_mulai?: string | null;
  ayat_mulai?: number | null;
  surat_selesai?: string | null;
  ayat_selesai?: number | null;
  start_surat_id?: number | null;
  start_ayat?: number | null;
  end_surat_id?: number | null;
  end_ayat?: number | null;
  start_page?: number | null;
  start_line?: number | null;
  end_page?: number | null;
  end_line?: number | null;
  total_baris?: number | null;
  judul_materi?: string | null;
  taqwim?: number | null;
  kesalahan_ayat?: VoiceKesalahanAyatItem[];
  mistake_summary?: VoiceMistakeSummaryItem[];
  nilai_kriteria?: Record<string, number> | null;
  keterangan?: string | null;
}

export interface VoiceFixSuggestion {
  label: string;
  patch: Partial<VoiceParseFields>;
}

export interface VoiceAmbiguityItem {
  field: string;
  code: string;
  message: string;
}

export interface VoiceWarningItem {
  field: string;
  code: string;
  message: string;
  suggested_fix?: VoiceFixSuggestion;
}

export interface VoiceExistingSetoranCheck {
  exists: boolean;
  id_setoran: number | null;
  is_multi_juz: boolean;
  total_segments: number;
}

export interface VoiceParseResponseData {
  voice_parse_id: string;
  raw_transcript: string;
  provider_used: string;
  latency_ms: number;
  intent_mode: VoiceIntentMode;
  self_corrected: boolean;
  correction_summary: string | null;
  fields: VoiceParseFields;
  confidence: Record<string, VoiceFieldConfidence>;
  candidates: {
    santri: VoiceSantriCandidate[];
    surat: VoiceSurahCandidate[];
    kategori: VoiceKategoriCandidate[];
  };
  ambiguities: VoiceAmbiguityItem[];
  warnings: VoiceWarningItem[];
  existing_setoran_check: VoiceExistingSetoranCheck | null;
}

export type VoiceTelemetryAction = "submitted" | "discarded" | "undone";

export interface VoiceTelemetryPayload {
  voice_parse_id: string;
  action: VoiceTelemetryAction;
  edited_fields?: string[];
  disambiguation_taps?: number;
  time_to_confirm_ms?: number;
}

export interface VoiceFormSnapshot {
  id_santri?: number;
  id_sesi?: number;
  id_kategori?: number;
  tanggal_setoran?: string;
  juz?: number;
  surat_mulai?: string;
  ayat_mulai?: number;
  surat_selesai?: string;
  ayat_selesai?: number;
  judul_materi?: string;
  keterangan?: string;
  taqwim: number;
  mistakes: SetoranKesalahanAyatInput[];
  rubrikScores: Record<number, number>;
  mushafSelection: MushafSelection | null;
}

export type VoiceFieldHighlightMap = Partial<Record<string, VoiceConfidenceLevel>>;

export interface VoiceBatchQueueItem {
  id: string;
  createdAt: number;
  result: VoiceParseResponseData;
  santriName: string;
}

export interface VoiceDirtyGuardState {
  currentSantriName: string;
  incomingSantriName: string;
  incomingResult: VoiceParseResponseData;
}

export interface VoiceParseRequestParams {
  audioBlob: Blob;
  id_halaqah?: number | null;
  id_sesi?: number | null;
  id_kategori?: number | null;
  tanggal_setoran?: string | null;
  current_santri_id?: number | null;
  mode?: VoiceRequestMode;
  client_duration_ms?: number;
}
