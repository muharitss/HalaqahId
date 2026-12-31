export type StatusProgress = "BELUM" | "PROSES" | "SELESAI" | "LANCAR";

export interface JuzProgressItem {
  juz: number;
  status: "BELUM" | "PROSES" | "SELESAI";
  persentase: number;
  total_surat: number;
  total_surat_selesai: number;
  total_surat_proses: number;
  total_surat_belum: number;
}

export interface KhatamProjectionData {
  status: "KHATAM" | "PROYEKSI_TERSEDIA" | "BELUM_CUKUP_DATA";
  sumber: "SNAPSHOT" | "SETORAN_30_HARI" | "BELUM_ADA";
  sisa_halaman: number;
  halaman_per_hari: number;
  halaman_per_pekan: number;
  estimasi_hari: number | null;
  estimasi_tanggal_khatam: string | null;
}

export interface SurahProgressItem {
  id_surat: number;
  nama_surat: string;
  nama_latin: string;
  jumlah_ayat: number;
  tempat_turun: string | null;
  arti: string | null;
  juz_list?: number[];
  status: StatusProgress;
  persentase: number;
  ayat_terakhir: number | null;
  halaman_terakhir: number | null;
  total_pengulangan: number;
  last_setoran: string | null;
  last_murajaah: string | null;
  updated_at: string | null;
}

export interface ProgressSummaryData {
  santri: {
    id_santri: number;
    nama_santri: string;
    halaqah: string | null;
  };
  summary: {
    total_surat_selesai: number;
    total_surat_lancar: number;
    total_surat_proses: number;
    total_surat_belum: number;
    total_juz_selesai: number;
    daftar_juz_selesai: number[];
    total_halaman_selesai: number;
    total_ayat_selesai: number;
    persentase_keseluruhan: number;
    last_setoran: string | null;
    last_murajaah: string | null;
    juz_breakdown?: JuzProgressItem[];
    proyeksi_khatam?: KhatamProjectionData;
  };
}

export interface UpdateProgressPayload {
  status?: StatusProgress;
  persentase?: number;
  ayat_terakhir?: number | null;
  halaman_terakhir?: number | null;
  total_pengulangan?: number;
  last_setoran?: string | null;
  last_murajaah?: string | null;
}

export interface BackfillProgressResult {
  total_santri: number;
  total_surat_updated: number;
}
