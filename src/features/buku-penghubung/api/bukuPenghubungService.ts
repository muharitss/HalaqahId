import axiosClient from "@/lib/axiosClient";
import type { GlobalResponse } from "@/types/api/global-response";
import type { BukuSantriDetailResponse, BukuWorkspaceResponse } from "../types";

export const bukuPenghubungService = {
  async getWorkspace(params: {
    id_halaqah?: number;
    search?: string;
  }): Promise<BukuWorkspaceResponse> {
    const res = await axiosClient.get<GlobalResponse<BukuWorkspaceResponse>>(
      "/buku-penghubung/workspace",
      { params }
    );
    if (!res.data.data) throw new Error(res.data.message || "Gagal memuat Buku Penghubung");
    return res.data.data;
  },

  async upsertAssignment(payload: {
    id_halaqah: number;
    id_santri?: number | null;
    judul_materi: string;
    instruksi_singkat?: string | null;
    target_simak_pekan?: number;
    week_start_date?: string;
  }) {
    const res = await axiosClient.put("/buku-penghubung/assignment", payload);
    return res.data.data;
  },

  async getSantriDetail(idSantri: number): Promise<BukuSantriDetailResponse> {
    const res = await axiosClient.get<GlobalResponse<BukuSantriDetailResponse>>(
      `/buku-penghubung/santri/${idSantri}`
    );
    if (!res.data.data) throw new Error(res.data.message || "Gagal memuat detail santri");
    return res.data.data;
  },

  async createNote(payload: {
    id_santri: number;
    quick_tags: string[];
    catatan?: string | null;
    include_in_weekly_wa: boolean;
  }) {
    const res = await axiosClient.post("/buku-penghubung/notes", payload);
    return res.data.data;
  },

  async deleteNote(idNote: number) {
    const res = await axiosClient.delete(`/buku-penghubung/notes/${idNote}`);
    return res.data.data;
  },
};
