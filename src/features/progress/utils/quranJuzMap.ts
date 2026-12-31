import type {
  JuzProgressItem,
  ProgressSummaryData,
  StatusProgress,
  SurahProgressItem,
} from "../types";

// Canonical Mushaf Madinah surah-to-juz mapping (1..114)
export const SURAH_JUZ_MAP: Record<number, number[]> = {
  1: [1],
  2: [1, 2, 3],
  3: [3, 4],
  4: [4, 5, 6],
  5: [6, 7],
  6: [7, 8],
  7: [8, 9],
  8: [9, 10],
  9: [10, 11],
  10: [11],
  11: [11, 12],
  12: [12, 13],
  13: [13],
  14: [13],
  15: [14],
  16: [14],
  17: [15],
  18: [15, 16],
  19: [16],
  20: [16],
  21: [17],
  22: [17],
  23: [18],
  24: [18],
  25: [18, 19],
  26: [19],
  27: [19, 20],
  28: [20],
  29: [20, 21],
  30: [21],
  31: [21],
  32: [21],
  33: [21, 22],
  34: [22],
  35: [22],
  36: [22, 23],
  37: [23],
  38: [23],
  39: [23, 24],
  40: [24],
  41: [24, 25],
  42: [25],
  43: [25],
  44: [25],
  45: [25],
  46: [26],
  47: [26],
  48: [26],
  49: [26],
  50: [26],
  51: [26, 27],
  52: [27],
  53: [27],
  54: [27],
  55: [27],
  56: [27],
  57: [27],
  58: [28],
  59: [28],
  60: [28],
  61: [28],
  62: [28],
  63: [28],
  64: [28],
  65: [28],
  66: [28],
  67: [29],
  68: [29],
  69: [29],
  70: [29],
  71: [29],
  72: [29],
  73: [29],
  74: [29],
  75: [29],
  76: [29],
  77: [29],
  78: [30],
  79: [30],
  80: [30],
  81: [30],
  82: [30],
  83: [30],
  84: [30],
  85: [30],
  86: [30],
  87: [30],
  88: [30],
  89: [30],
  90: [30],
  91: [30],
  92: [30],
  93: [30],
  94: [30],
  95: [30],
  96: [30],
  97: [30],
  98: [30],
  99: [30],
  100: [30],
  101: [30],
  102: [30],
  103: [30],
  104: [30],
  105: [30],
  106: [30],
  107: [30],
  108: [30],
  109: [30],
  110: [30],
  111: [30],
  112: [30],
  113: [30],
  114: [30],
};

const JUZ_TO_SURAHS: Record<number, number[]> = {};
for (let j = 1; j <= 30; j++) JUZ_TO_SURAHS[j] = [];
for (const [surahIdStr, juzList] of Object.entries(SURAH_JUZ_MAP)) {
  const id = Number(surahIdStr);
  for (const j of juzList) JUZ_TO_SURAHS[j].push(id);
}

export function getSurahJuzList(id_surat: number, fallback?: number[]): number[] {
  if (fallback && fallback.length > 0) return fallback;
  return SURAH_JUZ_MAP[id_surat] ? [...SURAH_JUZ_MAP[id_surat]] : [];
}

export type StatusFilterValue = StatusProgress | "ALL" | "TUNTAS";

export function filterSurahsByJuzAndStatus(
  suratList: SurahProgressItem[],
  filters: { juz?: number | "ALL"; status?: StatusFilterValue; search?: string }
): SurahProgressItem[] {
  const { juz = "ALL", status = "ALL", search = "" } = filters;
  const q = search.toLowerCase().trim();

  return suratList.filter((item) => {
    if (juz !== "ALL") {
      const juzList = getSurahJuzList(item.id_surat, item.juz_list);
      if (!juzList.includes(juz)) return false;
    }

    if (status === "TUNTAS") {
      if (item.status !== "SELESAI" && item.status !== "LANCAR") return false;
    } else if (status !== "ALL" && item.status !== status) {
      return false;
    }

    if (!q) return true;
    return (
      item.id_surat.toString().includes(q) ||
      item.nama_latin.toLowerCase().includes(q) ||
      item.nama_surat.toLowerCase().includes(q)
    );
  });
}

