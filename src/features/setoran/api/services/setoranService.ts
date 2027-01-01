import axios, { type AxiosError } from "axios";
import axiosClient from "@/lib/axiosClient";
import { getErrorMessage } from "@/utils/error";

export class AiRequestError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = "AiRequestError";
    this.status = status;
  }
}

const getAxiosStatus = (error: unknown): number | undefined => {
  if (axios.isAxiosError(error)) {
    return error.response?.status;
  }
  return (error as AxiosError | undefined)?.response?.status;
};
import { type ApiResponse } from "@/features/halaqah/api/halaqahService";
import { type GlobalResponseWithPagination } from "@/types/api/global-response";
import {
  type SetoranPayload,
  type SetoranRecord,
  type LaporanHafalanData,
  type WorkspaceContextResponse,
  type SetoranAudioUploadInput,
  type SendKabarWaliPayload,
  type KabarWaliResponse,
  type KabarWaliHistoryItem,
} from "../../types";
import { type Santri } from "@/features/santri/types";
import { santriService } from "@/features/santri/api/services/santriService";

export interface SetoranCheckParams {
  id_santri: number;
  tanggal: string; // format: YYYY-MM-DD
  id_sesi?: number;
  id_kategori?: number;
}

export interface SetoranCheckResult {
  exists: boolean;
  setoran: SetoranRecord | null;
  is_multi_juz?: boolean;
  total_segments?: number;
  count?: number;
  segments?: SetoranRecord[];
  setorans?: SetoranRecord[];
  setoran_list?: SetoranRecord[];
  records?: SetoranRecord[];
}

export interface LeaderboardParams {
  period?: string;
  startDate?: string;
  endDate?: string;
  id_halaqah?: number;
  mode?: string;
}

export interface LeaderboardRecord {
  rank: number;
  id_santri: number;
  nama_santri: string;
  id_halaqah: number;
  nama_halaqah: string;
  nama_muhafiz: string;
  total_setoran_count: number;
  total_baris: number;
  total_halaman: number;
}

export interface WorkspaceContextParams {
  tanggal?: string;
  id_sesi?: number;
  id_kategori?: number;
  id_halaqah?: number;
}

export interface AudioPlaybackUrlResponse {
  id_audio: number;
  url: string;
  mime_type: string;
  duration_sec: number;
  expires_in_seconds: number;
  retention_until: string;
}

