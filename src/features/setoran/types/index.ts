// Export semua type yang dibutuhkan
export type KategoriSetoran =
  | "HAFALAN"
  | "MURAJAAH"
  | "ZIYADAH"
  | "INTENS"
  | "BACAAN";

export type JenisKontenSetoran =
  | "QURAN"
  | "HADITS"
  | "DOA_DZIKIR"
  | "MATAN"
  | "CUSTOM";

export type JenisKesalahan =
  | "LUPA"
  | "TAJWID"
  | "MAKHRAJ"
  | "HARAKAT"
  | "WAQAF";

export interface SetoranKesalahanAyatInput {
  id_ayat_global: number;
  jenis_kesalahan: JenisKesalahan;
  catatan?: string | null;
  surah_name?: string;
  nomor_ayat?: number;
  halaman?: number | null;
}

export interface SetoranKesalahanAyatItem {
  id_kesalahan?: number;
  id_setoran?: number;
  id_ayat_global: number;
  jenis_kesalahan: JenisKesalahan;
  catatan?: string | null;
  ayat?: {
    id_ayat_global: number;
    id_surat: number;
    nomor_ayat: number;
    halaman?: number | null;
    surah?: {
      nama_latin: string;
    };
  };
}

export interface SetoranAudioRecord {
  id_audio: number;
  mime_type: string;
  duration_sec: number;
  created_at: string;
  retention_until: string;
}

export interface SetoranAudioUploadInput {
  storage_key: string;
  mime_type: string;
  duration_sec: number;
}

export interface WorkspaceTargetProgress {
  id_target: number;
  nama_target: string;
  tipe: "HARIAN" | "MINGGUAN" | "BULANAN" | "SEMESTER" | "GLOBAL";
  satuan: "BARIS" | "HALAMAN" | "AYAT" | "JUZ";
  arah: "MAJU" | "MUNDUR" | "BEBAS";
  nilai_target: number;
  capaian: number | null;
  persentase: number | null;
  periode_label: string;
}

export interface WorkspaceSetoranSnapshot {
  id_setoran: number;
  id_kategori: number;
  juz?: number | null;
  surat?: string | null;
  ayat?: string | null;
  nama_kitab?: string | null;
  nomor_hadits?: string | null;
  judul_materi?: string | null;
  taqwim?: number | null;
  start_surat_id?: number | null;
  start_ayat?: number | null;
  end_surat_id?: number | null;
  end_ayat?: number | null;
  start_page?: number | null;
  start_line?: number | null;
  end_page?: number | null;
  end_line?: number | null;
  total_baris?: number | null;
  tanggal_setoran?: string;
  updated_at?: string;
}

export interface WorkspaceSantriItem {
  id_santri: number;
  nama_santri: string;
  nomor_induk_santri?: string | null;
  nis?: string | null;
  id_halaqah: number | null;
  name_halaqah: string | null;
  absensi_status: "HADIR" | "IZIN" | "SAKIT" | "ALFA" | "TERLAMBAT" | null;
  sudah_setor: boolean;
  setoran_hari_ini: WorkspaceSetoranSnapshot | null;
  setoran_terakhir: WorkspaceSetoranSnapshot | null;
  target_progress: WorkspaceTargetProgress | null;
}

export interface WorkspaceContextResponse {
  tanggal: string;
  id_sesi: number | null;
  id_kategori: number | null;
  id_halaqah: number | null;
  audio_storage_configured: boolean;
  halaqah_options: Array<{ id_halaqah: number; name_halaqah: string }>;
  summary: {
    total_santri: number;
    sudah_setor: number;
    belum_setor: number;
    hadir: number;
    izin: number;
    sakit: number;
    alfa: number;
    terlambat: number;
  };
  items: WorkspaceSantriItem[];
}

// ─────────────────────────────────────────────
// UmmahAPI — Mushaf Page Types
// ─────────────────────────────────────────────

export interface MushafWord {
  position: number;
  text_uthmani: string;
  text_uthmani_tajweed: string;
  line_number: number;
  char_type_name: "word" | "end" | "hizb" | "sajdah";
  verse_key: string;
  surah_number: number;
  ayah_number: number;
}

export interface MushafPage {
  page: number;
  total_pages: number;
  lines_per_page: number;
  total_words: number;
  words: MushafWord[];
}

export interface MushafPageResponse {
  success: boolean;
  service: string;
  data: MushafPage;
  timestamp: string;
}

/** Seleksi posisi ayat dari Mushaf interaktif */
export interface MushafSelection {
  startSurahNumber: number;
  startSurahName: string;
  startAyah: number;
  startPage: number;
  startLine: number;
  endSurahNumber: number;
  endSurahName: string;
  endAyah: number;
  endPage: number;
  endLine: number;
  totalBaris: number;
  isPartialAyah?: boolean;
  startWordPosition?: number;
  endWordPosition?: number;
  startWordText?: string;
  endWordText?: string;
}

// ─────────────────────────────────────────────
// Setoran Payload & Nilai Kriteria
// ─────────────────────────────────────────────

export interface SetoranNilaiKriteriaItem {
  id_setoran_nilai?: number;
  id_setoran?: number;
  id_kriteria: number;
  nilai: number;
  catatan?: string | null;
  kriteria?: {
    id_kriteria: number;
    nama: string;
    bobot: number;
    urutan: number;
    skala_min: number;
    skala_max: number;
  };
}

