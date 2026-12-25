import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { progresService } from "@/features/santri";
import { type ProgresSantri } from "@/features/santri/types";

export function useMuhafizDashboardProgresQuery(
  userId?: number,
  schoolId?: number | null
): UseQueryResult<ProgresSantri[], Error> {
  return useQuery<ProgresSantri[], Error>({
    queryKey: ["muhafiz-dashboard-progres", userId, schoolId ?? null],
    queryFn: async () => {
      const res = await progresService.getAllProgres();
      return res.data || [];
    },
    enabled: !!userId,
  });
}
