import { useQuery } from "@tanstack/react-query";
import { sekolahService } from "../services/sekolahService";
import type { JenisLembaga } from "@/types/domain/sekolah";

export function useSekolahQueryList(
  page: number,
  limit: number,
  search?: string,
  jenisLembaga?: JenisLembaga | "ALL",
  idTenant?: number,
  options?: { enabled?: boolean }
) {
  const normalizedSearch = search?.trim() || undefined;
  const normalizedJenis =
    jenisLembaga && jenisLembaga !== "ALL" ? jenisLembaga : undefined;

  return useQuery({
    queryKey: [
      "sekolah-list",
      page,
      limit,
      normalizedSearch ?? "",
      normalizedJenis ?? "ALL",
      idTenant ?? "ALL",
    ],
    queryFn: () =>
      sekolahService.getAll({
        page,
        limit,
        search: normalizedSearch,
        jenis_lembaga: normalizedJenis,
        id_tenant: idTenant,
      }),
    placeholderData: (prev) => prev,
    ...options,
  });
}
