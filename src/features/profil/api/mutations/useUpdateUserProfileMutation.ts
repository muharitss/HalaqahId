import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { profileService } from "../services/profile.service";
import { PROFILE_QUERY_KEYS } from "../query-keys";
import { useAuthStore } from "@/store/useAuthStore";
import type { UpdateProfilePayload, UserProfileData } from "../../types";

function syncAuthStoreProfile(patch: {
  name?: string;
  nomor_telepon?: string | null;
  foto_url?: string | null;
}) {
  const current = useAuthStore.getState().user;
  if (!current) return;
  const updated = {
    ...current,
    ...(patch.name ? { name: patch.name } : {}),
    ...(patch.nomor_telepon !== undefined ? { nomor_telepon: patch.nomor_telepon } : {}),
    ...(patch.foto_url !== undefined
      ? {
          foto: patch.foto_url,
          foto_url: patch.foto_url,
          avatarUrl: patch.foto_url ?? undefined,
        }
      : {}),
  };
  useAuthStore.setState({ user: updated });
  try {
    localStorage.setItem("user", JSON.stringify(updated));
  } catch {
    // ignore storage errors
  }
}

export interface UpdateUserProfileMutationOptions {
  successMessage?: string;
  silentToast?: boolean;
}

export function useUpdateUserProfileMutation(
  options?: UpdateUserProfileMutationOptions
) {
  const queryClient = useQueryClient();
  const refreshUser = useAuthStore((s) => s.refreshUser);

  return useMutation({
    mutationFn: (payload: UpdateProfilePayload) =>
      profileService.updateProfile(payload),
    onSuccess: async (updatedData) => {
      const userId = useAuthStore.getState().user?.id_user ?? updatedData.id_user ?? null;
      queryClient.setQueryData<UserProfileData | undefined>(
        PROFILE_QUERY_KEYS.current(userId),
        (prev) => (prev ? { ...prev, ...updatedData } : undefined)
      );

      syncAuthStoreProfile({
        name: updatedData.nama_lengkap || updatedData.name,
        nomor_telepon: updatedData.nomor_telepon,
        foto_url: updatedData.foto_url,
      });

      queryClient.invalidateQueries({ queryKey: PROFILE_QUERY_KEYS.all });
      await refreshUser();

      if (!options?.silentToast) {
        toast.success(options?.successMessage ?? "Profil berhasil diperbarui!");
      }
    },
    onError: (error: unknown) => {
      const msg = error instanceof Error ? error.message : "Gagal memperbarui profil";
      toast.error(msg);
    },
  });
}
