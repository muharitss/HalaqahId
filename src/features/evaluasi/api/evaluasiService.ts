import axiosClient from "@/lib/axiosClient";
import type { ApiResponse } from "@/lib/apiHelpers";

export interface MurajaahSrsResult {
  nextIntervalDays: number;
  nextEaseFactor: number;
  nextMurajaahDue: string;
  priority: "HIGH" | "MEDIUM" | "LOW";
}

export interface MutasyabihatItem {
  surah: string;
  surahId: number;
  ayat: number;
  text: string;
  similarity: number;
  catatanPerbedaan?: string;
  source?: "CURATED_OR_EXACT_MATCH" | string;
}

export interface AudioPresignResult {
  uploadUrl: string;
  url?: string;
  storageKey: string;
  encryptedAtRest?: boolean;
  expiresInSeconds?: number;
}

export interface RaporItem {
  id_rapor: number;
  id_santri: number;
  id_semester?: number | null;
  id_tahun_ajaran?: number | null;
  judul: string;
  periode_awal: string;
  periode_akhir: string;
  status: string;
  is_published: boolean;
  published_at?: string | null;
  catatan_muhafiz?: string | null;
  catatan_wali?: string | null;
  data_snapshot?: {
    santri_info?: {
      id_santri: number;
      nama_santri: string;
      nomor_induk_santri?: string | null;
      nama_halaqah?: string | null;
      nama_muhafiz?: string | null;
    };
    periode?: {
      awal: string;
      akhir: string;
      semester?: string | null;
      tahun_ajaran?: string | null;
    };
    total_setoran_periode?: {
      jumlah_setoran: number;
      total_halaman: number;
      total_ayat: number;
      total_baris: number;
    };
    rata_rata_nilai?: {
      nilai_ujian?: number | null;
      nilai_setoran?: number | null;
      nilai_keseluruhan?: number | null;
      rata_taqwim?: number | null;
      total_kesalahan?: number;
      predikat?: string;
    };
    kehadiran?: {
      total_pertemuan: number;
      hadir: number;
      sakit: number;
      izin: number;
      alpa: number;
      persentase_kehadiran: number;
    };
    progress_hafalan?: {
      total_surat_selesai: number;
      total_persentase: number;
      juz_terakhir?: number | null;
      surat_terakhir?: string | null;
      ayat_terakhir?: string | null;
    };
    hasil_ujian?: {
      list: Array<{
        id_hasil: number;
        id_jadwal: number;
        judul_jadwal?: string | null;
        tanggal_ujian?: string | null;
        nilai_akhir: number;
        predikat: string;
        is_lulus: boolean;
        tipe_percobaan?: string;
        jumlah_percobaan?: number;
        catatan?: string | null;
      }>;
      rata_rata_ujian?: number | null;
      total_ujian_diikuti?: number;
      total_ujian_lulus?: number;
    };
  };
}

export interface RaporOverviewItem extends RaporItem {
  santri?: {
    id_santri: number;
    nama_santri: string;
    nomor_induk_santri?: string | null;
    id_halaqah?: number | null;
    halaqah?: {
      id_halaqah: number;
      name_halaqah: string;
    } | null;
  } | null;
  semester?: {
    id_semester: number;
    nama: string;
  } | null;
  tahun_ajaran?: {
    id_tahun_ajaran: number;
    nama: string;
  } | null;
}

export interface RaporOverviewSummary {
  total_santri_aktif: number;
  total_rapor: number;
  draft_count: number;
  published_count: number;
  arsip_count: number;
  unique_santri_with_rapor: number;
  belum_digenerate_count: number;
  cakupan_persen: number;
  rata_rata_nilai: number | null;
  rata_rata_kehadiran: number | null;
  distribusi_predikat: Record<string, number>;
}

export interface RaporOverviewPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface RaporOverviewResponse {
  data: RaporOverviewItem[];
  summary: RaporOverviewSummary;
  pagination: RaporOverviewPagination;
}

export interface RaporOverviewParams {
  page?: number;
  limit?: number;
  id_tahun_ajaran?: number;
  id_semester?: number;
  id_halaqah?: number;
  status?: "DRAFT" | "PUBLISHED" | "ARSIP";
  is_published?: boolean;
  search?: string;
}

export interface BatchPublishRaporPayload {
  rapor_ids?: number[];
  id_semester?: number;
  id_tahun_ajaran?: number;
  id_halaqah?: number;
  publish_all_drafts?: boolean;
  catatan_wali?: string;
  overwrite_catatan_wali?: boolean;
}

export interface BatchPublishRaporResult {
  published_count: number;
  skipped_count: number;
  published_ids: number[];
}

export interface IjazahItem {
  id_ijazah: number;
  id_santri: number;
  id_hasil_ujian: number;
  nomor_ijazah: string;
  predikat: string;
  total_juz: number;
  tanggal_diterbitkan: string;
  file_sertifikat_url?: string | null;
  santri?: { nama_santri: string; nomor_induk_santri?: string | null };
  penandatangan?: { name: string } | null;
}

