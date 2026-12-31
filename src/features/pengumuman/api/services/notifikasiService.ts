import axiosClient from "@/lib/axiosClient";
import type { GlobalResponse } from "@/types/api/global-response";
import type { NotifikasiItem } from "../../types";

export const notifikasiService = {
  getNotifikasi: async (): Promise<NotifikasiItem[]> => {
    const res = await axiosClient.get<GlobalResponse<NotifikasiItem[]>>("/notifikasi");
    return res.data.data || [];
  },

  getUnreadCount: async (): Promise<number> => {
    const res = await axiosClient.get<GlobalResponse<{ unread_count: number }>>(
      "/notifikasi/unread-count"
    );
    return res.data.data?.unread_count ?? 0;
  },

  markRead: async (id: number): Promise<void> => {
    await axiosClient.put(`/notifikasi/${id}/read`);
  },

  markAllRead: async (): Promise<void> => {
    await axiosClient.put("/notifikasi/read-all");
  },
};
