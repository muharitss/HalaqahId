import { useState } from "react";
import { usePortalContext } from "../store/portal-context";
import {
  usePortalSantri,
  usePortalProgress,
  usePortalSetoran,
  usePortalAbsensi,
  usePortalUjian,
  usePortalRapor,
  usePortalIjazah,
  usePortalPengumuman,
  usePortalIzin,
  usePortalWeeklyDigest,
  usePortalAjukanIzinMutation,
  usePortalMarkPengumumanReadMutation,
  usePortalLearningPlan,
  usePortalTagihan,
  usePortalBukuPenghubung,
  usePortalMutabaahCheckinMutation,
} from "../api/queries/usePortalQueries";

export function usePortal() {
  const { session, token, isAuthenticated, isLoadingSession, logout, login } = usePortalContext();

  const [setoranPage, setSetoranPage] = useState(1);
  const [absensiPage, setAbsensiPage] = useState(1);
  const [selectedChildId, setSelectedChildId] = useState<number | undefined>(undefined);

  const santriQuery = usePortalSantri(isAuthenticated);
  const progressQuery = usePortalProgress(isAuthenticated);
  const setoranQuery = usePortalSetoran(setoranPage, 15, isAuthenticated);
  const absensiQuery = usePortalAbsensi(absensiPage, 20, isAuthenticated);
  const ujianQuery = usePortalUjian(isAuthenticated);
  const raporQuery = usePortalRapor(isAuthenticated);
  const ijazahQuery = usePortalIjazah(isAuthenticated);
  const pengumumanQuery = usePortalPengumuman(isAuthenticated);
  const izinQuery = usePortalIzin(isAuthenticated);
  const weeklyDigestQuery = usePortalWeeklyDigest(isAuthenticated);
  const ajukanIzinMutation = usePortalAjukanIzinMutation();
  const markPengumumanReadMutation = usePortalMarkPengumumanReadMutation();
  const learningPlanQuery = usePortalLearningPlan(isAuthenticated);
  const tagihanQuery = usePortalTagihan(isAuthenticated);
  const bukuPenghubungQuery = usePortalBukuPenghubung(selectedChildId, isAuthenticated);
  const mutabaahCheckinMutation = usePortalMutabaahCheckinMutation();

  return {
    // Auth & Session
    session,
    token,
    isAuthenticated,
    isLoadingSession,
    logout,
    login,

    // Queries
    santri: santriQuery.data,
    isLoadingSantri: santriQuery.isLoading,
    santriError: santriQuery.error,

    progress: progressQuery.data,
    isLoadingProgress: progressQuery.isLoading,
    refetchProgress: progressQuery.refetch,

    setoran: setoranQuery.data,
    isLoadingSetoran: setoranQuery.isLoading,
    setoranPage,
    setSetoranPage,

    absensi: absensiQuery.data,
    isLoadingAbsensi: absensiQuery.isLoading,
    absensiPage,
    setAbsensiPage,

    ujian: ujianQuery.data,
    isLoadingUjian: ujianQuery.isLoading,

    rapor: raporQuery.data,
    isLoadingRapor: raporQuery.isLoading,

    ijazah: ijazahQuery.data,
    isLoadingIjazah: ijazahQuery.isLoading,

    pengumuman: pengumumanQuery.data,
    isLoadingPengumuman: pengumumanQuery.isLoading,

    izin: izinQuery.data,
    isLoadingIzin: izinQuery.isLoading,
    refetchIzin: izinQuery.refetch,

    weeklyDigest: weeklyDigestQuery.data,
    isLoadingWeeklyDigest: weeklyDigestQuery.isLoading,
    isErrorWeeklyDigest: weeklyDigestQuery.isError,
    refetchWeeklyDigest: weeklyDigestQuery.refetch,

    ajukanIzin: ajukanIzinMutation.mutateAsync,
    isSubmittingIzin: ajukanIzinMutation.isPending,

    markPengumumanRead: markPengumumanReadMutation.mutate,
    isMarkingPengumumanRead: markPengumumanReadMutation.isPending,

    learningPlan: learningPlanQuery.data,
    isLoadingLearningPlan: learningPlanQuery.isLoading,
    refetchLearningPlan: learningPlanQuery.refetch,

    tagihan: tagihanQuery.data,
    isLoadingTagihan: tagihanQuery.isLoading,
    refetchTagihan: tagihanQuery.refetch,

    bukuPenghubung: bukuPenghubungQuery.data,
    isLoadingBukuPenghubung: bukuPenghubungQuery.isLoading,
    setSelectedChildId,
    submitMutabaahCheckin: mutabaahCheckinMutation.mutateAsync,
    isSubmittingMutabaah: mutabaahCheckinMutation.isPending,
  };
}

export { usePortalContext } from "../store/portal-context";
