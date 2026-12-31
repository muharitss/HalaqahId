import type { KelancaranSimakan, QuickTagOption } from "../types";

export const ATTENTION_TAG_LABELS = new Set([
  "Perlu Tajwid",
  "Perlu Pendampingan Tajwid",
  "Kurang Tidur",
  "Kurang Fokus",
  "Perlu Pendampingan Rumah",
]);

export function getTagTone(label: string, catalog?: QuickTagOption[]): "POSITIF" | "PERHATIAN" {
  const match = catalog?.find((t) => t.label.toLowerCase() === label.toLowerCase());
  if (match) return match.tone;
  if (ATTENTION_TAG_LABELS.has(label) || label.toLowerCase().includes("perlu") || label.toLowerCase().includes("kurang")) {
    return "PERHATIAN";
  }
  return "POSITIF";
}

export function toggleQuickTagSelection(
  current: string[],
  tag: string,
  maxTags = 3
): { next: string[]; limitReached: boolean } {
  if (current.includes(tag)) {
    return { next: current.filter((t) => t !== tag), limitReached: false };
  }
  if (current.length >= maxTags) {
    return { next: current, limitReached: true };
  }
  return { next: [...current, tag], limitReached: false };
}

export function formatShortWeekRange(startIso: string, endIso: string): string {
  const fmt = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short" });
  const s = new Date(`${startIso}T12:00:00Z`);
  const e = new Date(`${endIso}T12:00:00Z`);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return `${startIso} – ${endIso}`;
  return `${fmt.format(s)} – ${fmt.format(e)}`;
}

export const KELANCARAN_OPTIONS: Array<{
  value: KelancaranSimakan;
  label: string;
  desc: string;
}> = [
  { value: "LANCAR", label: "Lancar", desc: "Hafalan mengalir baik dan sedikit jeda" },
  { value: "CUKUP_LANCAR", label: "Cukup Lancar", desc: "Perlu 1–2 kali pancingan awal ayat" },
  { value: "PERLU_BIMBINGAN", label: "Perlu Bimbingan", desc: "Masih perlu pendampingan pengulangan" },
];
