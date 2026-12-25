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
  nama_sekolah: z.string().trim().min(3, "Nama sekolah minimal 3 karakter"),
  nama_singkat: z.string().optional(),
  email: z
    .string()
    .trim()
    .min(1, "Email sekolah wajib diisi")
    .email("Format email tidak valid"),
  no_telepon: z
    .string()
    .optional()
    .refine((val) => !val?.trim() || PHONE_REGEX.test(val.trim()), {
      message: "Format nomor telepon tidak valid",
    }),
  whatsapp: z
    .string()
    .optional()
    .refine((val) => !val?.trim() || PHONE_REGEX.test(val.trim()), {
      message: "Format nomor WhatsApp tidak valid",
    }),
  logo_url: z
    .string()
    .optional()
    .refine((val) => !val?.trim() || HTTP_URL_REGEX.test(val.trim()), {
      message: "Format URL harus diawali http:// atau https://",
    }),
  // Lokasi
  alamat: z.string().optional(),
  kelurahan: z.string().optional(),
  kecamatan: z.string().optional(),
  kota: z.string().optional(),
  provinsi: z.string().optional(),
  kode_pos: z.string().optional(),
  negara: z.string().optional(),
  // Kepemimpinan
  kepala_sekolah: z.string().optional(),
  jabatan_kepala: z.string().optional(),
  foto_kepala_url: z
    .string()
    .optional()
    .refine((val) => !val?.trim() || HTTP_URL_REGEX.test(val.trim()), {
      message: "Format URL harus diawali http:// atau https://",
    }),
  // Profil lembaga
  jenis_lembaga: z.enum([...VALID_JENIS_LEMBAGA, ""]).optional(),
  jenjang: z.string().optional(),
  deskripsi: z.string().optional(),
  visi: z.string().optional(),
  misi: z.string().optional(),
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
