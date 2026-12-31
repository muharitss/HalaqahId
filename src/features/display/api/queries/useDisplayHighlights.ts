import { useQuery } from "@tanstack/react-query";
import { displayService } from "../services/displayService";

export function useDisplayHighlights(
  slug: string | undefined,
  token?: string | null,
  refetchInterval: number | false = 60_000
) {
  return useQuery({
    queryKey: ["display-highlights", slug, token],
    queryFn: async () => {
      if (!slug) return null;
      return await displayService.getHighlights(slug, token || undefined);
    },
    enabled: !!slug && !!token,
    placeholderData: (prev) => prev,
    refetchInterval,
    retry: (failureCount, err) => {
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status === 401 || status === 403 || status === 404) return false;
      return failureCount < 1;
    },
  });
}
