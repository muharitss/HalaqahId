import { useQuery } from "@tanstack/react-query";
import {
  dashboardService,
  type MuhafizAgendaResponse,
} from "../services/dashboardService";

export const useMuhafizAgendaQuery = (
  userId?: number | null,
  sekolahId?: number | null
) => {
  return useQuery<MuhafizAgendaResponse>({
    queryKey: ["muhafiz-agenda", userId ?? null, sekolahId ?? null],
    queryFn: () => dashboardService.getMuhafizAgenda(),
    enabled: Boolean(userId),
    staleTime: 30_000,
  });
};
