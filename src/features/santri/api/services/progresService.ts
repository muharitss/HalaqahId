import axiosClient from "@/lib/axiosClient";
import { getErrorMessage } from "@/utils/error";
import { type ProgresSantri } from "../../types";

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export type SurahProgressStatus = "BELUM" | "PROSES" | "SELESAI" | "LANCAR";

export interface SurahProgressItem {
  id_surat: number;
  nama_surat: string;
  nama_latin: string;
  jumlah_ayat: number;
  tempat_turun: string | null;
  arti: string | null;
  status: SurahProgressStatus;
  persentase: number;
  ayat_terakhir: number | null;
  halaman_terakhir: number | null;
  total_pengulangan: number;
  last_setoran: string | null;
  last_murajaah: string | null;
  updated_at: string | null;
}

export interface ProgressSummaryResult {
  santri: {
    id_santri: number;
    nama_santri: string;
    halaqah: string | null;
  };
  summary: {
    total_surat_selesai: number;
    total_surat_lancar: number;
    total_surat_proses: number;
    total_surat_belum: number;
    total_juz_selesai: number;
    daftar_juz_selesai: number[];
    total_halaman_selesai: number;
    total_ayat_selesai: number;
    persentase_keseluruhan: number;
    last_setoran: string | null;
    last_murajaah: string | null;
  };
}

export const progresService = {
  /**
   * Ambil ringkasan progres hafalan semua santri dari backend.
   * Data adalah kalkulasi real berdasarkan setoran aktual vs target yang ditetapkan.
   */
  getAllProgres: async (scope: string = "target"): Promise<ApiResponse<ProgresSantri[]>> => {
    try {
      const response = await axiosClient.get<ApiResponse<ProgresSantri[]>>("/santri/progress", {
        params: { scope }
      });
      return response.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal mengambil data progres"));
    }
  },

  getSantriSurahProgress: async (
    santriId: number,
    filters?: { status?: string; search?: string }
  ): Promise<SurahProgressItem[]> => {
    const res = await axiosClient.get<ApiResponse<SurahProgressItem[]>>(
      `/santri/${santriId}/progress`,
      { params: filters }
    );
    return res.data.data || [];
  },

  getSantriProgressSummary: async (santriId: number): Promise<ProgressSummaryResult> => {
    const res = await axiosClient.get<ApiResponse<ProgressSummaryResult>>(
      `/santri/${santriId}/progress/summary`
    );
    return res.data.data;
  },

  updateSantriSurahProgress: async (
    santriId: number,
    suratId: number,
    payload: {
      status?: SurahProgressStatus;
      persentase?: number;
      ayat_terakhir?: number | null;
      halaman_terakhir?: number | null;
    }
  ) => {
    const res = await axiosClient.put<ApiResponse<unknown>>(
      `/santri/${santriId}/progress/${suratId}`,
      payload
    );
    return res.data.data;
  },

  backfillSantriProgress: async (
    santriId: number
  ): Promise<{ total_santri: number; total_surat_updated: number }> => {
    const res = await axiosClient.post<
      ApiResponse<{ total_santri: number; total_surat_updated: number }>
    >(`/santri/${santriId}/progress/backfill`, {});
    return res.data.data;
  },
};
