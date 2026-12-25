import { useQuery } from "@tanstack/react-query";
import { absensiService } from "@/features/absensi";
import type { MonthlyAbsensiData } from "@/features/absensi/types";
import type { MonthYearParam } from "../../utils/muhafizDashboardUtils";

export function useMuhafizDashboardMonthlyAbsensiQuery(
  halaqahIds: number[],
  months: MonthYearParam[],
  schoolId?: number | null
) {
  return useQuery({
    queryKey: [
      "muhafiz-dashboard-monthly-absensi",
      halaqahIds,
      months,
      schoolId ?? null,
    ],
    queryFn: async () => {
      if (halaqahIds.length === 0 || months.length === 0) return [];
      const requests = halaqahIds.flatMap((id) =>
        months.map((m) =>
          absensiService.getRekapHalaqah(id, undefined, m.month, m.year)
        )
      );
      const results = await Promise.all(requests);
      return results.flatMap((res) => (res.data as MonthlyAbsensiData[]) || []);
    },
    enabled: halaqahIds.length > 0 && months.length > 0,
  });
}
