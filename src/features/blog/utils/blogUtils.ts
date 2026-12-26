import DOMPurify from "dompurify";
import type { BlogPostSummary } from "../api/services/blogService";

export interface TocItem {
  id: string;
  text: string;
}

const AUTHOR_HONORIFICS = new Set([
  "ust",
  "ust.",
  "ustadz",
  "ustadzah",
  "kh",
  "kh.",
  "h",
  "h.",
  "hj",
  "hj.",
  "dr",
  "dr.",
]);

export const getAuthorInitials = (name?: string | null): string => {
  const cleaned = (name || "").trim();
  if (!cleaned) return "HA";

  const words = cleaned.split(/\s+/).filter(Boolean);
  const meaningful = words.filter((w) => !AUTHOR_HONORIFICS.has(w.toLowerCase()));
  const source = meaningful.length > 0 ? meaningful : words;

  if (source.length === 1) {
    return source[0].slice(0, 2).toUpperCase();
  }

  return `${source[0][0]}${source[1][0]}`.toUpperCase();
};

export const splitFeaturedPost = (
  posts: BlogPostSummary[],
  options: { hasActiveFilter: boolean; page: number }
): { featuredPost: BlogPostSummary | null; gridPosts: BlogPostSummary[] } => {
  if (options.hasActiveFilter || options.page > 1 || posts.length === 0) {
    return { featuredPost: null, gridPosts: posts };
  }

  const featuredPost = posts.find((post) => post.featured) ?? posts[0];
  const gridPosts = posts.filter((post) => post.id_post !== featuredPost.id_post);

  return { featuredPost, gridPosts };
};

