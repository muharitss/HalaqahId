import axiosClient from "@/lib/axiosClient";
import { getErrorMessage } from "@/utils/error";
import { type ApiResponse } from "@/features/halaqah/api/halaqahService";
import { surahNumberToName } from "@/utils/mushafUtils";
import type { RubrikKriteria } from "@/features/rubrik/types";
import type { AturanKelulusan } from "@/features/settings/modules/ujian/utils/evaluateFormula";

export type { AturanKelulusan };
export type ExamMode = "MULTI_SOAL" | "SINGLE_PASS";
export type TipePercobaan = "UTAMA" | "REMEDIAL" | "SUSULAN";
export type StatusPeserta = "BELUM_DIUJI" | "LULUS" | "PERLU_REMEDIAL";
export type ExamRubrikKriteria = RubrikKriteria;

export interface ExamRubrikDetail {
  id_rubrik: number;
  nama: string;
  deskripsi?: string;
  kriteria: RubrikKriteria[];
}

export interface ExamInputSchemaField {
  key: string;
  label: string;
  type: "COUNTER" | "SLIDER" | "TEXTAREA" | "NUMBER";
  min?: number;
  max?: number;
  default?: any;
}

export function normalizeInputSchema(rawSchema: unknown): ExamInputSchemaField[] {
  if (!rawSchema) return [];

  let parsed: unknown = rawSchema;
  if (typeof rawSchema === "string") {
    try {
      parsed = JSON.parse(rawSchema);
    } catch {
      return [];
    }
  }

  let fields: unknown[] = [];
  if (Array.isArray(parsed)) {
    fields = parsed;
  } else if (parsed && typeof parsed === "object") {
    const obj = parsed as Record<string, unknown>;
    if (Array.isArray(obj.fields)) {
      fields = obj.fields;
    } else if (Array.isArray(obj.kriteria)) {
      fields = obj.kriteria;
    } else if (Array.isArray(obj.items)) {
      fields = obj.items;
    } else {
      fields = Object.entries(obj).map(([k, v]) => {
        if (v && typeof v === "object") {
          return { key: k, ...(v as Record<string, unknown>) };
        }
        return { key: k, label: k, type: "NUMBER" };
      });
    }
  }

  return fields
    .filter((f): f is Record<string, unknown> => typeof f === "object" && f !== null)
    .map((f) => {
      const rawType = String(f.type || "NUMBER").toUpperCase();
      const validTypes = ["COUNTER", "SLIDER", "TEXTAREA", "NUMBER"];
      const type = (validTypes.includes(rawType) ? rawType : "NUMBER") as ExamInputSchemaField["type"];

      const key = String(f.key || f.name || "");
      const label = String(f.label || f.name || f.key || key);

      return {
        key,
        label,
        type,
        ...(f.min !== undefined ? { min: Number(f.min) } : {}),
        ...(f.max !== undefined ? { max: Number(f.max) } : {}),
        ...(f.default !== undefined ? { default: f.default } : {}),
      };
    })
    .filter((f) => Boolean(f.key));
}

export interface ExamTemplate {
  id_template: number;
  id_sekolah: number;
  nama_template: string;
  deskripsi?: string | null;
  nama_ujian?: string;
  jenis_ujian: ExamMode;
  exam_mode?: ExamMode;
  tipe_ujian?: "PEKANAN" | "BULANAN" | "HARIAN" | "KUSTOM";
  metode_penilaian?: "FORMULA" | "RUBRIK";
  id_rubrik?: number | null;
  rubrik?: ExamRubrikDetail | null;
  filter_jenis_kategori?: string[];
  jumlah_soal?: number;
  soal_acak_tanpa_detail?: boolean;
  input_schema: ExamInputSchemaField[];
  formula_expression: string | null;
  aturan_kelulusan?: AturanKelulusan;
  is_aktif: boolean;
  created_at?: string;
  updated_at?: string;
  deleted_at?: string | null;
  _count?: { jadwal?: number };
}

export interface ExamSchedulePesertaSummary {
  total_target: number;
  belum_diuji: number;
  lulus: number;
  perlu_remedial: number;
  sudah_dinilai: number;
  persentase_selesai: number;
}

