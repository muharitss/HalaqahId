export type StatusGelombangPpdb = "DRAFT" | "DIBUKA" | "DITUTUP" | "ARSIP";

export type StatusPendaftarPpdb =
  | "BARU_MASUK"
  | "DAFTAR_TUNGGU"
  | "PERLU_REVISI_BERKAS"
  | "BERKAS_TERVERIFIKASI"
  | "TERJADWAL_TES"
  | "SELESAI_TES"
  | "LULUS"
  | "CADANGAN"
  | "TIDAK_LULUS"
  | "TERKONVERSI";

export type ModeTesPpdb = "OFFLINE" | "ONLINE_WA" | "ONLINE_ZOOM";

export type TingkatBacaanPpdb =
  | "PRA_IQRA"
  | "IQRA_UMMI_TILAWATI"
  | "ALQURAN_TERBATA"
  | "ALQURAN_LANCAR";

export type RekomendasiKeputusanPpdb = "LULUS" | "CADANGAN" | "TIDAK_LULUS";

export type BerkasKey = "kk" | "akta" | "foto" | "bukti_transfer";
export type BerkasRequirement = "WAJIB" | "OPSIONAL" | "NONAKTIF";

export interface AturanBerkasConfig {
  kk: BerkasRequirement;
  akta: BerkasRequirement;
  foto: BerkasRequirement;
  bukti_transfer: BerkasRequirement;
}

export interface BerkasItem {
  url: string;
  nama_file: string;
  mime_type?: string;
  uploaded_at?: string;
}

export type BerkasJson = Partial<Record<BerkasKey, BerkasItem>>;

export interface PpdbProgramQuotaSummary {
  id_kuota: number;
  id_program: number;
  nama_program: string;
  deskripsi_singkat: string | null;
  usia_min: number | null;
  usia_maks: number | null;
  kuota_maks: number;
  terisi: number;
  sisa_kursi: number;
  is_full: boolean;
  aktif_daftar_tunggu: boolean;
  waitlist_count: number;
  urutan: number;
}

export interface PpdbPublicMicrositeData {
  sekolah: {
    id_sekolah: number;
    nama_sekolah: string;
    nama_singkat: string | null;
    slug: string | null;
    logo_url: string | null;
    alamat: string | null;
    kota: string | null;
    provinsi: string | null;
    whatsapp: string | null;
    email: string;
  };
  brand: {
    nama_aplikasi: string | null;
    warna_primer: string | null;
    logo_url: string | null;
  } | null;
  terminology: Record<string, string>;
  wave: {
    id_gelombang: number;
    nama_gelombang: string;
    kode_gelombang: string;
    tanggal_buka: string;
    tanggal_tutup: string;
    status: StatusGelombangPpdb;
    aturan_berkas: AturanBerkasConfig;
    catatan_publik: string | null;
  } | null;
  upcoming_wave: {
    nama_gelombang: string;
    tanggal_buka: string;
    tanggal_tutup: string;
    aturan_berkas: AturanBerkasConfig;
  } | null;
  programs: PpdbProgramQuotaSummary[];
}

export interface PpdbRegisterReceipt {
  no_registrasi: string;
  status: StatusPendaftarPpdb;
  urutan_daftar_tunggu: number | null;
  nama_lengkap: string;
  program: string;
  jenis_kelamin: "LAKI_LAKI" | "PEREMPUAN";
  nama_wali: string;
  hubungan_wali: string;
  no_wa_masked: string;
  wa_sent: boolean;
  wa_link: string | null;
  status_url: string;
  created_at: string;
}

export interface PpdbStatusTimelineItem {
  step: number;
  label: string;
  state: "done" | "active" | "warning" | "pending";
  meta: string;
}

export interface PpdbPublicStatusData {
  no_registrasi: string;
  nama_lengkap: string;
  jenis_kelamin: "LAKI_LAKI" | "PEREMPUAN";
  nama_gelombang: string;
  program_pilihan: string;
  nama_wali: string;
  no_wa_masked: string;
  status: StatusPendaftarPpdb;
  urutan_daftar_tunggu: number | null;
  revisi_berkas_fields: BerkasKey[];
  catatan_revisi: string | null;
  berkas_status: Record<
    BerkasKey,
    { uploaded: boolean; nama_file: string | null; needs_revision: boolean }
  >;
  sesi_tes: {
    tanggal: string;
    jam_mulai: string;
    jam_selesai: string;
    mode: ModeTesPpdb;
    mode_label: string;
    lokasi_atau_link: string | null;
    nama_penguji: string;
  } | null;
  hasil: {
    program: string;
    level: string | null;
    halaqah: string | null;
    nis: string | null;
  } | null;
  timeline: PpdbStatusTimelineItem[];
  wa_panitia_link: string | null;
}

export interface PpdbTestSession {
  id_sesi_tes: number;
  id_gelombang: number;
  id_penguji: number;
  tanggal: string;
  jam_mulai: string;
  jam_selesai: string;
  mode: ModeTesPpdb;
  mode_label: string;
  lokasi_atau_link: string | null;
  kapasitas_peserta: number;
  terisi: number;
  sisa_slot: number;
  penguji: { id_user: number; name: string };
}

export interface PpdbPenilaian {
  id_penilaian: number;
  tingkat_bacaan_awal: TingkatBacaanPpdb;
  detail_jilid: string | null;
  skor_makhraj: number;
  skor_tajwid: number;
  skor_kelancaran: number;
  hafalan_awal_juz: number;
  hafalan_awal_surah: string | null;
  catatan_penguji: string | null;
  rekomendasi_keputusan: RekomendasiKeputusanPpdb;
}

