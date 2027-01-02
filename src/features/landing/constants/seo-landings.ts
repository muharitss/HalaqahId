import { normalizeLandingPath } from "@/components/custom/seo/seo-utils";

export interface KeywordLandingConfig {
  title: string;
  subtitle: string;
  keyword: string;
  metaDesc: string;
}

export interface LandingSectionRecord {
  section_key: string;
  title?: string | null;
  subtitle?: string | null;
  content?: unknown;
  is_active?: boolean;
  order?: number;
}

export type LandingSectionKey =
  | "description"
  | "advantages"
  | "features"
  | "howitworks"
  | "testimonials"
  | "faq"
  | "blogpreview"
  | "cta";

export const DEFAULT_LANDING_SECTION_ORDER: readonly LandingSectionKey[] = [
  "description",
  "advantages",
  "features",
  "howitworks",
  "testimonials",
  "faq",
  "blogpreview",
  "cta",
];

export const DEFAULT_HOME_HERO: KeywordLandingConfig = {
  title: "Mengelola Halaqah, Lebih Mudah dan Terarah",
  subtitle:
    "Satu sistem tenang dan terstruktur untuk mencatat kehadiran, setoran hafalan via mushaf digital, ujian tahfidz, hingga laporan otomatis ke orang tua santri.",
  keyword: "Platform Manajemen Halaqah & Tahfidz",
  metaDesc:
    "Halaqah ID adalah sistem manajemen halaqah dan monitoring hafalan santri terbaik untuk pondok pesantren, rumah tahfidz, dan sekolah Islam.",
};

export const KEYWORD_CONFIGS: Record<string, KeywordLandingConfig> = {
  "/aplikasi-halaqah": {
    title: "Aplikasi Halaqah Al-Quran Digital Terintegrasi",
    subtitle:
      "Kelompokkan santri, pantau presensi kehadiran halaqah, dan catat setoran hafalan murid secara real-time.",
    keyword: "Aplikasi Halaqah",
    metaDesc:
      "Cari aplikasi halaqah terbaik? Halaqah ID menyediakan sistem manajemen kelompok halaqah Quran, presensi guru, dan monitoring setoran santri harian.",
  },
  "/aplikasi-tahfidz": {
    title: "Aplikasi Tahfidz Quran Modern untuk Sekolah & Pesantren",
    subtitle:
      "Sistem informasi manajemen tahfidzul quran terlengkap untuk mencatat perkembangan hafalan santri secara sistematis.",
    keyword: "Aplikasi Tahfidz",
    metaDesc:
      "Halaqah ID adalah aplikasi tahfidz quran terbaik untuk mempermudah asatidz mencatat kemajuan hafalan juz Al-Quran santri dan santriwati.",
  },
  "/aplikasi-rumah-tahfidz": {
    title: "Aplikasi Rumah Tahfidz & TPQ Berbasis Web",
    subtitle:
      "Kelola puluhan santri rumah tahfidz Anda dengan mudah. Lengkap dengan rekapitulasi setoran harian dan monitor target belajar.",
    keyword: "Aplikasi Rumah Tahfidz",
    metaDesc:
      "Bantu pengelolaan operasional harian rumah tahfidz Anda dengan Halaqah ID. Laporan perkembangan dapat dipantau langsung oleh wali murid.",
  },
  "/aplikasi-pondok-pesantren": {
    title: "Sistem Informasi Tahfidz Pondok Pesantren Terintegrasi",
    subtitle:
      "Kurikulum tahfidz teratur, SOP kustom, penilai ujian terstruktur, dan rekapitulasi data kemajuan santri terintegrasi cloud.",
    keyword: "Aplikasi Pondok Pesantren",
    metaDesc:
      "Aplikasi tahfidz terbaik untuk pondok pesantren. Kelola kurikulum hafalan, target setoran juz, dan rekap nilai rapor tahfidz santri digital.",
  },
  "/aplikasi-tpq": {
    title: "Aplikasi Administrasi Tahfidz TPQ / TPA Ramah Pengguna",
    subtitle:
      "Pencatatan sabaq, sabqi, manzil santri secara ringkas. Desain super ringan yang mudah digunakan oleh guru ngaji.",
    keyword: "Aplikasi TPQ",
    metaDesc:
      "Permudah administrasi kelas mengaji TPQ dengan Halaqah ID. Catat absensi kehadiran dan setoran surah pendek santri kurang dari 10 detik.",
  },
  "/aplikasi-setoran-hafalan": {
    title: "Aplikasi Setoran Hafalan Quran Praktis & Real-time",
    subtitle:
      "Pencatatan surat, ayat, juz, nilai ketepatan tajwid, dan kelancaran setoran hafalan santri secara cepat.",
    keyword: "Aplikasi Setoran Hafalan",
    metaDesc:
      "Platform pencatatan kartu setoran hafalan Quran santri digital. Data tersimpan aman di cloud dan dapat dipantau orang tua kapan saja.",
  },
  "/administrasi-tahfidz": {
    title: "Aplikasi Administrasi Tahfidz & Ujian Quran Terstruktur",
    subtitle:
      "Cetak rapor tahfidz PDF, buat kartu setoran digital, kelola trash data, dan rekap log audit operasional pengajar.",
    keyword: "Administrasi Tahfidz",
    metaDesc:
      "Rapikan administrasi tahfidz di lembaga Anda. Cetak laporan PDF perkembangan santri dan kelola data master tanpa repot.",
  },
  "/monitoring-hafalan-santri": {
    title: "Aplikasi Monitoring Hafalan Santri Terlengkap",
    subtitle:
      "Dashboard grafik kemajuan, rekap harian wali murid, cetak rapor PDF, dan monitoring kurikulum terpusat.",
    keyword: "Monitoring Hafalan Santri",
    metaDesc:
      "Halaqah ID adalah aplikasi monitoring hafalan santri paling terpercaya untuk mendeteksi dini kemunduran atau akselerasi hafalan santri.",
  },
};

