import { describe, it, expect, vi, beforeEach } from "vitest";
import axiosClient from "@/lib/axiosClient";
import { sekolahService } from "../api/services/sekolahService";
import {
  buildPublicDisplayUrl,
  buildPublicPortalUrl,
  profilSekolahSchema,
  getFirstErrorTab,
  buildProfilSekolahDefaultValues,
  normalizeProfilSekolahPayload,
  validateCreateSekolahForm,
  getSekolahProfilePermissions,
  calculateSekolahCompleteness,
  maskDisplayToken,
} from "../utils/sekolah.utils";
import type { Sekolah } from "@/types/domain/sekolah";

vi.mock("@/lib/axiosClient", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

const sampleSekolah: Sekolah = {
  id_sekolah: 1,
  id_tenant: 2,
  nama_sekolah: "  Pesantren Al-Ikhlas  ",
  nama_singkat: " Al-Ikhlas ",
  email: "ADMIN@ALIKHLAS.ID",
  no_telepon: "+62-21-555123",
  whatsapp: "+6281234567890",
  logo_url: "https://cdn.example.com/logo.png",
  alamat: " Jl. Utama 1 ",
  jenis_lembaga: "MADRASAH",
  visi: "Visi",
  misi: "Misi 1\nMisi 2",
  slug: "al-ikhlas",
  display_token: "abc123",
  created_at: "2026-01-01T00:00:00.000Z",
  updated_at: "2026-01-01T00:00:00.000Z",
};

describe("Sekolah Management Utils & Service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("buildPublicDisplayUrl", () => {
    it("builds valid /display/:slug?token=... URL and encodes segments", () => {
      expect(
        buildPublicDisplayUrl("https://app.halaqah.id/", "al ikhlas", "tok+123")
      ).toBe("https://app.halaqah.id/display/al%20ikhlas?token=tok%2B123");
    });

    it("returns null when origin, slug, or token is missing", () => {
      expect(buildPublicDisplayUrl("", "slug", "token")).toBeNull();
      expect(buildPublicDisplayUrl("https://app.halaqah.id", null, "token")).toBeNull();
      expect(buildPublicDisplayUrl("https://app.halaqah.id", "slug", "   ")).toBeNull();
    });
  });

  describe("buildPublicPortalUrl", () => {
    it("builds valid /:slug/portal URL without exposing display token", () => {
      expect(buildPublicPortalUrl("https://app.halaqah.id/", "al ikhlas")).toBe(
        "https://app.halaqah.id/al%20ikhlas/portal"
      );
      expect(buildPublicPortalUrl("https://app.halaqah.id", null)).toBeNull();
    });
  });

  describe("profilSekolahSchema", () => {
    it("accepts a valid profile payload including misi", () => {
      const parsed = profilSekolahSchema.safeParse({
        nama_sekolah: "Pesantren Darul Quran",
        email: "admin@darqu.id",
        no_telepon: "+62 812-3456",
        logo_url: "https://cdn.example.com/logo.png",
        jenis_lembaga: "PESANTREN",
        misi: "1. Mendidik\n2. Mengajar",
      });
      expect(parsed.success).toBe(true);
    });

    it("rejects whitespace-only nama_sekolah, empty email, invalid phone, and javascript: URL", () => {
      expect(
        profilSekolahSchema.safeParse({ nama_sekolah: "   ", email: "a@b.id" }).success
      ).toBe(false);
      expect(
        profilSekolahSchema.safeParse({ nama_sekolah: "Sekolah A", email: "" }).success
      ).toBe(false);
      expect(
        profilSekolahSchema.safeParse({
          nama_sekolah: "Sekolah A",
          email: "a@b.id",
          no_telepon: "abc123",
        }).success
      ).toBe(false);
      expect(
        profilSekolahSchema.safeParse({
          nama_sekolah: "Sekolah A",
          email: "a@b.id",
          logo_url: "javascript:alert(1)",
        }).success
      ).toBe(false);
      expect(
        profilSekolahSchema.safeParse({
          nama_sekolah: "Sekolah A",
          email: "a@b.id",
          logo_url: "https://cdn.example.com/logo.svg",
        }).success
      ).toBe(false);
      expect(
        profilSekolahSchema.safeParse({
          nama_sekolah: "A".repeat(151),
          email: "a@b.id",
        }).success
      ).toBe(false);
    });
  });

  describe("getFirstErrorTab", () => {
    it("returns the first tab containing validation errors in tab order", () => {
      expect(getFirstErrorTab({ misi: {} })).toBe("profil");
      expect(getFirstErrorTab({ foto_kepala_url: {}, misi: {} })).toBe("pimpinan");
      expect(getFirstErrorTab({ kota: {}, foto_kepala_url: {} })).toBe("lokasi");
      expect(getFirstErrorTab({ email: {}, kota: {} })).toBe("identitas");
      expect(getFirstErrorTab({})).toBe("identitas");
    });
  });

  describe("default values & payload normalization", () => {
    it("coerces legacy jenis_lembaga to empty string safely", () => {
      const defaults = buildProfilSekolahDefaultValues(sampleSekolah);
      expect(defaults.jenis_lembaga).toBe("");
      expect(defaults.misi).toBe("Misi 1\nMisi 2");
    });

    it("trims fields and lowercases email on normalize", () => {
      const defaults = buildProfilSekolahDefaultValues({
        ...sampleSekolah,
        jenis_lembaga: "PESANTREN",
      });
      const payload = normalizeProfilSekolahPayload(defaults);
      expect(payload.nama_sekolah).toBe("Pesantren Al-Ikhlas");
      expect(payload.nama_singkat).toBe("Al-Ikhlas");
      expect(payload.email).toBe("admin@alikhlas.id");
      expect(payload.alamat).toBe("Jl. Utama 1");
      expect(payload.jenis_lembaga).toBe("PESANTREN");
    });
  });

  describe("validateCreateSekolahForm", () => {
    it("validates required fields and password bounds", () => {
      expect(
        validateCreateSekolahForm({
          nama_sekolah: "  ",
          admin_name: "Admin",
          admin_email: "admin@test.id",
          admin_password: "Password123!",
        }).valid
      ).toBe(false);

      expect(
        validateCreateSekolahForm({
          nama_sekolah: "Sekolah Baru",
          admin_name: "Admin",
          admin_email: "admin@test.id",
          admin_password: "short",
        }).valid
      ).toBe(false);

      const ok = validateCreateSekolahForm({
        nama_sekolah: "  Sekolah Baru  ",
        jenis_lembaga: "PESANTREN",
        alamat: "  Jl. Mawar  ",
        admin_name: "  Admin Satu  ",
        admin_email: "  ADMIN@TEST.ID ",
        admin_password: "Password123!",
      });
      expect(ok).toEqual({
        valid: true,
        payload: {
          nama_sekolah: "Sekolah Baru",
          jenis_lembaga: "PESANTREN",
          alamat: "Jl. Mawar",
          admin_name: "Admin Satu",
          admin_email: "admin@test.id",
          admin_password: "Password123!",
        },
      });
    });
  });

  describe("sekolahService endpoints", () => {
    it("calls all school management and profile endpoints cleanly", async () => {
      vi.mocked(axiosClient.get).mockResolvedValue({ data: { success: true, data: [] } });
      vi.mocked(axiosClient.post).mockResolvedValue({ data: { success: true, data: {} } });
      vi.mocked(axiosClient.patch).mockResolvedValue({ data: { success: true, data: {} } });
      vi.mocked(axiosClient.delete).mockResolvedValue({ data: { success: true, data: null } });

      await sekolahService.getAll({ page: 1, limit: 10, search: "Al", jenis_lembaga: "PESANTREN" });
      expect(axiosClient.get).toHaveBeenCalledWith("/sekolah/all", {
        params: { page: 1, limit: 10, search: "Al", jenis_lembaga: "PESANTREN" },
      });

      await sekolahService.createSekolah({
        nama_sekolah: "Sekolah A",
        admin_name: "Admin",
        admin_email: "a@b.id",
        admin_password: "Password123!",
      });
      expect(axiosClient.post).toHaveBeenCalledWith("/sekolah", expect.any(Object));

      await sekolahService.updateSekolah(1, { nama_sekolah: "Baru" });
      expect(axiosClient.patch).toHaveBeenCalledWith("/sekolah/1", { nama_sekolah: "Baru" });

      await sekolahService.deleteSekolah(1);
      expect(axiosClient.delete).toHaveBeenCalledWith("/sekolah/1");

      await sekolahService.getProfile();
      expect(axiosClient.get).toHaveBeenCalledWith("/sekolah");

      await sekolahService.updateProfile({ misi: "Misi baru" });
      expect(axiosClient.patch).toHaveBeenCalledWith("/sekolah", { misi: "Misi baru" });

      await sekolahService.rotateDisplayToken();
      expect(axiosClient.post).toHaveBeenCalledWith("/sekolah/display-token/rotate");

      await sekolahService.getDeletedSchools({ page: 2, limit: 5 });
      expect(axiosClient.get).toHaveBeenCalledWith("/sekolah/deleted/all", {
        params: { page: 2, limit: 5 },
      });

      await sekolahService.restoreSekolah(1);
      expect(axiosClient.patch).toHaveBeenCalledWith("/sekolah/1/restore");
    });
  });

  describe("getSekolahProfilePermissions", () => {
    it("grants full access to ADMIN and SUPERADMIN", () => {
      expect(getSekolahProfilePermissions("ADMIN")).toEqual({
        canEditGeneralProfile: true,
        canEditSensitiveFields: true,
        isKoordinatorScoped: false,
      });
      expect(getSekolahProfilePermissions("SUPERADMIN")).toEqual({
        canEditGeneralProfile: true,
        canEditSensitiveFields: true,
        isKoordinatorScoped: false,
      });
    });

    it("scopes KOORDINATOR_TAHFIZ to general and operational fields only", () => {
      expect(getSekolahProfilePermissions("KOORDINATOR_TAHFIZ")).toEqual({
        canEditGeneralProfile: true,
        canEditSensitiveFields: false,
        isKoordinatorScoped: true,
      });
    });

    it("restricts MUHAFIZ and unknown roles to read-only", () => {
      expect(getSekolahProfilePermissions("MUHAFIZ")).toEqual({
        canEditGeneralProfile: false,
        canEditSensitiveFields: false,
        isKoordinatorScoped: false,
      });
      expect(getSekolahProfilePermissions(undefined)).toEqual({
        canEditGeneralProfile: false,
        canEditSensitiveFields: false,
        isKoordinatorScoped: false,
      });
    });
  });

  describe("calculateSekolahCompleteness & maskDisplayToken", () => {
    it("computes percentage, missingLabels, and firstMissingTab accurately", () => {
      const empty = calculateSekolahCompleteness({});
      expect(empty.percentage).toBe(0);
      expect(empty.filledCount).toBe(0);
      expect(empty.totalCount).toBe(6);
      expect(empty.firstMissingTab).toBe("identitas");
      expect(empty.missingLabels.length).toBe(6);

      const partial = calculateSekolahCompleteness({
        logo_url: "https://cdn.example.com/logo.png",
        email: "admin@darqu.id",
        whatsapp: "+6281234567890",
      });
      expect(partial.filledCount).toBe(2);
      expect(partial.percentage).toBe(33);
      expect(partial.firstMissingTab).toBe("alamat-kontak");

      const full = calculateSekolahCompleteness({
        logo_url: "https://cdn.example.com/logo.png",
        email: "admin@darqu.id",
        no_telepon: "0224231900",
        alamat: "Jl. Merdeka 10",
        kota: "Bandung",
        provinsi: "Jawa Barat",
        kepala_sekolah: "KH. Ahmad",
        jabatan_kepala: "Mudir",
        visi: "Visi unggulan",
        slug: "darul-quran",
        timezone: "Asia/Jakarta",
        default_mushaf_id: 1,
      });
      expect(full.percentage).toBe(100);
      expect(full.missingLabels).toEqual([]);
      expect(full.firstMissingTab).toBe("identitas");
    });

    it("masks display tokens while showing only last 8 characters for long tokens", () => {
      expect(maskDisplayToken(null)).toBe("Belum tersedia");
      expect(maskDisplayToken("short")).toBe("••••••••");
      expect(maskDisplayToken("abcdef1234567890")).toBe("••••••••••••••••34567890");
    });
  });
});
