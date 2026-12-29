import { describe, it, expect } from "vitest";
import {
  buildRegisterTenantPayload,
  generateTenantSlug,
  validateAllOnboardingSteps,
  validateOnboardingStep,
  validateSlugFormat,
} from "../utils/onboarding-validation";
import type { OnboardingFormData } from "../types";

const validForm: OnboardingFormData = {
  nama_tenant: "Pondok Pesantren Al-Hikmah",
  slug: "al-hikmah",
  admin_name: "Ustadz Abdullah",
  email_admin: "admin@alhikmah.sch.id",
  password: "password123",
  confirm_password: "password123",
  nama_sekolah: "SMA Al-Hikmah",
  jenis_lembaga: "PESANTREN",
  alamat_sekolah: "Jl. Raya Utama No. 12",
};

const availableSlugState = {
  isFormatValid: true,
  isChecking: false,
  isAvailable: true,
  errorMsg: null,
};

describe("onboarding-validation", () => {
  describe("generateTenantSlug", () => {
    it("generates hyphenated slugs for multi-word names and strips trailing spaces", () => {
      expect(generateTenantSlug("Pondok ")).toBe("pondok");
      expect(generateTenantSlug("Pondok Pesantren Al-Hikmah")).toBe(
        "pondok-pesantren-al-hikmah"
      );
      expect(generateTenantSlug("  Rumah Tahfidz #1!  ")).toBe(
        "rumah-tahfidz-1"
      );
    });

    it("truncates to 63 chars without leaving a trailing hyphen", () => {
      const longName = `${"a".repeat(62)} bbb`;
      const slug = generateTenantSlug(longName);
      expect(slug.length).toBeLessThanOrEqual(63);
      expect(slug.endsWith("-")).toBe(false);
    });
  });

  describe("validateSlugFormat", () => {
    it("accepts valid DNS label slugs", () => {
      expect(validateSlugFormat("al-hikmah-1")).toEqual({
        cleanSlug: "al-hikmah-1",
        valid: true,
        error: null,
      });
    });

    it("rejects too short, >63 chars, leading/trailing hyphens, and reserved slugs", () => {
      expect(validateSlugFormat("ab").valid).toBe(false);
      expect(validateSlugFormat("a".repeat(64)).valid).toBe(false);
      expect(validateSlugFormat("-abc").valid).toBe(false);
      expect(validateSlugFormat("abc-").valid).toBe(false);
      expect(validateSlugFormat("---").valid).toBe(false);
      expect(validateSlugFormat("12345").valid).toBe(false);
      expect(validateSlugFormat("2026").error).toContain("angka");

      for (const reserved of ["admin", "api", "default", "platform", "www"]) {
        const res = validateSlugFormat(reserved);
        expect(res.valid).toBe(false);
        expect(res.error).toContain("dicadangkan");
      }
    });
  });

  describe("validateOnboardingStep & validateAllOnboardingSteps", () => {
    it("blocks Step 1 until slug availability is confirmed true", () => {
      expect(
        validateOnboardingStep(1, validForm, {
          ...availableSlugState,
          isAvailable: null,
        }).valid
      ).toBe(false);

      expect(
        validateOnboardingStep(1, validForm, {
          ...availableSlugState,
          isChecking: true,
          isAvailable: null,
        }).valid
      ).toBe(false);

      expect(
        validateOnboardingStep(1, validForm, {
          ...availableSlugState,
          isAvailable: false,
        }).valid
      ).toBe(false);

      expect(validateOnboardingStep(1, validForm, availableSlugState).valid).toBe(
        true
      );
    });

    it("validates Step 2 email, password bounds (8-72), and confirm match", () => {
      expect(
        validateOnboardingStep(
          2,
          { ...validForm, email_admin: "bademail" },
          availableSlugState
        ).valid
      ).toBe(false);

      expect(
        validateOnboardingStep(
          2,
          { ...validForm, password: "short", confirm_password: "short" },
          availableSlugState
        ).valid
      ).toBe(false);

      expect(
        validateOnboardingStep(
          2,
          {
            ...validForm,
            password: "a".repeat(73),
            confirm_password: "a".repeat(73),
          },
          availableSlugState
        ).valid
      ).toBe(false);

      expect(
        validateOnboardingStep(
          2,
          {
            ...validForm,
            password: "é".repeat(37), // 74 UTF-8 bytes
            confirm_password: "é".repeat(37),
          },
          availableSlugState
        ).valid
      ).toBe(false);

      expect(
        validateOnboardingStep(
          2,
          { ...validForm, confirm_password: "differentpassword" },
          availableSlugState
        ).valid
      ).toBe(false);

      expect(validateOnboardingStep(2, validForm, availableSlugState).valid).toBe(
        true
      );
    });

    it("validates Step 3 school name and catches earlier step errors on submit", () => {
      expect(
        validateOnboardingStep(
          3,
          { ...validForm, nama_sekolah: "SD" },
          availableSlugState
        ).valid
      ).toBe(false);

      expect(
        validateAllOnboardingSteps(validForm, availableSlugState).valid
      ).toBe(true);

      expect(
        validateAllOnboardingSteps(
          { ...validForm, nama_tenant: "Al" },
          availableSlugState
        ).valid
      ).toBe(false);
    });
  });

  describe("buildRegisterTenantPayload", () => {
    it("includes and trims optional fields name, alamat, and jenis_lembaga", () => {
      expect(
        buildRegisterTenantPayload({
          ...validForm,
          nama_tenant: "  Pesantren Al-Hikmah  ",
          slug: "  AL-HIKMAH ",
          email_admin: "  Admin@AlHikmah.sch.id ",
          admin_name: "  Ustadz Abdullah ",
          alamat_sekolah: "  Jl. Raya Utama No. 12 ",
        })
      ).toEqual({
        nama_tenant: "Pesantren Al-Hikmah",
        slug: "al-hikmah",
        email_admin: "admin@alhikmah.sch.id",
        password: "password123",
        nama_sekolah: "SMA Al-Hikmah",
        name: "Ustadz Abdullah",
        alamat: "Jl. Raya Utama No. 12",
        jenis_lembaga: "PESANTREN",
      });
    });

    it("omits empty optional name and alamat", () => {
      const payload = buildRegisterTenantPayload({
        ...validForm,
        admin_name: "   ",
        alamat_sekolah: "",
      });
      expect(payload.name).toBeUndefined();
      expect(payload.alamat).toBeUndefined();
      expect(payload.jenis_lembaga).toBe("PESANTREN");
    });
  });
});
