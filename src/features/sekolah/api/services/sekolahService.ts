import axiosClient from "@/lib/axiosClient";
import { getErrorMessage } from "@/utils/error";
import { type ApiResponse } from "@/features/halaqah/api/halaqahService";
import type { PaginationMeta } from "@/types/api/pagination";
import {
  type Sekolah,
  type UpdateSekolahRequest,
  type SekolahWithCount,
  type JenisLembaga,
  type UserSekolahItem,
  type AssignUserSekolahPayload,
} from "@/types/domain/sekolah";
import type { RubrikTemplate } from "@/features/rubrik/types";
import type {
  KepalaDashboardSummary,
  AnalyticsPeriodDays,
  HalaqahAnalyticsResponse,
} from "@/features/dashboard/types";

export interface SuperadminHealthData {
  status: string;
  dbLatencyMs: number;
  memoryUsage: {
    rss: number;
    heapTotal: number;
    heapUsed: number;
  };
  uptime: number;
}

export interface SuperadminStats {
  totalTenants?: number;
  totalSchools: number;
  totalUsers: number;
  totalSantri: number;
  totalHalaqah: number;
  totalSetoran?: number;
}

export interface SuperadminHealthResponse {
  health: SuperadminHealthData;
  stats: SuperadminStats;
}

export interface TenantGrowthPoint {
  month: string;
  label: string;
  newTenants: number;
  total: number;
}

export interface JenisDistributionItem {
  name: string;
  value: number;
}

export interface SuperadminSummaryResponse {
  scope: "platform" | "tenant";
  stats: SuperadminStats;
  jenisDistribution: JenisDistributionItem[];
  tenantGrowth?: TenantGrowthPoint[];
}

export type JenisKategoriSetoran =
  | "ZIYADAH"
  | "MURAJAAH"
  | "BACAAN"
  | "TASMI"
  | "LAINNYA";

export type JenisKontenSetoran =
  | "QURAN"
  | "HADITS"
  | "DOA_DZIKIR"
  | "MATAN"
  | "CUSTOM";

export interface KategoriSetoranResponse {
  id_kategori: number;
  nama_kategori: string;
  jenis_kategori?: JenisKategoriSetoran;
  jenis_konten?: JenisKontenSetoran;
  deskripsi: string | null;
  perlu_validasi_urutan?: boolean;
  id_rubrik?: number | null;
  rubrik?: RubrikTemplate | null;
  _count?: {
    setoran: number;
  };
}

export interface RotateDisplayTokenResponse {
  id_sekolah: number;
  nama_sekolah: string;
  display_token: string;
  slug?: string | null;
  updated_at: string;
}

