import {
  SLUG_REGEX,
  RESERVED_TENANT_SLUGS,
  generateTenantSlug,
  validateSlugFormat,
} from "@/utils/tenant";
import { isWithinPasswordByteLimit } from "@/features/auth/validation/auth.schema";
import type { OnboardingFormData, RegisterTenantPayload } from "../types";

export {
  SLUG_REGEX,
  RESERVED_TENANT_SLUGS,
  generateTenantSlug,
  validateSlugFormat,
};
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
    if (!isWithinPasswordByteLimit(form.password)) {
      return { valid: false, message: "Password maksimal 72 karakter (byte)" };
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
