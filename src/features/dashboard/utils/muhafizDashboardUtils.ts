import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import { sanitizeDashboardData } from "@/features/setoran/utils/dataTransformer";
import type { AbsensiStat, ViewType } from "../types";

const WIB_TIMEZONE = "Asia/Jakarta";

const wibDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: WIB_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function isValidYmd(str: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
  const [y, m, d] = str.split("-").map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d));
  return (
    utc.getUTCFullYear() === y &&
    utc.getUTCMonth() === m - 1 &&
    utc.getUTCDate() === d
  );
}

function addDaysYmd(ymd: string, deltaDays: number): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const yy = utc.getUTCFullYear();
  const mm = String(utc.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(utc.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

export function getWeekdayIndexFromYmd(ymd: string): number {
  const [y, m, d] = ymd.split("-").map(Number);
  const utcDay = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return utcDay === 0 ? 6 : utcDay - 1;
}

export function toWibDateKey(
  input: string | Date | null | undefined
): string | null {
  if (!input) return null;
  if (typeof input === "string") {
    const trimmed = input.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      return isValidYmd(trimmed) ? trimmed : null;
    }
    const parsed = new Date(trimmed);
    if (isNaN(parsed.getTime())) return null;
    return wibDateFormatter.format(parsed);
  }
  if (isNaN(input.getTime())) return null;
  return wibDateFormatter.format(input);
}

export interface MonthYearParam {
  month: string;
  year: string;
}

export interface DashboardDateWindows {
  todayKey: string;
  weekStartKey: string;
  weekEndKey: string;
  monthStartKey: string;
  monthEndKey: string;
  currentDayOfMonth: number;
  setoranQueryStart: string;
  setoranQueryEnd: string;
  absensiMonths: MonthYearParam[];
}

export function getDashboardDateWindows(
  referenceDate: Date = new Date()
): DashboardDateWindows {
  const todayKey = toWibDateKey(referenceDate) ?? wibDateFormatter.format(new Date());
  const [y, m, d] = todayKey.split("-").map(Number);

  const weekdayIdx = getWeekdayIndexFromYmd(todayKey); // Mon=0 .. Sun=6
  const weekStartKey = addDaysYmd(todayKey, -weekdayIdx);
  const weekEndKey = addDaysYmd(weekStartKey, 6);

  const paddedMonth = String(m).padStart(2, "0");
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const monthStartKey = `${y}-${paddedMonth}-01`;
  const monthEndKey = `${y}-${paddedMonth}-${String(lastDay).padStart(2, "0")}`;

  const setoranQueryStart =
    weekStartKey < monthStartKey ? weekStartKey : monthStartKey;
  const setoranQueryEnd = monthEndKey;

  const absensiMonths: MonthYearParam[] = [];
  if (weekStartKey.slice(0, 7) !== monthStartKey.slice(0, 7)) {
    const [py, pm] = weekStartKey.split("-");
    absensiMonths.push({ month: pm, year: py });
  }
  absensiMonths.push({ month: paddedMonth, year: String(y) });

  return {
    todayKey,
    weekStartKey,
    weekEndKey,
    monthStartKey,
    monthEndKey,
    currentDayOfMonth: d,
    setoranQueryStart,
    setoranQueryEnd,
    absensiMonths,
  };
}

export function formatDashboardDateId(
  input: string | Date | null | undefined
): string {
  const key = toWibDateKey(input);
  if (!key) return "-";
  const [y, m, d] = key.split("-").map(Number);
  return format(new Date(y, m - 1, d), "dd MMM yyyy", { locale: idLocale });
}

interface HalaqahUserLike {
  id_halaqah?: number | null;
  halaqah?: { id_halaqah: number; name_halaqah?: string } | null;
  halaqahs?: Array<{ id_halaqah: number; name_halaqah?: string }>;
}

interface ProgresHalaqahLike {
  id_halaqah?: number | null;
  nama_halaqah?: string | null;
}

export function resolveMuhafizHalaqahIds(
  user?: HalaqahUserLike | null,
  progresData: ProgresHalaqahLike[] = []
): number[] {
  const ids = new Set<number>();

  if (Array.isArray(user?.halaqahs)) {
    for (const h of user.halaqahs) {
      if (typeof h?.id_halaqah === "number" && h.id_halaqah > 0) {
        ids.add(h.id_halaqah);
      }
    }
  }
  if (typeof user?.id_halaqah === "number" && user.id_halaqah > 0) {
    ids.add(user.id_halaqah);
  }
  if (typeof user?.halaqah?.id_halaqah === "number" && user.halaqah.id_halaqah > 0) {
    ids.add(user.halaqah.id_halaqah);
  }

  if (ids.size === 0) {
    for (const p of progresData) {
      if (typeof p?.id_halaqah === "number" && p.id_halaqah > 0) {
        ids.add(p.id_halaqah);
      }
    }
  }

  return Array.from(ids);
}

export function resolveMuhafizHalaqahLabel(
  user?: HalaqahUserLike | null,
  progresData: ProgresHalaqahLike[] = []
): string {
  const names = new Set<string>();

  if (Array.isArray(user?.halaqahs)) {
    for (const h of user.halaqahs) {
      const name = h?.name_halaqah?.trim();
      if (name) names.add(name);
    }
  }
  const singleName = user?.halaqah?.name_halaqah?.trim();
  if (singleName) names.add(singleName);

  if (names.size === 0) {
    for (const p of progresData) {
      const name = p?.nama_halaqah?.trim();
      if (name) names.add(name);
    }
  }

  return names.size > 0 ? Array.from(names).join(", ") : "Halaqah Aktif";
}

interface TodayAbsensiItem {
  id_santri?: number | null;
  status?: string;
}

export function computeTodayAttendanceStats(
  todayAbsensi: TodayAbsensiItem[],
  activeSantriCount: number
): { present: number; total: number; percentage: number } {
  const presentSantriIds = new Set<string | number>();
  const recordedSantriIds = new Set<string | number>();

  todayAbsensi.forEach((record, idx) => {
    const key =
      record.id_santri != null ? record.id_santri : `row-${idx}`;
    recordedSantriIds.add(key);
    if (record.status === "HADIR" || record.status === "TERLAMBAT") {
      presentSantriIds.add(key);
    }
  });

  const present = presentSantriIds.size;
  const total =
    activeSantriCount > 0 ? activeSantriCount : recordedSantriIds.size;

  return {
    present,
    total,
    percentage: total > 0 ? Math.min(100, Math.round((present / total) * 100)) : 0,
  };
}

interface MonthlyAbsensiDay {
  tanggal: string;
  data?: Array<{
    id_absensi?: number;
    status: string;
  }>;
}

export function computeAbsensiStats(
  monthlyAbsensi: MonthlyAbsensiDay[],
  view: ViewType,
  referenceDate: Date = new Date()
): { stats: AbsensiStat[]; total: number } {
  const counts = { HADIR: 0, IZIN: 0, SAKIT: 0, TERLAMBAT: 0, ALFA: 0 };
  const { todayKey, weekStartKey, monthStartKey, monthEndKey } =
    getDashboardDateWindows(referenceDate);
  const seenKeys = new Set<string>();

  monthlyAbsensi.forEach((day) => {
    const dayKey = toWibDateKey(day.tanggal);
    if (!dayKey) return;

    const inRange =
      view === "pekan"
        ? dayKey >= weekStartKey && dayKey <= todayKey
        : dayKey >= monthStartKey && dayKey <= monthEndKey;

    if (!inRange || !Array.isArray(day.data)) return;

    day.data.forEach((record) => {
      if (record.id_absensi != null) {
        const dedupKey = `${dayKey}:${record.id_absensi}`;
        if (seenKeys.has(dedupKey)) return;
        seenKeys.add(dedupKey);
      }

      const status = record.status as keyof typeof counts;
      if (status in counts) {
        counts[status]++;
      }
    });
  });

  const stats: AbsensiStat[] = [
    { status: "HADIR", count: counts.HADIR, fill: "#22c55e" },
    { status: "IZIN", count: counts.IZIN, fill: "#3b82f6" },
    { status: "SAKIT", count: counts.SAKIT, fill: "#eab308" },
    { status: "TERLAMBAT", count: counts.TERLAMBAT, fill: "#f97316" },
    { status: "ALFA", count: counts.ALFA, fill: "#ef4444" },
  ];

  const total = Object.values(counts).reduce((sum, val) => sum + val, 0);
  return { stats, total };
}

export function computeWeeklySetoranCount<
  T extends {
    id_setoran?: number;
    id_santri?: number;
    tanggal_setoran?: string;
    santri?: {
      id_santri?: number;
      nama_santri: string;
      deleted_at?: string | null;
      halaqah?: { name_halaqah: string } | null;
    } | null;
  },
>(setoranData: T[], referenceDate: Date = new Date()): number {
  const { weekStartKey, weekEndKey } = getDashboardDateWindows(referenceDate);
  const cleanSetoran = sanitizeDashboardData(setoranData);

  return cleanSetoran.filter((s) => {
    const key = toWibDateKey(s.tanggal_setoran);
    return key !== null && key >= weekStartKey && key <= weekEndKey;
  }).length;
}

interface SetoranSummaryInput {
  juz?: number | null;
  surat?: string | number | null;
  ayat?: string | number | null;
  nama_kitab?: string | null;
  nomor_hadits?: string | null;
  judul_materi?: string | null;
}

export function formatSetoranSummary(setoran: SetoranSummaryInput): string {
  const hasQuran =
    (setoran.juz !== undefined && setoran.juz !== null && setoran.juz > 0) ||
    (setoran.surat !== undefined && setoran.surat !== null && String(setoran.surat).trim() !== "") ||
    (setoran.ayat !== undefined && setoran.ayat !== null && String(setoran.ayat).trim() !== "");

  if (hasQuran) {
    const parts: string[] = [];
    if (setoran.juz !== undefined && setoran.juz !== null && setoran.juz > 0) {
      parts.push(`Juz ${setoran.juz}`);
    }
    const suratStr = setoran.surat != null ? String(setoran.surat).trim() : "";
    const ayatStr = setoran.ayat != null ? String(setoran.ayat).trim() : "";
    if (suratStr && ayatStr) {
      parts.push(`${suratStr} : ${ayatStr}`);
    } else if (suratStr) {
      parts.push(suratStr);
    } else if (ayatStr) {
      parts.push(`Ayat ${ayatStr}`);
    }
    if (parts.length > 0) {
      return parts.join(" • ");
    }
  }

  const kitabStr = setoran.nama_kitab?.trim();
  const haditsStr = setoran.nomor_hadits?.trim();
  if (kitabStr || haditsStr) {
    return [kitabStr, haditsStr ? `Hadits #${haditsStr}` : ""]
      .filter(Boolean)
      .join(" • ");
  }

  const judulStr = setoran.judul_materi?.trim();
  if (judulStr) return judulStr;

  return "Setoran Hafalan";
}
