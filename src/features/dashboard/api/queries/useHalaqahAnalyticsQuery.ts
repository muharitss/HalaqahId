import { useQuery } from "@tanstack/react-query";
import { sekolahService } from "@/features/sekolah/api/services/sekolahService";
import type { AnalyticsPeriodDays } from "../../types";

export function useHalaqahAnalyticsQuery(
  schoolId?: number | null,
  days: AnalyticsPeriodDays = 30
) {
  return useQuery({
    queryKey: ["kepala-halaqah-analytics", schoolId ?? null, days],
    queryFn: async () => {
      const res = await sekolahService.getHalaqahAnalytics(days);
      if (!res.data) {
        throw new Error("Data analitik halaqah tidak tersedia");
      }
      return res.data;
    },
    enabled: typeof schoolId === "number" && schoolId > 0,
  });
}
