import type { TerminologyConfigItem } from "../types";

export const MAX_TERMINOLOGY_LENGTH = 100;

export const ENTITY_CONFIGS: TerminologyConfigItem[] = [
  {
    code: "SANTRI",
    defaultLabel: "Santri",
    description: "Peserta didik atau murid penghafal Al-Qur'an.",
    placeholder: "Contoh: Siswa, Murid, Tholib",
    category: "Primer",
    quickOptions: ["Siswa", "Murid", "Tholib", "Santriwan/wati"],
  },
  {
    code: "HALAQAH",
    defaultLabel: "Halaqah",
    description: "Grup atau kelompok belajar tahfidz.",
    placeholder: "Contoh: Kelas, Kelompok, Kafilah",
    category: "Kelompok",
    quickOptions: ["Kelas", "Kelompok", "Kafilah", "Halaqah"],
  },
  {
    code: "MUHAFIZ",
    defaultLabel: "Muhafiz",
    description: "Guru atau pembimbing tahfidz.",
    placeholder: "Contoh: Ustadz, Guru, Asatidz",
    category: "Pendidik",
    quickOptions: ["Ustadz", "Guru", "Asatidz", "Musyrif"],
  },
  {
    code: "SEKOLAH",
    defaultLabel: "Sekolah",
    description: "Instansi, pondok, madrasah, atau yayasan.",
    placeholder: "Contoh: Pesantren, Pondok, Madrasah",
    category: "Entitas",
    quickOptions: ["Pesantren", "Pondok", "Madrasah", "Yayasan"],
  },
];

export interface TerminologyPreviewResult {
  santri: string;
  halaqah: string;
  muhafiz: string;
  sekolah: string;
  sentence: string;
}

export function resolveTerminologyPreview(
  customLabels: Record<string, string | undefined>
): TerminologyPreviewResult {
  const pick = (code: string, fallback: string) => {
    const val = customLabels[code]?.trim();
    return val || fallback;
  };
  const santri = pick("SANTRI", "Santri");
  const halaqah = pick("HALAQAH", "Halaqah");
  const muhafiz = pick("MUHAFIZ", "Muhafiz");
  const sekolah = pick("SEKOLAH", "Sekolah");
  return {
    santri,
    halaqah,
    muhafiz,
    sekolah,
    sentence: `${muhafiz} Ahmad Fauzi membimbing 18 ${santri} di ${halaqah} Abu Bakar As-Siddiq — ${sekolah} Darul Quran.`,
  };
}
