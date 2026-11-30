import axiosClient from "@/lib/axiosClient";
import type { ApiResponse } from "@/lib/apiHelpers";

export interface LevelHafalan {
  id_level: number;
  id_program: number;
  nama_level: string;
  urutan: number;
  target_juz_min?: number | null;
  target_juz_max?: number | null;
  keterangan?: string | null;
}

export interface ProgramTahfidz {
  id_program: number;
  id_sekolah: number;
  nama_program: string;
  deskripsi?: string | null;
  levels?: LevelHafalan[];
}

export interface Semester {
  id_semester: number;
  id_tahun_ajaran: number;
  nama: string;
  tanggal_mulai: string;
  tanggal_selesai: string;
}

export interface TahunAjaran {
  id_tahun_ajaran: number;
  id_sekolah: number;
  nama: string;
  tanggal_mulai: string;
  tanggal_selesai: string;
  is_aktif: boolean;
  semesters?: Semester[];
}

export interface HariLibur {
  id_hari_libur: number;
  id_sekolah: number;
  tanggal: string;
  keterangan: string;
}

export interface BatchNaikTahunItem {
  id_santri: number;
  action: "NAIK" | "TETAP" | "LULUS" | "KELUAR";
  id_level_baru?: number | null;
  id_halaqah_baru?: number | null;
  alasan?: string;
}

export interface BatchNaikTahunPayload {
  id_tahun_ajaran_baru: number;
  santri_list?: BatchNaikTahunItem[];
}

export interface BatchNaikTahunResult {
  total_processed: number;
  id_tahun_ajaran: number;
  nama_tahun_ajaran: string;
  santri: Array<{
    id_santri: number;
    nama_santri?: string;
    action: string;
    status?: string;
    id_level?: number | null;
  }>;
}

export interface RubrikKriteria {
  id_kriteria: number;
  id_rubrik: number;
  nama: string;
  bobot: number;
  urutan: number;
  skala_min: number;
  skala_max: number;
}

export interface RubrikTemplate {
  id_rubrik: number;
  id_sekolah: number;
  nama: string;
  tipe: "SETORAN" | "UJIAN";
  is_default: boolean;
  kriteria?: RubrikKriteria[];
  kategori_setoran?: Array<{
    id_kategori: number;
    nama_kategori: string;
  }>;
}

export interface SnapshotChartPoint {
  id_snapshot?: number;
  id_santri?: number;
  tanggal: string;
  juz_terakhir?: number | null;
  halaman_terakhir?: number | null;
  rata_rata_harian?: number;
  rata_rata_mingguan?: number;
  total_hadir?: number;
  total_absen?: number;
}

export interface RiwayatAkademikItem {
  id_riwayat: number;
  id_santri: number;
  id_level?: number | null;
  id_tahun_ajaran?: number | null;
  status_akademik?: string;
  alasan?: string | null;
  tanggal_mulai?: string;
  level?: LevelHafalan | null;
  tahunAjaran?: { id_tahun_ajaran: number; nama: string } | null;
}

