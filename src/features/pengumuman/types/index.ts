import type { PaginationMeta } from "@/types/api/pagination";

export type PrioritasPengumuman = "NORMAL" | "PENTING" | "URGENT";

export type TargetTypePengumuman =
  | "ALL"
  | "HALAQAH"
  | "LEVEL"
  | "SANTRI"
  | "ROLE"
  | "USER";

export interface PengumumanTarget {
  id_pengumuman_target?: number;
  id_pengumuman?: number;
  target_type: TargetTypePengumuman;
  target_id?: number | null;
  target_label?: string;
}

export type NotificationCategory =
  | "IZIN"
  | "PENGUMUMAN"
  | "SETORAN"
  | "ABSENSI"
  | "LAINNYA";

export type NotificationActionType =
  | "REVIEW_IZIN"
  | "VIEW_IZIN"
  | "VIEW_PENGUMUMAN"
  | "NONE";

export interface NotifikasiItem {
  id_notifikasi: number;
  judul: string;
  pesan: string;
  channel: string;
  status: string;
  is_read: boolean;
  read_at?: string | null;
  created_at: string;
  data?: Record<string, unknown> | null;
  template?: { key?: string | null; judul?: string | null } | null;
  category?: NotificationCategory;
  action_type?: NotificationActionType;
  entity_id?: number | null;
}

export interface PengumumanReceiptEntry {
  type: "STAFF" | "WALI";
  id: number;
  name: string;
  subtitle: string;
  read_at?: string;
}

export interface PengumumanReadReceipts {
  id_pengumuman: number;
  total_target: number;
  total_read: number;
  total_unread: number;
  read_percentage: number;
  staff_summary: { total_target: number; total_read: number };
  wali_summary: { total_target: number; total_read: number };
  readers: PengumumanReceiptEntry[];
  unread_recipients: PengumumanReceiptEntry[];
}

export interface PengumumanCreator {
  id_user: number;
  name: string;
  email: string;
  role: string;
}

export interface PengumumanItem {
  id_pengumuman: number;
  id_tenant: number;
  id_sekolah?: number | null;
  judul: string;
  isi: string;
  prioritas: PrioritasPengumuman;
  is_pinned: boolean;
  created_by: number;
  tanggal_mulai?: string | null;
  tanggal_selesai?: string | null;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
  creator?: PengumumanCreator | null;
  sekolah?: {
    id_sekolah: number;
    nama_sekolah: string;
  } | null;
  targets?: PengumumanTarget[];
  is_read?: boolean;
  read_count?: number;
}

export interface CreatePengumumanPayload {
  judul: string;
  isi: string;
  prioritas?: PrioritasPengumuman;
  is_pinned?: boolean;
  tanggal_mulai?: string | null;
  tanggal_selesai?: string | null;
  id_sekolah?: number | null;
  targets?: Array<{
    target_type: TargetTypePengumuman;
    target_id?: number | null;
  }>;
}

export interface UpdatePengumumanPayload {
  judul?: string;
  isi?: string;
  prioritas?: PrioritasPengumuman;
  is_pinned?: boolean;
  tanggal_mulai?: string | null;
  tanggal_selesai?: string | null;
  id_sekolah?: number | null;
  targets?: Array<{
    target_type: TargetTypePengumuman;
    target_id?: number | null;
  }>;
}

export interface PengumumanFilterQuery {
  prioritas?: PrioritasPengumuman;
  target?: TargetTypePengumuman;
  target_id?: number;
  is_pinned?: boolean;
  active_only?: boolean;
  search?: string;
  page?: number;
  limit?: number;
}

export interface PengumumanListResponseData {
  data: PengumumanItem[];
  pagination?: PaginationMeta;
}

export interface UnreadCountResponseData {
  unread_count: number;
}