export interface SetoranPayload {
  id_santri: number;
  id_sesi?: number;
  juz?: number | null;
  surat?: string | null;
  ayat?: string | null;
  nama_kitab?: string | null;
  nomor_hadits?: string | null;
  judul_materi?: string | null;
  id_kategori: number;
  tanggal_setoran?: string;
  taqwim?: number | null;
  keterangan?: string;
  start_surat_id?: number;
  start_ayat?: number;
  end_surat_id?: number;
  end_ayat?: number;
  // Mushaf page & line tracking (opsional, dari UmmahAPI)
  start_page?: number;
  start_line?: number;
  end_page?: number;
  end_line?: number;
  total_baris?: number;
  custom_values?: Record<string, any> | null;
  nilai_kriteria?: {
    id_kriteria: number;
    nilai: number;
    catatan?: string;
  }[];
  kesalahan_ayat?: Array<{
    id_ayat_global: number;
    jenis_kesalahan: JenisKesalahan;
    catatan?: string | null;
  }>;
  audio_records?: SetoranAudioUploadInput[];
  remove_audio_ids?: number[];
}


export interface SetoranRecord {
  id_setoran: number;
  id_santri: number;
  id_sesi?: number;
  tanggal_setoran: string;
  juz: number;
  surat: string;
  ayat: string;
  nama_kitab?: string | null;
  nomor_hadits?: string | null;
  judul_materi?: string | null;
  id_kategori: number;
  kategori?: {
    id_kategori: number;
    nama_kategori: string;
    jenis_kategori?: string;
    jenis_konten?: JenisKontenSetoran;
    perlu_validasi_urutan?: boolean;
  };
  taqwim: number;
  keterangan: string;
  nilai: number;
  nilai_akhir?: number | null;
  nilai_kriteria?: SetoranNilaiKriteriaItem[];
  kesalahan_ayat?: SetoranKesalahanAyatItem[];
  audio_records?: SetoranAudioRecord[];
  _count?: {
    kesalahan_ayat: number;
    audio_records: number;
  };
  santri?: {
    nama_santri: string;
    id_sekolah?: number;
    halaqah?: {
      name_halaqah: string;
    };
  };
  is_valid_sequence?: boolean;
  start_surat_id?: number | null;
  start_ayat?: number | null;
  end_surat_id?: number | null;
  end_ayat?: number | null;
  start_page?: number | null;
  start_line?: number | null;
  end_page?: number | null;
  end_line?: number | null;
  total_baris?: number | null;
  startPage?: number | null;
  endPage?: number | null;
  totalBaris?: number | null;
  custom_values?: Record<string, any> | null;
}

export interface SetoranFormFields {
  id_santri: number;
  id_sesi?: number;
  juz: number;
  id_kategori: number;
  surat_mulai?: string;
  ayat_mulai?: number;
  surat_selesai?: string;
  ayat_selesai?: number;
  nama_kitab?: string;
  nomor_hadits?: string;
  judul_materi?: string;
  tanggal_setoran: string;
  taqwim?: number;
  keterangan?: string;
  custom_values?: Record<string, any>;
  nilai_kriteria?: Record<number, number>;
}

export interface DateFilter { month: number | null; year: number | null; }
export interface SetoranItem {
  id_setoran: number;
  id_santri: number;
  id_sesi?: number | null;
  tanggal_setoran: string;
  juz: number;
  surat: string;
  ayat: string;
  nama_kitab?: string | null;
  nomor_hadits?: string | null;
  judul_materi?: string | null;
  id_kategori: number;
  kategori: {
    id_kategori: number;
    nama_kategori: string;
    jenis_kategori?: string;
    jenis_konten?: JenisKontenSetoran;
    perlu_validasi_urutan?: boolean;
  };
  taqwim?: number | null;
  keterangan?: string | null;
  nilai?: number | null;
  nilai_kriteria?: SetoranNilaiKriteriaItem[];
  kesalahan_ayat?: SetoranKesalahanAyatItem[];
  audio_records?: SetoranAudioRecord[];
  _count?: {
    kesalahan_ayat: number;
    audio_records: number;
  };
  custom_values?: Record<string, any> | null;
  created_at?: string;
  updated_at?: string;
  deleted_at?: string | null;
  santri?: {
    id_santri: number;
    nama_santri: string;
    halaqah?: {
      id_halaqah: number;
      name_halaqah: string;
      user?: {
        name: string;
      } | null;
    } | null;
  } | null;
  is_valid_sequence?: boolean;
  start_page?: number | null;
  start_line?: number | null;
  end_page?: number | null;
  end_line?: number | null;
  total_baris?: number | null;
}

export interface GroupedSantriItem {
  nama: string;
  setoran: SetoranItem[];
  stats: Record<string, number>;
}

export interface GroupedHalaqahItem {
  name: string;
  muhafizName?: string;
  totalHafalan: number;
  totalMurajaah: number;
  totalZiyadah?: number;
  santriGroup: Record<number, GroupedSantriItem>;
}

export interface GroupedData {
  [halaqahName: string]: GroupedHalaqahItem;
}

export interface EmptyStateProps { isFilterActive?: boolean; message?: string; icon?: React.ReactNode; }
export interface HalaqahSelectorProps { halaqahNames: string[]; activeHalaqah: string; onHalaqahChange: (h: string) => void; }
export interface PeriodSelectorProps { selectedMonth: number | null; selectedYear: number | null; onMonthChange: (m: number | null) => void; onYearChange: (y: number | null) => void; }
export interface SantriAccordionProps { santriGroup: Record<number, GroupedSantriItem>; data?: unknown; halaqahName: string; }

export interface LaporanRange {
  start_global: number;
  end_global: number;
  total_ayat: number;
  start_surah: string;
  start_ayat: number;
  end_surah: string;
  end_ayat: number;
}

export interface LaporanKategoriItem {
  kategori: KategoriSetoran;
  total_ayat: number;
  ranges: LaporanRange[];
}

export interface LaporanHafalanData {
  id_santri: number;
  nama_santri: string;
  laporan: LaporanKategoriItem[];
}
