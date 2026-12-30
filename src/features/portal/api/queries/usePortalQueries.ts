import { useQuery } from "@tanstack/react-query";
import { portalService, PORTAL_TOKEN_KEY } from "../services/portalService";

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
  learningPlan: () => [...portalQueryKeys.all, "learning-plan"] as const,
  mutasyabihat: (q?: string) => [...portalQueryKeys.all, "mutasyabihat", q || ""] as const,
  mushafPage: (page: number, mushaf: string) =>
    [...portalQueryKeys.all, "mushaf-page", mushaf, page] as const,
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
