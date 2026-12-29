import { useQuery } from "@tanstack/react-query";
import {
  setoranService,
  type WorkspaceContextParams,
} from "../services/setoranService";
import type { WorkspaceContextResponse } from "../../types";

export function useWorkspaceContext(
  params: WorkspaceContextParams,
  enabled = true
) {
  return useQuery<WorkspaceContextResponse>({
    queryKey: [
      "setoran-workspace-context",
      params.tanggal ?? "",
      params.id_sesi ?? null,
      params.id_kategori ?? null,
      params.id_halaqah ?? null,
    ],
    queryFn: async ({ signal }): Promise<WorkspaceContextResponse> => {
      const res = await setoranService.getWorkspaceContext(params, signal);
      if (!res.data) {
        throw new Error("Konteks ruang kerja tidak tersedia");
      }
      return res.data;
    },
    enabled,
    staleTime: 15_000,
    placeholderData: (prev) => prev,
  });
}
