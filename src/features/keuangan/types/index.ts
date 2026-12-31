export type KategoriTagihan = "BULANAN" | "INSIDENTAL";
export type TipeKeringanan =
  | "BEASISWA_PENUH"
  | "SUBSIDI_NOMINAL"
  | "DISKON_PERSEN"
  | "DISKON_SAUDARA";
export type KategoriSosial =
  | "YATIM"
  | "DHUAFA"
  | "PRESTASI"
  | "ANAK_ASATIDZ"
  | "SAUDARA"
  | "LAINNYA";
export type StatusTagihan =
  | "BEASISWA"
  | "BELUM_BAYAR"
  | "MENUNGGU_VERIFIKASI"
  | "CICILAN"
  | "LUNAS"
  | "BATAL";
export type MetodePembayaranSantri =
  | "TUNAI"
  | "TRANSFER_MANUAL"
  | "QRIS"
  | "VIRTUAL_ACCOUNT";
export type StatusVerifikasiPembayaran =
  | "MENUNGGU"
  | "TERVERIFIKASI"
  | "DITOLAK"
  | "DIBATALKAN";
export type ModePaymentGatewaySekolah = "OFF" | "MIDTRANS" | "XENDIT";
export type PenanggungBiayaAdmin = "WALI" | "LEMBAGA";

export interface RekeningBankItem {
  bank: string;
  nomor_rekening: string;
  atas_nama: string;
}

export interface KonfigurasiKeuangan {
  id_sekolah: number;
  label_spp: string;
  daftar_rekening_bank: RekeningBankItem[];
  payment_gateway_provider: ModePaymentGatewaySekolah;
  has_gateway_credentials: boolean;
  biaya_admin_ditanggung: PenanggungBiayaAdmin;
  auto_reminder_h3: boolean;
  auto_reminder_due: boolean;
  template_wa_h3: string;
  template_wa_due: string;
  template_wa_kuitansi: string;
  template_wa_tolak: string;
  nama_penandatangan_kuitansi: string;
  jabatan_penandatangan: string;
}

export interface JenisTagihan {
  id_jenis_tagihan: number;
  id_sekolah: number;
  id_program: number | null;
  nama_tagihan: string;
  kategori: KategoriTagihan;
  nominal_default: number;
  tanggal_jatuh_tempo: number;
  boleh_cicil: boolean;
  keterangan: string | null;
  is_active: boolean;
  program?: { id_program: number; nama_program: string } | null;
}

export interface SkemaKeringanan {
  id_skema: number;
  id_sekolah: number;
  id_santri: number;
  id_jenis_tagihan: number | null;
  tipe_keringanan: TipeKeringanan;
  kategori_sosial: KategoriSosial;
  nilai_potongan: number;
  catatan_rahasia: string | null;
  berlaku_mulai: string;
  berlaku_sampai: string | null;
  is_active: boolean;
  santri: {
    id_santri: number;
    nama_santri: string;
    nomor_induk_santri: string | null;
    halaqah: { id_halaqah: number; name_halaqah: string };
  };
  jenis_tagihan?: { id_jenis_tagihan: number; nama_tagihan: string } | null;
}

export interface SiblingCandidate {
  no_telepon: string;
  nama_wali: string;
  santri: Array<{
    id_santri: number;
    nama_santri: string;
    nomor_induk_santri: string | null;
    nama_halaqah: string;
  }>;
}

export interface PembayaranRingkas {
  id_pembayaran: number;
  nomor_kuitansi: string | null;
  nominal_bayar: number;
  metode: MetodePembayaranSantri;
  status_verifikasi: StatusVerifikasiPembayaran;
  bank_pengirim?: string | null;
  catatan?: string | null;
  alasan_tolak_atau_void?: string | null;
  tanggal_bayar: string;
  diverifikasi_at?: string | null;
  verifikator?: { id_user: number; name: string } | null;
}

