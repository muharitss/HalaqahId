import type { JenisKontenSetoran } from "../types";

export interface MateriLike {
  juz?: number | null;
  surat?: string | null;
  ayat?: string | null;
  nama_kitab?: string | null;
  nomor_hadits?: string | null;
  judul_materi?: string | null;
  kategori?: {
    jenis_konten?: JenisKontenSetoran | string | null;
    nama_kategori?: string | null;
  } | null;
}

export function getJenisKontenBadgeLabel(
  jenisKonten?: JenisKontenSetoran | string | null
): string {
  switch (jenisKonten) {
    case "HADITS":
      return "Hadits";
    case "DOA_DZIKIR":
      return "Doa/Dzikir";
    case "MATAN":
      return "Matan";
    case "CUSTOM":
      return "Kustom";
    case "QURAN":
    default:
      return "Al-Quran";
  }
}

export function formatSetoranMateri(item: MateriLike | null | undefined): string {
  if (!item) return "—";
  const jenis = item.kategori?.jenis_konten || "QURAN";

  if (jenis === "HADITS") {
    const parts = [
      item.nama_kitab?.trim(),
      item.nomor_hadits ? `No. ${item.nomor_hadits.trim()}` : null,
      item.judul_materi?.trim(),
    ].filter(Boolean);
    return parts.length > 0 ? parts.join(" · ") : "Setoran Hadits";
  }

  if (jenis === "DOA_DZIKIR" || jenis === "MATAN" || jenis === "CUSTOM") {
    const parts = [item.nama_kitab?.trim(), item.judul_materi?.trim()].filter(Boolean);
    if (parts.length > 0) return parts.join(" — ");
    return item.kategori?.nama_kategori || getJenisKontenBadgeLabel(jenis);
  }

  // Fallback for Quran rows (or legacy records with non-Quran fields)
  if (item.surat) {
    return item.ayat ? `${item.surat} (${item.ayat})` : item.surat;
  }
  if (item.nama_kitab || item.judul_materi || item.nomor_hadits) {
    return [
      item.nama_kitab?.trim(),
      item.nomor_hadits ? `No. ${item.nomor_hadits.trim()}` : null,
      item.judul_materi?.trim(),
    ]
      .filter(Boolean)
      .join(" · ");
  }
  return "—";
}
