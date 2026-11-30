import { JenisHalaqah } from './enums';

export interface Halaqah {
  id_halaqah: number;
  name_halaqah: string;
  id_muhafiz: number;
  id_sekolah: number;
  jenis: JenisHalaqah;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
  user?: {
    id_user: number;
    name: string;
    email: string;
  };
  muhafiz?: {
    id_user: number;
    name: string;
    email: string;
  };
  total_santri?: number;
  santri?: Array<{
    id_santri: number;
    nama_santri: string;
    nomor_telepon?: string;
    target: string;
  }>;
  sesi_halaqahs?: Array<{
    id_sesi: number;
    nama_sesi: string;
  }>;
  muhafiz_list?: Array<{
    id: number;
    id_user: number;
    name: string;
    email: string;
    peran: "UTAMA" | "PENDAMPING" | "PENGGANTI" | string;
    is_active: boolean;
    tanggal_mulai: string;
    tanggal_selesai: string | null;
  }>;
}

export interface CreateHalaqahRequest {
  name_halaqah: string;
  id_muhafiz: number;
  id_sekolah?: number;
  id_sesis?: number[];
}

export interface UpdateHalaqahRequest {
  name_halaqah?: string;
  id_muhafiz?: number;
  id_sekolah?: number;
  id_sesis?: number[];
}