export interface ExamSchedule {
  id_jadwal: number;
  id_sekolah: number;
  id_template: number;
  judul_jadwal: string;
  tanggal_ujian: string;
  periode_start: string;
  periode_end: string;
  status: "DRAFT" | "AKTIF" | "SELESAI" | "DIBATALKAN";
  is_snapshot_locked?: boolean;
  has_hasil?: boolean;
  target_halaqah_ids?: number[] | null;
  catatan?: string | null;
  deleted_at?: string | null;
  peserta_summary?: ExamSchedulePesertaSummary;
  template?: {
    id_template?: number;
    nama_template: string;
    jenis_ujian: ExamMode;
    metode_penilaian?: "FORMULA" | "RUBRIK";
    id_rubrik?: number | null;
    rubrik?: ExamRubrikDetail | null;
    input_schema: any;
    formula_expression: string | null;
    tipe_ujian?: "PEKANAN" | "BULANAN" | "HARIAN" | "KUSTOM";
    filter_jenis_kategori?: string[];
    jumlah_soal?: number;
    soal_acak_tanpa_detail?: boolean;
    aturan_kelulusan?: AturanKelulusan;
  };
}

export interface PesertaSnapshotSummary {
  found: boolean;
  start_juz?: number | null;
  start_surat_id?: number | null;
  start_ayat?: number | null;
  end_juz?: number | null;
  end_surat_id?: number | null;
  end_ayat?: number | null;
  start_page?: number | null;
  end_page?: number | null;
  total_halaman: number;
  total_ayat: number;
  jumlah_setoran: number;
  target_expected?: number | null;
  target_tercapai: number;
  target_belum_tercapai: number;
  target_satuan?: string | null;
}

export interface PesertaItem {
  id_santri: number;
  nama_santri: string;
  nomor_induk_santri: string | null;
  id_halaqah: number | null;
  nama_halaqah: string | null;
  status_peserta: StatusPeserta;
  is_susulan: boolean;
  sudah_ijazah: boolean;
  jumlah_percobaan: number;
  hasil_terakhir: {
    id_hasil: number;
    nilai_akhir: number;
    predikat: string;
    is_lulus: boolean;
    tipe_percobaan: TipePercobaan;
    id_parent_hasil?: number | null;
    revisi_ke: number;
    alasan_revisi?: string | null;
    sudah_ijazah: boolean;
    has_remedial_child?: boolean;
    created_at: string;
  } | null;
  snapshot: PesertaSnapshotSummary | null;
}

export interface JadwalPesertaResponse {
  jadwal: {
    id_jadwal: number;
    judul_jadwal: string;
    tanggal_ujian: string;
    periode_start: string;
    periode_end: string;
    status: "DRAFT" | "AKTIF" | "SELESAI" | "DIBATALKAN";
    is_snapshot_locked: boolean;
    target_halaqah_ids: number[] | null;
    template: ExamSchedule["template"];
  };
  summary: {
    total_target: number;
    belum_diuji: number;
    lulus: number;
    perlu_remedial: number;
    susulan: number;
    sudah_dinilai: number;
    persentase_selesai: number;
  };
  pagination: {
    total: number;
    page: number;
    limit: number;
    total_pages: number;
  };
  items: PesertaItem[];
}

export interface SubmitExamPayload {
  id_jadwal: number;
  id_santri: number;
  catatan?: string;
  tipe_percobaan?: TipePercobaan;
  id_parent_hasil?: number;
  input_data?: Record<string, any>;
  nilai_kriteria?: Array<{
    id_kriteria: number;
    nilai: number;
    catatan?: string;
  }>;
  questions?: Array<{
    nomor_soal: number;
    start_surat_id?: number;
    start_ayat?: number;
    end_surat_id?: number;
    end_ayat?: number;
    deskripsi_soal?: string;
    input_data: Record<string, any>;
  }>;
}

export interface UpdateExamResultPayload {
  alasan_revisi: string;
  catatan?: string;
  input_data?: Record<string, any>;
  nilai_kriteria?: Array<{
    id_kriteria: number;
    nilai: number;
    catatan?: string;
  }>;
  questions?: SubmitExamPayload["questions"];
}

