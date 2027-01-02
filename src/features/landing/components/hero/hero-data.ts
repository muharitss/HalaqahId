export interface HeroHeadlineParts {
  leading: string;
  accent: string;
}

export interface HeroSidebarItem {
  id: string;
  label: string;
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
  id: string;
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
  name: string;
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
  "Uji coba gratis 14 hari",
  "Tanpa instalasi aplikasi",
  "Bantuan migrasi data",
];

export const HERO_SIDEBAR_ITEMS: readonly HeroSidebarItem[] = [
  { id: "overview", label: "Ringkasan", active: true },
  { id: "halaqah", label: "Halaqah" },
  { id: "students", label: "Santri" },
  { id: "memorization", label: "Setoran" },
  { id: "attendance", label: "Kehadiran" },
  { id: "exam", label: "Ujian" },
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
    detail: "4 muhafiz",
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
  { id: "sen", day: "S", pages: 4 },
  { id: "sel", day: "S", pages: 6 },
  { id: "rab", day: "R", pages: 5 },
  { id: "kam", day: "K", pages: 8, isHighlight: true },
  { id: "jum", day: "J", pages: 7 },
  { id: "sab", day: "S", pages: 9, isHighlight: true },
  { id: "ahd", day: "A", pages: 3 },
];

export const HERO_ATTENDANCE_SUMMARY: readonly HeroAttendanceSegment[] = [
  { label: "Hadir", percentage: 96, tone: "primary" },
  { label: "Izin", percentage: 3, tone: "soft" },
  { label: "Alfa", percentage: 1, tone: "muted" },
];

export const HERO_MEMORIZATION_PROGRESS: readonly HeroStudentProgress[] = [
  {
    id: "ahmad",
    name: "Ahmad Fauzan",
    surah: "Juz 30 · An-Naba",
    progress: 84,
  },
  {
    id: "aisyah",
    name: "Aisyah Rahma",
    surah: "Juz 29 · Al-Mulk",
    progress: 68,
  },
  {
    id: "zaid",
    name: "Zaid Pratama",
    surah: "Juz 1 · Al-Baqarah",
    progress: 92,
  },
];
