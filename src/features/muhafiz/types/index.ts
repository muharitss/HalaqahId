import type { User as DomainUser } from '@/types';
import type { StatusKehadiran } from '@/types/domain/enums';

export interface MuhafizHalaqahAssignment {
  id_halaqah: number;
  name_halaqah: string;
  peran: "UTAMA" | "PENDAMPING" | "PENGGANTI";
  tanggal_selesai?: string | null;
  sesi_ids: number[];
}

export interface Muhafiz extends DomainUser {
  halaqah?: {
    id_halaqah: number;
    name_halaqah: string;
    nama_halaqah?: string;
    sesi_halaqahs?: {
      id_sesi: number;
    }[];
    halaqah_sesi?: {
      id_sesi: number;
    }[];
  } | null;
  halaqah_assignments?: MuhafizHalaqahAssignment[];
}

export type AbsensiStatus = StatusKehadiran;

export interface MuhafizTableProps {
  muhafizList: Muhafiz[];
  isLoading: boolean;
  canManage?: boolean;
  onEditClick: (muhafiz: Muhafiz) => void;
  onDeleteClick: (muhafiz: Muhafiz) => void;
  onImpersonateClick: (muhafiz: Muhafiz) => void;
  onCreateClick: () => void;
}

export interface BuatAkunProps {
  onSuccess: () => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export interface EditAkunProps {
  muhafiz: Muhafiz | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export interface DeleteAkunProps {
  muhafiz: Muhafiz | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export interface MonthlyAbsensiAsatidzItem {
  id_absensi: number;
  id_user: number;
  id_sesi: number | null;
  nama_asatidz: string;
  status: string;
  keterangan: string | null;
}

export interface MonthlyAbsensiAsatidzRecord {
  tanggal: string;
  data: MonthlyAbsensiAsatidzItem[];
}
