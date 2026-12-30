import axiosClient from "@/lib/axiosClient";
import { getErrorMessage } from "@/utils/error";
import { type Muhafiz } from "../../types";
import type { GlobalResponse } from "@/types/api/global-response";

/** Struktur satu item absensi harian muhafiz dari endpoint GET /absensi/muhafiz/harian */
export interface DailyAbsensiMuhafizItem {
  id_absensi: number;
  id_user: number;
  id_sesi: number | null;
  status: string;
  keterangan: string | null;
}

export function normalizeMuhafiz(m: any): Muhafiz {
  if (!m) return m;
  const legacyList = Array.isArray(m.halaqah)
    ? m.halaqah
    : m.halaqah && typeof m.halaqah === "object"
      ? [m.halaqah]
      : [];

  const now = new Date();
  const activeMultiRows = Array.isArray(m.halaqah_muhafiz)
    ? m.halaqah_muhafiz.filter(
        (hm: any) => hm?.halaqah && (!hm.tanggal_selesai || new Date(hm.tanggal_selesai) >= now)
      )
    : [];
  const multiList = activeMultiRows.map((hm: any) => hm.halaqah);

  // Build structured assignments preserving per-halaqah role & sesi_ids
  const assignmentsMap = new Map<number, {
    id_halaqah: number;
    name_halaqah: string;
    peran: "UTAMA" | "PENDAMPING" | "PENGGANTI";
    tanggal_selesai?: string | null;
    sesi_ids: number[];
  }>();
  for (const hm of activeMultiRows) {
    const h = hm.halaqah;
    const key = h?.id_halaqah ?? h?.id;
    if (key == null) continue;
    const sesiIds: number[] = (h.halaqah_sesi || h.sesi_halaqahs || [])
      .map((s: any) => s.id_sesi)
      .filter((id: any): id is number => typeof id === "number");
    assignmentsMap.set(key, {
      id_halaqah: key,
      name_halaqah: h.name_halaqah || h.nama_halaqah || "",
      peran: (hm.peran as "UTAMA" | "PENDAMPING" | "PENGGANTI") || "UTAMA",
      tanggal_selesai: hm.tanggal_selesai ?? null,
      sesi_ids: Array.from(new Set(sesiIds)),
    });
  }
  for (const h of legacyList) {
    const key = h?.id_halaqah ?? h?.id;
    if (key == null || assignmentsMap.has(key)) continue;
    const sesiIds: number[] = (h.halaqah_sesi || h.sesi_halaqahs || [])
      .map((s: any) => s.id_sesi)
      .filter((id: any): id is number => typeof id === "number");
    assignmentsMap.set(key, {
      id_halaqah: key,
      name_halaqah: h.name_halaqah || h.nama_halaqah || "",
      peran: "UTAMA",
      tanggal_selesai: null,
      sesi_ids: Array.from(new Set(sesiIds)),
    });
  }

  const mergedById = new Map<number, any>();
  for (const h of [...legacyList, ...multiList]) {
    if (!h) continue;
    const key = h.id_halaqah ?? h.id;
    if (key != null && !mergedById.has(key)) {
      mergedById.set(key, h);
    }
  }
  const combined = Array.from(mergedById.values());

  let halaqah: Muhafiz["halaqah"] = null;
  if (combined.length > 0) {
    const first = combined[0];
    const sesiList = combined.flatMap((h: any) => h.halaqah_sesi || h.sesi_halaqahs || []);
    const uniqueSesi = Array.from(new Map(sesiList.map((s: any) => [s.id_sesi, s])).values());
    const name = combined.map((h: any) => h.name_halaqah || h.nama_halaqah).filter(Boolean).join(", ");
    halaqah = {
      id_halaqah: first.id_halaqah,
      name_halaqah: name || first.name_halaqah || first.nama_halaqah || "",
      nama_halaqah: name || first.nama_halaqah || first.name_halaqah || "",
      sesi_halaqahs: uniqueSesi,
      halaqah_sesi: uniqueSesi,
    };
  }

  return {
    ...m,
    status: m.status,
    created_at: m.created_at,
    halaqah,
    halaqah_assignments: Array.from(assignmentsMap.values()),
  };
}

