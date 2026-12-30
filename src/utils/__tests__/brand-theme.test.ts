import { describe, it, expect } from "vitest";
import {
  DARK_SURFACE_THEME_COLOR,
  DEFAULT_PRIMARY_COLOR,
  DEFAULT_THEME_COLOR,
  LIGHT_SURFACE_THEME_COLOR,
  getColorPickerValue,
  getContrastForeground,
  getSafeBrandUrl,
  isSafeBrandUrl,
  normalizeHexColor,
  resolveHeaderBrandLogo,
  validateTenantBrandPayload,
} from "../brand-theme";

describe("brand-theme utilities", () => {
  describe("theme color constants", () => {
    it("defaults theme color to the light surface background", () => {
      expect(LIGHT_SURFACE_THEME_COLOR).toBe("#ffffff");
      expect(DARK_SURFACE_THEME_COLOR).toBe("#09090b");
      expect(DEFAULT_THEME_COLOR).toBe("#ffffff");
    });
  });

  describe("normalizeHexColor", () => {
    it("normalizes 6-digit and 3-digit hex colors to lowercase #rrggbb", () => {
      expect(normalizeHexColor("#60A50E")).toBe("#60a50e");
      expect(normalizeHexColor(" #0f0 ")).toBe("#00ff00");
      expect(normalizeHexColor("#AbC")).toBe("#aabbcc");
    });

    it("rejects invalid colors and CSS injection strings", () => {
      expect(normalizeHexColor("")).toBeNull();
      expect(normalizeHexColor("#12")).toBeNull();
      expect(normalizeHexColor("#1234567")).toBeNull();
      expect(normalizeHexColor("red")).toBeNull();
      expect(normalizeHexColor("blue; background: red")).toBeNull();
      expect(normalizeHexColor(null)).toBeNull();
    });
  });

  describe("getContrastForeground", () => {
    it("returns white text for dark backgrounds and dark text for light backgrounds", () => {
      expect(getContrastForeground("#0f172a")).toBe("#ffffff");
      expect(getContrastForeground("#1d4ed8")).toBe("#ffffff");
      expect(getContrastForeground("#fafafa")).toBe("#0f172a");
      expect(getContrastForeground("#facc15")).toBe("#0f172a");
      expect(getContrastForeground("#00ff00")).toBe("#0f172a");
    });

    it("returns a valid contrasting foreground for the default primary color", () => {
      const fg = getContrastForeground(DEFAULT_PRIMARY_COLOR);
      expect(fg === "#ffffff" || fg === "#0f172a").toBe(true);
    });
  });

  describe("isSafeBrandUrl & getSafeBrandUrl", () => {
    it("accepts valid http/https URLs including localhost", () => {
      expect(isSafeBrandUrl("https://cdn.example.com/logo.png")).toBe(true);
      expect(isSafeBrandUrl("http://localhost:3000/logo.png")).toBe(true);
      expect(getSafeBrandUrl(" https://cdn.example.com/logo.png ")).toBe(
        "https://cdn.example.com/logo.png"
      );
    });

    it("rejects unsafe protocols, credentialed URLs, malformed strings, and oversized URLs", () => {
      expect(isSafeBrandUrl("javascript:alert(1)")).toBe(false);
      expect(isSafeBrandUrl("data:image/png;base64,abc")).toBe(false);
      expect(isSafeBrandUrl("https://user:pass@example.com/logo.png")).toBe(false);
      expect(isSafeBrandUrl('https://evil.com"onload=1')).toBe(false);
      expect(isSafeBrandUrl("https://example.com/with space.png")).toBe(false);
      expect(isSafeBrandUrl(`https://example.com/${"a".repeat(2050)}`)).toBe(false);
      expect(getSafeBrandUrl("javascript:alert(1)")).toBeNull();
    });
  });

  describe("getColorPickerValue", () => {
    it("expands 3-digit hex and falls back for invalid partial input", () => {
      expect(getColorPickerValue("#0f0")).toBe("#00ff00");
      expect(getColorPickerValue("#05")).toBe(DEFAULT_PRIMARY_COLOR);
      expect(getColorPickerValue("", "#10b981")).toBe("#10b981");
    });
  });

  describe("validateTenantBrandPayload", () => {
    it("accepts valid payloads and empty nullable fields", () => {
      expect(
        validateTenantBrandPayload({
          nama_aplikasi: "Portal Tahfidz Al-Hikmah",
          copyright_text: "© 2026 Al-Hikmah",
          logo_url: "https://cdn.example.com/logo.png",
          favicon_url: null,
          login_background_url: null,
          warna_primer: "#0f0",
          warna_sekunder: "#10b981",
        })
      ).toBeNull();
    });

    it("rejects invalid hex colors, unsafe URLs, and over-limit text fields", () => {
      expect(validateTenantBrandPayload({ warna_primer: "blue" })).toMatch(/Hex/i);
      expect(validateTenantBrandPayload({ warna_sekunder: "#12" })).toMatch(/Hex/i);
      expect(
        validateTenantBrandPayload({ logo_url: "https://user:pass@example.com/logo.png" })
      ).toMatch(/kredensial/i);
      expect(
        validateTenantBrandPayload({ favicon_url: "javascript:alert(1)" })
      ).toMatch(/URL Favicon/i);
      expect(
        validateTenantBrandPayload({ nama_aplikasi: "a".repeat(121) })
      ).toMatch(/120/);
      expect(
        validateTenantBrandPayload({ copyright_text: "a".repeat(256) })
      ).toMatch(/255/);
    });
  });

  describe("resolveHeaderBrandLogo", () => {
    it("uses activeSekolah logo_url and nama_sekolah when userSchoolId matches and URL is valid", () => {
      expect(
        resolveHeaderBrandLogo({
          userSchoolId: 7,
          activeSekolah: {
            id_sekolah: 7,
            nama_sekolah: " Pesantren Al-Hikmah ",
            logo_url: " https://cdn.example.com/school.png ",
          },
          brand: {
            logo_url: "https://cdn.example.com/tenant.png",
            nama_aplikasi: "Halaqah.id",
          },
        })
      ).toEqual({
        src: "https://cdn.example.com/school.png",
        alt: "Pesantren Al-Hikmah",
      });
    });

    it("falls back to brand logo when activeSekolah logo_url is null, empty, whitespace, or unsafe", () => {
      const brand = {
        logo_url: "https://cdn.example.com/tenant.png",
        nama_aplikasi: "Portal Tenant",
      };

      for (const logo_url of [null, "", "   ", "javascript:alert(1)"]) {
        expect(
          resolveHeaderBrandLogo({
            userSchoolId: 7,
            activeSekolah: { id_sekolah: 7, nama_sekolah: "Sekolah A", logo_url },
            brand,
          })
        ).toEqual({
          src: "https://cdn.example.com/tenant.png",
          alt: "Portal Tenant",
        });
      }
    });

    it("ignores activeSekolah when userSchoolId is null/undefined or mismatches", () => {
      const activeSekolah = {
        id_sekolah: 7,
        nama_sekolah: "Sekolah A",
        logo_url: "https://cdn.example.com/school.png",
      };
      const brand = {
        logo_url: "https://cdn.example.com/tenant.png",
        nama_aplikasi: "Halaqah.id",
      };

      for (const userSchoolId of [null, undefined, 8]) {
        expect(
          resolveHeaderBrandLogo({ userSchoolId, activeSekolah, brand })
        ).toEqual({
          src: "https://cdn.example.com/tenant.png",
          alt: "Halaqah.id",
        });
      }
    });

    it("returns null src and default alt when neither school nor brand has a valid logo", () => {
      expect(
        resolveHeaderBrandLogo({
          userSchoolId: 7,
          activeSekolah: { id_sekolah: 7, nama_sekolah: "Sekolah A", logo_url: null },
          brand: null,
        })
      ).toEqual({ src: null, alt: "Logo" });
    });
  });
});