export interface IjazahVerificationLembaga {
  nama_sekolah: string;
  nama_singkat?: string | null;
  logo_url?: string | null;
  kota?: string | null;
  jenis_lembaga?: string | null;
  kepala_sekolah?: string | null;
  jabatan_kepala?: string | null;
}

export interface IjazahVerificationResult {
  valid: boolean;
  status_sah: string;
  nomor_ijazah: string;
  nama_santri: string;
  nama_sekolah: string;
  predikat: string;
  total_juz: number;
  tanggal_diterbitkan: string;
  penandatangan?: string | null;
  verification_hash: string;
  lembaga?: IjazahVerificationLembaga;
  terverifikasi_pada?: string;
}

export interface IjazahEligibilityChecklistItem {
  kode: "UJIAN_LULUS" | "PROGRES_HAFALAN" | "BELUM_DUPLIKAT" | "SANAD_TERCATAT";
  label: string;
  terpenuhi: boolean;
  wajib: boolean;
  detail: string;
}

export interface IjazahEligibilityResult {
  santri: {
    id_santri: number;
    nama_santri: string;
    halaqah: string | null;
  };
  siap_terbit: boolean;
  ringkasan: {
    total_juz_selesai: number;
    daftar_juz_selesai: number[];
    total_surat_selesai: number;
    total_ujian_lulus: number;
    ujian_siap_terbit: number;
    total_ijazah_terbit: number;
    total_sanad: number;
  };
  checklist: IjazahEligibilityChecklistItem[];
}

export interface SanadItem {
  id_sanad: number;
  id_santri: number;
  id_guru?: number | null;
  nama_sanad: string;
  qiraat?: string | null;
  jalur_riwayat?: string | null;
  rantai_sanad: string;
  file_sanad_url?: string | null;
  keterangan?: string | null;
  tanggal_diberikan?: string | null;
  santri?: { nama_santri: string };
  guru?: { id_user: number; name: string; role?: string } | null;
  sekolah?: { nama_sekolah: string; nama_singkat?: string | null } | null;
}

export interface HasilUjianItem {
  id_hasil: number;
  id_santri: number;
  id_jadwal: number;
  nilai_akhir: number;
  predikat: string;
  is_lulus: boolean;
  tanggal_ujian?: string;
  jadwal?: { judul_jadwal?: string };
}

