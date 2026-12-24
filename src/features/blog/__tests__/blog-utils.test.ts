import { describe, it, expect } from "vitest";
import {
  assignHeadingIdsFromHtml,
  buildPaginationPages,
  formatBlogDate,
  normalizeBlogPage,
} from "../utils/blogUtils";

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
});
