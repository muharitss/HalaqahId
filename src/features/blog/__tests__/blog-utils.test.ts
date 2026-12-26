import { describe, it, expect } from "vitest";
import {
  assignHeadingIdsFromHtml,
  buildPaginationPages,
  formatBlogDate,
  generateSlug,
  getAuthorInitials,
  hasMeaningfulHtmlContent,
  normalizeBlogPage,
  runBlogSeoAudit,
  sanitizeSlugInput,
  splitFeaturedPost,
} from "../utils/blogUtils";
import type { BlogPostSummary } from "../api/services/blogService";

describe("blogUtils", () => {
  describe("normalizeBlogPage", () => {
    it("defaults invalid, zero, or negative values to 1", () => {
      expect(normalizeBlogPage(null)).toBe(1);
      expect(normalizeBlogPage("")).toBe(1);
      expect(normalizeBlogPage("0")).toBe(1);
      expect(normalizeBlogPage("-3")).toBe(1);
      expect(normalizeBlogPage("abc")).toBe(1);
    });

    it("parses valid positive integer pages", () => {
      expect(normalizeBlogPage("1")).toBe(1);
      expect(normalizeBlogPage("4")).toBe(4);
    });
  });

  describe("buildPaginationPages", () => {
    it("returns empty array when totalPages <= 0", () => {
      expect(buildPaginationPages(1, 0)).toEqual([]);
    });

    it("returns all pages when totalPages <= maxVisible", () => {
      expect(buildPaginationPages(1, 3, 5)).toEqual([1, 2, 3]);
    });

    it("returns sliding window capped at maxVisible", () => {
      expect(buildPaginationPages(1, 12, 5)).toEqual([1, 2, 3, 4, 5]);
      expect(buildPaginationPages(6, 12, 5)).toEqual([4, 5, 6, 7, 8]);
      expect(buildPaginationPages(12, 12, 5)).toEqual([8, 9, 10, 11, 12]);
    });
  });

  describe("formatBlogDate", () => {
    it("returns empty string for missing or invalid date", () => {
      expect(formatBlogDate(null)).toBe("");
      expect(formatBlogDate("")).toBe("");
      expect(formatBlogDate("not-a-date")).toBe("");
    });

    it("formats valid ISO dates in Indonesian locale", () => {
      const formatted = formatBlogDate("2026-07-14T10:00:00.000Z", "long");
      expect(formatted).toContain("2026");
      expect(formatted).toContain("Juli");
    });
  });

  describe("assignHeadingIdsFromHtml", () => {
    it("preserves existing h2 id and keeps TOC aligned with HTML", () => {
      const raw =
        '<h2 id="pengantar">Pengantar</h2><p>Isi</p><h2><b>Langkah</b> Kedua</h2>';
      const { html, toc } = assignHeadingIdsFromHtml(raw);

      expect(toc).toEqual([
        { id: "pengantar", text: "Pengantar" },
        { id: "heading-1", text: "Langkah Kedua" },
      ]);
      expect(html).toContain('<h2 id="pengantar">Pengantar</h2>');
      expect(html).toContain('<h2 id="heading-1"><b>Langkah</b> Kedua</h2>');
    });
  });

  describe("generateSlug & sanitizeSlugInput", () => {
    it("trims whitespace and strips leading/trailing dashes on generateSlug", () => {
      expect(generateSlug("  Tips & Trik!  ")).toBe("tips-trik");
      expect(generateSlug("---Hello   World---")).toBe("hello-world");
    });

    it("preserves trailing hyphen while typing in sanitizeSlugInput", () => {
      expect(sanitizeSlugInput("tips-")).toBe("tips-");
      expect(sanitizeSlugInput("tips tahfidz ")).toBe("tips-tahfidz-");
      expect(sanitizeSlugInput("Tips--Trik!")).toBe("tips-trik");
    });
  });

  describe("hasMeaningfulHtmlContent", () => {
    it("rejects empty tags and whitespace-only HTML", () => {
      expect(hasMeaningfulHtmlContent("")).toBe(false);
      expect(hasMeaningfulHtmlContent("<p></p>")).toBe(false);
      expect(hasMeaningfulHtmlContent("<p>  &nbsp; </p>")).toBe(false);
      expect(hasMeaningfulHtmlContent("<p>Halo santri</p>")).toBe(true);
    });
  });

  describe("runBlogSeoAudit", () => {
    it("flags images missing alt text even when another image has alt text", () => {
      const result = runBlogSeoAudit({
        title: "Panduan Tahfidz",
        metaTitle: "Panduan Lengkap Tahfidz Al-Quran untuk Pemula",
        metaDesc:
          "Pelajari panduan lengkap menghafal Al-Quran secara terstruktur dengan metode mutqin dan evaluasi rutin.",
        canonicalUrl: "https://halaqah-id.vercel.app/blog/panduan-tahfidz",
        thumbnail: "https://example.com/thumb.jpg",
        content: '<p><img src="a.jpg" alt="Santri"><img src="b.jpg"></p>',
        targetKeyword: "",
      });

      expect(result.warnings.some((w) => w.includes("1 gambar"))).toBe(true);
      expect(result.passes.some((p) => p.includes("Semua gambar"))).toBe(false);
    });
  });

  describe("getAuthorInitials", () => {
    it("skips honorific prefixes and returns two uppercase initials", () => {
      expect(getAuthorInitials("Ust. Farhan Hakim")).toBe("FH");
      expect(getAuthorInitials("Ustadzah Aisyah Rahma")).toBe("AR");
      expect(getAuthorInitials("Ahmad Naufal")).toBe("AN");
    });

    it("handles single words and missing values", () => {
      expect(getAuthorInitials("Admin")).toBe("AD");
      expect(getAuthorInitials("")).toBe("HA");
      expect(getAuthorInitials(null)).toBe("HA");
    });
  });

  describe("splitFeaturedPost", () => {
    const samplePosts: BlogPostSummary[] = [
      { id_post: 1, title: "Post 1", slug: "post-1", reading_time: 4 },
      { id_post: 2, title: "Post 2", slug: "post-2", reading_time: 6, featured: true },
      { id_post: 3, title: "Post 3", slug: "post-3", reading_time: 5 },
    ];

    it("prioritizes post marked featured on page 1 without filters", () => {
      const result = splitFeaturedPost(samplePosts, { hasActiveFilter: false, page: 1 });
      expect(result.featuredPost?.id_post).toBe(2);
      expect(result.gridPosts.map((p) => p.id_post)).toEqual([1, 3]);
    });

    it("falls back to first post when none is marked featured", () => {
      const plain = samplePosts.map((p) => ({ ...p, featured: false }));
      const result = splitFeaturedPost(plain, { hasActiveFilter: false, page: 1 });
      expect(result.featuredPost?.id_post).toBe(1);
      expect(result.gridPosts.map((p) => p.id_post)).toEqual([2, 3]);
    });

    it("returns null featured post when filtered, paginated, or empty", () => {
      expect(splitFeaturedPost(samplePosts, { hasActiveFilter: true, page: 1 })).toEqual({
        featuredPost: null,
        gridPosts: samplePosts,
      });
      expect(splitFeaturedPost(samplePosts, { hasActiveFilter: false, page: 2 })).toEqual({
        featuredPost: null,
        gridPosts: samplePosts,
      });
      expect(splitFeaturedPost([], { hasActiveFilter: false, page: 1 })).toEqual({
        featuredPost: null,
        gridPosts: [],
      });
    });
  });
});
