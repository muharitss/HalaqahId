import * as z from "zod";
import type { Sekolah, UpdateSekolahRequest, JenisLembaga } from "@/types/domain/sekolah";

export const PHONE_REGEX = /^[0-9+\-\s()]*$/;
export const HTTP_URL_REGEX = /^https?:\/\/.+/i;
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const VALID_JENIS_LEMBAGA = [
  "PESANTREN",
  "RUMAH_TAHFIDZ",
  "TPQ",
  "MASJID",
  "SEKOLAH_FORMAL",
  "KOMUNITAS",
  "PRIVAT",
  "YAYASAN",
  "LAINNYA",
] as const;

export type ValidJenisLembaga = (typeof VALID_JENIS_LEMBAGA)[number];
export type ProfilSekolahTab = "identitas" | "lokasi" | "pimpinan" | "profil";

export const JENIS_LEMBAGA_NONE_VALUE = "__NONE__";

const VALID_JENIS_SET = new Set<string>(VALID_JENIS_LEMBAGA);

export const profilSekolahSchema = z.object({
  // Identitas
  nama_sekolah: z
    .string()
    .trim()
    .min(3, "Nama sekolah minimal 3 karakter")
    .max(150, "Nama sekolah maksimal 150 karakter"),
  nama_singkat: z.string().max(60, "Nama singkat maksimal 60 karakter").optional(),
  email: z
    .string()
    .trim()
    .min(1, "Email sekolah wajib diisi")
    .max(254, "Email maksimal 254 karakter")
    .email("Format email tidak valid"),
  no_telepon: z
    .string()
    .max(30, "Nomor telepon maksimal 30 karakter")
    .optional()
    .refine((val) => !val?.trim() || PHONE_REGEX.test(val.trim()), {
      message: "Format nomor telepon tidak valid",
    }),
  whatsapp: z
    .string()
    .max(30, "Nomor WhatsApp maksimal 30 karakter")
    .optional()
    .refine((val) => !val?.trim() || PHONE_REGEX.test(val.trim()), {
      message: "Format nomor WhatsApp tidak valid",
    }),
  logo_url: z
    .string()
    .optional()
    .refine(
      (val) => {
        const trimmed = val?.trim();
        if (!trimmed) return true;
        return (
          HTTP_URL_REGEX.test(trimmed) &&
          !trimmed.toLowerCase().includes("image/svg") &&
          !/\.svg(?:$|[?#])/i.test(trimmed)
        );
      },
      {
        message: "Format URL harus diawali http:// atau https:// dan bukan SVG",
      }
    ),
  // Lokasi
  alamat: z.string().max(500, "Alamat maksimal 500 karakter").optional(),
  kelurahan: z.string().max(100, "Kelurahan maksimal 100 karakter").optional(),
  kecamatan: z.string().max(100, "Kecamatan maksimal 100 karakter").optional(),
  kota: z.string().max(100, "Kota maksimal 100 karakter").optional(),
  provinsi: z.string().max(100, "Provinsi maksimal 100 karakter").optional(),
  kode_pos: z.string().max(20, "Kode pos maksimal 20 karakter").optional(),
  negara: z.string().max(100, "Negara maksimal 100 karakter").optional(),
  // Kepemimpinan
  kepala_sekolah: z.string().max(120, "Nama kepala sekolah maksimal 120 karakter").optional(),
  jabatan_kepala: z.string().max(100, "Jabatan maksimal 100 karakter").optional(),
  foto_kepala_url: z
    .string()
    .optional()
    .refine(
      (val) => {
        const trimmed = val?.trim();
        if (!trimmed) return true;
        return (
          HTTP_URL_REGEX.test(trimmed) &&
          !trimmed.toLowerCase().includes("image/svg") &&
          !/\.svg(?:$|[?#])/i.test(trimmed)
        );
      },
      {
        message: "Format URL harus diawali http:// atau https:// dan bukan SVG",
      }
    ),
  // Profil lembaga
  jenis_lembaga: z.enum([...VALID_JENIS_LEMBAGA, ""]).optional(),
  jenjang: z.string().max(100, "Jenjang maksimal 100 karakter").optional(),
  deskripsi: z.string().max(1500, "Deskripsi maksimal 1500 karakter").optional(),
  visi: z.string().max(1000, "Visi maksimal 1000 karakter").optional(),
  misi: z.string().max(2000, "Misi maksimal 2000 karakter").optional(),
});

export type ProfilSekolahFormValues = z.infer<typeof profilSekolahSchema>;

const FIELD_TAB_MAP: Record<string, ProfilSekolahTab> = {
  nama_sekolah: "identitas",
  nama_singkat: "identitas",
  email: "identitas",
  no_telepon: "identitas",
  whatsapp: "identitas",
  logo_url: "identitas",
  alamat: "lokasi",
  kelurahan: "lokasi",
  kecamatan: "lokasi",
  kota: "lokasi",
  provinsi: "lokasi",
  kode_pos: "lokasi",
  negara: "lokasi",
  kepala_sekolah: "pimpinan",
  jabatan_kepala: "pimpinan",
  foto_kepala_url: "pimpinan",
  jenis_lembaga: "profil",
  jenjang: "profil",
  deskripsi: "profil",
  visi: "profil",
  misi: "profil",
};

export function getFirstErrorTab(errors: Record<string, unknown>): ProfilSekolahTab {
  const orderedTabs: ProfilSekolahTab[] = ["identitas", "lokasi", "pimpinan", "profil"];
  const errorTabs = new Set<ProfilSekolahTab>();
  for (const key of Object.keys(errors)) {
    const tab = FIELD_TAB_MAP[key];
    if (tab) errorTabs.add(tab);
  }
  return orderedTabs.find((tab) => errorTabs.has(tab)) ?? "identitas";
}

export function buildProfilSekolahDefaultValues(sekolah: Sekolah): ProfilSekolahFormValues {
  const rawJenis = sekolah.jenis_lembaga ?? "";
  const safeJenis = VALID_JENIS_SET.has(rawJenis) ? (rawJenis as ValidJenisLembaga) : "";

  return {
    nama_sekolah: sekolah.nama_sekolah ?? "",
    nama_singkat: sekolah.nama_singkat ?? "",
    email: sekolah.email ?? "",
    no_telepon: sekolah.no_telepon ?? "",
    whatsapp: sekolah.whatsapp ?? "",
    logo_url: sekolah.logo_url ?? "",
    alamat: sekolah.alamat ?? "",
    kelurahan: sekolah.kelurahan ?? "",
    kecamatan: sekolah.kecamatan ?? "",
    kota: sekolah.kota ?? "",
    provinsi: sekolah.provinsi ?? "",
    kode_pos: sekolah.kode_pos ?? "",
    negara: sekolah.negara ?? "Indonesia",
    kepala_sekolah: sekolah.kepala_sekolah ?? "",
    jabatan_kepala: sekolah.jabatan_kepala ?? "",
    foto_kepala_url: sekolah.foto_kepala_url ?? "",
    jenis_lembaga: safeJenis,
    jenjang: sekolah.jenjang ?? "",
    deskripsi: sekolah.deskripsi ?? "",
    visi: sekolah.visi ?? "",
    misi: sekolah.misi ?? "",
  };
}

export function normalizeProfilSekolahPayload(
  values: ProfilSekolahFormValues
): UpdateSekolahRequest {
  const trim = (val?: string) => (val !== undefined ? val.trim() : undefined);

  return {
    nama_sekolah: values.nama_sekolah.trim(),
    nama_singkat: trim(values.nama_singkat),
    email: values.email.trim().toLowerCase(),
    no_telepon: trim(values.no_telepon),
    whatsapp: trim(values.whatsapp),
    logo_url: trim(values.logo_url),
    alamat: trim(values.alamat),
    kelurahan: trim(values.kelurahan),
    kecamatan: trim(values.kecamatan),
    kota: trim(values.kota),
    provinsi: trim(values.provinsi),
    kode_pos: trim(values.kode_pos),
    negara: trim(values.negara),
    kepala_sekolah: trim(values.kepala_sekolah),
    jabatan_kepala: trim(values.jabatan_kepala),
    foto_kepala_url: trim(values.foto_kepala_url),
    jenis_lembaga: values.jenis_lembaga
      ? (values.jenis_lembaga as JenisLembaga)
      : "",
    jenjang: trim(values.jenjang),
    deskripsi: trim(values.deskripsi),
    visi: trim(values.visi),
    misi: trim(values.misi),
  };
}

export function buildPublicDisplayUrl(
  origin: string,
  slug?: string | null,
  displayToken?: string | null
): string | null {
  const cleanOrigin = origin.trim().replace(/\/+$/, "");
  const cleanSlug = slug?.trim();
  const cleanToken = displayToken?.trim();
  if (!cleanOrigin || !cleanSlug || !cleanToken) {
    return null;
  }
  return `${cleanOrigin}/display/${encodeURIComponent(cleanSlug)}?token=${encodeURIComponent(cleanToken)}`;
}

export function buildPublicPortalUrl(
  origin: string,
  slug?: string | null
): string | null {
  const cleanOrigin = origin.trim().replace(/\/+$/, "");
  const cleanSlug = slug?.trim();
  if (!cleanOrigin || !cleanSlug) {
    return null;
  }
  return `${cleanOrigin}/${encodeURIComponent(cleanSlug)}/portal`;
}

export interface CreateSekolahFormInput {
  nama_sekolah: string;
  jenis_lembaga?: string;
  alamat?: string;
  admin_name: string;
  admin_email: string;
  admin_password: string;
}

export interface CreateSekolahPayload {
  nama_sekolah: string;
  jenis_lembaga?: ValidJenisLembaga;
  alamat?: string;
  admin_name: string;
  admin_email: string;
  admin_password: string;
}

export function validateCreateSekolahForm(
  input: CreateSekolahFormInput
): { valid: true; payload: CreateSekolahPayload } | { valid: false; error: string } {
  const namaSekolah = input.nama_sekolah.trim();
  const adminName = input.admin_name.trim();
  const adminEmail = input.admin_email.trim().toLowerCase();
  const adminPassword = input.admin_password;
  const alamat = input.alamat?.trim() || undefined;
  const rawJenis = input.jenis_lembaga?.trim() || "";

  if (!namaSekolah || namaSekolah.length < 3) {
    return { valid: false, error: "Nama sekolah minimal 3 karakter" };
  }
  if (rawJenis && !VALID_JENIS_SET.has(rawJenis)) {
    return { valid: false, error: "Jenis lembaga tidak valid" };
  }
  if (!adminName) {
    return { valid: false, error: "Nama lengkap admin wajib diisi" };
  }
  if (!adminEmail || !EMAIL_REGEX.test(adminEmail)) {
    return { valid: false, error: "Format email admin tidak valid" };
  }
  if (!adminPassword || adminPassword.length < 8) {
    return { valid: false, error: "Password admin minimal 8 karakter" };
  }
  if (adminPassword.length > 72) {
    return { valid: false, error: "Password admin maksimal 72 karakter" };
  }

  return {
    valid: true,
    payload: {
      nama_sekolah: namaSekolah,
      jenis_lembaga: rawJenis ? (rawJenis as ValidJenisLembaga) : undefined,
      alamat,
      admin_name: adminName,
      admin_email: adminEmail,
      admin_password: adminPassword,
    },
  };
}

// ── Redesign Helpers (Inline Profil Sekolah) ──

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const SCHOOL_TIMEZONE_OPTIONS = [
  { value: "Asia/Jakarta", label: "Asia/Jakarta — WIB (UTC+07:00)" },
  { value: "Asia/Makassar", label: "Asia/Makassar — WITA (UTC+08:00)" },
  { value: "Asia/Jayapura", label: "Asia/Jayapura — WIT (UTC+09:00)" },
  { value: "Asia/Kuala_Lumpur", label: "Asia/Kuala Lumpur — MYT (UTC+08:00)" },
  { value: "Asia/Singapore", label: "Asia/Singapore — SGT (UTC+08:00)" },
  { value: "Asia/Riyadh", label: "Asia/Riyadh — AST (UTC+03:00)" },
] as const;

export const JENJANG_SUGGESTIONS = [
  "PAUD/TK",
  "SD/MI",
  "SMP/MTs",
  "SMA/MA",
  "Umum/Non-Formal",
] as const;

export const profilSekolahRedesignSchema = profilSekolahSchema.extend({
  timezone: z.string().trim().min(1, "Zona waktu wajib dipilih"),
  default_mushaf_id: z.string().optional(),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .optional()
    .refine(
      (val) =>
        !val || (val.length >= 3 && val.length <= 63 && SLUG_PATTERN.test(val)),
      {
        message: "Slug 3–63 karakter (huruf kecil, angka, dan tanda hubung)",
      }
    ),
});

export type ProfilSekolahRedesignValues = z.infer<
  typeof profilSekolahRedesignSchema
>;

export type SekolahRedesignTab =
  | "identitas"
  | "alamat-kontak"
  | "pimpinan-profil"
  | "operasional";

export interface SekolahProfilePermissions {
  canEditGeneralProfile: boolean;
  canEditSensitiveFields: boolean;
  isKoordinatorScoped: boolean;
}

export function getSekolahProfilePermissions(
  role?: string | null
): SekolahProfilePermissions {
  const canEditSensitiveFields = role === "ADMIN" || role === "SUPERADMIN";
  const isKoordinatorScoped = role === "KOORDINATOR_TAHFIZ";
  const canEditGeneralProfile = canEditSensitiveFields || isKoordinatorScoped;
  return {
    canEditGeneralProfile,
    canEditSensitiveFields,
    isKoordinatorScoped,
  };
}

export interface SekolahCompletenessResult {
  percentage: number;
  filledCount: number;
  totalCount: number;
  missingLabels: string[];
  firstMissingTab: SekolahRedesignTab;
}

export function calculateSekolahCompleteness(
  sekolah: Partial<Sekolah>
): SekolahCompletenessResult {
  const checks: { label: string; tab: SekolahRedesignTab; ok: boolean }[] = [
    {
      label: "Logo lembaga",
      tab: "identitas",
      ok: Boolean(sekolah.logo_url?.trim()),
    },
    {
      label: "Kontak resmi",
      tab: "alamat-kontak",
      ok: Boolean(
        sekolah.email?.trim() &&
          (sekolah.no_telepon?.trim() || sekolah.whatsapp?.trim())
      ),
    },
    {
      label: "Alamat lengkap",
      tab: "alamat-kontak",
      ok: Boolean(
        sekolah.alamat?.trim() &&
          sekolah.kota?.trim() &&
          sekolah.provinsi?.trim()
      ),
    },
    {
      label: "Data pimpinan",
      tab: "pimpinan-profil",
      ok: Boolean(
        sekolah.kepala_sekolah?.trim() && sekolah.jabatan_kepala?.trim()
      ),
    },
    {
      label: "Visi, misi, atau deskripsi",
      tab: "pimpinan-profil",
      ok: Boolean(
        sekolah.deskripsi?.trim() ||
          sekolah.visi?.trim() ||
          sekolah.misi?.trim()
      ),
    },
    {
      label: "Default Mushaf & Zona Waktu",
      tab: "operasional",
      ok: Boolean(
        sekolah.slug?.trim() &&
          sekolah.timezone?.trim() &&
          sekolah.default_mushaf_id
      ),
    },
  ];

  const missing = checks.filter((c) => !c.ok);
  const filledCount = checks.length - missing.length;
  const totalCount = checks.length;
  return {
    percentage: Math.round((filledCount / totalCount) * 100),
    filledCount,
    totalCount,
    missingLabels: missing.map((c) => c.label),
    firstMissingTab: missing[0]?.tab ?? "identitas",
  };
}

export function formatSekolahAddress(values: {
  alamat?: string | null;
  kelurahan?: string | null;
  kecamatan?: string | null;
  kota?: string | null;
  provinsi?: string | null;
  kode_pos?: string | null;
  negara?: string | null;
}): string {
  const parts: string[] = [];
  if (values.alamat?.trim()) parts.push(values.alamat.trim());
  if (values.kelurahan?.trim()) parts.push(`Kel. ${values.kelurahan.trim()}`);
  if (values.kecamatan?.trim()) parts.push(`Kec. ${values.kecamatan.trim()}`);
  if (values.kota?.trim()) parts.push(values.kota.trim());
  const provZip = [values.provinsi?.trim(), values.kode_pos?.trim()]
    .filter(Boolean)
    .join(" ");
  if (provZip) parts.push(provZip);
  if (values.negara?.trim()) parts.push(values.negara.trim());
  return parts.join(", ");
}

export function maskDisplayToken(token?: string | null): string {
  if (!token) return "Belum tersedia";
  const clean = token.trim();
  if (clean.length <= 8) return "••••••••";
  return `••••••••••••••••${clean.slice(-8)}`;
}
