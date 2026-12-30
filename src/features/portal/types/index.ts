export interface VerifyPortalPayload {
  slug_sekolah: string;
  nis: string;
  no_telepon: string;
}

export interface RequestPortalOtpPayload {
  slug_sekolah: string;
  nis: string;
  no_telepon: string;
}

export interface RequestPortalOtpResponse {
  expires_in: number;
  channel: string;
}

export interface VerifyPortalOtpPayload {
  slug_sekolah: string;
  nis: string;
  otp: string;
}

export interface PortalSessionSantri {
  id_santri: number;
  nama_santri: string;
  nomor_induk_santri: string;
}

export interface PortalSessionWali {
  id_wali: number;
  nama_wali: string;
  hubungan: string;
}

export interface PortalSessionSekolah {
  id_sekolah: number;
  nama_sekolah: string;
  slug: string;
}

export interface PortalSessionData {
  token: string;
  santri: PortalSessionSantri;
  wali: PortalSessionWali;
  sekolah: PortalSessionSekolah;
}

export interface PortalSantriProfile {
  id_santri: number;
  nama_santri: string;
  nomor_induk_santri: string;
  nomor_telepon?: string | null;
  jenis_kelamin?: string | null;
  halaqah?: {
    id_halaqah: number;
    name_halaqah?: string;
    nama_halaqah?: string;
  } | null;
  sekolah?: {
    id_sekolah: number;
    nama_sekolah: string;
    slug: string;
    logo_url?: string | null;
  } | null;
  target?: {
    id_target: number;
    nama_target: string;
    tipe: string;
    nilai_target: number;
    satuan: string;
    start_juz?: number | null;
    end_juz?: number | null;
  } | null;
  wali?: Array<{
    id_wali: number;
    nama_wali: string;
    hubungan: string;
    no_telepon?: string | null;
  }>;
}

export interface PortalProgressSummary {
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
}

export interface PortalProgressRecord {
  id_progress: number;
  id_santri: number;
  id_surat?: number;
  surat_ke?: number;
  nama_surat?: string;
  status: "BELUM" | "PROSES" | "SELESAI" | "LANCAR" | string;
  ayat_terakhir?: number | null;
  total_pengulangan: number;
  last_setoran: string | null;
  last_murajaah: string | null;
}

export interface PortalProgressResponse {
  summary: PortalProgressSummary;
  daftar_progress: PortalProgressRecord[];
}

export interface PortalSetoranKriteriaNilai {
  id_nilai: number;
  nilai: number;
  kriteria?: {
    id_kriteria?: number;
    nama?: string;
    nama_kriteria?: string;
    bobot?: number;
  };
}

export interface PortalSetoranRecord {
  id_setoran: number;
  tanggal?: string;
  tanggal_setoran?: string;
  surat?: string | null;
  ayat?: string | null;
  start_surat_id?: number | null;
  start_ayat?: number | null;
  end_surat_id?: number | null;
  end_ayat?: number | null;
  surat_mulai?: number;
  nama_surat_mulai?: string;
  ayat_mulai?: number;
  surat_selesai?: number;
  nama_surat_selesai?: string;
  ayat_selesai?: number;
  nilai?: string | null;
  keterangan?: string | null;
  kategori?: {
    id_kategori: number;
    nama_kategori: string;
  } | null;
  muhafiz?: {
    id_user: number;
    name: string;
  } | null;
  nilai_kriteria?: PortalSetoranKriteriaNilai[];
}

export interface PortalPagination {
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export interface PortalSetoranResponse {
  data: PortalSetoranRecord[];
  pagination: PortalPagination;
}

export interface PortalAbsensiRecord {
  id_absensi: number;
  tanggal: string;
  status: "HADIR" | "IZIN" | "SAKIT" | "ALFA" | string;
  keterangan?: string | null;
  sesi?: {
    id_sesi?: number;
    nama_sesi: string;
  } | null;
}

export interface PortalAbsensiSummary {
  hadir: number;
  izin: number;
  sakit: number;
  alfa: number;
  total: number;
}

export interface PortalAbsensiResponse {
  data: PortalAbsensiRecord[];
  summary: PortalAbsensiSummary;
  pagination: PortalPagination;
}

export interface PortalUjianRecord {
  id_hasil: number;
  nilai_akhir?: number | null;
  is_lulus?: boolean;
  predikat?: string;
  status_kelulusan?: string | null;
  catatan?: string | null;
  created_at: string;
  tipe_percobaan?: "UTAMA" | "REMEDIAL" | "SUSULAN" | string;
  revisi_ke?: number;
  jadwal?: {
    id_jadwal: number;
    judul_jadwal: string;
    tanggal_ujian: string;
    status: string;
    template?: {
      nama_template: string;
      tipe_ujian: string;
      jenis_ujian?: string;
      metode_penilaian?: string;
    } | null;
  } | null;
  detail_jawaban?: Array<{
    id_detail?: number;
    nomor_soal: number;
    soal_detail?: {
      start_juz?: number | null;
      end_juz?: number | null;
      start_surat_id?: number | null;
      start_ayat?: number | null;
      end_surat_id?: number | null;
      end_ayat?: number | null;
      total_halaman?: number | null;
      deskripsi_soal?: string;
    } | null;
  }>;
  muhafiz?: {
    id_user: number;
    name: string;
  } | null;
  nilai_rubrik?: Array<{
    id_nilai: number;
    nilai: number;
    kriteria?: {
      id_kriteria?: number;
      nama?: string;
      nama_kriteria?: string;
    } | null;
  }>;
}

export interface PortalRaporRecord {
  id_rapor: number;
  judul: string;
  periode_awal: string;
  periode_akhir: string;
  published_at?: string | null;
  catatan_muhafiz?: string | null;
  catatan_wali?: string | null;
  semester?: { id_semester: number; nama: string } | null;
  tahun_ajaran?: { id_tahun_ajaran: number; nama: string } | null;
  pembuat?: { id_user: number; name: string } | null;
}

export interface PortalIjazahRecord {
  id_ijazah: number;
  nomor_ijazah: string;
  total_juz: number;
  predikat: string;
  tanggal_diterbitkan: string;
  penandatangan?: { id_user: number; name: string } | null;
  hasil_ujian?: {
    id_hasil: number;
    nilai_akhir?: number | null;
    predikat?: string | null;
    jadwal?: { judul_jadwal?: string | null } | null;
  } | null;
}

export interface PortalPengumumanRecord {
  id_pengumuman: number;
  judul: string;
  isi: string;
  prioritas: "NORMAL" | "PENTING" | "URGENT" | string;
  is_pinned: boolean;
  created_at: string;
  creator?: { id_user: number; name: string } | null;
}
