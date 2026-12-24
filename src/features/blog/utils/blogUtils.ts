import DOMPurify from "dompurify";

export interface TocItem {
  id: string;
  text: string;
}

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