export const kurikulumService = {
  // ── Program & Level ──────────────────────────────────────────────────────
  getPrograms: async (): Promise<ProgramTahfidz[]> => {
    const res = await axiosClient.get<ApiResponse<ProgramTahfidz[]>>("/program");
    return res.data.data || [];
  },

  createProgram: async (payload: { nama_program: string; deskripsi?: string }): Promise<ProgramTahfidz> => {
    const res = await axiosClient.post<ApiResponse<ProgramTahfidz>>("/program", payload);
    return res.data.data;
  },

  updateProgram: async (id: number, payload: { nama_program?: string; deskripsi?: string | null }): Promise<ProgramTahfidz> => {
    const res = await axiosClient.put<ApiResponse<ProgramTahfidz>>(`/program/${id}`, payload);
    return res.data.data;
  },

  deleteProgram: async (id: number): Promise<void> => {
    await axiosClient.delete(`/program/${id}`);
  },

  getLevels: async (programId: number): Promise<LevelHafalan[]> => {
    const res = await axiosClient.get<ApiResponse<LevelHafalan[]>>(`/program/${programId}/level`);
    return res.data.data || [];
  },

  createLevel: async (
    programId: number,
    payload: {
      nama_level: string;
      urutan?: number;
      target_juz_min?: number | null;
      target_juz_max?: number | null;
      keterangan?: string | null;
    }
  ): Promise<LevelHafalan> => {
    const res = await axiosClient.post<ApiResponse<LevelHafalan>>(`/program/${programId}/level`, payload);
    return res.data.data;
  },

  updateLevel: async (
    programId: number,
    levelId: number,
    payload: {
      nama_level?: string;
      urutan?: number;
      target_juz_min?: number | null;
      target_juz_max?: number | null;
      keterangan?: string | null;
    }
  ): Promise<LevelHafalan> => {
    const res = await axiosClient.put<ApiResponse<LevelHafalan>>(`/program/${programId}/level/${levelId}`, payload);
    return res.data.data;
  },

  deleteLevel: async (programId: number, levelId: number): Promise<void> => {
    await axiosClient.delete(`/program/${programId}/level/${levelId}`);
  },

  // ── Santri Level & Riwayat Akademik ──────────────────────────────────────
  getRiwayatAkademikSantri: async (santriId: number): Promise<RiwayatAkademikItem[]> => {
    const res = await axiosClient.get<ApiResponse<RiwayatAkademikItem[]>>(`/santri/${santriId}/riwayat-akademik`);
    return res.data.data || [];
  },

  naikLevelSantri: async (
    santriId: number,
    payload: { id_level: number; id_tahun_ajaran?: number; alasan?: string; tanggal_mulai?: string }
  ): Promise<unknown> => {
    const res = await axiosClient.post<ApiResponse<unknown>>(`/santri/${santriId}/naik-level`, payload);
    return res.data.data;
  },

  // ── Tahun Ajaran, Semester & Hari Libur ─────────────────────────────────
  getTahunAjaran: async (): Promise<TahunAjaran[]> => {
    const res = await axiosClient.get<ApiResponse<TahunAjaran[]>>("/tahun-ajaran");
    return res.data.data || [];
  },

  createTahunAjaran: async (payload: {
    nama: string;
    tanggal_mulai: string;
    tanggal_selesai: string;
    is_aktif?: boolean;
  }): Promise<TahunAjaran> => {
    const res = await axiosClient.post<ApiResponse<TahunAjaran>>("/tahun-ajaran", payload);
    return res.data.data;
  },

  updateTahunAjaran: async (
    id: number,
    payload: { nama?: string; tanggal_mulai?: string; tanggal_selesai?: string; is_aktif?: boolean }
  ): Promise<TahunAjaran> => {
    const res = await axiosClient.put<ApiResponse<TahunAjaran>>(`/tahun-ajaran/${id}`, payload);
    return res.data.data;
  },

  deleteTahunAjaran: async (id: number): Promise<void> => {
    await axiosClient.delete(`/tahun-ajaran/${id}`);
  },

  getSemesters: async (tahunAjaranId: number): Promise<Semester[]> => {
    const res = await axiosClient.get<ApiResponse<Semester[]>>(`/tahun-ajaran/${tahunAjaranId}/semester`);
    return res.data.data || [];
  },

  createSemester: async (
    tahunAjaranId: number,
    payload: { nama: string; tanggal_mulai: string; tanggal_selesai: string }
  ): Promise<Semester> => {
    const res = await axiosClient.post<ApiResponse<Semester>>(`/tahun-ajaran/${tahunAjaranId}/semester`, payload);
    return res.data.data;
  },

  updateSemester: async (
    tahunAjaranId: number,
    semesterId: number,
    payload: { nama?: string; tanggal_mulai?: string; tanggal_selesai?: string }
  ): Promise<Semester> => {
    const res = await axiosClient.put<ApiResponse<Semester>>(
      `/tahun-ajaran/${tahunAjaranId}/semester/${semesterId}`,
      payload
    );
    return res.data.data;
  },

  deleteSemester: async (tahunAjaranId: number, semesterId: number): Promise<void> => {
    await axiosClient.delete(`/tahun-ajaran/${tahunAjaranId}/semester/${semesterId}`);
  },

  getHariLibur: async (tahun?: number): Promise<HariLibur[]> => {
    const res = await axiosClient.get<ApiResponse<HariLibur[]>>("/hari-libur", {
      params: tahun ? { tahun } : undefined,
    });
    return res.data.data || [];
  },

  createHariLibur: async (payload: { tanggal: string; keterangan: string }): Promise<HariLibur> => {
    const res = await axiosClient.post<ApiResponse<HariLibur>>("/hari-libur", payload);
    return res.data.data;
  },

  updateHariLibur: async (id: number, payload: { tanggal?: string; keterangan?: string }): Promise<HariLibur> => {
    const res = await axiosClient.put<ApiResponse<HariLibur>>(`/hari-libur/${id}`, payload);
    return res.data.data;
  },

  deleteHariLibur: async (id: number): Promise<void> => {
    await axiosClient.delete(`/hari-libur/${id}`);
  },

  batchNaikTahun: async (payload: BatchNaikTahunPayload): Promise<BatchNaikTahunResult> => {
    const res = await axiosClient.post<ApiResponse<BatchNaikTahunResult>>("/batch/naik-tahun", payload);
    return res.data.data;
  },

  // ── Rubrik Penilaian ─────────────────────────────────────────────────────
  getRubrikList: async (tipe?: "SETORAN" | "UJIAN"): Promise<RubrikTemplate[]> => {
    const res = await axiosClient.get<ApiResponse<RubrikTemplate[]>>("/rubrik", {
      params: tipe ? { tipe } : undefined,
    });
    return res.data.data || [];
  },

  getRubrikDetail: async (id: number): Promise<RubrikTemplate> => {
    const res = await axiosClient.get<ApiResponse<RubrikTemplate>>(`/rubrik/${id}`);
    return res.data.data;
  },

  createRubrik: async (payload: {
    nama: string;
    tipe?: "SETORAN" | "UJIAN";
    is_default?: boolean;
  }): Promise<RubrikTemplate> => {
    const res = await axiosClient.post<ApiResponse<RubrikTemplate>>("/rubrik", payload);
    return res.data.data;
  },

  updateRubrik: async (
    id: number,
    payload: { nama?: string; tipe?: "SETORAN" | "UJIAN"; is_default?: boolean }
  ): Promise<RubrikTemplate> => {
    const res = await axiosClient.put<ApiResponse<RubrikTemplate>>(`/rubrik/${id}`, payload);
    return res.data.data;
  },

  deleteRubrik: async (id: number): Promise<void> => {
    await axiosClient.delete(`/rubrik/${id}`);
  },

  addKriteria: async (
    rubrikId: number,
    payload: { nama: string; bobot: number; urutan?: number; skala_min?: number; skala_max?: number }
  ): Promise<RubrikKriteria> => {
    const res = await axiosClient.post<ApiResponse<RubrikKriteria>>(`/rubrik/${rubrikId}/kriteria`, payload);
    return res.data.data;
  },

  updateKriteria: async (
    rubrikId: number,
    kriteriaId: number,
    payload: { nama?: string; bobot?: number; urutan?: number; skala_min?: number; skala_max?: number }
  ): Promise<RubrikKriteria> => {
    const res = await axiosClient.put<ApiResponse<RubrikKriteria>>(
      `/rubrik/${rubrikId}/kriteria/${kriteriaId}`,
      payload
    );
    return res.data.data;
  },

  deleteKriteria: async (rubrikId: number, kriteriaId: number): Promise<void> => {
    await axiosClient.delete(`/rubrik/${rubrikId}/kriteria/${kriteriaId}`);
  },

  linkKategoriRubrik: async (rubrikId: number, idKategori: number): Promise<unknown> => {
    const res = await axiosClient.post<ApiResponse<unknown>>(`/rubrik/${rubrikId}/kategori`, {
      id_kategori: idKategori,
    });
    return res.data.data;
  },

  unlinkKategoriRubrik: async (rubrikId: number, kategoriId: number): Promise<unknown> => {
    const res = await axiosClient.delete<ApiResponse<unknown>>(`/rubrik/${rubrikId}/kategori/${kategoriId}`);
    return res.data.data;
  },

  // ── Snapshot Progres Harian ──────────────────────────────────────────────
  getSantriSnapshotChart: async (santriId: number, days = 30): Promise<SnapshotChartPoint[]> => {
    const res = await axiosClient.get<
      ApiResponse<SnapshotChartPoint[] | { santri?: unknown; data?: SnapshotChartPoint[] }>
    >(`/santri/${santriId}/snapshots/chart`, { params: { days } });
    const raw = res.data?.data;
    if (Array.isArray(raw)) return raw;
    if (raw && Array.isArray((raw as { data?: SnapshotChartPoint[] }).data)) {
      return (raw as { data: SnapshotChartPoint[] }).data;
    }
    return [];
  },

  generateDailySnapshot: async (payload?: { tanggal?: string }): Promise<{ generated_count: number }> => {
    const res = await axiosClient.post<ApiResponse<{ generated_count: number }>>(
      "/snapshot/daily",
      payload || {}
    );
    return res.data.data;
  },
};
