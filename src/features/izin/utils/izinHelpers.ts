import {
  JenisIzin,
  StatusIzin,
  type IzinAbsensiSyncSummary,
  type IzinCounts,
  type IzinStatusTab,
} from "../types";

export const QUICK_APPROVE_NOTES = [
  "Diizinkan, semoga lekas sembuh.",
  "Diizinkan sesuai tanggal yang diajukan.",
  "Mohon tetap muraja'ah ringan di rumah.",
] as const;

export const QUICK_REJECT_NOTES = [
  "Bertepatan dengan jadwal ujian/tasmi'.",
  "Keterangan belum lengkap, mohon konfirmasi ustadz.",
  "Rentang izin perlu disesuaikan.",
] as const;

type RawIzinCounts = {
  all?: number;
  pending?: number;
  disetujui?: number;
  ditolak?: number;
  PENDING?: number;
  DISETUJUI?: number;
  DITOLAK?: number;
};

export function normalizeIzinCounts(
  raw: RawIzinCounts | undefined | null,
  fallbackTotal: number = 0
): IzinCounts {
  if (!raw) {
    return {
      all: fallbackTotal,
      pending: 0,
      disetujui: 0,
      ditolak: 0,
    };
  }

  return {
    all: raw.all ?? fallbackTotal,
    pending: raw.pending ?? raw.PENDING ?? 0,
    disetujui: raw.disetujui ?? raw.DISETUJUI ?? 0,
    ditolak: raw.ditolak ?? raw.DITOLAK ?? 0,
  };
}

export function formatAbsensiSyncToast(
  sync: IzinAbsensiSyncSummary | undefined,
  jenis?: JenisIzin
): string {
  const statusLabel =
    sync?.status_absensi || (jenis === JenisIzin.SAKIT ? "SAKIT" : "IZIN");

  if (!sync) {
    return `Izin disetujui. Absensi otomatis disinkronkan sebagai ${statusLabel}.`;
  }

  if (sync.total_sessions === 0) {
    return "Izin disetujui (tidak ada jadwal sesi pada rentang tanggal ini).";
  }

  const synced = sync.created_count + sync.updated_count;
  const parts: string[] = [];
  if (synced > 0) {
    parts.push(`${synced} sesi dicatat ${statusLabel}`);
  }
  if (sync.skipped_hadir_count > 0) {
    parts.push(`${sync.skipped_hadir_count} sesi sudah Hadir tetap dipertahankan`);
  }

  return parts.length > 0
    ? `Izin disetujui — ${parts.join(", ")}.`
    : `Izin disetujui dan absensi tersinkronisasi (${sync.total_sessions} sesi).`;
}

export function getIzinAbsensiSyncLabel(
  status: StatusIzin,
  jenis: JenisIzin
): string | null {
  if (status !== StatusIzin.DISETUJUI) return null;
  return jenis === JenisIzin.SAKIT ? "Absensi: SAKIT" : "Absensi: IZIN";
}

export function parseIzinStatusParam(
  raw: string | null | undefined,
  canApprove: boolean
): IzinStatusTab {
  const normalized = (raw || "").trim().toUpperCase();
  if (normalized === "ALL") return "ALL";
  if (normalized === StatusIzin.PENDING) return StatusIzin.PENDING;
  if (normalized === StatusIzin.DISETUJUI) return StatusIzin.DISETUJUI;
  if (normalized === StatusIzin.DITOLAK) return StatusIzin.DITOLAK;
  return canApprove ? StatusIzin.PENDING : "ALL";
}
