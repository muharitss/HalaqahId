import { useQuery } from "@tanstack/react-query";
import { sekolahService } from "@/features/sekolah/api/services/sekolahService";

export function useKepalaDashboardQuery(schoolId?: number | null) {
  return useQuery({
    queryKey: ["kepala-dashboard-summary", schoolId ?? null],
    queryFn: async () => {
      const res = await sekolahService.getKepalaDashboardSummary();
      if (!res.data) {
        throw new Error("Data ringkasan dashboard tidak tersedia");
      }
      return res.data;
    },
    enabled: typeof schoolId === "number" && schoolId > 0,
  });
}