export function buildClientJuzBreakdown(
  suratList: SurahProgressItem[],
  daftarJuzSelesai: number[] = []
): JuzProgressItem[] {
  const completedJuzSet = new Set(daftarJuzSelesai);
  const byId = new Map<number, SurahProgressItem>();
  for (const s of suratList) byId.set(s.id_surat, s);

  const out: JuzProgressItem[] = [];
  for (let juz = 1; juz <= 30; juz++) {
    const ids = JUZ_TO_SURAHS[juz] || [];
    let selesai = 0;
    let proses = 0;
    let belum = 0;
    let sumPct = 0;

    for (const id of ids) {
      const rec = byId.get(id);
      const st = rec?.status || "BELUM";
      if (st === "LANCAR" || st === "SELESAI") {
        selesai++;
        sumPct += 100;
      } else if (st === "PROSES") {
        proses++;
        sumPct += Math.max(0, Math.min(100, rec?.persentase ?? 0));
      } else {
        belum++;
      }
    }

    const avg = ids.length > 0 ? sumPct / ids.length : 0;
    let status: JuzProgressItem["status"] = "BELUM";
    let persentase = 0;

    if (completedJuzSet.has(juz)) {
      status = "SELESAI";
      persentase = 100;
    } else if (selesai > 0 || proses > 0 || avg > 0) {
      status = "PROSES";
      persentase = Math.min(99, Math.max(1, Math.round(avg)));
    }

    out.push({
      juz,
      status,
      persentase,
      total_surat: ids.length,
      total_surat_selesai: selesai,
      total_surat_proses: proses,
      total_surat_belum: belum,
    });
  }

  return out;
}

export function formatKhatamDuration(days: number | null | undefined): string {
  if (days === null || days === undefined || Number.isNaN(days)) return "—";
  if (days <= 0) return "Sudah khatam";
  if (days < 30) return `${days} hari`;
  const years = Math.floor(days / 365);
  const remAfterYears = days % 365;
  const months = Math.floor(remAfterYears / 30);
  const remDays = remAfterYears % 30;
  if (years > 0) {
    return months > 0 ? `${years} tahun ${months} bulan` : `${years} tahun`;
  }
  return remDays > 0 ? `${months} bulan ${remDays} hari` : `${months} bulan`;
}

export function buildShareableProgressSummary(
  summaryData: ProgressSummaryData,
  sekolahName?: string | null
): string {
  const { santri, summary } = summaryData;
  const lines: string[] = [
    `Ringkasan Progres Hafalan Al-Quran`,
    sekolahName ? `Lembaga: ${sekolahName}` : "",
    `Santri: ${santri.nama_santri}${santri.halaqah ? ` (${santri.halaqah})` : ""}`,
    `Capaian Juz: ${summary.total_juz_selesai} / 30 Juz${
      summary.daftar_juz_selesai.length > 0
        ? ` (Juz ${summary.daftar_juz_selesai.join(", ")})`
        : ""
    }`,
    `Surat Tuntas: ${summary.total_surat_selesai} / 114 surat (${summary.total_surat_proses} proses)`,
    `Halaman & Ayat: ${summary.total_halaman_selesai} / 604 halaman · ${summary.total_ayat_selesai.toLocaleString("id-ID")} ayat (${summary.persentase_keseluruhan}%)`,
  ].filter(Boolean);

  const p = summary.proyeksi_khatam;
  if (p) {
    if (p.status === "KHATAM") {
      lines.push("Proyeksi Khatam: Alhamdulillah, target 30 Juz telah tuntas.");
    } else if (p.status === "PROYEKSI_TERSEDIA" && p.estimasi_hari !== null) {
      lines.push(
        `Proyeksi Khatam: ~${formatKhatamDuration(p.estimasi_hari)} (kecepatan ${p.halaman_per_pekan} hal/pekan, estimasi ${p.estimasi_tanggal_khatam})`
      );
    } else {
      lines.push("Proyeksi Khatam: Belum cukup data kecepatan setoran 30 hari terakhir.");
    }
  }

  return lines.join("\n");
}