const YOUTUBE_EMBED_RE =
  /^https:\/\/(www\.)?(youtube\.com|youtube-nocookie\.com)\/embed\/[A-Za-z0-9_-]+(\?[^"'\s]*)?$/;

let hooksRegistered = false;

const ensureDomPurifyHooks = () => {
  if (hooksRegistered || typeof window === "undefined") return;
  DOMPurify.addHook("uponSanitizeElement", (node, data) => {
    if (data.tagName === "iframe") {
      const el = node as Element;
      const src = el.getAttribute("src") || "";
      if (!YOUTUBE_EMBED_RE.test(src)) {
        el.parentNode?.removeChild(el);
      }
    }
  });
  hooksRegistered = true;
};

export const sanitizeBlogHtml = (htmlContent: string): string => {
  if (!htmlContent) return "";
  if (typeof window === "undefined") return "";
  ensureDomPurifyHooks();
  return DOMPurify.sanitize(htmlContent, {
    ADD_TAGS: ["iframe"],
    ADD_ATTR: [
      "allow",
      "allowfullscreen",
      "frameborder",
      "target",
      "rel",
      "data-youtube-video",
    ],
  });
};

export const assignHeadingIdsFromHtml = (
  htmlContent: string
): { html: string; toc: TocItem[] } => {
  const toc: TocItem[] = [];
  let idx = 0;

  const html = htmlContent.replace(
    /<h2(\b[^>]*)>([\s\S]*?)<\/h2>/gi,
    (_match, rawAttrs: string, innerHtml: string) => {
      const idMatch = rawAttrs.match(/\bid\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
      const existingId = (idMatch?.[1] || idMatch?.[2] || idMatch?.[3] || "").trim();
      const id = existingId || `heading-${idx}`;
      const text = innerHtml.replace(/<[^>]*>/g, "").trim();
      idx += 1;
      toc.push({ id, text });

      if (existingId) {
        return `<h2${rawAttrs}>${innerHtml}</h2>`;
      }
      return `<h2${rawAttrs} id="${id}">${innerHtml}</h2>`;
    }
  );

  return { html, toc };
};

/**
 * Sanitasi HTML artikel dan bangun daftar isi (TOC) dalam satu kali parse.
 * Mempertahankan `id` bawaan heading `<h2>` agar tautan TOC selalu cocok.
 */
export const parseBlogContentWithToc = (
  htmlContent: string
): { html: string; toc: TocItem[] } => {
  if (!htmlContent) return { html: "", toc: [] };
  const sanitized = sanitizeBlogHtml(htmlContent);

  if (typeof DOMParser === "undefined") {
    return assignHeadingIdsFromHtml(sanitized);
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(sanitized, "text/html");
  const headings = doc.querySelectorAll("h2");
  const toc: TocItem[] = [];

  headings.forEach((heading, idx) => {
    const id = heading.id || `heading-${idx}`;
    heading.id = id;
    toc.push({ id, text: heading.textContent?.trim() || "" });
  });

  return { html: doc.body.innerHTML, toc };
};

export const formatBlogDate = (
  dateStr?: string | null,
  monthStyle: "short" | "long" = "short"
): string => {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: monthStyle,
    year: "numeric",
  });
};

export const normalizeBlogPage = (raw: string | null): number => {
  const parsed = Number.parseInt(raw || "1", 10);
  if (!Number.isFinite(parsed) || parsed < 1) return 1;
  return parsed;
};

export const buildPaginationPages = (
  currentPage: number,
  totalPages: number,
  maxVisible = 5
): number[] => {
  if (totalPages <= 0) return [];
  const safeTotal = Math.floor(totalPages);
  const safeCurrent = Math.min(safeTotal, Math.max(1, Math.floor(currentPage)));
  const windowSize = Math.min(safeTotal, Math.max(1, Math.floor(maxVisible)));

  let start = Math.max(1, safeCurrent - Math.floor(windowSize / 2));
  const end = Math.min(safeTotal, start + windowSize - 1);
  start = Math.max(1, end - windowSize + 1);

  const pages: number[] = [];
  for (let p = start; p <= end; p += 1) {
    pages.push(p);
  }
  return pages;
};

export const sanitizeSlugInput = (val: string): string => {
  return val
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
};

export const generateSlug = (val: string): string => {
  return sanitizeSlugInput(val.trim()).replace(/^-+|-+$/g, "");
};

export const hasMeaningfulHtmlContent = (html: string): boolean => {
  if (!html) return false;
  const text = html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > 0;
};

export interface BlogSeoAuditInput {
  title: string;
  metaTitle: string;
  metaDesc: string;
  canonicalUrl: string;
  thumbnail: string;
  content: string;
  targetKeyword: string;
}

export interface BlogSeoAuditResult {
  score: number;
  warnings: string[];
  passes: string[];
}

export const runBlogSeoAudit = ({
  title,
  metaTitle,
  metaDesc,
  canonicalUrl,
  thumbnail,
  content,
  targetKeyword,
}: BlogSeoAuditInput): BlogSeoAuditResult => {
  const warnings: string[] = [];
  const passes: string[] = [];

  if (!metaTitle) {
    warnings.push("Meta Title belum diisi (menggunakan judul artikel default)");
  } else if (metaTitle.length < 30) {
    warnings.push("Meta Title terlalu pendek (< 30 karakter)");
  } else if (metaTitle.length > 60) {
    warnings.push("Meta Title terlalu panjang (> 60 karakter)");
  } else {
    passes.push("Panjang Meta Title optimal");
  }

  if (!metaDesc) {
    warnings.push("Meta Description belum diisi");
  } else if (metaDesc.length < 80) {
    warnings.push("Meta Description terlalu pendek (< 80 karakter)");
  } else if (metaDesc.length > 160) {
    warnings.push("Meta Description terlalu panjang (> 160 karakter)");
  } else {
    passes.push("Panjang Meta Description optimal");
  }

  if (!title) {
    warnings.push("Tidak ada Judul Utama / H1");
  } else {
    passes.push("Struktur H1 terdeteksi");
  }

  if (!canonicalUrl) {
    warnings.push("Canonical URL kosong (otomatis fallback ke URL artikel)");
  } else {
    passes.push("Canonical URL dikonfigurasi");
  }

  if (!thumbnail) {
    warnings.push("Featured Image / Thumbnail kosong");
  } else {
    passes.push("Featured Image terlampir");
  }

  if (content) {
    const imgTags = content.match(/<img\b[^>]*>/gi) || [];
    if (imgTags.length > 0) {
      const missingAltCount = imgTags.filter((tag) => {
        const altMatch = tag.match(/\balt\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
        const altValue = (altMatch?.[1] ?? altMatch?.[2] ?? altMatch?.[3] ?? "").trim();
        return altValue.length === 0;
      }).length;
      if (missingAltCount > 0) {
        warnings.push(
          `Terdapat ${missingAltCount} gambar di konten yang tidak memiliki teks ALT`
        );
      } else {
        passes.push("Semua gambar dalam konten memiliki teks ALT");
      }
    }
  }

  if (targetKeyword.trim()) {
    const kw = targetKeyword.trim().toLowerCase();
    const titleOk = title.toLowerCase().includes(kw);
    const descOk = metaDesc.toLowerCase().includes(kw);
    const contentOk = content.toLowerCase().includes(kw);

    if (!titleOk) warnings.push(`Kata kunci "${targetKeyword}" tidak ditemukan di Judul`);
    if (!descOk) warnings.push(`Kata kunci "${targetKeyword}" tidak ditemukan di Meta Description`);
    if (!contentOk) warnings.push(`Kata kunci "${targetKeyword}" tidak ditemukan di konten artikel`);

    if (titleOk && descOk && contentOk) {
      passes.push(`Kata kunci "${targetKeyword}" dioptimasi dengan baik di semua bagian`);
    }
  }

  const totalChecks = warnings.length + passes.length;
  const score = totalChecks > 0 ? Math.round((passes.length / totalChecks) * 100) : 0;

  return { score, warnings, passes };
};
