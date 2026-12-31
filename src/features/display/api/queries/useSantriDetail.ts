import { useQuery } from "@tanstack/react-query";
import { displayService } from "../services/displayService";

export function useSantriDetail(
  slug: string | undefined,
  id: string | number | undefined,
  month?: number | string,
  year?: number | string,
  token?: string | null,
  refetchInterval: number | false = 90_000
) {
  return useQuery({
    queryKey: ["display-santri-detail", slug, id, month, year, token],
    queryFn: async () => {
      if (!slug || id === undefined) return null;
      return await displayService.getSantriDetail(slug, id, month, year, token || undefined);
    },
    enabled: !!slug && id !== undefined && !!token,
    placeholderData: (prev) => prev,
    refetchInterval,
    retry: (failureCount, err) => {
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status === 401 || status === 403 || status === 404) return false;
      return failureCount < 1;
    },
  });
}
