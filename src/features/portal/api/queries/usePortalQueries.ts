import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { portalService, PORTAL_TOKEN_KEY } from "../services/portalService";
import type { PortalCreateIzinPayload } from "../../types";
import type { KelancaranSimakan } from "@/features/buku-penghubung/types";

export const portalQueryKeys = {
  all: ["portal"] as const,
  santri: () => [...portalQueryKeys.all, "santri"] as const,
  progress: () => [...portalQueryKeys.all, "progress"] as const,
  setoran: (page: number, limit: number) =>
    [...portalQueryKeys.all, "setoran", { page, limit }] as const,
  absensi: (page: number, limit: number) =>
    [...portalQueryKeys.all, "absensi", { page, limit }] as const,
  ujian: () => [...portalQueryKeys.all, "ujian"] as const,
  rapor: () => [...portalQueryKeys.all, "rapor"] as const,
  ijazah: () => [...portalQueryKeys.all, "ijazah"] as const,
  pengumuman: () => [...portalQueryKeys.all, "pengumuman"] as const,
  izin: () => [...portalQueryKeys.all, "izin"] as const,
  weeklyDigest: () => [...portalQueryKeys.all, "weekly-digest"] as const,
  learningPlan: () => [...portalQueryKeys.all, "learning-plan"] as const,
  mutasyabihat: (q?: string) => [...portalQueryKeys.all, "mutasyabihat", q || ""] as const,
  mushafPage: (page: number, mushaf: string) =>
    [...portalQueryKeys.all, "mushaf-page", mushaf, page] as const,
  tagihan: () => [...portalQueryKeys.all, "tagihan"] as const,
  bukuPenghubung: (idSantri?: number) =>
    [...portalQueryKeys.all, "buku-penghubung", idSantri ?? "default"] as const,
};

const hasPortalToken = (): boolean => {
  return typeof window !== "undefined" && !!localStorage.getItem(PORTAL_TOKEN_KEY);
};

export const usePortalSantri = (enabled: boolean = true) => {
  return useQuery({
    queryKey: portalQueryKeys.santri(),
    queryFn: () => portalService.getSantri(),
    enabled: enabled && hasPortalToken(),
    staleTime: 5 * 60 * 1000,
  });
};

export const usePortalProgress = (enabled: boolean = true) => {
  return useQuery({
    queryKey: portalQueryKeys.progress(),
    queryFn: () => portalService.getProgress(),
    enabled: enabled && hasPortalToken(),
    staleTime: 2 * 60 * 1000,
  });
};

export const usePortalSetoran = (
  page: number = 1,
  limit: number = 20,
  enabled: boolean = true
) => {
  return useQuery({
    queryKey: portalQueryKeys.setoran(page, limit),
    queryFn: () => portalService.getSetoran(page, limit),
    enabled: enabled && hasPortalToken(),
    staleTime: 2 * 60 * 1000,
  });
};

export const usePortalAbsensi = (
  page: number = 1,
  limit: number = 30,
  enabled: boolean = true
) => {
  return useQuery({
    queryKey: portalQueryKeys.absensi(page, limit),
    queryFn: () => portalService.getAbsensi(page, limit),
    enabled: enabled && hasPortalToken(),
    staleTime: 2 * 60 * 1000,
  });
};

export const usePortalUjian = (enabled: boolean = true) => {
  return useQuery({
    queryKey: portalQueryKeys.ujian(),
    queryFn: () => portalService.getUjian(),
    enabled: enabled && hasPortalToken(),
    staleTime: 5 * 60 * 1000,
  });
};

export const usePortalRapor = (enabled: boolean = true) => {
  return useQuery({
    queryKey: portalQueryKeys.rapor(),
    queryFn: () => portalService.getRapor(),
    enabled: enabled && hasPortalToken(),
    staleTime: 5 * 60 * 1000,
  });
};