export interface SubmitExamResponse {
  id_hasil: number;
  id_sekolah: number;
  id_jadwal: number;
  id_santri: number;
  id_muhafiz: number;
  nilai_akhir: number;
  predikat: string;
  is_lulus: boolean;
  tipe_percobaan?: TipePercobaan;
  revisi_ke?: number;
  catatan: string | null;
  created_at: string;
}

export interface UpdateExamResultResponse extends SubmitExamResponse {
  affected_rapor_count: number;
}

export interface AutoRangeResult {
  found: boolean;
  snapshot_locked?: boolean;
  is_snapshot_locked?: boolean;
  count_setoran?: number;
  message?: string;
  start_juz?: number | null;
  start_surat_id?: number | null;
  start_ayat?: number | null;
  end_juz?: number | null;
  end_surat_id?: number | null;
  end_ayat?: number | null;
  start_page?: number | null;
  end_page?: number | null;
  total_halaman?: number;
  total_ayat?: number;
  jumlah_hari_setor?: number;
  rata_rata_setoran?: number;
  target_expected?: number | null;
  target_tercapai?: number;
  target_belum_tercapai?: number;
  target_satuan?: string | null;
  start_surat?: string;
  end_surat?: string;
}

export interface ExamSession {
  id_sesi_ujian: number;
  id_jadwal?: number;
  judul_jadwal?: string;
  jadwal_status?: string;
  id_template: number;
  id_santri: number;
  id_muhafiz: number;
  status: string;
  nilai_akhir: number | null;
  predikat: string | null;
  is_lulus?: boolean;
  tipe_percobaan?: TipePercobaan;
  id_parent_hasil?: number | null;
  revisi_ke?: number;
  alasan_revisi?: string | null;
  sudah_ijazah?: boolean;
  has_remedial_child?: boolean;
  catatan: string | null;
  range_metadata: AutoRangeResult | null;
  created_at: string;
  updated_at: string;
  template: {
    nama_ujian: string;
    nama_template?: string;
    exam_mode: ExamMode;
    jenis_ujian?: ExamMode;
    tipe_ujian?: "PEKANAN" | "BULANAN" | "HARIAN" | "KUSTOM";
    filter_jenis_kategori?: string[];
    jumlah_soal?: number;
    soal_acak_tanpa_detail?: boolean;
    input_schema: Array<{
      key: string;
      label: string;
      type: string;
      min?: number;
      max?: number;
      default?: any;
    }>;
    formula_expression: string;
    aturan_kelulusan?: AturanKelulusan;
    metode_penilaian?: "FORMULA" | "RUBRIK";
    rubrik?: ExamRubrikDetail | null;
  };
  nilai_rubrik?: Array<{
    id_nilai?: number;
    id_nilai_rubrik?: number;
    id_kriteria: number;
    nilai: number;
    catatan?: string | null;
    kriteria?: ExamRubrikKriteria;
  }>;
  jawaban_soal: Array<{
    id_jawaban: number;
    id_sesi_ujian: number;
    nomor_soal: number;
    soal_detail: {
      start_juz?: number | null;
      end_juz?: number | null;
      start_surat_id?: number | null;
      start_ayat?: number | null;
      end_surat_id?: number | null;
      end_ayat?: number | null;
      total_halaman?: number | null;
      total_ayat?: number | null;
      deskripsi_soal?: string;
    } | null;
    input_data: Record<string, any>;
    created_at: string;
    updated_at: string;
  }>;
  muhafiz: {
    name: string;
  };
}

export interface RubrikComparisonItem {
  id_kriteria: number;
  nama: string;
  bobot: number;
  skala_max: number;
  rata_rata: number;
  persentase: number;
  jumlah_data: number;
}

export interface ExamReportSummary {
  total_percobaan: number;
  total_peserta_jadwal: number;
  total_santri_unik: number;
  total_peserta: number;
  lulus: number;
  tidak_lulus: number;
  persentase_kelulusan: number;
  rata_rata_nilai: number;
}

export interface ExamReportResponse {
  results: any[];
  rubrik_comparison: RubrikComparisonItem[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    total_pages: number;
  };
  summary: ExamReportSummary;
}

