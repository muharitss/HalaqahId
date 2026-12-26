import { setoranService } from "@/features/setoran/api/services/setoranService";
import { halaqahManagementService as halaqahService } from "@/features/halaqah/api/halaqahManagementService";
import { transformSetoranData } from "@/features/setoran/utils/dataTransformer";
import type {
  DateFilter,
  GroupedData,
  SetoranItem,
  GroupedHalaqahItem,
  GroupedSantriItem,
} from "../types";
import { santriService } from "@/features/santri";
import { absensiService } from "@/features/shared";
import type { Halaqah } from "@/features/halaqah/types";
import type { Santri } from "@/features/santri/types";

export const laporanService = {
  // Get all setoran data (optionally scoped to YYYY-MM-DD period)
  getAllSetoran: async (filters?: {
    startDate?: string;
    endDate?: string;
  }): Promise<SetoranItem[]> => {
    try {
      const res = await setoranService.getAllSetoran(undefined, undefined, filters);
      return (res.data as unknown as SetoranItem[]) || [];
    } catch (error) {
      console.error("Gagal mengambil data setoran:", error);
      throw error;
    }
  },

  // Get all halaqah
  getAllHalaqah: async () => {
    try {
      const res = await halaqahService.getAllHalaqah();
      return res || [];
    } catch (error) {
      console.error("Gagal mengambil data halaqah:", error);
      return [];
    }
  },

  // Get all santri
  getAllSantri: async () => {
    try {
      return await santriService.getAll();
    } catch (error) {
      console.error("Gagal mengambil data santri:", error);
      return [];
    }
  },

  // Transform data with filter
  transformSetoranData: (
    data: SetoranItem[],
    filter?: DateFilter,
  ): GroupedData => {
    return transformSetoranData(data, filter) as unknown as GroupedData;
  },

  // Get halaqah names from grouped data
  getHalaqahNames: (groupedData: GroupedData): string[] => {
    return Object.keys(groupedData);
  },

  // Get halaqah ID by name
  getHalaqahIdByName: (
    halaqahList: Halaqah[],
    halaqahName: string,
  ): number | undefined => {
    return halaqahList.find((h) => {
      const combined = h.muhafiz?.name
        ? `${h.name_halaqah} - ${h.muhafiz.name}`
        : h.name_halaqah;
      return combined === halaqahName || h.name_halaqah === halaqahName;
    })?.id_halaqah;
  },

  // Filter santri by halaqah ID
  getSantriByHalaqahId: (santriList: Santri[], halaqahId: number) => {
    return santriList.filter((s) => s.id_halaqah === halaqahId);
  },

  getAllSantriAbsensiMonthly: async (month: string, year: string) => {
    try {
      // Sesuaikan path ini dengan route yang kamu daftarkan di backend
      const res = await absensiService.getAllRekapSantri(month, year);
      return res.data || [];
    } catch (error) {
      console.error("Gagal mengambil semua rekap absensi:", error);
      return [];
    }
  },

  // Hitung summary stats dari grouped data (client-side)
  getSummaryStats: (
    groupedData: GroupedData,
    activeHalaqah: string,
    periodLabel: string,
  ) => {
    let totalSetoran = 0;
    const santriSet = new Set<number>();
    const distribusiKategori: Record<string, number> = {};
    const distribusiHalaqah: Record<string, number> = {};
    let totalTaqwim = 0;
    let taqwimCount = 0;

    Object.entries(groupedData).forEach(
      ([halaqahName, group]: [string, GroupedHalaqahItem]) => {
        if (
          activeHalaqah !== "all" &&
          activeHalaqah !== "" &&
          halaqahName !== activeHalaqah
        )
          return;

        let halaqahCount = 0;
        Object.entries(group.santriGroup).forEach(
          ([santriKey, santri]: [string, GroupedSantriItem]) => {
            const santriId = Number(santriKey);
            santri.setoran.forEach((s: SetoranItem) => {
              totalSetoran++;
              halaqahCount++;
              santriSet.add(santriId || s.id_santri);
              if (s.taqwim !== null && s.taqwim !== undefined) {
                totalTaqwim += s.taqwim;
                taqwimCount++;
              }
              const kategoriName =
                typeof s.kategori === "string"
                  ? s.kategori
                  : s.kategori?.nama_kategori || "HAFALAN";
              const key = kategoriName.toUpperCase();
              distribusiKategori[key] = (distribusiKategori[key] ?? 0) + 1;
            });
          },
        );
        if (halaqahCount > 0) {
          distribusiHalaqah[halaqahName] = halaqahCount;
        }
      },
    );

    const rataRataTaqwim = taqwimCount > 0 ? totalTaqwim / taqwimCount : null;
    const kategoriDominan =
      Object.entries(distribusiKategori).sort(
        ([, a], [, b]) => b - a,
      )[0]?.[0] ?? "";

    return {
      totalSetoran,
      totalSantriAktif: santriSet.size,
      rataRataTaqwim,
      kategoriDominan,
      distribusiKategori,
      distribusiHalaqah,
      periodLabel,
    };
  },
};
