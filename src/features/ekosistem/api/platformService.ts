import axiosClient from "@/lib/axiosClient";
import type { ApiResponse } from "@/lib/apiHelpers";

export interface PlanItem {
  id_plan: number;
  nama_plan: string;
  kode_plan: string;
  harga_bulanan: string | number;
  batas_santri: number | null;
  batas_halaqah: number | null;
  fitur_diizinkan: string[] | Record<string, boolean>;
  is_active: boolean;
}

export interface SubscriptionUsage {
  tenant_id: number;
  subscription_status: string;
  plan_name: string;
  plan_code: string;
  days_remaining: number;
  usage: {
    santri: { current: number; limit: number | null; is_exceeded: boolean };
    halaqah: { current: number; limit: number | null; is_exceeded: boolean };
    sekolah_count: number;
  };
}

export interface CurrentSubscription {
  status: string;
  is_active: boolean;
  mulai?: string | null;
  selesai?: string | null;
  plan?: PlanItem | null;
}

export interface RolePermissionEntry {
  id_permission?: number;
  permission?: { id_permission: number; code: string; module?: string; deskripsi?: string | null };
  code?: string;
  module?: string;
  deskripsi?: string | null;
}

export interface RoleDynamicItem {
  id_role: number;
  id_tenant: number;
  nama_role: string;
  kode_role: string;
  is_system: boolean;
  permissions?: RolePermissionEntry[];
  _count?: { user_roles: number };
}

export interface UserSekolahItem {
  id_user: number;
  id_sekolah: number;
  is_primary: boolean;
  sekolah: {
    id_sekolah: number;
    nama_sekolah: string;
    nama_singkat?: string | null;
    logo_url?: string | null;
    slug?: string | null;
  };
  token?: string;
}

export interface ApiClientItem {
  id_client: number;
  id_tenant: number;
  id_sekolah?: number | null;
  nama_client: string;
  client_key: string;
  client_secret?: string;
  scopes: string[];
  rate_limit_rpm: number;
  is_active: boolean;
  created_at: string;
  revoked_at?: string | null;
}

export interface WebhookLogItem {
  id_log: number;
  id_webhook: number;
  event_name: string;
  response_code?: number | null;
  status: string;
  created_at: string;
}

export interface WebhookItem {
  id_webhook: number;
  id_tenant: number;
  id_sekolah?: number | null;
  target_url: string;
  secret_hmac?: string;
  secret_preview?: string | null;
  events: string[];
  is_active: boolean;
  created_at: string;
  logs?: WebhookLogItem[];
}

export interface PrivacyPolicyInfo {
  version: string;
  regulation: string;
  child_data_protection: boolean;
  consent_types: string[];
  rights: string[];
}