export const sekolahService = {
  getAll: async (params?: {
    page?: number;
    limit?: number;
    search?: string;
    jenis_lembaga?: JenisLembaga;
    id_tenant?: number;
  }): Promise<ApiResponse<SekolahWithCount[]> & { pagination?: PaginationMeta }> => {
    try {
      const res = await axiosClient.get<ApiResponse<SekolahWithCount[]> & { pagination?: PaginationMeta }>(
        "/sekolah/all",
        { params }
      );
      return res.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal mengambil daftar sekolah"));
    }
  },

  createSekolah: async (data: {
    nama_sekolah: string;
    jenis_lembaga?: string;
    alamat?: string;
    admin_name: string;
    admin_email: string;
    admin_password: string;
  }): Promise<ApiResponse<{ sekolah: Sekolah; user: Record<string, unknown> }>> => {
    try {
      const res = await axiosClient.post<ApiResponse<{ sekolah: Sekolah; user: Record<string, unknown> }>>("/sekolah", data);
      return res.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal membuat sekolah baru"));
    }
  },

  updateSekolah: async (
    id: number,
    data: Partial<UpdateSekolahRequest>
  ): Promise<ApiResponse<Sekolah>> => {
    try {
      const res = await axiosClient.patch<ApiResponse<Sekolah>>(`/sekolah/${id}`, data);
      return res.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal memperbarui sekolah"));
    }
  },

  deleteSekolah: async (id: number): Promise<ApiResponse<null>> => {
    try {
      const res = await axiosClient.delete<ApiResponse<null>>(`/sekolah/${id}`);
      return res.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal menghapus sekolah"));
    }
  },
  
  getProfile: async (): Promise<ApiResponse<Sekolah>> => {
    try {
      const res = await axiosClient.get<ApiResponse<Sekolah>>("/sekolah");
      return res.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal mengambil profil sekolah"));
    }
  },

  updateProfile: async (data: UpdateSekolahRequest): Promise<ApiResponse<Sekolah>> => {
    try {
      const res = await axiosClient.patch<ApiResponse<Sekolah>>("/sekolah", data);
      return res.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal memperbarui profil sekolah"));
    }
  },

  // ── Kategori Setoran Sekolah API ──
  getKategori: async (): Promise<ApiResponse<KategoriSetoranResponse[]>> => {
    try {
      const res = await axiosClient.get<ApiResponse<KategoriSetoranResponse[]>>("/sekolah/kategori");
      return res.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal mengambil kategori setoran"));
    }
  },

  createKategori: async (data: {
    nama_kategori: string;
    jenis_kategori?: JenisKategoriSetoran;
    jenis_konten?: JenisKontenSetoran;
    deskripsi?: string;
    perlu_validasi_urutan?: boolean;
  }): Promise<ApiResponse<KategoriSetoranResponse>> => {
    try {
      const res = await axiosClient.post<ApiResponse<KategoriSetoranResponse>>("/sekolah/kategori", data);
      return res.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal menambahkan kategori setoran"));
    }
  },

  updateKategori: async (
    id: number,
    data: {
      nama_kategori?: string;
      jenis_kategori?: JenisKategoriSetoran;
      jenis_konten?: JenisKontenSetoran;
      deskripsi?: string | null;
      perlu_validasi_urutan?: boolean;
    }
  ): Promise<ApiResponse<KategoriSetoranResponse>> => {
    try {
      const res = await axiosClient.patch<ApiResponse<KategoriSetoranResponse>>(`/sekolah/kategori/${id}`, data);
      return res.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal memperbarui kategori setoran"));
    }
  },

  deleteKategori: async (id: number): Promise<ApiResponse<null>> => {
    try {
      const res = await axiosClient.delete<ApiResponse<null>>(`/sekolah/kategori/${id}`);
      return res.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal menghapus kategori setoran"));
    }
  },

  getSystemHealth: async (): Promise<ApiResponse<SuperadminHealthResponse>> => {
    try {
      const res = await axiosClient.get<ApiResponse<SuperadminHealthResponse>>(
        "/sekolah/superadmin/health"
      );
      return res.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal mengambil data kesehatan sistem"));
    }
  },

  getSuperadminSummary: async (): Promise<ApiResponse<SuperadminSummaryResponse>> => {
    try {
      const res = await axiosClient.get<ApiResponse<SuperadminSummaryResponse>>(
        "/sekolah/superadmin/summary"
      );
      return res.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal mengambil ringkasan dashboard superadmin"));
    }
  },

  getDeletedSchools: async (params?: {
    page?: number;
    limit?: number;
    search?: string;
  }): Promise<ApiResponse<Sekolah[]> & { pagination?: PaginationMeta }> => {
    try {
      const res = await axiosClient.get<ApiResponse<Sekolah[]> & { pagination?: PaginationMeta }>(
        "/sekolah/deleted/all",
        { params }
      );
      return res.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal mengambil daftar sekolah terhapus"));
    }
  },

  restoreSekolah: async (id: number): Promise<ApiResponse<Sekolah>> => {
    try {
      const res = await axiosClient.patch<ApiResponse<Sekolah>>(`/sekolah/${id}/restore`);
      return res.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal memulihkan sekolah"));
    }
  },

  getKepalaDashboardSummary: async (): Promise<ApiResponse<KepalaDashboardSummary>> => {
    try {
      const res = await axiosClient.get<ApiResponse<KepalaDashboardSummary>>(
        "/sekolah/dashboard/summary"
      );
      return res.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal mengambil ringkasan dashboard"));
    }
  },

  getHalaqahAnalytics: async (
    days: AnalyticsPeriodDays = 30
  ): Promise<ApiResponse<HalaqahAnalyticsResponse>> => {
    try {
      const res = await axiosClient.get<ApiResponse<HalaqahAnalyticsResponse>>(
        "/sekolah/dashboard/halaqah-analytics",
        { params: { days } }
      );
      return res.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal mengambil analitik kinerja lintas halaqah"));
    }
  },

  exportHalaqahAnalyticsCsv: async (
    days: AnalyticsPeriodDays = 30
  ): Promise<Blob> => {
    try {
      const res = await axiosClient.get<Blob>(
        "/sekolah/dashboard/halaqah-analytics/export",
        {
          params: { days },
          responseType: "blob",
        }
      );
      return res.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal mengekspor CSV analitik halaqah"));
    }
  },

  rotateDisplayToken: async (): Promise<ApiResponse<RotateDisplayTokenResponse>> => {
    try {
      const res = await axiosClient.post<ApiResponse<RotateDisplayTokenResponse>>(
        "/sekolah/display-token/rotate"
      );
      return res.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal merotasi display token"));
    }
  },

  // ── Penugasan Multi-Sekolah Pengguna ──
  getUserSchools: async (userId: number): Promise<ApiResponse<UserSekolahItem[]>> => {
    try {
      const res = await axiosClient.get<ApiResponse<UserSekolahItem[]>>(`/users/${userId}/sekolah`);
      return res.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal mengambil daftar sekolah pengguna"));
    }
  },

  assignUserSchool: async (
    userId: number,
    data: AssignUserSekolahPayload
  ): Promise<ApiResponse<UserSekolahItem>> => {
    try {
      const res = await axiosClient.post<ApiResponse<UserSekolahItem>>(`/users/${userId}/sekolah`, data);
      return res.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal menugaskan pengguna ke sekolah"));
    }
  },

  switchUserSchool: async (
    userId: number,
    id_sekolah: number
  ): Promise<ApiResponse<UserSekolahItem & { token: string }>> => {
    try {
      const res = await axiosClient.put<ApiResponse<UserSekolahItem & { token: string }>>(
        `/users/${userId}/sekolah/switch`,
        { id_sekolah }
      );
      return res.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal beralih sekolah"));
    }
  },

  setPrimarySchool: async (
    userId: number,
    id_sekolah: number
  ): Promise<ApiResponse<UserSekolahItem & { token: string }>> => {
    try {
      const res = await axiosClient.put<ApiResponse<UserSekolahItem & { token: string }>>(
        `/users/${userId}/sekolah/${id_sekolah}/primary`
      );
      return res.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal menjadikan sekolah utama"));
    }
  },

  removeUserSchool: async (
    userId: number,
    id_sekolah: number
  ): Promise<ApiResponse<null>> => {
    try {
      const res = await axiosClient.delete<ApiResponse<null>>(`/users/${userId}/sekolah/${id_sekolah}`);
      return res.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal menghapus penugasan sekolah pengguna"));
    }
  }
};
