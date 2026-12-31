import type {
  PortalAbsensiSyncStatus,
  PortalPengumumanRecord,
} from "../types";

export function formatDigestTrendText(
  trend: "NAIK" | "STABIL" | "TURUN",
  delta: number
): string {
  if (trend === "NAIK") return `+${Math.abs(delta)} dibanding pekan lalu`;
  if (trend === "TURUN") return `-${Math.abs(delta)} dibanding pekan lalu`;
  return "Sama dengan pekan lalu";
}

export function computeIzinDurationDays(
  tanggalMulai: string,
  tanggalSelesai: string
): number {
  const start = new Date(`${tanggalMulai.slice(0, 10)}T00:00:00Z`);
  const end = new Date(`${tanggalSelesai.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
    return 1;
  }
  return Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
}

export function countUnreadPortalPengumuman(
  items: PortalPengumumanRecord[] | undefined | null
): number {
  if (!Array.isArray(items)) return 0;
  return items.filter((item) => item.is_read !== true).length;
}

export function formatPortalAbsensiSyncLabel(
  status: PortalAbsensiSyncStatus | string | undefined
): string {
  switch (status) {
    case "TERCATAT_SAKIT":
      return "Tercatat di absensi: SAKIT";
    case "TERCATAT_IZIN":
      return "Tercatat di absensi: IZIN";
    case "MENUNGGU_PERSETUJUAN":
      return "Menunggu verifikasi ustadz";
    case "TIDAK_TERCATAT":
    default:
      return "Tidak tercatat di absensi";
  }
}
