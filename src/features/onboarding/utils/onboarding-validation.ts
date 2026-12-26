import { RESERVED_SUBDOMAINS } from "@/utils/tenant";
import type { OnboardingFormData, RegisterTenantPayload } from "../types";

export const SLUG_REGEX = /^[a-z0-9](?:[a-z0-9-]{1,61}[a-z0-9])$/;
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const RESERVED_TENANT_SLUGS = new Set<string>([
  ...RESERVED_SUBDOMAINS,
  "default",
  "platform",
  "mail",
  "smtp",
  "ftp",
  "static",
  "assets",
  "cdn",
  "docs",
  "status",
]);

export function generateTenantSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 63)
    .replace(/-+$/g, "");
}

export function validateSlugFormat(rawSlug: string): {
  cleanSlug: string;
  valid: boolean;
  error: string | null;
} {
  const cleanSlug = rawSlug.trim().toLowerCase();

  if (!cleanSlug) {
    return { cleanSlug, valid: false, error: null };
  }

  if (cleanSlug.length < 3) {
    return { cleanSlug, valid: false, error: "Slug minimal 3 karakter" };
  }

  if (cleanSlug.length > 63) {
    return { cleanSlug, valid: false, error: "Slug maksimal 63 karakter" };
  }

  if (!SLUG_REGEX.test(cleanSlug)) {
    return {
      cleanSlug,
      valid: false,
      error:
        "Hanya boleh huruf kecil, angka, dan strip (-), tanpa strip di awal atau akhir",
    };
  }

  if (/^\d+$/.test(cleanSlug)) {
    return {
      cleanSlug,
      valid: false,
      error: "Slug tidak boleh seluruhnya berupa angka",
    };
  }

  if (RESERVED_TENANT_SLUGS.has(cleanSlug)) {
    return {
      cleanSlug,
      valid: false,
      error: "Slug ini dicadangkan oleh sistem, silakan pilih slug lain",
    };
  }

  return { cleanSlug, valid: true, error: null };
}

export interface SlugValidationState {
  isFormatValid: boolean;
  isChecking: boolean;
  isAvailable: boolean | null;
  errorMsg: string | null;
}

export function validateOnboardingStep(
  step: number,
  form: OnboardingFormData,
  slugState: SlugValidationState
): { valid: boolean; message?: string } {
  if (step === 1) {
    const namaTenant = form.nama_tenant.trim();
    if (!namaTenant || namaTenant.length < 3 || namaTenant.length > 120) {
      return { valid: false, message: "Nama lembaga harus 3-120 karakter" };
    }
    if (!slugState.isFormatValid) {
      return {
        valid: false,
        message: slugState.errorMsg || "Format slug tidak valid",
      };
    }
    if (slugState.isChecking) {
      return {
        valid: false,
        message: "Sedang memeriksa slug, mohon tunggu...",
      };
    }
    if (slugState.isAvailable === false) {
      return {
        valid: false,
        message: "Slug sudah digunakan, pilih slug lain",
      };
    }
    if (slugState.isAvailable !== true) {
      return {
        valid: false,
        message: "Menunggu konfirmasi ketersediaan slug...",
      };
    }
    return { valid: true };
  }

  if (step === 2) {
    const adminName = form.admin_name.trim();
    if (adminName.length > 120) {
      return { valid: false, message: "Nama admin maksimal 120 karakter" };
    }
    const email = form.email_admin.trim();
    if (!email || email.length > 254 || !EMAIL_REGEX.test(email)) {
      return { valid: false, message: "Format email admin tidak valid" };
    }
    if (!form.password || form.password.length < 8) {
      return { valid: false, message: "Password minimal 8 karakter" };
    }
    if (form.password.length > 72) {
      return { valid: false, message: "Password maksimal 72 karakter" };
    }
    if (form.password !== form.confirm_password) {
      return { valid: false, message: "Konfirmasi password tidak cocok" };
    }
    return { valid: true };
  }

  if (step === 3) {
    const namaSekolah = form.nama_sekolah.trim();
    if (!namaSekolah || namaSekolah.length < 3 || namaSekolah.length > 120) {
      return { valid: false, message: "Nama sekolah harus 3-120 karakter" };
    }
    if (form.alamat_sekolah.trim().length > 500) {
      return { valid: false, message: "Alamat sekolah maksimal 500 karakter" };
    }
    return { valid: true };
  }

  return { valid: true };
}

export function validateAllOnboardingSteps(
  form: OnboardingFormData,
  slugState: SlugValidationState
): { valid: boolean; message?: string } {
  for (const s of [1, 2, 3]) {
    const result = validateOnboardingStep(s, form, slugState);
    if (!result.valid) {
      return result;
    }
  }
  return { valid: true };
}

export function buildRegisterTenantPayload(
  form: OnboardingFormData
): RegisterTenantPayload {
  const payload: RegisterTenantPayload = {
    nama_tenant: form.nama_tenant.trim(),
    slug: form.slug.trim().toLowerCase(),
    email_admin: form.email_admin.trim().toLowerCase(),
    password: form.password,
    nama_sekolah: form.nama_sekolah.trim(),
  };

  const adminName = form.admin_name.trim();
  if (adminName) {
    payload.name = adminName;
  }

  const alamat = form.alamat_sekolah.trim();
  if (alamat) {
    payload.alamat = alamat;
  }

  if (form.jenis_lembaga) {
    payload.jenis_lembaga = form.jenis_lembaga;
  }

  return payload;
}
