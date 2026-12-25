import { useQuery } from "@tanstack/react-query";
import { absensiService } from "@/features/absensi";

export function useMuhafizDashboardTodayAbsensiQuery(
  halaqahIds: number[],
  todayStr?: string,
  schoolId?: number | null
) {
  return useQuery({
    queryKey: [
      "muhafiz-dashboard-today-absensi",
      halaqahIds,
      todayStr,
      schoolId ?? null,
    ],
    queryFn: async () => {
      if (halaqahIds.length === 0 || !todayStr) return [];
      const results = await Promise.all(
        halaqahIds.map((id) => absensiService.getDailyHalaqah(id, todayStr))
      );
      return results.flatMap((res) => res.data || []);
    },
    enabled: halaqahIds.length > 0 && !!todayStr,
  });
}
