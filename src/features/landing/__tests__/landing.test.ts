import { describe, it, expect } from "vitest";
import {
  isSafeAssetUrl,
  isSafeInternalPath,
  isValidGaId,
  isValidVerificationToken,
  normalizeLandingPath,
} from "@/components/custom/seo/seo-utils";
import {
  KEYWORD_CONFIGS,
  resolveLandingHeroContent,
  resolveVisibleLandingSections,
} from "@/features/landing/constants/seo-landings";
import { splitHeroHeadline } from "@/features/landing/components/hero/hero-data";
import {
  CONTACT_INFO,
  CONTACT_TOPICS,
  formatContactPayloadMessage,
} from "@/features/landing/constants/contact";
import { DEFAULT_TESTIMONIALS } from "@/features/landing/components/Testimonials";

describe("Landing & SEO utilities", () => {
  describe("SEO safety validators", () => {
    it("validates GA4 measurement IDs strictly", () => {
      expect(isValidGaId("G-9J40TV1X20")).toBe(true);
      expect(isValidGaId("g-abcd1234")).toBe(true);
      expect(isValidGaId("")).toBe(false);
      expect(isValidGaId("');alert(1);//")).toBe(false);
      expect(isValidGaId("UA-12345-1")).toBe(false);
    });

    it("validates Google verification tokens", () => {
      expect(isValidVerificationToken("googleadaf73e6317f4aea")).toBe(true);
      expect(isValidVerificationToken("abc_123-XYZ987")).toBe(true);
      expect(isValidVerificationToken("short")).toBe(false);
      expect(isValidVerificationToken('<script>alert(1)</script>')).toBe(false);
    });

    it("validates safe asset URLs and blocks dangerous schemes", () => {
      expect(isSafeAssetUrl("/icon-192.png")).toBe(true);
      expect(isSafeAssetUrl("https://halaqah.id/og.png")).toBe(true);
      expect(isSafeAssetUrl("http://localhost:5173/logo.svg")).toBe(true);
      expect(isSafeAssetUrl("//evil.com/x.png")).toBe(false);
      expect(isSafeAssetUrl("javascript:alert(1)")).toBe(false);
      expect(isSafeAssetUrl("data:image/svg+xml,<svg/>")).toBe(false);
    });

    it("validates internal redirect paths", () => {
      expect(isSafeInternalPath("/blog")).toBe(true);
      expect(isSafeInternalPath("/features#mushaf")).toBe(true);
      expect(isSafeInternalPath("//evil.com")).toBe(false);
      expect(isSafeInternalPath("/\\evil.com")).toBe(false);
      expect(isSafeInternalPath("/blog\r\nSet-Cookie: a=1")).toBe(false);
      expect(isSafeInternalPath("https://evil.com")).toBe(false);
      expect(isSafeInternalPath("javascript:alert(1)")).toBe(false);
    });
  });

  describe("Landing path normalization & keyword SEO hero resolution", () => {
    it("normalizes trailing slashes", () => {
      expect(normalizeLandingPath("/")).toBe("/");
      expect(normalizeLandingPath("///")).toBe("/");
      expect(normalizeLandingPath("/aplikasi-tahfidz/")).toBe("/aplikasi-tahfidz");
    });

    it("applies DB hero override on root homepage only", () => {
      const dbSections = {
        hero: {
          section_key: "hero",
          title: "Judul Custom Beranda",
          subtitle: "Subjudul Custom Beranda",
          is_active: true,
        },
      };

      const home = resolveLandingHeroContent("/", dbSections);
      expect(home.heroTitle).toBe("Judul Custom Beranda");
      expect(home.heroSubtitle).toBe("Subjudul Custom Beranda");

      const seoPage = resolveLandingHeroContent("/aplikasi-tahfidz", dbSections);
      expect(seoPage.heroTitle).toBe(KEYWORD_CONFIGS["/aplikasi-tahfidz"].title);
      expect(seoPage.heroSubtitle).toBe(KEYWORD_CONFIGS["/aplikasi-tahfidz"].subtitle);
      expect(seoPage.heroTitle).not.toBe("Judul Custom Beranda");

      const seoTrailingSlash = resolveLandingHeroContent("/aplikasi-tahfidz/", dbSections);
      expect(seoTrailingSlash.heroTitle).toBe(KEYWORD_CONFIGS["/aplikasi-tahfidz"].title);
    });
  });

  describe("CMS section visibility & ordering", () => {
    it("falls back to default sections when DB list is empty", () => {
      const sections = resolveVisibleLandingSections([]);
      expect(sections.map((s) => s.key)).toEqual([
        "description",
        "advantages",
        "features",
        "howitworks",
        "testimonials",
        "faq",
        "blogpreview",
        "cta",
      ]);
    });

    it("hides explicitly disabled sections, preserves unconfigured sections, and respects DB order", () => {
      const sections = resolveVisibleLandingSections([
        { section_key: "hero", is_active: true, order: 1 },
        { section_key: "description", is_active: false, order: 1 },
        { section_key: "advantages", is_active: false, order: 2 },
        { section_key: "features", is_active: false, order: 3 },
        { section_key: "howitworks", is_active: false, order: 4 },
        { section_key: "testimonials", is_active: false, order: 5 },
        { section_key: "blogpreview", is_active: false, order: 6 },
        { section_key: "cta", is_active: true, order: 2 },
        { section_key: "faq", is_active: true, order: 3 },
      ]);

      expect(sections.map((s) => s.key)).toEqual(["cta", "faq"]);
    });

    it("keeps other sections visible on partial DB config and hides all when every section is disabled", () => {
      const partial = resolveVisibleLandingSections([
        { section_key: "testimonials", is_active: false, order: 5 },
      ]);
      expect(partial.map((s) => s.key)).not.toContain("testimonials");
      expect(partial.map((s) => s.key)).toContain("features");

      const allDisabled = resolveVisibleLandingSections(
        [
          "description",
          "advantages",
          "features",
          "howitworks",
          "testimonials",
          "faq",
          "blogpreview",
          "cta",
        ].map((section_key, idx) => ({ section_key, is_active: false, order: idx + 1 }))
      );
      expect(allDisabled).toEqual([]);
    });
  });

  describe("Hero headline split & shared contact info", () => {
    it("splits hero headlines cleanly", () => {
      expect(splitHeroHeadline("Mengelola Halaqah, Lebih Mudah dan Terarah.")).toEqual({
        leading: "Mengelola Halaqah,",
        accent: "Lebih Mudah dan Terarah.",
      });
      expect(splitHeroHeadline("Aplikasi Tahfidz Modern")).toEqual({
        leading: "Aplikasi",
        accent: "Tahfidz Modern",
      });
    });

    it("exposes valid shared contact info", () => {
      expect(CONTACT_INFO.email).toContain("@");
      expect(CONTACT_INFO.whatsappUrl).toMatch(/^https:\/\/wa\.me\/\d+$/);
      expect(CONTACT_INFO.phoneHref).toMatch(/^tel:\+\d+$/);
      expect(CONTACT_INFO.address.length).toBeGreaterThan(10);
    });
  });

  describe("Redesigned testimonials fallback & contact payload formatter", () => {
    it("provides default testimonials matching redesign fallback", () => {
      expect(DEFAULT_TESTIMONIALS).toHaveLength(3);
      for (const item of DEFAULT_TESTIMONIALS) {
        expect(item.name.length).toBeGreaterThan(0);
        expect(item.role.length).toBeGreaterThan(0);
        expect(item.quote.length).toBeGreaterThan(10);
      }
    });

    it("formats contact metadata into backend message body safely", () => {
      expect(CONTACT_TOPICS).toContain("Permintaan Demo");

      const full = formatContactPayloadMessage({
        topic: "Permintaan Demo",
        institution: "Ponpes Darul Huffaz",
        whatsapp: "0812-3456-7890",
        message: "Kami ingin menjadwalkan sesi demo untuk 120 santri.",
      });
      expect(full).toBe(
        "Topik: Permintaan Demo\nLembaga: Ponpes Darul Huffaz\nWhatsApp: 0812-3456-7890\n\nKami ingin menjadwalkan sesi demo untuk 120 santri."
      );

      const minimal = formatContactPayloadMessage({
        message: "   Halo tim HalaqahId   ",
      });
      expect(minimal).toBe("Halo tim HalaqahId");

      const longMsg = formatContactPayloadMessage({
        topic: "Dukungan Teknis",
        message: "a".repeat(2500),
      });
      expect(longMsg.length).toBe(2000);
    });
  });
});
