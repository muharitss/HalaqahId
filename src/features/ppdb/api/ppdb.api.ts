import axiosClient from "@/lib/axiosClient";
import type {
  BerkasJson,
  BerkasKey,
  ModeTesPpdb,
  PpdbConversionPreviewData,
  PpdbExaminerQueueData,
  PpdbPipelineData,
  PpdbPublicMicrositeData,
  PpdbPublicStatusData,
  PpdbRecommendationResult,
  PpdbRegisterReceipt,
  PpdbWavesListData,
  RekomendasiKeputusanPpdb,
  StatusGelombangPpdb,
  TingkatBacaanPpdb,
} from "../types/ppdb.types";

interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
}

export function buildWaMeUrl(phone: string | null | undefined, message: string): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, "");
  const intl = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
  if (intl.length < 10) return null;
  return `https://wa.me/${intl}?text=${encodeURIComponent(message)}`;
}

export function interpolateWaPreview(
  template: string,
  variables: Record<string, string | number | null | undefined>
): string {
  return template.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, key) => {
    const val = variables[key];
    return val !== undefined && val !== null ? String(val) : "";
  });
}

export function formatSeatLabel(sisaKursi: number | null, kapasitasMaks: number | null): string {
  if (kapasitasMaks === null || sisaKursi === null) return "Kursi tersedia";
  if (sisaKursi <= 0) return "Penuh";
  return `Sisa ${sisaKursi} dari ${kapasitasMaks} kursi`;
}

// ── Public Microsite API ───────────────────────────────────────────────────

export async function fetchPublicMicrosite(slug: string): Promise<PpdbPublicMicrositeData> {
  const { data } = await axiosClient.get<ApiEnvelope<PpdbPublicMicrositeData>>(
    `/ppdb/public/${encodeURIComponent(slug)}`
  );
  return data.data;
}

export async function uploadPublicPpdbFile(
  slug: string,
  file: File
): Promise<{ url: string; nama_file: string; mime_type: string }> {
  const { data: sigEnv } = await axiosClient.post<
    ApiEnvelope<{
      signature: string;
      timestamp: number;
      api_key: string;
      folder: string;
      transformation: string;
      allowed_formats: string;
      upload_preset?: string;
      upload_url: string;
    }>
  >(`/ppdb/public/${encodeURIComponent(slug)}/upload-signature`, {
    file_type: file.type,
    file_size: file.size,
  });
  const sig = sigEnv.data;

  const formData = new FormData();
  formData.append("file", file);
  formData.append("api_key", sig.api_key);
  formData.append("timestamp", String(sig.timestamp));
  formData.append("signature", sig.signature);
  formData.append("folder", sig.folder);
  formData.append("transformation", sig.transformation);
  formData.append("allowed_formats", sig.allowed_formats);
  if (sig.upload_preset) {
    formData.append("upload_preset", sig.upload_preset);
  }

  const res = await fetch(sig.upload_url, {
    method: "POST",
    body: formData,
  });
  if (!res.ok) {
    throw new Error("Gagal mengunggah berkas ke penyimpanan");
  }
  const uploaded = (await res.json()) as { secure_url?: string; url?: string };
  const fileUrl = uploaded.secure_url || uploaded.url;
  if (!fileUrl) {
    throw new Error("URL berkas tidak ditemukan setelah unggah");
  }
  return {
    url: fileUrl,
    nama_file: file.name,
    mime_type: file.type || "image/jpeg",
  };
}

export async function registerPublicPpdb(
  slug: string,
  payload: {
    id_kuota_program: number;
    nama_lengkap: string;
    nama_panggilan?: string;
    jenis_kelamin: "LAKI_LAKI" | "PEREMPUAN";
    tempat_lahir?: string;
    tanggal_lahir?: string;
    alamat?: string;
    asal_sekolah?: string;
    catatan_khusus?: string;
    nama_wali: string;
    hubungan_wali: string;
    no_wa_wali: string;
    email_wali?: string;
    wa_opt_in: boolean;
    berkas_json: BerkasJson;
  }
): Promise<PpdbRegisterReceipt> {
  const { data } = await axiosClient.post<ApiEnvelope<PpdbRegisterReceipt>>(
    `/ppdb/public/${encodeURIComponent(slug)}/register`,
    payload
  );
  return data.data;
}