export const PUBLIC_MARKETING_PATHS = new Set<string>([
  "/",
  "/about",
  "/features",
  "/contact",
  "/faq",
  "/blog",
  ...Object.keys(KEYWORD_CONFIGS),
]);

export function resolveLandingHeroContent(
  pathname: string,
  dbSections: Record<string, LandingSectionRecord>
): {
  path: string;
  config: KeywordLandingConfig;
  heroTitle: string;
  heroSubtitle: string;
  pageTitle: string;
} {
  const path = normalizeLandingPath(pathname);
  const keywordConfig = KEYWORD_CONFIGS[path];
  const isKeywordLanding = path !== "/" && Boolean(keywordConfig);
  const config = keywordConfig || DEFAULT_HOME_HERO;

  // Only allow CMS hero overrides on the root homepage so keyword SEO landings keep unique copy
  const heroTitle = isKeywordLanding
    ? config.title
    : dbSections["hero"]?.title || config.title;
  const heroSubtitle = isKeywordLanding
    ? config.subtitle
    : dbSections["hero"]?.subtitle || config.subtitle;

  const pageTitle =
    path === "/"
      ? "Halaqah ID - Aplikasi Manajemen Halaqah & Tahfidz Quran Modern"
      : heroTitle.startsWith("Halaqah ID")
      ? heroTitle
      : `Halaqah ID - ${heroTitle}`;

  return { path, config, heroTitle, heroSubtitle, pageTitle };
}

export function resolveVisibleLandingSections(
  sectionsList: LandingSectionRecord[] | undefined | null
): Array<{ key: LandingSectionKey; section?: LandingSectionRecord }> {
  if (!Array.isArray(sectionsList) || sectionsList.length === 0) {
    return DEFAULT_LANDING_SECTION_ORDER.map((key) => ({ key }));
  }

  const dbMap: Record<string, LandingSectionRecord> = {};
  for (const sec of sectionsList) {
    dbMap[sec.section_key] = sec;
  }

  return DEFAULT_LANDING_SECTION_ORDER.filter((key) => {
    const record = dbMap[key];
    // Missing keys default to visible so partial DB configs never hide other sections;
    // explicit is_active === false hides the section even if all sections are disabled.
    return record === undefined ? true : record.is_active === true;
  })
    .map((key) => ({
      key,
      section: dbMap[key],
      order:
        typeof dbMap[key]?.order === "number"
          ? dbMap[key]!.order!
          : DEFAULT_LANDING_SECTION_ORDER.indexOf(key) + 1,
    }))
    .sort((a, b) => a.order - b.order)
    .map(({ key, section }) => ({ key, section }));
}
