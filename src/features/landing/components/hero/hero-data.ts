export interface HeroHeadlineParts {
  leading: string;
  accent: string;
}

export type HeroSidebarIconKey =
  | "overview"
  | "halaqah"
  | "students"
  | "memorization"
  | "attendance"
  | "schedule";

export interface HeroSidebarItem {
  id: string;
  label: string;
  icon: HeroSidebarIconKey;
  active?: boolean;
}

export interface HeroKpiMetric {
  id: string;
  label: string;
  value: string;
  detail: string;
  accent?: boolean;
}

export interface HeroWeeklyBar {
  day: string;
  pages: number;
  isHighlight?: boolean;
}

export interface HeroAttendanceSegment {
  label: string;
  percentage: number;
  tone: "primary" | "soft" | "muted";
}

export interface HeroStudentProgress {
  id: string;
  initials: string;
  name: string;
  halaqah: string;
  surah: string;
  progress: number;
}

/**
 * Splits a hero headline into a primary neutral phrase and an accented green phrase.
 */
export function splitHeroHeadline(title: string): HeroHeadlineParts {
  const trimmed = title.trim();
  if (!trimmed) {
    return { leading: "", accent: "" };
  }

  const commaIndex = trimmed.indexOf(",");
  if (commaIndex !== -1 && commaIndex < trimmed.length - 1) {
    return {
      leading: trimmed.slice(0, commaIndex + 1).trim(),
      accent: trimmed.slice(commaIndex + 1).trim(),
    };
  }

  const words = trimmed.split(/\s+/);
  if (words.length >= 3) {
    return {
      leading: words.slice(0, -2).join(" "),
      accent: words.slice(-2).join(" "),
    };
  }

  return { leading: trimmed, accent: "" };
}

export const HERO_TRUST_INDICATORS: readonly string[] = [
  "Terstruktur per Halaqah",
  "Pemantauan Real-time",
  "Laporan Progres Terpadu",
];

export const HERO_SIDEBAR_ITEMS: readonly HeroSidebarItem[] = [
  { id: "overview", label: "Ringkasan", icon: "overview", active: true },
  { id: "halaqah", label: "Halaqah", icon: "halaqah" },
  { id: "students", label: "Santri", icon: "students" },
  { id: "memorization", label: "Setoran", icon: "memorization" },
  { id: "attendance", label: "Kehadiran", icon: "attendance" },
  { id: "schedule", label: "Jadwal", icon: "schedule" },
];

export const HERO_KPI_METRICS: readonly HeroKpiMetric[] = [
  {
    id: "total-students",
    label: "Total Santri",
    value: "128",
    detail: "+6 bulan ini",
    accent: true,
  },
  {
    id: "active-halaqah",
    label: "Halaqah Aktif",
    value: "8",
    detail: "4 pengajar",
  },
  {
    id: "attendance-rate",
    label: "Kehadiran",
    value: "96%",
    detail: "123/128 hadir",
    accent: true,
  },
];

export const HERO_WEEKLY_MEMORIZATION: readonly HeroWeeklyBar[] = [
  { day: "Sen", pages: 4 },
  { day: "Sel", pages: 6 },
  { day: "Rab", pages: 5 },
  { day: "Kam", pages: 8, isHighlight: true },
  { day: "Jum", pages: 7 },
  { day: "Sab", pages: 9, isHighlight: true },
  { day: "Ahd", pages: 3 },
];

export const HERO_ATTENDANCE_SUMMARY: readonly HeroAttendanceSegment[] = [
  { label: "Hadir", percentage: 96, tone: "primary" },
  { label: "Izin", percentage: 3, tone: "soft" },
  { label: "Alfa", percentage: 1, tone: "muted" },
];

export const HERO_MEMORIZATION_PROGRESS: readonly HeroStudentProgress[] = [
  {
    id: "ahmad",
    initials: "AF",
    name: "Ahmad Fauzan",
    halaqah: "Halaqah Al-Fatih",
    surah: "Juz 30 · An-Naba'",
    progress: 84,
  },
  {
    id: "aisyah",
    initials: "AR",
    name: "Aisyah Rahma",
    halaqah: "Halaqah Khadijah",
    surah: "Juz 29 · Al-Mulk",
    progress: 68,
  },
  {
    id: "zaid",
    initials: "ZP",
    name: "Zaid Pratama",
    halaqah: "Halaqah Al-Ikhlas",
    surah: "Juz 1 · Al-Baqarah",
    progress: 92,
  },
];
