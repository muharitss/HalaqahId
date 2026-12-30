import axiosClient from "@/lib/axiosClient";
import { santriService } from "@/features/santri/api/services/santriService";
import { type Halaqah } from "../types";
import { type Santri } from "../types";
import type { GlobalResponse } from "@/types/api/global-response";
import type {
  HalaqahMuhafiz,
  AssignHalaqahMuhafizRequest,
  UpdateHalaqahMuhafizRequest,
  JenisHalaqah,
} from "@/types";

export const halaqahManagementService = {
  // Get all halaqah (loops through pages if full list requested)
  getAllHalaqah: async (params?: { page?: number; limit?: number }): Promise<Halaqah[]> => {
    const extractItems = (resData: any): Halaqah[] => {
      if (resData?.data) {
        if (Array.isArray(resData.data)) return resData.data;
        if (resData.data.data && Array.isArray(resData.data.data)) return resData.data.data;
      }
      if (Array.isArray(resData)) return resData;
      return [];
    };

    if (params?.page) {
      const response = await axiosClient.get<any>("/halaqah", { params: { limit: 100, ...params } });
      return extractItems(response.data);
    }

    let page = 1;
    let allData: Halaqah[] = [];
    let totalPages = 1;
    do {
      const response = await axiosClient.get<any>("/halaqah", { params: { page, limit: 100 } });
      const items = extractItems(response.data);
      allData = allData.concat(items);
      totalPages = response.data?.pagination?.totalPages || 1;
      page++;
    } while (page <= totalPages && page <= 100);

    return allData;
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

  createHalaqah: async (data: { name_halaqah: string; id_muhafiz: number; jenis?: JenisHalaqah; id_sesis?: number[] }): Promise<GlobalResponse<Halaqah>> => {
    const res = await axiosClient.post<GlobalResponse<Halaqah>>("/halaqah", data);
    return res.data;
  },

  // Update halaqah
  updateHalaqah: async (id: number, data: { name_halaqah?: string; id_muhafiz?: number; jenis?: JenisHalaqah; id_sesis?: number[] }): Promise<GlobalResponse<Halaqah>> => {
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

  // ──────────────────── Halaqah Muhafiz (Multi-muhafiz) ────────────────────
  getMuhafiz: async (idHalaqah: number): Promise<HalaqahMuhafiz[]> => {
    const res = await axiosClient.get<GlobalResponse<HalaqahMuhafiz[]>>(`/halaqah/${idHalaqah}/muhafiz`);
    const data = res.data?.data ?? res.data;
    return Array.isArray(data) ? data : [];
  },

  assignMuhafiz: async (
    idHalaqah: number,
    data: AssignHalaqahMuhafizRequest
  ): Promise<GlobalResponse<HalaqahMuhafiz>> => {
    const res = await axiosClient.post<GlobalResponse<HalaqahMuhafiz>>(`/halaqah/${idHalaqah}/muhafiz`, data);
    return res.data;
  },

  updateMuhafiz: async (
    idHalaqah: number,
    muhafizId: number,
    data: UpdateHalaqahMuhafizRequest
  ): Promise<GlobalResponse<HalaqahMuhafiz>> => {
    const res = await axiosClient.put<GlobalResponse<HalaqahMuhafiz>>(`/halaqah/${idHalaqah}/muhafiz/${muhafizId}`, data);
    return res.data;
  },

  removeMuhafiz: async (
    idHalaqah: number,
    muhafizId: number
  ): Promise<GlobalResponse<null>> => {
    const res = await axiosClient.delete<GlobalResponse<null>>(`/halaqah/${idHalaqah}/muhafiz/${muhafizId}`);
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
  }
};