export async function lookupPublicPpdbStatus(
  slug: string,
  no_registrasi: string,
  last4_wa: string
): Promise<PpdbPublicStatusData> {
  const { data } = await axiosClient.post<ApiEnvelope<PpdbPublicStatusData>>(
    `/ppdb/public/${encodeURIComponent(slug)}/status`,
    { no_registrasi, last4_wa }
  );
  return data.data;
}

export async function submitPublicPpdbRevision(
  slug: string,
  payload: {
    no_registrasi: string;
    last4_wa: string;
    berkas_json: BerkasJson;
  }
): Promise<{ no_registrasi: string; status: string; message: string }> {
  const { data } = await axiosClient.post<
    ApiEnvelope<{ no_registrasi: string; status: string; message: string }>
  >(`/ppdb/public/${encodeURIComponent(slug)}/revisi`, payload);
  return data.data;
}

// ── Admin / Panitia API ────────────────────────────────────────────────────

export async function fetchPpdbWaves(): Promise<PpdbWavesListData> {
  const { data } = await axiosClient.get<ApiEnvelope<PpdbWavesListData>>("/ppdb/waves");
  return data.data;
}

export interface UpsertWavePayload {
  id_tahun_ajaran: number;
  nama_gelombang: string;
  kode_gelombang: string;
  tanggal_buka: string;
  tanggal_tutup: string;
  status: StatusGelombangPpdb;
  aturan_berkas: Record<BerkasKey, "WAJIB" | "OPSIONAL" | "NONAKTIF">;
  catatan_publik?: string | null;
  kuota_program: Array<{
    id_program: number;
    kuota_maks: number;
    aktif_daftar_tunggu: boolean;
    deskripsi_singkat?: string | null;
    usia_min?: number | null;
    usia_maks?: number | null;
    urutan: number;
  }>;
}

export async function createPpdbWave(payload: UpsertWavePayload) {
  const { data } = await axiosClient.post("/ppdb/waves", payload);
  return data.data;
}

export async function updatePpdbWave(id_gelombang: number, payload: UpsertWavePayload) {
  const { data } = await axiosClient.put(`/ppdb/waves/${id_gelombang}`, payload);
  return data.data;
}

export async function fetchPpdbPipeline(params: {
  id_gelombang?: number | null;
  status?: string;
  id_program?: string;
  jenis_kelamin?: string;
  search?: string;
}): Promise<PpdbPipelineData> {
  const { data } = await axiosClient.get<ApiEnvelope<PpdbPipelineData>>("/ppdb/pipeline", {
    params: {
      ...(params.id_gelombang ? { id_gelombang: params.id_gelombang } : {}),
      ...(params.status && params.status !== "ALL" ? { status: params.status } : {}),
      ...(params.id_program && params.id_program !== "ALL" ? { id_program: params.id_program } : {}),
      ...(params.jenis_kelamin && params.jenis_kelamin !== "ALL"
        ? { jenis_kelamin: params.jenis_kelamin }
        : {}),
      ...(params.search?.trim() ? { search: params.search.trim() } : {}),
    },
  });
  return data.data;
}

export async function verifyPpdbApplicant(
  id_pendaftar: number,
  payload: { id_sesi_tes?: number | null }
): Promise<{ status: string; wa_sent: boolean; wa_link: string | null }> {
  const { data } = await axiosClient.post<
    ApiEnvelope<{ status: string; wa_sent: boolean; wa_link: string | null }>
  >(`/ppdb/applicants/${id_pendaftar}/verify`, payload);
  return data.data;
}

