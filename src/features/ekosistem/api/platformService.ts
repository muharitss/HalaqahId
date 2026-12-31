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

export interface QuotaMetric {
  current: number;
  limit: number | null;
  percent?: number | null;
  status?: "unlimited" | "normal" | "warning" | "exceeded";
  is_exceeded: boolean;
  is_near_limit?: boolean;
}

export interface AiQuotaMetric {
  enabled: boolean;
  current: number;
  limit: number | null;
  period: "bulanan";
  status: "unlimited" | "locked";
}

export interface RecommendedPlan {
  kode_plan: string;
  nama_plan: string;
  harga_bulanan: number;
  batas_santri: number | null;
  batas_halaqah: number | null;
  reason: string;
  is_current_plan: boolean;
}

export interface InvoiceItem {
  id_invoice: number;
  id_subscription?: number;
  nomor_invoice: string;
  jumlah: number;
  status: "PENDING" | "PAID" | "EXPIRED" | "FAILED" | string;
  due_date: string;
  paid_at?: string | null;
  payment_method?: string | null;
  created_at: string;
  meta?: {
    id_plan?: number;
    kode_plan?: string;
    duration_months?: number;
    provider?: string;
  } | null;
}

export interface SubscriptionUsage {
  tenant_id: number;
  subscription_status: string;
  plan_name: string;
  plan_code: string;
  days_remaining: number;
  usage: {
    santri: QuotaMetric;
    halaqah: QuotaMetric;
    muhafiz?: QuotaMetric;
    ai_verifikasi?: AiQuotaMetric;
    sekolah_count: number;
  };
  recommended_plan?: RecommendedPlan | null;
}

export interface CurrentSubscription {
  status: string;
  is_active: boolean;
  mulai?: string | null;
  selesai?: string | null;
  plan?: PlanItem | null;
  invoices?: InvoiceItem[];
}

export interface SubscribeResponse {
  status: string;
  message: string;
  invoice?: InvoiceItem;
  checkout_url?: string;
  payment_token?: string;
  payment_provider?: string;
  requires_payment?: boolean;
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

  getInvoices: async (): Promise<InvoiceItem[]> => {
    const res = await axiosClient.get<ApiResponse<InvoiceItem[]>>("/subscription/invoices");
    return res.data.data || [];
  },

  subscribe: async (payload: {
    kode_plan: string;
    duration_months?: number;
    provider?: "midtrans" | "xendit";
  }): Promise<SubscribeResponse> => {
    const res = await axiosClient.post<ApiResponse<SubscribeResponse>>("/subscription", payload);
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
