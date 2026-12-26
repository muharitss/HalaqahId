import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { sekolahService } from "../services/sekolahService";
import { USER_SCHOOLS_QUERY_KEY } from "../queries/useUserSchoolsQuery";
import { authKeys } from "@/features/auth/api/queries/queryKeys";
import { useAuthStore } from "@/store/useAuthStore";
import type { AssignUserSekolahPayload } from "@/types/domain/sekolah";

function refreshOwnSchoolsIfNeeded(targetUserId: number) {
  const auth = useAuthStore.getState();
  if (auth.user?.id_user === targetUserId) {
    auth.fetchUserSchools().catch(() => {});
  }
}

export function useAssignUserSchoolMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, payload }: { userId: number; payload: AssignUserSekolahPayload }) =>
      sekolahService.assignUserSchool(userId, payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: USER_SCHOOLS_QUERY_KEY(variables.userId) });
      queryClient.invalidateQueries({ queryKey: authKeys.users() });
      refreshOwnSchoolsIfNeeded(variables.userId);
      toast.success("Pengguna berhasil ditugaskan ke sekolah");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Gagal menugaskan pengguna ke sekolah");
    },
  });
}

export function useSetPrimarySchoolMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, sekolahId }: { userId: number; sekolahId: number }) =>
      sekolahService.setPrimarySchool(userId, sekolahId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: USER_SCHOOLS_QUERY_KEY(variables.userId) });
      queryClient.invalidateQueries({ queryKey: authKeys.users() });
      refreshOwnSchoolsIfNeeded(variables.userId);
      toast.success("Sekolah utama berhasil diperbarui");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Gagal mengubah sekolah utama");
    },
  });
}

export function useRemoveUserSchoolMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, sekolahId }: { userId: number; sekolahId: number }) =>
      sekolahService.removeUserSchool(userId, sekolahId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: USER_SCHOOLS_QUERY_KEY(variables.userId) });
      queryClient.invalidateQueries({ queryKey: authKeys.users() });
      refreshOwnSchoolsIfNeeded(variables.userId);
      toast.success("Penugasan sekolah berhasil dihapus");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Gagal menghapus penugasan sekolah");
    },
  });
}