export async function requestPpdbRevision(
  id_pendaftar: number,
  payload: { revisi_berkas_fields: BerkasKey[]; catatan_revisi: string }
): Promise<{ status: string; wa_sent: boolean; wa_link: string | null }> {
  const { data } = await axiosClient.post<
    ApiEnvelope<{ status: string; wa_sent: boolean; wa_link: string | null }>
  >(`/ppdb/applicants/${id_pendaftar}/request-revision`, payload);
  return data.data;
}

export async function promotePpdbWaitlist(id_pendaftar: number) {
  const { data } = await axiosClient.post(`/ppdb/applicants/${id_pendaftar}/promote-waitlist`);
  return data.data;
}

export async function createPpdbTestSession(payload: {
  id_gelombang: number;
  id_penguji: number;
  tanggal: string;
  jam_mulai: string;
  jam_selesai: string;
  mode: ModeTesPpdb;
  lokasi_atau_link?: string;
  kapasitas_peserta: number;
}) {
  const { data } = await axiosClient.post("/ppdb/sessions", payload);
  return data.data;
}

// ── Examiner Placement Test API ────────────────────────────────────────────

export async function fetchPpdbExaminerQueue(
  id_gelombang?: number | null
): Promise<PpdbExaminerQueueData> {
  const { data } = await axiosClient.get<ApiEnvelope<PpdbExaminerQueueData>>(
    "/ppdb/examiner/queue",
    { params: id_gelombang ? { id_gelombang } : undefined }
  );
  return data.data;
}

export interface AssessmentPayload {
  tingkat_bacaan_awal: TingkatBacaanPpdb;
  detail_jilid?: string | null;
  skor_makhraj: number;
  skor_tajwid: number;
  skor_kelancaran: number;
  hafalan_awal_juz: number;
  hafalan_awal_surah?: string | null;
  catatan_penguji?: string | null;
  rekomendasi_keputusan: RekomendasiKeputusanPpdb;
  rekomendasi_program_id?: number | null;
  rekomendasi_level_id?: number | null;
  rekomendasi_halaqah_id?: number | null;
}

export async function previewPpdbRecommendation(
  id_pendaftar: number,
  payload: AssessmentPayload
): Promise<PpdbRecommendationResult> {
  const { data } = await axiosClient.post<ApiEnvelope<PpdbRecommendationResult>>(
    `/ppdb/applicants/${id_pendaftar}/recommendation-preview`,
    payload
  );
  return data.data;
}

export async function submitPpdbAssessment(id_pendaftar: number, payload: AssessmentPayload) {
  const { data } = await axiosClient.post(
    `/ppdb/applicants/${id_pendaftar}/assessment`,
    payload
  );
  return data.data;
}

// ── Decisions, WA & 1-Click Conversion API ─────────────────────────────────

export async function decidePpdbApplicants(payload: {
  ids: number[];
  keputusan: "LULUS" | "CADANGAN" | "TIDAK_LULUS";
}) {
  const { data } = await axiosClient.post("/ppdb/decisions", payload);
  return data.data;
}

export async function fetchPpdbConversionPreview(
  id_gelombang?: number | null
): Promise<PpdbConversionPreviewData> {
  const { data } = await axiosClient.get<ApiEnvelope<PpdbConversionPreviewData>>(
    "/ppdb/conversion-preview",
    { params: id_gelombang ? { id_gelombang } : undefined }
  );
  return data.data;
}

export async function sendPpdbAnnouncementWa(ids: number[]) {
  const { data } = await axiosClient.post("/ppdb/announcements/send-wa", { ids });
  return data.data;
}

export async function convertPpdbApplicants(ids: number[]): Promise<{
  converted: Array<{ id_pendaftar: number; id_santri: number; nomor_induk_santri: string; nama_lengkap: string }>;
  skipped: Array<{ id_pendaftar: number; reason: string }>;
}> {
  const { data } = await axiosClient.post<
    ApiEnvelope<{
      converted: Array<{ id_pendaftar: number; id_santri: number; nomor_induk_santri: string; nama_lengkap: string }>;
      skipped: Array<{ id_pendaftar: number; reason: string }>;
    }>
  >("/ppdb/convert", { ids });
  return data.data;
}
