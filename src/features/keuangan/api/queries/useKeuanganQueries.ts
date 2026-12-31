import { useQuery } from "@tanstack/react-query";
import { keuanganService } from "../services/keuanganService";
import type { TagihanFilterParams } from "../../types";

export const KEUANGAN_KEYS = {
  all: ["keuangan"] as const,
  summary: (periode?: string) => ["keuangan", "summary", periode || "current"] as const,
  konfigurasi: () => ["keuangan", "konfigurasi"] as const,
  jenisTagihan: () => ["keuangan", "jenis-tagihan"] as const,
  beasiswa: () => ["keuangan", "beasiswa"] as const,
  siblings: () => ["keuangan", "beasiswa", "siblings"] as const,
  tagihan: (params?: TagihanFilterParams) => ["keuangan", "tagihan", params || {}] as const,
  tagihanDetail: (id: number) => ["keuangan", "tagihan", id] as const,
  antrean: () => ["keuangan", "verifikasi"] as const,
  kuitansi: (idPembayaran: number) => ["keuangan", "kuitansi", idPembayaran] as const,
  generatePreview: (periode: string) => ["keuangan", "generate-preview", periode] as const,
};

export function useKeuanganSummary(periode?: string) {
  return useQuery({
    queryKey: KEUANGAN_KEYS.summary(periode),
    queryFn: () => keuanganService.getSummary(periode),
  });
}

export function useKonfigurasiKeuangan() {
  return useQuery({
    queryKey: KEUANGAN_KEYS.konfigurasi(),
    queryFn: () => keuanganService.getKonfigurasi(),
  });
}

export function useJenisTagihan() {
  return useQuery({
    queryKey: KEUANGAN_KEYS.jenisTagihan(),
    queryFn: () => keuanganService.listJenisTagihan(),
  });
}

export function useSkemaKeringanan() {
  return useQuery({
    queryKey: KEUANGAN_KEYS.beasiswa(),
    queryFn: () => keuanganService.listBeasiswa(),
  });
}

export function useSiblingCandidates(enabled = false) {
  return useQuery({
    queryKey: KEUANGAN_KEYS.siblings(),
    queryFn: () => keuanganService.detectSiblings(),
    enabled,
  });
}

export function useTagihanList(params?: TagihanFilterParams) {
  return useQuery({
    queryKey: KEUANGAN_KEYS.tagihan(params),
    queryFn: () => keuanganService.listTagihan(params),
  });
}

export function useAntreanVerifikasi() {
  return useQuery({
    queryKey: KEUANGAN_KEYS.antrean(),
    queryFn: () => keuanganService.listAntreanVerifikasi(),
  });
}

export function useKuitansiDigital(idPembayaran: number | null) {
  return useQuery({
    queryKey: KEUANGAN_KEYS.kuitansi(idPembayaran || 0),
    queryFn: () => keuanganService.getKuitansi(idPembayaran!),
    enabled: Boolean(idPembayaran && idPembayaran > 0),
  });
}

export function useGenerateBulananPreview(periode: string, enabled = true) {
  return useQuery({
    queryKey: KEUANGAN_KEYS.generatePreview(periode),
    queryFn: () => keuanganService.previewGenerateBulanan(periode),
    enabled: Boolean(enabled && /^\d{4}-(0[1-9]|1[0-2])$/.test(periode)),
  });
}
