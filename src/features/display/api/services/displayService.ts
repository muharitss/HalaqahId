import axiosClient from "@/lib/axiosClient";
import type {
  DisplayHalaqah,
  DisplaySetoran,
  AbsensiRecord,
  SantriDetailData,
  DisplaySantri,
  PublicDisplayHighlights,
} from "../../types";

export const displayService = {
  getHighlights: async (slug: string, token?: string): Promise<PublicDisplayHighlights> => {
    const config = token ? { headers: { "x-display-token": token } } : undefined;
    const response = await axiosClient.get(`/display/${slug}/highlights`, config);
    return response.data.data;
  },

  getSantriList: async (slug: string, token?: string): Promise<DisplaySantri[]> => {
    const config = token ? { headers: { "x-display-token": token } } : undefined;
    const response = await axiosClient.get(`/display/${slug}/santri`, config);
    return response.data.data;
  },

  getSetoranAll: async (slug: string, token?: string): Promise<DisplaySetoran[]> => {
    const config = token ? { headers: { "x-display-token": token } } : undefined;
    const response = await axiosClient.get(`/display/${slug}/setoran/all`, config);
    return response.data.data;
  },

  getHalaqahList: async (slug: string, token?: string): Promise<DisplayHalaqah[]> => {
    const config = token ? { headers: { "x-display-token": token } } : undefined;
    const response = await axiosClient.get(`/display/${slug}/halaqah`, config);
    return response.data.data;
  },

  getAbsensiByHalaqah: async (slug: string, halaqahId: string | number, date: string, token?: string): Promise<AbsensiRecord[]> => {
    // date format: YYYY-MM-DD
    const config = token ? { headers: { "x-display-token": token } } : undefined;
    const response = await axiosClient.get(`/display/${slug}/absensi/halaqah/${halaqahId}?date=${date}`, config);
    // Pastikan ini mengembalikan array AbsensiRecord
    return response.data.data || [];
  },

  getSantriDetail: async (
    slug: string,
    id: number | string,
    month?: number | string,
    year?: number | string,
    token?: string,
  ): Promise<SantriDetailData> => {
    const params = new URLSearchParams();
    if (month !== undefined && month !== null && month !== "") params.append("month", String(month));
    if (year !== undefined && year !== null && year !== "") params.append("year", String(year));
    const qs = params.toString() ? `?${params.toString()}` : "";
    const config = token ? { headers: { "x-display-token": token } } : undefined;
    const response = await axiosClient.get(`/display/${slug}/santri/${id}${qs}`, config);
    return response.data.data;
  }
};
