import axiosClient from "@/lib/axiosClient";
import { getErrorMessage } from "@/utils/error";
import type { GlobalResponse } from "@/types/api/global-response";
import type { ProfilDetailResponse, ProfilFormValues } from "../../types";

export const profilService = {
  getProfil: async (): Promise<ProfilDetailResponse> => {
    const response = await axiosClient.get<GlobalResponse<ProfilDetailResponse>>("/profil");
    if (!response.data.data) throw new Error("Data profil tidak ditemukan");
    return response.data.data;
  },

  /**
   * Update data profil pengguna ke modul /profil (yang juga menyinkronkan tabel User).
   */
  updateProfil: async (
    _userId: number,
    data: Partial<ProfilFormValues>
  ): Promise<GlobalResponse<unknown>> => {
    try {
      const response = await axiosClient.put("/profil", {
        nama_lengkap: data.name,
        no_telepon: data.nomor_telepon ?? null,
        bio: data.bio ?? null,
        spesialisasi: data.spesialisasi ?? null,
        no_ijazah: data.no_ijazah ?? null,
      });
      return response.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal memperbarui profil"));
    }
  },

  updateFoto: async (fotoUrl: string | null): Promise<GlobalResponse<unknown>> => {
    try {
      const response = await axiosClient.put("/profil/foto", { foto_url: fotoUrl });
      return response.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal memperbarui foto profil"));
    }
  },

  /**
   * Ganti password dengan verifikasi password lama untuk user yang sedang login.
   */
  gantiPassword: async (
    _userId: number,
    data: { password_lama: string; password_baru: string }
  ): Promise<GlobalResponse<null>> => {
    try {
      const response = await axiosClient.patch(
        `/halaqah/auth/me/password`,
        data
      );
      return response.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal mengganti password"));
    }
  },
};