export const evaluasiService = {
  // ── Murajaah & SRS ───────────────────────────────────────────────────────
  simulateSrsQueue: async (params: {
    interval?: number;
    ease?: number;
    taqwim?: number;
    mistakes?: number;
  }): Promise<MurajaahSrsResult> => {
    const res = await axiosClient.get<ApiResponse<MurajaahSrsResult>>("/murajaah/queue", { params });
    return res.data.data;
  },

  searchMutasyabihat: async (q: string): Promise<MutasyabihatItem[]> => {
    const res = await axiosClient.get<ApiResponse<MutasyabihatItem[]>>("/murajaah/mutasyabihat", {
      params: { q },
    });
    return res.data.data || [];
  },

  presignAudioSetoran: async (payload: {
    file_name: string;
    content_type?: string;
  }): Promise<AudioPresignResult> => {
    const res = await axiosClient.post<ApiResponse<AudioPresignResult>>("/murajaah/audio-presign", payload);
    const data = res.data.data;
    return {
      ...data,
      uploadUrl: data.uploadUrl || data.url || "",
    };
  },

  // ── Rapor ────────────────────────────────────────────────────────────────
  getSantriRaporList: async (santriId: number): Promise<RaporItem[]> => {
    const res = await axiosClient.get<ApiResponse<RaporItem[]>>(`/rapor/santri/${santriId}`);
    return res.data.data || [];
  },

  getRaporDetail: async (raporId: number): Promise<RaporItem> => {
    const res = await axiosClient.get<ApiResponse<RaporItem>>(`/rapor/${raporId}`);
    return res.data.data;
  },

  generateRapor: async (
    santriId: number,
    payload: {
      id_semester?: number;
      id_tahun_ajaran?: number;
      judul?: string;
      periode_awal?: string;
      periode_akhir?: string;
      catatan_muhafiz?: string;
    }
  ): Promise<RaporItem> => {
    const res = await axiosClient.post<ApiResponse<RaporItem>>(`/rapor/generate/${santriId}`, payload);
    return res.data.data;
  },

  batchGenerateRapor: async (payload: {
    id_halaqah?: number;
    id_semester?: number;
    id_tahun_ajaran?: number;
    judul?: string;
    periode_awal?: string;
    periode_akhir?: string;
  }): Promise<{
    total_santri?: number;
    success_count?: number;
    failed_count?: number;
    total_generated?: number;
    generated?: number;
    results?: unknown[];
    errors?: Array<{ id_santri: number; nama_santri: string; error: string }>;
  }> => {
    const res = await axiosClient.post<
      ApiResponse<{
        total_santri?: number;
        success_count?: number;
        failed_count?: number;
        total_generated?: number;
        generated?: number;
        results?: unknown[];
        errors?: Array<{ id_santri: number; nama_santri: string; error: string }>;
      }>
    >("/rapor/batch-generate", payload);
    return res.data.data;
  },

  publishRapor: async (raporId: number, payload?: { catatan_wali?: string }): Promise<RaporItem> => {
    const res = await axiosClient.put<ApiResponse<RaporItem>>(`/rapor/${raporId}/publish`, payload || {});
    return res.data.data;
  },

  getRaporOverview: async (params?: RaporOverviewParams): Promise<RaporOverviewResponse> => {
    const res = await axiosClient.get<{
      success: boolean;
      message: string;
      data: RaporOverviewItem[];
      summary: RaporOverviewSummary;
      pagination: RaporOverviewPagination;
    }>("/rapor/overview", { params });
    return {
      data: res.data.data || [],
      summary: res.data.summary,
      pagination: res.data.pagination,
    };
  },

  batchPublishRapor: async (payload: BatchPublishRaporPayload): Promise<BatchPublishRaporResult> => {
    const res = await axiosClient.post<ApiResponse<BatchPublishRaporResult>>(
      "/rapor/batch-publish",
      payload
    );
    return res.data.data;
  },

  exportRaporCsv: async (
    params?: Omit<RaporOverviewParams, "page" | "limit">
  ): Promise<Blob> => {
    const res = await axiosClient.get<Blob>("/rapor/export", {
      params,
      responseType: "blob",
    });
    return res.data;
  },

  // ── Ijazah ───────────────────────────────────────────────────────────────
  getSantriIjazahList: async (santriId: number): Promise<IjazahItem[]> => {
    const res = await axiosClient.get<ApiResponse<IjazahItem[]>>(`/santri/${santriId}/ijazah`);
    return res.data.data || [];
  },

  getIjazahEligibility: async (santriId: number): Promise<IjazahEligibilityResult> => {
    const res = await axiosClient.get<ApiResponse<IjazahEligibilityResult>>(
      `/ijazah/eligibility/${santriId}`
    );
    return res.data.data;
  },

  getIjazahDetail: async (id: number): Promise<IjazahItem> => {
    const res = await axiosClient.get<ApiResponse<IjazahItem>>(`/ijazah/${id}`);
    return res.data.data;
  },

  createIjazah: async (payload: {
    id_hasil_ujian: number;
    total_juz?: number;
    predikat?: string;
    tanggal_diterbitkan?: string;
    file_sertifikat_url?: string;
  }): Promise<IjazahItem> => {
    const res = await axiosClient.post<ApiResponse<IjazahItem>>("/ijazah", payload);
    return res.data.data;
  },

  verifyIjazahPublic: async (nomor: string): Promise<IjazahVerificationResult> => {
    const res = await axiosClient.get<ApiResponse<IjazahVerificationResult>>(
      "/ijazah/verify",
      { params: { nomor } }
    );
    return res.data.data;
  },

  getSantriUjianHistory: async (santriId: number): Promise<HasilUjianItem[]> => {
    const res = await axiosClient.get<ApiResponse<HasilUjianItem[]>>(`/ujian/hasil/santri/${santriId}`);
    return res.data.data || [];
  },

  // ── Sanad ────────────────────────────────────────────────────────────────
  getSantriSanadList: async (santriId: number): Promise<SanadItem[]> => {
    const res = await axiosClient.get<ApiResponse<SanadItem[]>>(`/santri/${santriId}/sanad`);
    return res.data.data || [];
  },

  createSanad: async (payload: {
    id_santri: number;
    nama_sanad: string;
    qiraat?: string;
    jalur_riwayat?: string;
    rantai_sanad: string;
    file_sanad_url?: string;
    keterangan?: string;
    tanggal_diberikan?: string;
  }): Promise<SanadItem> => {
    const res = await axiosClient.post<ApiResponse<SanadItem>>("/sanad", payload);
    return res.data.data;
  },

  updateSanad: async (
    id: number,
    payload: {
      nama_sanad?: string;
      qiraat?: string;
      jalur_riwayat?: string;
      rantai_sanad?: string;
      file_sanad_url?: string;
      keterangan?: string;
      tanggal_diberikan?: string;
    }
  ): Promise<SanadItem> => {
    const res = await axiosClient.patch<ApiResponse<SanadItem>>(`/sanad/${id}`, payload);
    return res.data.data;
  },

  deleteSanad: async (id: number): Promise<void> => {
    await axiosClient.delete(`/sanad/${id}`);
  },
};
