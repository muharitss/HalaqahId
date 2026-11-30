import axiosClient from "@/lib/axiosClient";
import { santriService } from "@/features/santri";
import { type Halaqah } from "../types";
import { type Santri } from "../types";
import type { GlobalResponse } from "@/types/api/global-response";

export const halaqahManagementService = {
  // Get all halaqah
  getAllHalaqah: async (params?: { page?: number; limit?: number }): Promise<Halaqah[]> => {
    const finalParams = { limit: 1000, ...params };
    const response = await axiosClient.get<any>("/halaqah", { params: finalParams });
    const resData = response.data;

    if (resData?.data) {
      if (Array.isArray(resData.data)) {
        return resData.data;
      }
      if (resData.data.data && Array.isArray(resData.data.data)) {
        return resData.data.data;
      }
    }
    if (Array.isArray(resData)) {
      return resData;
    }
    return [];
  },

  // Get all santri
  getAllSantri: async (): Promise<Santri[]> => {
    try {
      return (await santriService.getAll()) as unknown as Santri[];
    } catch (error) {
      console.error("Gagal mengambil data santri:", error);
      return [];
    }
  },

  createHalaqah: async (data: { name_halaqah: string; id_muhafiz: number; id_sesis?: number[] }): Promise<GlobalResponse<Halaqah>> => {
    const res = await axiosClient.post<GlobalResponse<Halaqah>>("/halaqah", data);
    return res.data;
  },

  // Update halaqah
  updateHalaqah: async (id: number, data: { name_halaqah?: string; id_muhafiz?: number; id_sesis?: number[] }): Promise<GlobalResponse<Halaqah>> => {
    const res = await axiosClient.patch<GlobalResponse<Halaqah>>(`/halaqah/${id}`, data);
    return res.data;
  },

  // Delete halaqah
  deleteHalaqah: async (id: number): Promise<GlobalResponse<void>> => {
    const res = await axiosClient.delete<GlobalResponse<void>>(`/halaqah/${id}`);
    return res.data;
  },

  // Get deleted halaqah (trash)
  getDeletedHalaqah: async (): Promise<GlobalResponse<Halaqah[]>> => {
    try {
      const response = await axiosClient.get<GlobalResponse<Halaqah[]>>("/halaqah/deleted");
      return response.data;
    } catch (error) {
      console.error("Gagal mengambil halaqah terhapus:", error);
      throw error;
    }
  },

  // Restore halaqah
  restoreHalaqah: async (id: number): Promise<GlobalResponse<null>> => {
    const res = await axiosClient.patch<GlobalResponse<null>>(`/halaqah/restore/${id}`);
    return res.data;
  },

  // Create santri
  createSantri: async (data: Parameters<typeof santriService.create>[0]) => {
    return await santriService.create(data);
  },

  // Update santri
  updateSantri: async (id: number, data: Parameters<typeof santriService.update>[1]) => {
    return await santriService.update(id, data);
  },

  // Delete santri
  deleteSantri: async (id: number) => {
    return await santriService.delete(id);
  },

  // Pindah Halaqah (audit-trailed) & Riwayat
  pindahHalaqahSantri: async (
    santriId: number,
    payload: { id_halaqah_baru: number; alasan?: string; tanggal_pindah?: string }
  ) => {
    const res = await axiosClient.post(`/santri/${santriId}/pindah-halaqah`, payload);
    return res.data;
  },

  getRiwayatHalaqahSantri: async (santriId: number) => {
    const res = await axiosClient.get<{ success: boolean; data: any[] }>(
      `/santri/${santriId}/riwayat-halaqah`
    );
    return res.data.data || [];
  },

  // Multi-Muhafiz per Halaqah
  getHalaqahMuhafiz: async (halaqahId: number) => {
    const res = await axiosClient.get<{ success: boolean; data: any[] }>(
      `/halaqah/${halaqahId}/muhafiz`
    );
    return res.data.data || [];
  },

  assignHalaqahMuhafiz: async (
    halaqahId: number,
    payload: {
      id_user: number;
      peran?: "UTAMA" | "PENDAMPING" | "PENGGANTI";
      is_active?: boolean;
      tanggal_mulai?: string;
    }
  ) => {
    const res = await axiosClient.post(`/halaqah/${halaqahId}/muhafiz`, payload);
    return res.data;
  },

  updateHalaqahMuhafiz: async (
    halaqahId: number,
    muhafizId: number,
    payload: {
      peran?: "UTAMA" | "PENDAMPING" | "PENGGANTI";
      is_active?: boolean;
      tanggal_selesai?: string | null;
    }
  ) => {
    const res = await axiosClient.put(`/halaqah/${halaqahId}/muhafiz/${muhafizId}`, payload);
    return res.data;
  },

  removeHalaqahMuhafiz: async (halaqahId: number, muhafizId: number) => {
    const res = await axiosClient.delete(`/halaqah/${halaqahId}/muhafiz/${muhafizId}`);
    return res.data;
  },
};