export const usePortalIjazah = (enabled: boolean = true) => {
  return useQuery({
    queryKey: portalQueryKeys.ijazah(),
    queryFn: () => portalService.getIjazah(),
    enabled: enabled && hasPortalToken(),
    staleTime: 5 * 60 * 1000,
  });
};

export const usePortalPengumuman = (enabled: boolean = true) => {
  return useQuery({
    queryKey: portalQueryKeys.pengumuman(),
    queryFn: () => portalService.getPengumuman(),
    enabled: enabled && hasPortalToken(),
    staleTime: 2 * 60 * 1000,
  });
};

export const usePortalIzin = (enabled: boolean = true) => {
  return useQuery({
    queryKey: portalQueryKeys.izin(),
    queryFn: () => portalService.getIzin(),
    enabled: enabled && hasPortalToken(),
    staleTime: 60 * 1000,
  });
};

export const usePortalWeeklyDigest = (enabled: boolean = true) => {
  return useQuery({
    queryKey: portalQueryKeys.weeklyDigest(),
    queryFn: () => portalService.getWeeklyDigest(),
    enabled: enabled && hasPortalToken(),
    staleTime: 2 * 60 * 1000,
  });
};

export const usePortalAjukanIzinMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: PortalCreateIzinPayload) =>
      portalService.ajukanIzin(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: portalQueryKeys.izin() });
      void queryClient.invalidateQueries({ queryKey: portalQueryKeys.weeklyDigest() });
      toast.success("Pengajuan izin terkirim dan menunggu persetujuan ustadz.");
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : "Gagal mengirim pengajuan izin");
    },
  });
};

export const usePortalMarkPengumumanReadMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (idPengumuman: number) =>
      portalService.markPengumumanRead(idPengumuman),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: portalQueryKeys.pengumuman() });
      void queryClient.invalidateQueries({ queryKey: portalQueryKeys.weeklyDigest() });
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : "Gagal menandai pengumuman dibaca");
    },
  });
};

export const usePortalLearningPlan = (enabled: boolean = true) => {
  return useQuery({
    queryKey: portalQueryKeys.learningPlan(),
    queryFn: () => portalService.getLearningPlan(),
    enabled: enabled && hasPortalToken(),
    staleTime: 2 * 60 * 1000,
  });
};

export const usePortalMutasyabihat = (q?: string, enabled: boolean = true) => {
  return useQuery({
    queryKey: portalQueryKeys.mutasyabihat(q),
    queryFn: () => portalService.getMutasyabihat(q),
    enabled: enabled && hasPortalToken(),
    staleTime: 5 * 60 * 1000,
  });
};

export const usePortalMushafPage = (
  page: number,
  mushaf: string = "madinah-15",
  enabled: boolean = true
) => {
  return useQuery({
    queryKey: portalQueryKeys.mushafPage(page, mushaf),
    queryFn: () => portalService.getMushafPage(page, mushaf),
    enabled: enabled && page >= 1 && page <= 604,
    staleTime: Infinity,
    gcTime: 60 * 60 * 1000,
    retry: 2,
  });
};

export const usePortalTagihan = (enabled: boolean = true) => {
  return useQuery({
    queryKey: portalQueryKeys.tagihan(),
    queryFn: () => portalService.getTagihan(),
    enabled: enabled && hasPortalToken(),
    staleTime: 60 * 1000,
  });
};

export const usePortalBukuPenghubung = (idSantri?: number, enabled: boolean = true) => {
  return useQuery({
    queryKey: portalQueryKeys.bukuPenghubung(idSantri),
    queryFn: () => portalService.getBukuPenghubung(idSantri),
    enabled: enabled && hasPortalToken(),
    staleTime: 30 * 1000,
  });
};

export const usePortalMutabaahCheckinMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      id_santri: number;
      kelancaran: KelancaranSimakan;
      catatan_wali?: string | null;
    }) => portalService.submitMutabaahCheckin(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: [...portalQueryKeys.all, "buku-penghubung"] });
      toast.success("Simakan di rumah berhasil dicatat");
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : "Gagal menyimpan simakan hari ini");
    },
  });
};
