import type { PaginationMeta } from "@/types/api/pagination";
import {
  type IzinSantri as BaseIzinSantri,
  type AjukanIzinRequest,
  type ApprovalIzinRequest,
  type IzinFilterParams,
  JenisIzin,
  StatusIzin,
  JENIS_IZIN_LABELS,
  STATUS_IZIN_LABELS,
} from "@/types/domain/izin";

export interface IzinAbsensiSyncSummary {
  status_absensi: "SAKIT" | "IZIN" | string;
  created_count: number;
  updated_count: number;
  skipped_hadir_count: number;
  total_sessions: number;
}

export interface IzinCounts {
  all: number;
  pending: number;
  disetujui: number;
  ditolak: number;
}

export interface IzinSantri extends BaseIzinSantri {
  santri?: BaseIzinSantri["santri"] & {
    halaqah?: {
      id_halaqah: number;
      name_halaqah: string;
    } | null;
  };
  absensi_sync?: IzinAbsensiSyncSummary;
}

export {
  type AjukanIzinRequest,
  type ApprovalIzinRequest,
  type IzinFilterParams,
  JenisIzin,
  StatusIzin,
  JENIS_IZIN_LABELS,
  STATUS_IZIN_LABELS,
};

export type IzinStatusTab = "ALL" | StatusIzin;

export interface IzinFilterState {
  statusTab: IzinStatusTab;
  idSantri?: number;
  tanggal?: string;
  page: number;
  limit: number;
}

export interface IzinListResponse {
  data: IzinSantri[];
  pagination?: PaginationMeta & {
    counts?: Partial<IzinCounts> & {
      PENDING?: number;
      DISETUJUI?: number;
      DITOLAK?: number;
    };
  };
}
