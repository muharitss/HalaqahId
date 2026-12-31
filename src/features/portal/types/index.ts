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
    timezone?: string;
  } | null;
  target?: {
    id_target: number;
    id_kategori?: number | null;
    nama_target: string;
    tipe: string;
    nilai_target: number;
    satuan: string;
    hari_aktif?: string | null;
    arah?: string | null;
    deskripsi?: string | null;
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

export interface PortalSetoranKesalahanItem {
  id_kesalahan?: number;
  id_ayat_global: number;
  jenis_kesalahan: "LUPA" | "TAJWID" | "MAKHRAJ" | "HARAKAT" | "WAQAF" | string;
  catatan?: string | null;
  ayat?: {
    id_ayat_global: number;
    id_surat: number;
    nomor_ayat: number;
    halaman?: number | null;
    surah?: {
      nama_latin: string;
    } | null;
  } | null;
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
  kesalahan_ayat?: PortalSetoranKesalahanItem[];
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
  is_read?: boolean;
  creator?: { id_user: number; name: string } | null;
}

export type PortalIzinJenis = "SAKIT" | "IZIN" | "KELUARGA" | "LAINNYA";
export type PortalIzinStatus = "PENDING" | "DISETUJUI" | "DITOLAK";
export type PortalAbsensiSyncStatus =
  | "MENUNGGU_PERSETUJUAN"
  | "TERCATAT_SAKIT"
  | "TERCATAT_IZIN"
  | "TIDAK_TERCATAT";

export interface PortalIzinRecord {
  id_izin: number;
  id_santri?: number;
  jenis: PortalIzinJenis;
  alasan: string;
  status: PortalIzinStatus;
  catatan_approval?: string | null;
  tanggal_mulai: string;
  tanggal_selesai: string;
  created_at?: string;
  absensi_sync_status: PortalAbsensiSyncStatus;
  approver?: { id_user: number; name: string; role: string } | null;
}

export interface PortalIzinListResponse {
  data: PortalIzinRecord[];
  summary: {
    total: number;
    pending: number;
    disetujui: number;
    ditolak: number;
  };
}

export interface PortalCreateIzinPayload {
  jenis: PortalIzinJenis;
  alasan: string;
  tanggal_mulai: string;
  tanggal_selesai: string;
}

export interface PortalDigestDailyItem {
  date: string;
  label: string;
  count: number;
  total_baris: number;
}

export interface PortalDigestTeacherNote {
  id_setoran: number;
  tanggal: string;
  materi: string;
  kategori: string;
  muhafiz_name: string | null;
  catatan: string;
}

export interface PortalWeeklyDigest {
  periode_mulai: string;
  periode_selesai: string;
  timezone: string;
  santri_name: string;
  halaqah_name: string | null;
  muhafiz_name: string | null;
  setoran: {
    total_7d: number;
    previous_7d: number;
    delta: number;
    trend: "NAIK" | "STABIL" | "TURUN";
    ziyadah_count: number;
    murajaah_count: number;
    total_baris_7d: number;
    active_days_7d: number;
    daily_breakdown: PortalDigestDailyItem[];
  };
  kehadiran: {
    total_sesi: number;
    hadir: number;
    izin: number;
    sakit: number;
    alfa: number;
    rate_percent: number | null;
  };
  catatan_ustadz: PortalDigestTeacherNote[];
  izin_summary: {
    pending: number;
    disetujui: number;
    ditolak: number;
  };
  izin_terbaru: Array<{
    id_izin: number;
    jenis: PortalIzinJenis;
    status: PortalIzinStatus;
    alasan: string;
    tanggal_mulai: string;
    tanggal_selesai: string;
    catatan_approval: string | null;
    approver_name: string | null;
  }>;
  pengumuman_belum_dibaca: {
    count: number;
    items: Array<{
      id_pengumuman: number;
      judul: string;
      prioritas: string;
      is_pinned: boolean;
      created_at: string;
    }>;
  };
}

// ── Learning Hub & Self-Practice Types ──────────────────────────────────────

export interface PortalMurajaahQueueItem {
  id_surat: number;
  nama_surat: string;
  nama_arab: string | null;
  status: string;
  persentase: number;
  ayat_terakhir: number | null;
  jumlah_ayat: number | null;
  total_pengulangan: number;
  last_activity: string | null;
  days_since_review: number | null;
  srs_interval_days: number;
  srs_ease_factor: number;
  next_murajaah_due: string;
  days_overdue: number;
  due_status: "JATUH_TEMPO" | "SEGERA" | "TERJAGA";
  priority: "HIGH" | "MEDIUM" | "LOW";
  urgency_score: number;
  mistake_count: number;
  kesalahan_score: number;
  start_page: number;
  rekomendasi_porsi: string;
}

export interface PortalMurajaahSummary {
  jatuh_tempo: number;
  segera: number;
  terjaga: number;
  total_aktif: number;
}

export interface PortalActivityDay {
  date: string;
  count: number;
  total_baris: number;
  has_ziyadah: boolean;
  has_murajaah: boolean;
}

export interface PortalConsistencySummary {
  current_streak_days: number;
  longest_streak_days: number;
  active_days_last_7: number;
  active_days_last_30: number;
  total_setoran_7d: number;
  total_baris_7d: number;
  total_baris_30d: number;
  setoran_hari_ini: number;
  hari_aktif: number[] | null;
}

export interface PortalTargetProgress {
  id_target: number;
  nama_target: string;
  tipe: string;
  satuan: string;
  arah: string;
  nilai_target: number;
  capaian: number;
  persentase: number;
  sisa: number;
  status: "TERCAPAI" | "ON_TRACK" | "PERLU_KEJAR";
  periode_label: string;
  deskripsi: string | null;
}

export interface PortalFocusMistake {
  id_kesalahan: number;
  id_ayat_global: number;
  id_surat: number;
  nama_surat: string;
  nomor_ayat: number;
  halaman: number;
  jenis_kesalahan: string;
  catatan: string | null;
  tanggal_setoran: string;
  occurrence_count: number;
}

export interface PortalUpcomingUjian {
  id_jadwal: number;
  judul_jadwal: string;
  tanggal_ujian: string;
  days_until: number;
  nama_template: string | null;
  tipe_ujian: string | null;
  jenis_ujian: string | null;
}

export interface PortalMilestone {
  code: string;
  title: string;
  description: string;
  achieved: boolean;
  current: number;
  target: number;
}

export interface PortalLearningPlan {
  generated_at: string;
  timezone: string;
  murajaah_summary: PortalMurajaahSummary;
  murajaah_queue: PortalMurajaahQueueItem[];
  consistency: PortalConsistencySummary;
  activity_heatmap: PortalActivityDay[];
  target_progress: PortalTargetProgress | null;
  focus_mistakes: PortalFocusMistake[];
  upcoming_ujian: PortalUpcomingUjian[];
  milestones: PortalMilestone[];
}

export interface PortalMutasyabihatPair {
  id: string;
  surah1: string;
  surahId1: number;
  ayat1: number;
  text1: string;
  surah2: string;
  surahId2: number;
  ayat2: number;
  text2: string;
  catatanPerbedaan: string;
  is_in_hafalan: boolean;
  source: "CURATED_OR_EXACT_MATCH";
}

export interface PortalMushafWord {
  position: number;
  text_uthmani: string;
  text_uthmani_tajweed?: string;
  line_number: number;
  char_type_name: "word" | "end" | string;
  verse_key: string;
  surah_number: number;
  ayah_number: number;
}

export interface PortalMushafPage {
  page: number;
  mushaf: string;
  total_pages: number;
  lines_per_page: number;
  total_words: number;
  words: PortalMushafWord[];
}

export type SelfPracticeRating = "LANCAR" | "RAGU" | "ULANG";
export type LatihanMaskMode = "normal" | "sembunyi" | "awal_ayat" | "baris";
export type LatihanSubMode = "mushaf" | "sambung-ayat" | "mutasyabihat";

export interface SelfPracticeSession {
  id: string;
  mode: "mushaf" | "sambung-ayat";
  page: number;
  surah_id?: number;
  surah_name?: string;
  rating: SelfPracticeRating;
  total_items?: number;
  lancar_count?: number;
  completed_at: string;
}

export interface PracticeLaunchTarget {
  page: number;
  surahId?: number;
  mode?: LatihanSubMode;
  nonce: number;
}

export interface PortalTagihanPembayaran {
  id_pembayaran: number;
  nomor_kuitansi: string | null;
  nominal_bayar: number;
  metode: "TUNAI" | "TRANSFER_MANUAL" | "QRIS" | "VIRTUAL_ACCOUNT";
  status_verifikasi: "MENUNGGU" | "TERVERIFIKASI" | "DITOLAK" | "DIBATALKAN";
  bank_pengirim?: string | null;
  catatan?: string | null;
  alasan_tolak_atau_void?: string | null;
  tanggal_bayar: string;
  diverifikasi_at?: string | null;
}

export interface PortalTagihanItem {
  id_tagihan: number;
  nomor_tagihan: string;
  judul_tagihan: string;
  periode_bulan: string | null;
  jatuh_tempo: string;
  nominal_awal: number;
  nominal_potongan: number;
  nominal_netto: number;
  total_terbayar: number;
  sisa_tagihan: number;
  status: "BEASISWA" | "BELUM_BAYAR" | "MENUNGGU_VERIFIKASI" | "CICILAN" | "LUNAS" | "BATAL";
  keterangan_potongan: string | null;
  pembayaran: PortalTagihanPembayaran[];
}

export interface PortalTagihanResponse {
  label_spp: string;
  active_count: number;
  payment_info: {
    daftar_rekening_bank: Array<{ bank: string; nomor_rekening: string; atas_nama: string }>;
    online_payment_enabled: boolean;
    payment_gateway_provider: string;
    biaya_admin_ditanggung: string;
    kontak_bendahara_wa: string | null;
    nama_bendahara: string;
  };
  tagihan: PortalTagihanItem[];
}
