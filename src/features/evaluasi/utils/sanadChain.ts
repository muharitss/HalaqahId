import type { SanadItem } from "../api/evaluasiService";

export type SanadNodeRole = "SUMBER" | "PERIWAYAT" | "GURU" | "SANTRI";

export interface SanadNode {
  generasi: number;
  nama: string;
  role: SanadNodeRole;
}

export function parseSanadChain(raw: string, guruName?: string | null): SanadNode[] {
  const parts = (raw || "")
    .split(/\n|->|→|»/g)
    .map((s) => s.trim())
    .filter(Boolean);

  if (parts.length === 0) return [];
  const normalizedGuru = guruName?.trim().toLowerCase() || "";

  return parts.map((nama, idx) => {
    let role: SanadNodeRole = "PERIWAYAT";
    if (idx === 0) {
      role = "SUMBER";
    } else if (idx === parts.length - 1 && parts.length > 1) {
      role = "SANTRI";
    } else if (
      normalizedGuru &&
      nama.toLowerCase().includes(normalizedGuru)
    ) {
      role = "GURU";
    } else if (parts.length >= 3 && idx === parts.length - 2) {
      role = "GURU";
    }
    return {
      generasi: idx + 1,
      nama,
      role,
    };
  });
}

export function filterSanadItems(
  items: SanadItem[],
  filters: { search?: string; qiraat?: string }
): SanadItem[] {
  const q = (filters.search || "").trim().toLowerCase();
  const qiraat = (filters.qiraat || "ALL").trim();

  return items.filter((item) => {
    if (qiraat !== "ALL" && (item.qiraat || "") !== qiraat) {
      return false;
    }
    if (!q) return true;
    const haystack = [
      item.nama_sanad,
      item.qiraat || "",
      item.jalur_riwayat || "",
      item.rantai_sanad,
      item.keterangan || "",
      item.guru?.name || "",
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });
}
