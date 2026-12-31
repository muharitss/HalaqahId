import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getErrorMessage } from "@/utils/error";
import { bukuPenghubungService } from "../api/bukuPenghubungService";

export const bukuKeys = {
  all: ["buku-penghubung"] as const,
  workspace: (params: { id_halaqah?: number; search?: string }) =>
    [...bukuKeys.all, "workspace", params] as const,
  detail: (idSantri: number | null) => [...bukuKeys.all, "detail", idSantri] as const,
};

export function useBukuWorkspace(params: { id_halaqah?: number; search?: string }) {
  return useQuery({
    queryKey: bukuKeys.workspace(params),
    queryFn: () => bukuPenghubungService.getWorkspace(params),
    staleTime: 30_000,
  });
}

export function useBukuSantriDetail(idSantri: number | null, enabled: boolean) {
  return useQuery({
    queryKey: bukuKeys.detail(idSantri),
    queryFn: () => bukuPenghubungService.getSantriDetail(idSantri!),
    enabled: enabled && Boolean(idSantri),
    staleTime: 15_000,
  });
}

export function useBukuMutations() {
  const qc = useQueryClient();
  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: bukuKeys.all });
  };

  const upsertAssignment = useMutation({
    mutationFn: (payload: Parameters<typeof bukuPenghubungService.upsertAssignment>[0]) =>
      bukuPenghubungService.upsertAssignment(payload),
    onSuccess: () => {
      invalidate();
      toast.success("Target PR murajaah pekan ini berhasil disimpan");
    },
    onError: (err) => toast.error(getErrorMessage(err, "Gagal menyimpan target PR pekan ini")),
  });

  const createNote = useMutation({
    mutationFn: (payload: Parameters<typeof bukuPenghubungService.createNote>[0]) =>
      bukuPenghubungService.createNote(payload),
    onSuccess: () => {
      invalidate();
      toast.success("Catatan adab disimpan ke Buku Penghubung");
    },
    onError: (err) => toast.error(getErrorMessage(err, "Gagal menyimpan catatan adab")),
  });

  const deleteNote = useMutation({
    mutationFn: (idNote: number) => bukuPenghubungService.deleteNote(idNote),
    onSuccess: () => {
      invalidate();
      toast.success("Catatan dihapus");
    },
    onError: (err) => toast.error(getErrorMessage(err, "Gagal menghapus catatan")),
  });

  return { upsertAssignment, createNote, deleteNote };
}
