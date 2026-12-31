import type { UserRoleItem } from "@/features/role";

export interface AuditLog {
  id_log: number;
  action: string;
  actor_id: number | null;
  actor_name: string;
  actor_email: string;
  actor_role: string;
  ip_address: string | null;
  user_agent: string | null;
  details: string | null;
  id_sekolah: number | null;
  created_at: string;
}

export interface GlobalUser {
  id_user: number;
  name: string;
  email: string;
  role: string;
  status?: "ACTIVE" | "INACTIVE" | "SUSPENDED";
  is_verified: boolean;
  id_sekolah: number | null;
  id_tenant?: number;
  nomor_telepon?: string | null;
  sekolah: {
    nama_sekolah: string;
  } | null;
  user_roles?: UserRoleItem[];
}

export interface AllUsersParams {
  page?: number;
  limit?: number;
  search?: string;
  role?: string;
  status?: "ACTIVE" | "INACTIVE" | "SUSPENDED";
  id_sekolah?: number;
}

export type AuditSeverityFilter = "ALL" | "SENSITIVE" | "NORMAL";

export interface AuditLogsParams {
  page?: number;
  limit?: number;
  search?: string;
  action?: string;
  actor_role?: string;
  severity?: AuditSeverityFilter;
  start_date?: string;
  end_date?: string;
  id_sekolah?: number;
}

export interface AuditLogSummary {
  total_logs: number;
  sensitive_count: number;
  impersonation_count: number;
  unique_actors: number;
  available_actions: string[];
  top_actions: Array<{ action: string; count: number }>;
}