export interface TagihanSantri {
  id_tagihan: number;
  id_sekolah: number;
  id_santri: number;
  id_jenis_tagihan: number;
  nomor_tagihan: string;
  judul_tagihan: string;
  periode_bulan: string | null;
  jatuh_tempo: string;
  nominal_awal: number;
  nominal_potongan: number;
  nominal_netto: number;
  total_terbayar: number;
  sisa_tagihan: number;
  status: StatusTagihan;
  keterangan_potongan: string | null;
  last_reminded_at: string | null;
  reminder_count: number;
  santri: {
    id_santri: number;
    nama_santri: string;
    nomor_induk_santri: string | null;
    halaqah: { id_halaqah: number; name_halaqah: string };
    wali?: Array<{
      id_wali: number;
      nama_wali: string;
      no_telepon: string | null;
      is_primary_contact: boolean;
      wa_opt_in?: boolean;
    }>;
  };
  jenis_tagihan: {
    id_jenis_tagihan: number;
    nama_tagihan: string;
    kategori: KategoriTagihan;
    boleh_cicil: boolean;
  };
  pembayaran: PembayaranRingkas[];
}

export interface RekapHalaqahKeuangan {
  id_halaqah: number;
  nama_halaqah: string;
  total_wajib_bayar: number;
  jumlah_lunas: number;
  jumlah_beasiswa: number;
  jumlah_tunggakan: number;
  nominal_tunggakan: number;
  persen_lunas: number;
}

export interface KeuanganDashboardSummary {
  periode_bulan: string;
  label_spp: string;
  total_pemasukan: number;
  total_target: number;
  total_tunggakan: number;
  persen_pelunasan: number;
  counts: {
    total: number;
    lunas: number;
    belum_bayar: number;
    menunggu_verifikasi: number;
    cicilan: number;
    beasiswa: number;
  };
  antrean_verifikasi_count: number;
  rekap_halaqah: RekapHalaqahKeuangan[];
}

export interface AntreanVerifikasiItem extends PembayaranRingkas {
  id_tagihan: number;
  bukti_transfer_key: string | null;
  bukti_preview_url: string | null;
  is_nominal_cocok: boolean;
  created_at: string;
  tagihan: {
    id_tagihan: number;
    nomor_tagihan: string;
    judul_tagihan: string;
    periode_bulan: string | null;
    nominal_netto: number;
    sisa_tagihan: number;
    santri: {
      id_santri: number;
      nama_santri: string;
      nomor_induk_santri: string | null;
      halaqah: { id_halaqah: number; name_halaqah: string };
      wali: Array<{
        nama_wali: string;
        no_telepon: string | null;
        is_primary_contact: boolean;
      }>;
    };
    jenis_tagihan: { nama_tagihan: string; boleh_cicil: boolean };
  };
}

export interface KuitansiDigital {
  id_pembayaran: number;
  nomor_kuitansi: string;
  status_verifikasi: StatusVerifikasiPembayaran;
  status_tagihan: StatusTagihan;
  tanggal_bayar: string;
  diverifikasi_at: string | null;
  nominal_bayar: number;
  sisa_tagihan: number;
  metode: MetodePembayaranSantri;
  catatan: string | null;
  alasan_tolak_atau_void: string | null;
  judul_tagihan: string;
  nomor_tagihan: string;
  periode_bulan: string | null;
  santri: {
    nama_santri: string;
    nomor_induk_santri: string | null;
    nama_halaqah: string;
  };
  wali: { nama_wali: string; no_telepon: string | null } | null;
  lembaga: {
    nama_sekolah: string;
    alamat: string;
    no_telepon: string | null;
    logo_url: string | null;
  };
  penandatangan: {
    nama: string;
    jabatan: string;
  };
}

export interface GenerateBulananPreview {
  periode_bulan: string;
  periode_label: string;
  total_jenis_bulanan: number;
  total_santri_aktif: number;
  akan_dibuat_reguler: number;
  akan_dibuat_beasiswa: number;
  akan_dibuat_total: number;
  dilewati_sudah_ada: number;
  estimasi_nominal_netto: number;
}

export interface PengingatWaResult {
  sent: number;
  skipped: number;
  failed: number;
  details: Array<{
    id_tagihan: number;
    nama_santri: string;
    status: string;
    reason?: string;
  }>;
}

export interface TagihanFilterParams {
  periode_bulan?: string;
  id_halaqah?: number;
  id_jenis_tagihan?: number;
  status?: StatusTagihan | "ALL";
  search?: string;
  page?: number;
  limit?: number;
}
