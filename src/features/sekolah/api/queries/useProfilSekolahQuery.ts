import { useQuery } from "@tanstack/react-query";
import { sekolahService } from "../services/sekolahService";
import { useAuthStore } from "@/store/useAuthStore";

export const getProfilSekolahQueryKey = (schoolId?: number | null) =>
  ["profil-sekolah", schoolId ?? null] as const;

export function useProfilSekolahQuery() {
  const schoolId = useAuthStore((s) => s.user?.id_sekolah ?? null);

  return useQuery({
    queryKey: getProfilSekolahQueryKey(schoolId),
    queryFn: async () => {
      const res = await sekolahService.getProfile();
      return res.data ?? null;
    },
    enabled: Boolean(schoolId),
  });
}
