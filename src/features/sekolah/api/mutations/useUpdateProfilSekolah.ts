import { useMutation, useQueryClient } from "@tanstack/react-query";
import { sekolahService } from "../services/sekolahService";
import { type Sekolah, type UpdateSekolahRequest } from "@/types/domain/sekolah";
import { useAuthStore } from "@/store/useAuthStore";
import { getProfilSekolahQueryKey } from "../queries/useProfilSekolahQuery";
import { toast } from "sonner";

export function useUpdateProfilSekolah() {
  const queryClient = useQueryClient();
  const schoolId = useAuthStore((s) => s.user?.id_sekolah ?? null);

  return useMutation({
    mutationFn: (data: UpdateSekolahRequest) => sekolahService.updateProfile(data),
    onSuccess: (res) => {
      toast.success("Profil sekolah berhasil diperbarui");
      queryClient.setQueryData(getProfilSekolahQueryKey(schoolId), res.data ?? null);
      queryClient.invalidateQueries({ queryKey: ["profil-sekolah"] });
      queryClient.invalidateQueries({ queryKey: ["sekolah-list"] });
      void useAuthStore.getState().fetchUserSchools();
    },
    onError: (error: unknown) => {
      toast.error(error instanceof Error ? error.message : "Gagal memperbarui profil sekolah");
    },
  });
}

export function useRotateDisplayToken() {
  const queryClient = useQueryClient();
  const schoolId = useAuthStore((s) => s.user?.id_sekolah ?? null);

  return useMutation({
    mutationFn: () => sekolahService.rotateDisplayToken(),
    onSuccess: (res) => {
      const rotated = res.data;
      if (rotated) {
        queryClient.setQueryData<Sekolah | null>(
          getProfilSekolahQueryKey(schoolId),
          (prev) =>
            prev
              ? {
                  ...prev,
                  display_token: rotated.display_token,
                  slug: rotated.slug ?? prev.slug,
                  updated_at: rotated.updated_at ?? prev.updated_at,
                }
              : prev
        );
      }
      queryClient.invalidateQueries({ queryKey: ["profil-sekolah"] });
      toast.success("Token display TV publik berhasil dirotasi");
    },
    onError: (error: unknown) => {
      toast.error(error instanceof Error ? error.message : "Gagal merotasi display token");
    },
  });
}
