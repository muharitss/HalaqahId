import { StatusKehadiran, KategoriSetoran } from '@/types/domain/enums';
import type { TargetSekolah } from '@/types/domain/target';

export interface DisplayHalaqah {
  id_halaqah: number;
  nama_halaqah: string;
  nama_muhafiz: string;
  jumlah_santri: number;
}

export interface DisplayAbsensi {
  id_absensi: number;
  nama_santri: string;
  status: StatusKehadiran;
  keterangan?: string;
  tanggal: string;
}

export interface DisplaySetoran {
  id_setoran: number;
  nama_santri: string;
  nama_halaqah: string;
  surat: string;
  ayat: string;
  juz: number | null;
  kategori: KategoriSetoran | string;
  tanggal: string;
}

export interface DisplaySantri {
  id_santri: number;
  nama_santri: string;
  nama_halaqah: string;
}

export interface PublicHighlightConsistentSantri {
  id_santri: number;
  nama_santri: string;
  nama_halaqah: string;
  hari_aktif: number;
  total_setoran: number;
}

export interface PublicHighlightNewJuz {
  id_santri: number;
  nama_santri: string;
  nama_halaqah: string;
  juz: number;
  tanggal_tercapai: string;
}

export interface PublicDisplayHighlights {
  sekolah: { nama_sekolah: string };
  periode: { bulan: number; tahun: number };
  ringkasan_bulan_ini: {
    total_setoran_bulan_ini: number;
    total_santri_aktif_setor: number;
    total_juz_baru_bulan_ini: number;
  };
  santri_paling_konsisten: PublicHighlightConsistentSantri[];
  capaian_juz_baru: PublicHighlightNewJuz[];
}

export interface DisplaySantriDetail {
  profil: {
    id_santri: number;
    nama_santri: string;
    target: TargetSekolah | string | null;
    nama_halaqah: string;
    nama_muhafiz: string;
  };
  statistik_bulanan: {
    bulan: number;
    tahun: number;
    total_hadir: number;
    total_setoran: number;
  };
  riwayat_absensi: Array<{
    id_absensi: number;
    tanggal: string;
    status: StatusKehadiran;
    keterangan?: string;
  }>;
  riwayat_setoran: Array<{
    id_setoran: number;
    tanggal: string;
    juz: number | null;
    surat: string;
    ayat: string;
    kategori: KategoriSetoran | string;
    keterangan?: string;
  }>;
}

export type SantriDetailData = DisplaySantriDetail;

export type AbsensiRecord = DisplayAbsensi;

export interface SetoranRecord {
  id_setoran: string | number;
  tanggal: string;
  surat: string;
  juz: number | null;
  ayat: string;
  kategori: string | { nama_kategori: string };
  keterangan?: string;
}

export interface DisplayContextType {
  slug?: string;
  token: string;
  setToken: (token: string) => void;
  santriList: DisplaySantri[];
  isLoading: boolean;
  isFetching?: boolean;
  dataUpdatedAt?: number;
  error?: unknown;
  refreshSantri: () => Promise<void>;
}