export interface PpdbApplicant {
  id_pendaftar: number;
  no_registrasi: string;
  status: StatusPendaftarPpdb;
  urutan_daftar_tunggu: number | null;
  nama_lengkap: string;
  nama_panggilan: string | null;
  jenis_kelamin: "LAKI_LAKI" | "PEREMPUAN";
  tempat_lahir: string | null;
  tanggal_lahir: string | null;
  alamat: string | null;
  asal_sekolah: string | null;
  catatan_khusus: string | null;
  nama_wali: string;
  hubungan_wali: string;
  no_wa_wali: string;
  email_wali: string | null;
  berkas_json: BerkasJson | null;
  revisi_berkas_fields: BerkasKey[] | null;
  catatan_revisi: string | null;
  id_sesi_tes: number | null;
  rekomendasi_program_id: number | null;
  rekomendasi_level_id: number | null;
  rekomendasi_halaqah_id: number | null;
  wa_pengumuman_terkirim_at: string | null;
  converted_santri_id: number | null;
  created_at: string;
  kuota_program: {
    id_kuota: number;
    id_program: number;
    program: { id_program: number; nama_program: string };
  };
  sesi_tes: {
    id_sesi_tes: number;
    tanggal: string;
    jam_mulai: string;
    jam_selesai: string;
    mode: ModeTesPpdb;
    lokasi_atau_link: string | null;
    penguji: { id_user: number; name: string };
  } | null;
  penilaian: PpdbPenilaian | null;
  rekomendasi_program: { id_program: number; nama_program: string } | null;
  rekomendasi_level: { id_level: number; nama_level: string } | null;
  rekomendasi_halaqah: { id_halaqah: number; name_halaqah: string } | null;
  converted_santri?: { id_santri: number; nomor_induk_santri: string | null } | null;
}

export interface PpdbHalaqahCapacity {
  id_halaqah: number;
  name_halaqah: string;
  jenis: string;
  muhafiz_name: string | null;
  kapasitas_maks: number | null;
  santri_aktif: number;
  terreservasi_ppdb: number;
  sisa_kursi: number | null;
  gender_hint: "LAKI_LAKI" | "PEREMPUAN" | "CAMPUR";
}

export interface PpdbProgramOption {
  id_program: number;
  nama_program: string;
  deskripsi?: string | null;
  levels: Array<{
    id_level: number;
    nama_level: string;
    urutan: number;
    target_juz_min: number | null;
    target_juz_max: number | null;
  }>;
}

export interface PpdbWave {
  id_gelombang: number;
  id_tahun_ajaran: number;
  nama_gelombang: string;
  kode_gelombang: string;
  tanggal_buka: string;
  tanggal_tutup: string;
  status: StatusGelombangPpdb;
  aturan_berkas: AturanBerkasConfig;
  catatan_publik: string | null;
  tahun_ajaran?: { id_tahun_ajaran: number; nama: string; is_aktif: boolean };
  kuota_program?: PpdbProgramQuotaSummary[];
  _count?: { pendaftar: number; sesi_tes: number };
  microsite_url?: string | null;
}

export interface PpdbPipelineData {
  sekolah: { id_sekolah: number; nama_sekolah: string; slug: string | null; whatsapp: string | null } | null;
  microsite_url: string | null;
  wave: PpdbWave | null;
  summary: {
    total_pendaftar: number;
    kuota_total: number;
    sisa_kuota: number;
    menunggu_verifikasi: number;
    perlu_revisi: number;
    siap_konversi: number;
  };
  counts_by_status: Record<string, number>;
  applicants: PpdbApplicant[];
  programs: PpdbProgramQuotaSummary[];
  sessions: PpdbTestSession[];
}

export interface PpdbExaminerQueueData {
  sessions: PpdbTestSession[];
  queue: PpdbApplicant[];
  programs: PpdbProgramOption[];
  halaqahs: PpdbHalaqahCapacity[];
  examiners: Array<{ id_user: number; name: string; role: string }>;
}

export interface PpdbRecommendationResult {
  rata_rata_skor: number;
  rekomendasi_program_id: number | null;
  rekomendasi_program_nama: string | null;
  rekomendasi_level_id: number | null;
  rekomendasi_level_nama: string | null;
  rekomendasi_halaqah_id: number | null;
  rekomendasi_halaqah_nama: string | null;
  rekomendasi_keputusan: RekomendasiKeputusanPpdb;
  alasan: string;
  halaqah_kandidat: PpdbHalaqahCapacity[];
}

export interface PpdbConversionCandidate {
  id_pendaftar: number;
  no_registrasi: string;
  nama_lengkap: string;
  jenis_kelamin: "LAKI_LAKI" | "PEREMPUAN";
  status: StatusPendaftarPpdb;
  nama_wali: string;
  no_wa_wali: string;
  program_nama: string;
  level_nama: string | null;
  rekomendasi_halaqah_id: number | null;
  halaqah_nama: string | null;
  halaqah_sisa_kursi: number | null;
  preview_nis: string;
  wa_pengumuman_terkirim_at: string | null;
  wa_message_preview: string;
  wa_link: string | null;
  converted_santri_id: number | null;
}

export interface PpdbConversionPreviewData {
  wa_provider: string;
  saas_quota: {
    current_santri: number;
    batas_santri: number | null;
    remaining_slots: number | null;
    plan_name: string | null;
  };
  halaqahs: PpdbHalaqahCapacity[];
  candidates: PpdbConversionCandidate[];
}

export interface PpdbWavesListData {
  sekolah: { id_sekolah: number; nama_sekolah: string; slug: string | null } | null;
  waves: PpdbWave[];
  tahun_ajaran_options: Array<{ id_tahun_ajaran: number; nama: string; is_aktif: boolean }>;
  program_options: Array<{ id_program: number; nama_program: string; deskripsi: string | null }>;
}