export const platformService = {
  // ── Subscription & SaaS Billing ──────────────────────────────────────────
  getPlans: async (): Promise<PlanItem[]> => {
    const res = await axiosClient.get<ApiResponse<PlanItem[]>>("/subscription/plans");
    return res.data.data || [];
  },

  getMySubscription: async (): Promise<CurrentSubscription> => {
    const res = await axiosClient.get<ApiResponse<CurrentSubscription>>("/subscription");
    return res.data.data;
  },

  getUsage: async (): Promise<SubscriptionUsage> => {
    const res = await axiosClient.get<ApiResponse<SubscriptionUsage>>("/subscription/usage");
    return res.data.data;
  },

  subscribe: async (payload: { kode_plan: string; duration_months?: number }): Promise<{
    status: string;
    message: string;
    invoice?: { nomor_invoice: string; jumlah: number; status: string };
  }> => {
    const res = await axiosClient.post<
      ApiResponse<{ status: string; message: string; invoice?: { nomor_invoice: string; jumlah: number; status: string } }>
    >("/subscription", payload);
    return res.data.data;
  },

  cancelSubscription: async (): Promise<void> => {
    await axiosClient.put("/subscription/cancel");
  },

  // ── RBAC Roles & Permissions ─────────────────────────────────────────────
  getRoles: async (idTenant?: number): Promise<RoleDynamicItem[]> => {
    const res = await axiosClient.get<ApiResponse<RoleDynamicItem[]>>("/roles", {
      params: idTenant ? { id_tenant: idTenant } : undefined,
    });
    return res.data.data || [];
  },

  createRole: async (payload: { nama_role: string; kode_role: string; permissions?: string[] }): Promise<RoleDynamicItem> => {
    const res = await axiosClient.post<ApiResponse<RoleDynamicItem>>("/roles", payload);
    return res.data.data;
  },

  updateRole: async (idRole: number, payload: { nama_role?: string; kode_role?: string }): Promise<RoleDynamicItem> => {
    const res = await axiosClient.put<ApiResponse<RoleDynamicItem>>(`/roles/${idRole}`, payload);
    return res.data.data;
  },

  deleteRole: async (idRole: number): Promise<void> => {
    await axiosClient.delete(`/roles/${idRole}`);
  },

  getRolePermissions: async (
    idRole: number
  ): Promise<Array<{ id_permission: number; code: string; module?: string; deskripsi?: string | null }>> => {
    const res = await axiosClient.get<
      ApiResponse<Array<{ id_permission: number; code: string; module?: string; deskripsi?: string | null }>>
    >(`/roles/${idRole}/permissions`);
    return res.data.data || [];
  },

  updateRolePermissions: async (idRole: number, permissions: string[]): Promise<unknown> => {
    const res = await axiosClient.put<ApiResponse<unknown>>(`/roles/${idRole}/permissions`, { permissions });
    return res.data.data;
  },

  getUserRoles: async (userId: number): Promise<unknown[]> => {
    const res = await axiosClient.get<ApiResponse<unknown[]>>(`/users/${userId}/roles`);
    return res.data.data || [];
  },

  assignUserRole: async (userId: number, payload: { id_role?: number; kode_role?: string; is_primary?: boolean }): Promise<unknown> => {
    const res = await axiosClient.post<ApiResponse<unknown>>(`/users/${userId}/roles`, payload);
    return res.data.data;
  },

  removeUserRole: async (userId: number, roleId: number): Promise<void> => {
    await axiosClient.delete(`/users/${userId}/roles/${roleId}`);
  },

  // ── User Lifecycle & Multi-Sekolah ───────────────────────────────────────
  updateUserStatus: async (userId: number, status: "ACTIVE" | "INACTIVE" | "SUSPENDED"): Promise<unknown> => {
    const res = await axiosClient.put<ApiResponse<unknown>>(`/users/${userId}/status`, { status });
    return res.data.data;
  },

  deactivateSelf: async (): Promise<void> => {
    await axiosClient.post("/users/me/deactivate");
  },

  deactivateUser: async (userId: number): Promise<void> => {
    await axiosClient.post(`/users/${userId}/deactivate`);
  },

  getUserSchools: async (userId: number): Promise<UserSekolahItem[]> => {
    const res = await axiosClient.get<ApiResponse<UserSekolahItem[]>>(`/users/${userId}/sekolah`);
    return res.data.data || [];
  },

  assignUserSchool: async (userId: number, payload: { id_sekolah: number; is_primary?: boolean }): Promise<UserSekolahItem> => {
    const res = await axiosClient.post<ApiResponse<UserSekolahItem>>(`/users/${userId}/sekolah`, payload);
    return res.data.data;
  },

  switchUserSchool: async (userId: number, idSekolah: number): Promise<UserSekolahItem> => {
    const res = await axiosClient.put<ApiResponse<UserSekolahItem>>(`/users/${userId}/sekolah/switch`, {
      id_sekolah: idSekolah,
    });
    return res.data.data;
  },

  removeUserSchool: async (userId: number, sekolahId: number): Promise<void> => {
    await axiosClient.delete(`/users/${userId}/sekolah/${sekolahId}`);
  },

  // ── Developer API Clients & Webhooks ─────────────────────────────────────
  getApiClients: async (): Promise<ApiClientItem[]> => {
    const res = await axiosClient.get<ApiResponse<ApiClientItem[]>>("/api-clients");
    return res.data.data || [];
  },

  createApiClient: async (payload: {
    nama_client: string;
    scopes?: string[];
    rate_limit_rpm?: number;
  }): Promise<ApiClientItem> => {
    const res = await axiosClient.post<ApiResponse<ApiClientItem>>("/api-clients", payload);
    return res.data.data;
  },

  revokeApiClient: async (idClient: number): Promise<void> => {
    await axiosClient.patch(`/api-clients/${idClient}/revoke`);
  },

  getWebhooks: async (): Promise<WebhookItem[]> => {
    const res = await axiosClient.get<ApiResponse<WebhookItem[]>>("/webhooks");
    return res.data.data || [];
  },

  createWebhook: async (payload: { target_url: string; events?: string[] }): Promise<WebhookItem> => {
    const res = await axiosClient.post<ApiResponse<WebhookItem>>("/webhooks", payload);
    return res.data.data;
  },

  updateWebhook: async (
    idWebhook: number,
    payload: { is_active?: boolean; target_url?: string; events?: string[] }
  ): Promise<WebhookItem> => {
    const res = await axiosClient.patch<ApiResponse<WebhookItem>>(`/webhooks/${idWebhook}`, payload);
    return res.data.data;
  },

  deleteWebhook: async (idWebhook: number): Promise<void> => {
    await axiosClient.delete(`/webhooks/${idWebhook}`);
  },

  testWebhook: async (idWebhook: number): Promise<{ log: WebhookLogItem; signature: string }> => {
    const res = await axiosClient.post<ApiResponse<{ log: WebhookLogItem; signature: string }>>(
      `/webhooks/${idWebhook}/test`
    );
    return res.data.data;
  },

  // ── Privacy & UU PDP Compliance ──────────────────────────────────────────
  getPrivacyPolicy: async (): Promise<PrivacyPolicyInfo> => {
    const res = await axiosClient.get<ApiResponse<PrivacyPolicyInfo>>("/privacy/policy");
    return res.data.data;
  },

  recordParentalConsent: async (payload: {
    id_santri?: number;
    id_wali?: number;
    jenis_persetujuan: string;
    versi_kebijakan?: string;
  }): Promise<unknown> => {
    const res = await axiosClient.post<ApiResponse<unknown>>("/privacy/consent", payload);
    return res.data.data;
  },

  exportSantriData: async (idSantri: number): Promise<Record<string, unknown>> => {
    const res = await axiosClient.get<ApiResponse<Record<string, unknown>>>(`/privacy/santri/${idSantri}/export`);
    return res.data.data;
  },

  requestSantriErasure: async (idSantri: number, reason: string): Promise<{ status: string; erased_at: string }> => {
    const res = await axiosClient.post<ApiResponse<{ status: string; erased_at: string }>>(
      `/privacy/santri/${idSantri}/erase-request`,
      { reason }
    );
    return res.data.data;
  },
};
