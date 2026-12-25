import { useQuery } from "@tanstack/react-query";
import { setoranService } from "@/features/setoran/api/services/setoranService";
import type { SetoranRecord } from "@/features/setoran/types";

export type DashboardSetoranRecord = SetoranRecord & {
  santriName?: string;
  nama_kitab?: string | null;
  nomor_hadits?: string | null;
  judul_materi?: string | null;
};

export function useMuhafizDashboardSetoranQuery(
  userId?: number,
  schoolId?: number | null,
  startDate?: string,
  endDate?: string
) {
  return useQuery<DashboardSetoranRecord[]>({
    queryKey: [
      "muhafiz-dashboard-setoran",
      userId,
      schoolId ?? null,
      startDate,
      endDate,
    ],
    queryFn: async () => {
      const res = await setoranService.getAllSetoran(undefined, 100, {
        startDate,
        endDate,
      });
      return (res.data || []).map((item) => ({
        ...item,
        id_setoran: item.id_setoran,
        santriName: item.santri?.nama_santri,
      }));
    },
    enabled: !!userId && !!startDate && !!endDate,
  });
}
