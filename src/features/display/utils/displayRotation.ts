import type {
  DisplayHalaqah,
  DisplaySantri,
  DisplaySetoran,
  PublicDisplayHighlights,
} from "../types";

export const TV_SANTRI_PER_SLIDE = 12;

export type DisplaySlide =
  | {
      id: string;
      type: "highlights";
      title: string;
      highlights: PublicDisplayHighlights;
    }
  | {
      id: string;
      type: "halaqah";
      title: string;
      muhafiz?: string;
      page: number;
      totalPages: number;
      totalSantri: number;
      santri: DisplaySantri[];
    }
  | {
      id: string;
      type: "setoran";
      title: string;
      setoran: DisplaySetoran[];
    };

export type DisplayConnectionState =
  | "connected"
  | "syncing"
  | "degraded_stale"
  | "offline_stale"
  | "error";

export function buildDisplaySlides(input: {
  highlights?: PublicDisplayHighlights | null;
  halaqahList?: DisplayHalaqah[];
  santriList?: DisplaySantri[];
  setoranList?: DisplaySetoran[];
  maxSantriPerSlide?: number;
}): DisplaySlide[] {
  const {
    highlights,
    halaqahList = [],
    santriList = [],
    setoranList = [],
    maxSantriPerSlide = TV_SANTRI_PER_SLIDE,
  } = input;

  const slides: DisplaySlide[] = [];

  if (
    highlights &&
    (highlights.santri_paling_konsisten.length > 0 ||
      highlights.capaian_juz_baru.length > 0 ||
      highlights.ringkasan_bulan_ini.total_setoran_bulan_ini > 0)
  ) {
    slides.push({
      id: "highlights",
      type: "highlights",
      title: "Sorotan Capaian Bulan Ini",
      highlights,
    });
  }

  const santriByHalaqah = new Map<string, DisplaySantri[]>();
  for (const s of santriList) {
    const key = s.nama_halaqah || "Tanpa Halaqah";
    const group = santriByHalaqah.get(key) || [];
    group.push(s);
    santriByHalaqah.set(key, group);
  }

  const muhafizByHalaqah = new Map<string, string>();
  for (const h of halaqahList) {
    if (h.nama_halaqah) {
      muhafizByHalaqah.set(h.nama_halaqah, h.nama_muhafiz);
    }
  }

  const orderedHalaqahNames = Array.from(
    new Set([
      ...halaqahList.map((h) => h.nama_halaqah).filter(Boolean),
      ...santriByHalaqah.keys(),
    ])
  );

  for (const name of orderedHalaqahNames) {
    const members = santriByHalaqah.get(name) || [];
    if (members.length === 0) continue;

    const totalPages = Math.ceil(members.length / maxSantriPerSlide);
    for (let i = 0; i < totalPages; i++) {
      const chunk = members.slice(i * maxSantriPerSlide, (i + 1) * maxSantriPerSlide);
      slides.push({
        id: `halaqah-${name}-${i + 1}`,
        type: "halaqah",
        title: name,
        muhafiz: muhafizByHalaqah.get(name),
        page: i + 1,
        totalPages,
        totalSantri: members.length,
        santri: chunk,
      });
    }
  }

  if (setoranList.length > 0) {
    slides.push({
      id: "setoran-terbaru",
      type: "setoran",
      title: "Setoran Hafalan Terbaru",
      setoran: setoranList.slice(0, 8),
    });
  }

  return slides;
}

export function getNextSlideIndex(current: number, total: number, delta: number): number {
  if (total <= 0) return 0;
  return (((current + delta) % total) + total) % total;
}

export function getDisplayConnectionState(input: {
  isOnline: boolean;
  isFetching: boolean;
  isError: boolean;
  hasData: boolean;
}): DisplayConnectionState {
  const { isOnline, isFetching, isError, hasData } = input;
  if (!isOnline) {
    return hasData ? "offline_stale" : "error";
  }
  if (isError) {
    return hasData ? "degraded_stale" : "error";
  }
  if (isFetching) {
    return "syncing";
  }
  return "connected";
}

export function formatRelativeSyncTime(timestamp: number): string {
  if (!timestamp || Number.isNaN(timestamp)) return "—";
  const d = new Date(timestamp);
  if (Number.isNaN(d.getTime())) return "—";
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

export function getInitials(name: string): string {
  const parts = (name || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "H";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0].charAt(0)}${parts[1].charAt(0)}`.toUpperCase();
}

export function getRelativeBarPercent(value: number, max: number): number {
  if (!Number.isFinite(value) || !Number.isFinite(max) || max <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((value / max) * 100)));
}