export const setoranService = {
  // GET /setoran/workspace-context
  getWorkspaceContext: async (
    params: WorkspaceContextParams,
    signal?: AbortSignal,
  ): Promise<ApiResponse<WorkspaceContextResponse>> => {
    const response = await axiosClient.get<ApiResponse<WorkspaceContextResponse>>(
      "/setoran/workspace-context",
      { params, signal },
    );
    return response.data;
  },

  // POST /setoran/kabar-wali
  sendKabarWali: async (
    payload: SendKabarWaliPayload,
  ): Promise<ApiResponse<KabarWaliResponse>> => {
    try {
      const response = await axiosClient.post<ApiResponse<KabarWaliResponse>>(
        "/setoran/kabar-wali",
        payload,
      );
      return response.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal mengirim kabar wali"));
    }
  },

  // GET /setoran/kabar-wali/santri/:id_santri
  getKabarWaliHistory: async (
    santriId: number,
    limit = 10,
  ): Promise<ApiResponse<KabarWaliHistoryItem[]>> => {
    try {
      const response = await axiosClient.get<ApiResponse<KabarWaliHistoryItem[]>>(
        `/setoran/kabar-wali/santri/${santriId}`,
        { params: { limit } },
      );
      return response.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal memuat riwayat kabar wali"));
    }
  },

  // GET /setoran/:id
  getSetoranById: async (id: number): Promise<ApiResponse<SetoranRecord>> => {
    try {
      const response = await axiosClient.get<ApiResponse<SetoranRecord>>(
        `/setoran/${id}`,
      );
      return response.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal mengambil detail setoran"));
    }
  },

  // GET /setoran/:id/audio/:audioId/url
  getAudioPlaybackUrl: async (
    idSetoran: number,
    idAudio: number,
  ): Promise<ApiResponse<AudioPlaybackUrlResponse>> => {
    try {
      const response = await axiosClient.get<ApiResponse<AudioPlaybackUrlResponse>>(
        `/setoran/${idSetoran}/audio/${idAudio}/url`,
      );
      return response.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal membuat tautan putar audio"));
    }
  },

  // Presign via /murajaah/audio-presign + PUT blob to object storage
  uploadAudioBlob: async (
    blob: Blob,
    fileName: string,
    durationSec: number,
  ): Promise<SetoranAudioUploadInput> => {
    const mimeType = (blob.type || "audio/webm").split(";")[0].trim().toLowerCase();
    const presignRes = await axiosClient.post<
      ApiResponse<{
        url: string;
        uploadUrl?: string;
        storageKey: string;
      }>
    >("/murajaah/audio-presign", {
      file_name: fileName,
      content_type: mimeType,
    });
    const uploadUrl = presignRes.data?.data?.uploadUrl || presignRes.data?.data?.url;
    const storageKey = presignRes.data?.data?.storageKey;
    if (!uploadUrl || !storageKey) {
      throw new Error("Server tidak mengembalikan URL unggah audio");
    }
    const putRes = await fetch(uploadUrl, {
      method: "PUT",
      headers: { "Content-Type": mimeType },
      body: blob,
    });
    if (!putRes.ok) {
      throw new Error(`Unggah audio ke penyimpanan gagal (${putRes.status})`);
    }
    return {
      storage_key: storageKey,
      mime_type: mimeType,
      duration_sec: Math.max(0, Math.round(durationSec)),
    };
  },

  // GET /setoran/check
  checkSetoran: async (
    params: SetoranCheckParams,
    signal?: AbortSignal,
  ): Promise<ApiResponse<SetoranCheckResult>> => {
    const response = await axiosClient.get<ApiResponse<SetoranCheckResult>>(
      "/setoran/check",
      { params, signal },
    );
    return response.data;
  },

  // GET /setoran/leaderboard
  getLeaderboard: async (
    params: LeaderboardParams,
  ): Promise<ApiResponse<LeaderboardRecord[]>> => {
    try {
      const response = await axiosClient.get<ApiResponse<LeaderboardRecord[]>>(
        "/setoran/leaderboard",
        { params },
      );
      return response.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal mengambil data leaderboard"));
    }
  },

  // POST /setoran
  createSetoran: async (
    data: SetoranPayload,
  ): Promise<ApiResponse<SetoranRecord>> => {
    try {
      const response = await axiosClient.post<ApiResponse<SetoranRecord>>(
        "/setoran",
        data,
      );
      return response.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal membuat setoran"));
    }
  },

  // GET /santri (retrieves all santri without 10-item truncation)
  getSantriList: async (): Promise<ApiResponse<Santri[]>> => {
    try {
      const data = await santriService.getAll();
      return { success: true, message: "OK", data };
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal mengambil data santri"));
    }
  },

  // GET /setoran/all
  getAllSetoran: async (
    page?: number,
    limit?: number,
    filters?: { startDate?: string; endDate?: string },
  ): Promise<ApiResponse<SetoranRecord[]>> => {
    try {
      if (page !== undefined) {
        const response = await axiosClient.get<GlobalResponseWithPagination<SetoranRecord[]>>(
          "/setoran/all",
          {
            params: { page, limit: limit ?? 100, ...filters },
          },
        );
        return response.data;
      }

      // Loop through pages when fetching all records to avoid 100-item cutoff
      let currentPage = 1;
      let allData: SetoranRecord[] = [];
      let totalPages = 1;
      do {
        const response = await axiosClient.get<GlobalResponseWithPagination<SetoranRecord[]>>(
          "/setoran/all",
          {
            params: { page: currentPage, limit: limit ?? 100, ...filters },
          },
        );
        const items = response.data?.data || [];
        allData = allData.concat(items);
        totalPages = response.data?.pagination?.totalPages || 1;
        currentPage++;
      } while (currentPage <= totalPages && currentPage <= 100);

      return {
        success: true,
        message: "OK",
        data: allData,
      };
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal mengambil data setoran"));
    }
  },

  // GET /setoran/santri/:id (loops through pages to avoid 10-item cutoff)
  getSetoranBySantri: async (
    santriId: number,
  ): Promise<ApiResponse<SetoranRecord[]>> => {
    try {
      let page = 1;
      let allData: SetoranRecord[] = [];
      let totalPages = 1;
      do {
        const response = await axiosClient.get<GlobalResponseWithPagination<SetoranRecord[]>>(
          `/setoran/santri/${santriId}`,
          { params: { page, limit: 100 } },
        );
        const items = response.data?.data || [];
        allData = allData.concat(items);
        totalPages = response.data?.pagination?.totalPages || 1;
        page++;
      } while (page <= totalPages && page <= 100);

      return { success: true, message: "OK", data: allData };
    } catch (error: unknown) {
      throw new Error(
        getErrorMessage(error, "Gagal mengambil data setoran santri"),
      );
    }
  },

  // GET /setoran/santri/:id?page=1&limit=1 (lightweight latest setoran lookup)
  getLatestSetoranBySantri: async (
    santriId: number,
  ): Promise<SetoranRecord | null> => {
    try {
      const response = await axiosClient.get<GlobalResponseWithPagination<SetoranRecord[]>>(
        `/setoran/santri/${santriId}`,
        { params: { page: 1, limit: 1 } },
      );
      const items = response.data?.data || [];
      return items[0] ?? null;
    } catch (error: unknown) {
      throw new Error(
        getErrorMessage(error, "Gagal mengambil setoran terakhir santri"),
      );
    }
  },

  // GET /setoran/santri/:id/laporan
  getLaporanHafalan: async (
    santriId: number,
  ): Promise<ApiResponse<LaporanHafalanData>> => {
    try {
      const response = await axiosClient.get<ApiResponse<LaporanHafalanData>>(
        `/setoran/santri/${santriId}/laporan`,
      );
      return response.data;
    } catch (error: unknown) {
      throw new Error(
        getErrorMessage(error, "Gagal mengambil laporan hafalan konsolidasi"),
      );
    }
  },

  // PATCH /setoran/:id
  updateSetoran: async (
    id: number,
    data: Partial<SetoranPayload>,
  ): Promise<ApiResponse<SetoranRecord>> => {
    try {
      const response = await axiosClient.patch<ApiResponse<SetoranRecord>>(
        `/setoran/${id}`,
        data,
      );
      return response.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal memperbarui setoran"));
    }
  },

  // DELETE /setoran/:id
  deleteSetoran: async (
    id: number,
  ): Promise<ApiResponse<{ id_setoran: number }>> => {
    try {
      const response = await axiosClient.delete<
        ApiResponse<{ id_setoran: number }>
      >(`/setoran/${id}`);
      return response.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal menghapus setoran"));
    }
  },

  // PATCH /setoran/:id/restore
  restoreSetoran: async (
    id: number,
  ): Promise<ApiResponse<{ id_setoran: number }>> => {
    try {
      const response = await axiosClient.patch<
        ApiResponse<{ id_setoran: number }>
      >(`/setoran/${id}/restore`);
      return response.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal mengembalikan setoran"));
    }
  },

  // POST /setoran/verify-ai
  verifyAi: async (audioBlob: Blob): Promise<ApiResponse<{ text: string }>> => {
    try {
      const response = await axiosClient.post<ApiResponse<{ text: string }>>(
        "/setoran/verify-ai",
        audioBlob,
        {
          headers: {
            "Content-Type": audioBlob.type || "audio/wav",
          },
        },
      );
      return response.data;
    } catch (error: unknown) {
      throw new AiRequestError(
        getErrorMessage(error, "Gagal memverifikasi audio AI"),
        getAxiosStatus(error),
      );
    }
  },

  // POST /setoran/ai/transcribe (Gemini fallback)
  aiTranscribe: async (
    audioBase64: string,
    mimeType: string,
  ): Promise<ApiResponse<{ text: string }>> => {
    try {
      const response = await axiosClient.post<ApiResponse<{ text: string }>>(
        "/setoran/ai/transcribe",
        {
          audio_base64: audioBase64,
          mime_type: mimeType || "audio/webm",
        },
      );
      return response.data;
    } catch (error: unknown) {
      throw new AiRequestError(
        getErrorMessage(error, "Gagal mentranskripsi audio dengan AI cadangan"),
        getAxiosStatus(error),
      );
    }
  },

  // POST /setoran/ai/match (Gemini candidate disambiguation)
  aiMatch: async (
    text: string,
    candidates: Array<{ index: number; text: string; surah: string; ayah: number }>,
  ): Promise<ApiResponse<{ bestIndex: number }>> => {
    try {
      const safeCandidates = candidates.slice(0, 20).map((c) => ({
        index: c.index,
        text: c.text.slice(0, 2000),
        surah: c.surah.slice(0, 100),
        ayah: c.ayah,
      }));
      const response = await axiosClient.post<ApiResponse<{ bestIndex: number }>>(
        "/setoran/ai/match",
        {
          text: text.slice(0, 2000),
          candidates: safeCandidates,
        },
      );
      return response.data;
    } catch (error: unknown) {
      throw new AiRequestError(
        getErrorMessage(error, "Gagal memilih kandidat ayat terbaik"),
        getAxiosStatus(error),
      );
    }
  },
};
