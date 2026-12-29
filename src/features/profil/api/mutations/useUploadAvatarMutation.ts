import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { profileService } from "../services/profile.service";
import { PROFILE_QUERY_KEYS } from "../query-keys";
import { useAuthStore } from "@/store/useAuthStore";
import type { UserProfileData } from "../../types";

export function useUploadAvatarMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (file: File) => {
      return await profileService.uploadFoto(file);
    },
    onSuccess: (result) => {
      const newUrl = result.secure_url || result.url;
      const current = useAuthStore.getState().user;
      if (current && newUrl) {
        queryClient.setQueryData<UserProfileData | undefined>(
          PROFILE_QUERY_KEYS.current(current.id_user),
          (prev) =>
            prev
              ? { ...prev, foto: newUrl, foto_url: newUrl, avatarUrl: newUrl }
              : prev
        );
        const updatedUser = {
          ...current,
          foto: newUrl,
          foto_url: newUrl,
          avatarUrl: newUrl,
        };
        useAuthStore.setState({ user: updatedUser });
        try {
          localStorage.setItem("user", JSON.stringify(updatedUser));
        } catch {
          // ignore storage errors
        }
      }
      queryClient.invalidateQueries({ queryKey: PROFILE_QUERY_KEYS.all });
      toast.success("Foto profil berhasil diunggah!");
    },
    onError: (error: unknown) => {
      const msg = error instanceof Error ? error.message : "Gagal mengunggah foto";
      toast.error(msg);
    },
  });
}
