import axiosClient from "../axiosClient";
import type { Tenant, TenantBrand, TenantTerminology, TenantFeature } from "@/types";

export interface TenantListItem extends Tenant {
  brand?: TenantBrand | null;
  _count?: {
    users: number;
    sekolah: number;
  };
}

export interface TenantListMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export const tenantApi = {
  resolve: async (slug: string) => {
    const response = await axiosClient.get<{ success: boolean; data: Tenant }>(
      `/tenant/${slug}`
    );
    return response.data;
  },

  list: async (params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: Tenant["status"];
  }) => {
    const response = await axiosClient.get<{
      success: boolean;
      data: TenantListItem[];
      meta?: TenantListMeta;
    }>("/tenant", { params });
    return response.data;
  },

  getById: async (id: number) => {
    const response = await axiosClient.get<{
      success: boolean;
      data: TenantListItem;
    }>(`/tenant/${id}`);
    return response.data;
  },

  create: async (payload: {
    nama_tenant: string;
    slug: string;
    status?: Tenant["status"];
  }) => {
    const response = await axiosClient.post<{ success: boolean; data: Tenant }>(
      "/tenant",
      payload
    );
    return response.data;
  },

  update: async (
    id: number,
    payload: { nama_tenant?: string; slug?: string }
  ) => {
    const response = await axiosClient.put<{ success: boolean; data: Tenant }>(
      `/tenant/${id}`,
      payload
    );
    return response.data;
  },

  updateStatus: async (id: number, status: Tenant["status"]) => {
    const response = await axiosClient.put<{ success: boolean; data: Tenant }>(
      `/tenant/${id}/status`,
      { status }
    );
    return response.data;
  },

  remove: async (id: number) => {
    const response = await axiosClient.delete<{ success: boolean; data: null }>(
      `/tenant/${id}`
    );
    return response.data;
  },

  getBrand: async (id: number) => {
    const response = await axiosClient.get<{ success: boolean; data: TenantBrand }>(
      `/tenant/${id}/brand`
    );
    return response.data;
  },

  updateBrand: async (
    id: number,
    payload: Partial<Omit<TenantBrand, "id_tenant" | "created_at" | "updated_at">>
  ) => {
    const response = await axiosClient.put<{ success: boolean; data: TenantBrand }>(
      `/tenant/${id}/brand`,
      payload
    );
    return response.data;
  },

  getTerminology: async (id: number) => {
    const response = await axiosClient.get<{
      success: boolean;
      data: TenantTerminology[];
    }>(`/tenant/${id}/terminology`);
    return response.data;
  },

  updateTerminology: async (
    id: number,
    payload: { kode_entity: string; label_custom: string | null }
  ) => {
    const response = await axiosClient.put<{
      success: boolean;
      data: TenantTerminology;
    }>(`/tenant/${id}/terminology`, payload);
    return response.data;
  },

  getFeatures: async (id: number) => {
    const response = await axiosClient.get<{
      success: boolean;
      data: TenantFeature[];
    }>(`/tenant/${id}/features`);
    return response.data;
  },

  updateFeature: async (
    id: number,
    payload: {
      feature_code: string;
      enabled: boolean;
      config?: Record<string, unknown>;
    }
  ) => {
    const response = await axiosClient.put<{
      success: boolean;
      data: TenantFeature;
    }>(`/tenant/${id}/features`, payload);
    return response.data;
  },
};
