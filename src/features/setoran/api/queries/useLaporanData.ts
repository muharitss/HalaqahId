import { useQuery } from "@tanstack/react-query";
import { laporanService } from "../laporanService";
import { sekolahService } from "@/features/sekolah";
import { useAuth } from "@/features/auth/components/auth-provider";

export interface LaporanQueryDateRange {
  startDate?: string;
  endDate?: string;
}

export function useLaporanDataQuery(dateRange?: LaporanQueryDateRange) {
  const { user } = useAuth();
  const startDate = dateRange?.startDate;
  const endDate = dateRange?.endDate;

  return useQuery({
    queryKey: ["laporan-data", user?.id_user, startDate ?? "all", endDate ?? "all"],
    queryFn: async () => {
      try {
        const filters =
          startDate || endDate ? { startDate, endDate } : undefined;
        const [setoranData, halaqahData, santriData, kategoriRes] = await Promise.all([
          laporanService.getAllSetoran(filters),
          laporanService.getAllHalaqah(),
          laporanService.getAllSantri(),
          sekolahService.getKategori(),
        ]);
        return {
          allSetoran: setoranData,
          listHalaqah: halaqahData,
          masterSantri: santriData,
          kategoriList: kategoriRes.data || [],
        };
      } catch (error) {
        console.error("Gagal mengambil data laporan:", error);
        throw error;
      }
    },
  });
}