export const muhafizService = {
  // Get all muhafiz (loops through pages if full list requested)
  getAllMuhafiz: async (params?: { page?: number; limit?: number }): Promise<Muhafiz[]> => {
    try {
      const extractItems = (resData: any): Muhafiz[] => {
        if (resData?.data && Array.isArray(resData.data)) {
          return resData.data.map(normalizeMuhafiz);
        }
        if (Array.isArray(resData)) {
          return resData.map(normalizeMuhafiz);
        }
        return [];
      };

      if (params?.page) {
        const response = await axiosClient.get<GlobalResponse<Muhafiz[]>>("/halaqah/auth/muhafiz", {
          params: { limit: 100, ...params },
        });
        return extractItems(response.data);
      }

      let page = 1;
      let allData: Muhafiz[] = [];
      let totalPages = 1;
      do {
        const response = await axiosClient.get<any>("/halaqah/auth/muhafiz", {
          params: { page, limit: 100 },
        });
        const items = extractItems(response.data);
        allData = allData.concat(items);
        totalPages = response.data?.pagination?.totalPages || 1;
        page++;
      } while (page <= totalPages && page <= 100);

      return allData;
    } catch (error: unknown) {
      const errorMessage = getErrorMessage(error, "Gagal mengambil data muhafiz");
      console.error("Error getAllMuhafiz:", errorMessage);
      throw new Error(errorMessage);
    }
  },

  // Create new muhafiz - Register
  createMuhafiz: async (data: { name: string; email: string; password: string; nomor_telepon?: string }) => {
    try {
      const response = await axiosClient.post<
        GlobalResponse<Muhafiz & { verification_email_sent?: boolean }>
      >("/halaqah/auth/register", data);
      return response.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal mendaftar muhafiz"));
    }
  },

  // Update muhafiz
  updateMuhafiz: async (userId: number, data: { name?: string; email?: string; nomor_telepon?: string | null }) => {
    try {
      const response = await axiosClient.patch<GlobalResponse<Muhafiz>>(`/halaqah/auth/muhafiz/${userId}`, data);
      return response.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal memperbarui muhafiz"));
    }
  },

  // Delete muhafiz (soft delete)
  deleteMuhafiz: async (userId: number) => {
    try {
      const response = await axiosClient.delete<GlobalResponse<null>>(`/halaqah/auth/muhafiz/${userId}`);
      return response.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal menghapus muhafiz"));
    }
  },

  // Get deleted muhafiz (trash)
  getDeletedMuhafiz: async (): Promise<Muhafiz[]> => {
    try {
      const response = await axiosClient.get<GlobalResponse<Muhafiz[]>>("/halaqah/auth/muhafiz/deleted", {
        params: { limit: 100 },
      });
      return (response.data.data || []).map(normalizeMuhafiz);
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal mengambil data tempat sampah muhafiz"));
    }
  },

  // Restore muhafiz
  restoreMuhafiz: async (userId: number) => {
    try {
      const response = await axiosClient.patch<GlobalResponse<Muhafiz>>(`/halaqah/auth/muhafiz/restore/${userId}`, {});
      return {
        ...response.data,
        data: response.data.data ? normalizeMuhafiz(response.data.data) : response.data.data,
      };
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal memulihkan muhafiz"));
    }
  },

  catatAbsensiAsatidz: async (
    payload:
      | { id_user: number; id_sesi?: number; status: string; tanggal: string; keterangan?: string }
      | Array<{ id_user: number; id_sesi?: number; status: string; tanggal: string; keterangan?: string }>
  ) => {
    try {
      const res = await axiosClient.post("/absensi/muhafiz", payload);
      return res.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal mencatat absensi muhafiz"));
    }
  },

  /**
   * Mengambil absensi harian muhafiz untuk tanggal dan sesi tertentu.
   * Filter dilakukan di server untuk efisiensi dan akurasi.
   */
  getDailyAsatidz: async (
    dateString: string,
    id_sesi?: number,
  ): Promise<GlobalResponse<DailyAbsensiMuhafizItem[]>> => {
    try {
      const params = new URLSearchParams({ date: dateString });
      if (id_sesi !== undefined) params.set("id_sesi", String(id_sesi));

      const res = await axiosClient.get<GlobalResponse<DailyAbsensiMuhafizItem[]>>(
        `/absensi/muhafiz/harian?${params}`,
      );
      return res.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal mengambil data absensi harian muhafiz"));
    }
  },

  getMonthlyAsatidz: async (month: number, year: number) => {
    try {
      const res = await axiosClient.get(`/absensi/rekap-muhafiz?month=${month}&year=${year}`);
      return res.data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Gagal mengambil rekap bulanan"));
    }
  },
};