export const ujianService = {
  // ── TEMPLATES ───────────────────────────────────────────────────────────
  getExamTemplates: async (params?: {
    include_inactive?: boolean;
    metode_penilaian?: "FORMULA" | "RUBRIK";
  }): Promise<ApiResponse<ExamTemplate[]>> => {
    try {
      const response = await axiosClient.get<ApiResponse<ExamTemplate[]>>("/ujian/templates", {
        params,
      });
      if (response.data && response.data.data) {
        response.data.data = response.data.data.map((t) => ({
          ...t,
          nama_ujian: t.nama_template,
          exam_mode: t.jenis_ujian,
          input_schema: normalizeInputSchema(t.input_schema),
        }));
      }
      return response.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal mengambil templat ujian"));
    }
  },

  createExamTemplate: async (
    payload: Omit<ExamTemplate, "id_template" | "id_sekolah" | "is_aktif">,
  ): Promise<ApiResponse<ExamTemplate>> => {
    try {
      const response = await axiosClient.post<ApiResponse<ExamTemplate>>("/ujian/templates", payload);
      return response.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal membuat templat ujian"));
    }
  },

  updateExamTemplate: async (
    idTemplate: number,
    payload: Partial<ExamTemplate>,
  ): Promise<ApiResponse<ExamTemplate>> => {
    try {
      const response = await axiosClient.put<ApiResponse<ExamTemplate>>(
        `/ujian/templates/${idTemplate}`,
        payload,
      );
      return response.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal mengubah templat ujian"));
    }
  },

  toggleExamTemplate: async (idTemplate: number): Promise<ApiResponse<ExamTemplate>> => {
    try {
      const response = await axiosClient.patch<ApiResponse<ExamTemplate>>(
        `/ujian/templates/${idTemplate}/toggle`,
      );
      return response.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal mengubah status templat ujian"));
    }
  },

  getDeletedTemplates: async (): Promise<ApiResponse<ExamTemplate[]>> => {
    try {
      const response = await axiosClient.get<ApiResponse<ExamTemplate[]>>("/ujian/templates/trash");
      return response.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal mengambil templat ujian terhapus"));
    }
  },

  restoreTemplate: async (idTemplate: number): Promise<ApiResponse<ExamTemplate>> => {
    try {
      const response = await axiosClient.post<ApiResponse<ExamTemplate>>(
        `/ujian/templates/${idTemplate}/restore`,
      );
      return response.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal memulihkan templat ujian"));
    }
  },

  deleteExamTemplate: async (idTemplate: number): Promise<ApiResponse<any>> => {
    try {
      const response = await axiosClient.delete<ApiResponse<any>>(`/ujian/templates/${idTemplate}`);
      return response.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal menghapus templat ujian"));
    }
  },

  // ── SCHEDULES ───────────────────────────────────────────────────────────
  getExamSchedules: async (params?: {
    start_date?: string;
    end_date?: string;
    status?: string;
    id_template?: number;
    id_halaqah?: number;
    include_summary?: boolean;
  }): Promise<ApiResponse<ExamSchedule[]>> => {
    try {
      const response = await axiosClient.get<ApiResponse<ExamSchedule[]>>("/ujian/jadwal", {
        params,
      });
      if (response.data && response.data.data) {
        response.data.data = response.data.data.map((s) => ({
          ...s,
          template: s.template
            ? {
                ...s.template,
                input_schema: normalizeInputSchema(s.template.input_schema),
              }
            : undefined,
        }));
      }
      return response.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal mengambil jadwal ujian"));
    }
  },

  createExamSchedule: async (
    payload: Omit<ExamSchedule, "id_jadwal" | "id_sekolah">,
  ): Promise<ApiResponse<ExamSchedule>> => {
    try {
      const response = await axiosClient.post<ApiResponse<ExamSchedule>>("/ujian/jadwal", payload);
      return response.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal membuat jadwal ujian"));
    }
  },

  updateExamSchedule: async (
    idJadwal: number,
    payload: Partial<ExamSchedule>,
  ): Promise<ApiResponse<ExamSchedule>> => {
    try {
      const response = await axiosClient.put<ApiResponse<ExamSchedule>>(
        `/ujian/jadwal/${idJadwal}`,
        payload,
      );
      return response.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal memperbarui jadwal ujian"));
    }
  },

  getDeletedSchedules: async (): Promise<ApiResponse<ExamSchedule[]>> => {
    try {
      const response = await axiosClient.get<ApiResponse<ExamSchedule[]>>("/ujian/jadwal/trash");
      return response.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal mengambil jadwal ujian terhapus"));
    }
  },

  restoreSchedule: async (idJadwal: number): Promise<ApiResponse<ExamSchedule>> => {
    try {
      const response = await axiosClient.post<ApiResponse<ExamSchedule>>(
        `/ujian/jadwal/${idJadwal}/restore`,
      );
      return response.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal memulihkan jadwal ujian"));
    }
  },

  deleteExamSchedule: async (idJadwal: number): Promise<ApiResponse<any>> => {
    try {
      const response = await axiosClient.delete<ApiResponse<any>>(`/ujian/jadwal/${idJadwal}`);
      return response.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal menghapus jadwal ujian"));
    }
  },

  getJadwalPeserta: async (
    idJadwal: number,
    params?: {
      id_halaqah?: number;
      status?: string;
      search?: string;
      page?: number;
      limit?: number;
    },
  ): Promise<ApiResponse<JadwalPesertaResponse>> => {
    try {
      const response = await axiosClient.get<ApiResponse<JadwalPesertaResponse>>(
        `/ujian/jadwal/${idJadwal}/peserta`,
        { params },
      );
      return response.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal mengambil antrean peserta ujian"));
    }
  },

  // ── KALKULASI & SNAPSHOT ────────────────────────────────────────────────
  getAutoRange: async (
    idSantri: number,
    idJadwal: number,
    params: { periode_start: string; periode_end: string },
  ): Promise<ApiResponse<AutoRangeResult>> => {
    try {
      const response = await axiosClient.get<ApiResponse<AutoRangeResult>>(
        `/ujian/jadwal/${idJadwal}/kalkulasi/${idSantri}`,
        { params },
      );
      return response.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal mengambil kalkulasi setoran santri"));
    }
  },

  lockSnapshot: async (
    idJadwal: number,
  ): Promise<
    ApiResponse<{
      locked: boolean;
      santri_count: number;
      with_setoran_count?: number;
      empty_setoran_count?: number;
    }>
  > => {
    try {
      const response = await axiosClient.post<
        ApiResponse<{
          locked: boolean;
          santri_count: number;
          with_setoran_count?: number;
          empty_setoran_count?: number;
        }>
      >(`/ujian/jadwal/${idJadwal}/lock-snapshot`);
      return response.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal mengunci snapshot materi ujian"));
    }
  },

  // ── RESULTS & HISTORY ───────────────────────────────────────────────────
  submitExam: async (payload: SubmitExamPayload): Promise<ApiResponse<SubmitExamResponse>> => {
    try {
      const response = await axiosClient.post<ApiResponse<SubmitExamResponse>>(
        "/ujian/hasil",
        payload,
      );
      return response.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal mengirimkan hasil ujian"));
    }
  },

  updateExamResult: async (
    idHasil: number,
    payload: UpdateExamResultPayload,
  ): Promise<ApiResponse<UpdateExamResultResponse>> => {
    try {
      const response = await axiosClient.put<ApiResponse<UpdateExamResultResponse>>(
        `/ujian/hasil/${idHasil}`,
        payload,
      );
      return response.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal merevisi hasil ujian"));
    }
  },

  getExamHistory: async (idSantri: number): Promise<ApiResponse<ExamSession[]>> => {
    try {
      const response = await axiosClient.get<ApiResponse<any[]>>(`/ujian/hasil/santri/${idSantri}`);

      if (response.data && response.data.data) {
        response.data.data = response.data.data.map((session: any) => {
          const detail = session.detail_jawaban?.[0]?.soal_detail;
          const startSuratName = detail?.start_surat_id
            ? surahNumberToName(detail.start_surat_id)
            : undefined;
          const endSuratName = detail?.end_surat_id
            ? surahNumberToName(detail.end_surat_id)
            : undefined;

          return {
            id_sesi_ujian: session.id_hasil,
            id_jadwal: session.jadwal?.id_jadwal ?? session.id_jadwal,
            judul_jadwal: session.jadwal?.judul_jadwal || undefined,
            jadwal_status: session.jadwal?.status || undefined,
            id_template: session.jadwal?.id_template,
            id_santri: session.id_santri,
            id_muhafiz: session.id_muhafiz,
            status: "SELESAI",
            nilai_akhir: session.nilai_akhir,
            predikat: session.predikat,
            is_lulus: session.is_lulus,
            tipe_percobaan: session.tipe_percobaan || "UTAMA",
            id_parent_hasil: session.id_parent_hasil ?? null,
            revisi_ke: session.revisi_ke ?? 0,
            alasan_revisi: session.alasan_revisi ?? null,
            sudah_ijazah: Boolean(session.sudah_ijazah),
            catatan: session.catatan,
            created_at: session.created_at,
            updated_at: session.updated_at || session.created_at,
            range_metadata: detail
              ? {
                  found: true,
                  start_juz: detail.start_juz ?? null,
                  start_surat_id: detail.start_surat_id ?? null,
                  start_ayat: detail.start_ayat ?? null,
                  end_juz: detail.end_juz ?? null,
                  end_surat_id: detail.end_surat_id ?? null,
                  end_ayat: detail.end_ayat ?? null,
                  total_halaman: detail.total_halaman ?? undefined,
                  total_ayat: detail.total_ayat ?? undefined,
                  start_surat:
                    startSuratName || (detail.start_juz ? `Juz ${detail.start_juz}` : ""),
                  end_surat: endSuratName || (detail.end_juz ? `Juz ${detail.end_juz}` : ""),
                }
              : null,
            template: {
              nama_ujian: session.jadwal?.template?.nama_template || "Ujian",
              nama_template: session.jadwal?.template?.nama_template || "Ujian",
              exam_mode: session.jadwal?.template?.jenis_ujian || "SINGLE_PASS",
              jenis_ujian: session.jadwal?.template?.jenis_ujian || "SINGLE_PASS",
              tipe_ujian: session.jadwal?.template?.tipe_ujian,
              input_schema: normalizeInputSchema(session.jadwal?.template?.input_schema),
              formula_expression: session.jadwal?.template?.formula_expression || "",
              aturan_kelulusan: session.jadwal?.template?.aturan_kelulusan,
              metode_penilaian: session.jadwal?.template?.metode_penilaian || "FORMULA",
              rubrik: session.jadwal?.template?.rubrik,
            },
            nilai_rubrik: (session.nilai_rubrik || []).map((nr: any) => ({
              id_nilai: nr.id_nilai,
              id_nilai_rubrik: nr.id_nilai ?? nr.id_nilai_rubrik,
              id_kriteria: nr.id_kriteria,
              nilai: nr.nilai,
              catatan: nr.catatan,
              kriteria: nr.kriteria
                ? {
                    id_kriteria: nr.kriteria.id_kriteria,
                    nama: nr.kriteria.nama,
                    bobot: nr.kriteria.bobot,
                    skala_min: nr.kriteria.skala_min,
                    skala_max: nr.kriteria.skala_max,
                    deskripsi: nr.kriteria.deskripsi,
                  }
                : undefined,
            })),
            jawaban_soal: (session.detail_jawaban || []).map((j: any) => ({
              id_jawaban: j.id_detail,
              id_sesi_ujian: j.id_hasil,
              nomor_soal: j.nomor_soal,
              soal_detail: j.soal_detail,
              input_data: j.input_data,
              created_at: j.created_at,
              updated_at: j.updated_at,
            })),
            muhafiz: session.muhafiz,
          };
        });
      }

      return response.data as unknown as ApiResponse<ExamSession[]>;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal mengambil riwayat ujian"));
    }
  },

  getExamReport: async (params: {
    id_template?: number;
    id_jadwal?: number;
    id_halaqah?: number;
    id_muhafiz?: number;
    tipe_percobaan?: TipePercobaan;
    is_lulus?: boolean;
    start_date?: string;
    end_date?: string;
    search?: string;
    page?: number;
    limit?: number;
    export?: boolean;
  }): Promise<ApiResponse<ExamReportResponse>> => {
    try {
      const response = await axiosClient.get<ApiResponse<ExamReportResponse>>("/ujian/laporan", {
        params,
      });
      return response.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal mengambil laporan ujian"));
    }
  },
};
