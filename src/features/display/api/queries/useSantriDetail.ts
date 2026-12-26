import { useQuery } from "@tanstack/react-query";
import { displayService } from "../services/displayService";
import { toast } from "sonner";
import { getErrorMessage } from "@/utils/error";

export function useSantriDetail(
  slug: string | undefined,
  id: string | number | undefined,
  month?: number | string,
  year?: number | string,
  token?: string | null,
) {
  return useQuery({
    queryKey: ["display-santri-detail", slug, id, month, year, token],
    queryFn: async () => {
      if (!slug || id === undefined) return null;
      try {
        return await displayService.getSantriDetail(slug, id, month, year, token || undefined);
      } catch (err: unknown) {
        console.error("Gagal load detail santri:", err);
        const status = (err as any)?.response?.status;
        if (status !== 401 && status !== 403) {
          toast.error(getErrorMessage(err, "Gagal memuat detail santri"));
        }
        throw err;
      }
    },
    enabled: !!slug && id !== undefined && !!token,
    retry: (failureCount, err) => {
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status === 401 || status === 403 || status === 404) return false;
      return failureCount < 1;
    },
  });
}
