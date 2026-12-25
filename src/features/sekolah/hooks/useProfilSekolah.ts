import { useProfilSekolahQuery, useUpdateProfilSekolah, useRotateDisplayToken } from "../api";
import { type UpdateSekolahRequest } from "@/types/domain/sekolah";
import { useAuthStore } from "@/store/useAuthStore";

export const useProfilSekolah = () => {
  const schoolId = useAuthStore((s) => s.user?.id_sekolah ?? null);
  const hasSchool = Boolean(schoolId);
  const {
    data: sekolah = null,
    isLoading: loading,
    isError,
    error,
    refetch: fetchProfile,
  } = useProfilSekolahQuery();
  const updateMutation = useUpdateProfilSekolah();
  const rotateMutation = useRotateDisplayToken();

  const updateProfile = async (data: UpdateSekolahRequest) => {
    try {
      await updateMutation.mutateAsync(data);
      return true;
    } catch {
      return false;
    }
  };

  const rotateDisplayToken = async () => {
    try {
      await rotateMutation.mutateAsync();
      return true;
    } catch {
      return false;
    }
  };

  return {
    sekolah,
    loading,
    isError,
    error,
    hasSchool,
    saving: updateMutation.isPending,
    rotatingToken: rotateMutation.isPending,
    updateProfile,
    rotateDisplayToken,
    refetch: fetchProfile,
  };
};
