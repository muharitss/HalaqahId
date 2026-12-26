import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import {
  isSafeInternalPath,
  normalizeLandingPath,
} from "@/components/custom/seo/seo-utils";
import { seoService } from "@/features/landing/api";
import {
  getBlogErrorStatus,
  useBlogPostDetailQuery,
} from "../api";
import { parseBlogContentWithToc } from "../utils/blogUtils";
import type { SharePlatform } from "../components/public/BlogDetailShareBar";

export function useBlogDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [activeHeadingId, setActiveHeadingId] = useState("");
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [slug]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const postQuery = useBlogPostDetailQuery(slug);

  const isNotFound =
    getBlogErrorStatus(postQuery.error) === 404 ||
    (postQuery.isSuccess && (!postQuery.data?.success || !postQuery.data.data?.post));

  useEffect(() => {
    if (!isNotFound) return;
    let cancelled = false;
    const resolveRedirectOrNotFound = async () => {
      if (slug) {
        try {
          const fromPath = normalizeLandingPath(`/blog/${slug}`);
          const checkRes = await seoService.checkRedirect(fromPath);
          const target = checkRes?.data?.to_path;
          if (
            !cancelled &&
            target &&
            isSafeInternalPath(target) &&
            normalizeLandingPath(target) !== fromPath
          ) {
            navigate(target, { replace: true });
            return;
          }
        } catch {
          // Fall through to 404
        }
      }
      if (!cancelled) {
        navigate("/404", { replace: true });
      }
    };
    resolveRedirectOrNotFound();
    return () => {
      cancelled = true;
    };
  }, [isNotFound, navigate, slug]);

  const postContent = postQuery.data?.data?.post?.content || "";
  const { html: parsedHtml, toc } = useMemo(
    () => parseBlogContentWithToc(postContent),
    [postContent]
  );

  useEffect(() => {
    if (toc.length === 0) {
      setActiveHeadingId("");
      return;
    }

    setActiveHeadingId(toc[0].id);

    if (typeof IntersectionObserver === "undefined") return;

    const elements = toc
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0 && visible[0].target.id) {
          setActiveHeadingId(visible[0].target.id);
        }
      },
      {
        rootMargin: "-96px 0px -65% 0px",
        threshold: [0, 1],
      }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [toc, parsedHtml]);

  const scrollToHeading = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    setActiveHeadingId(id);
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const shareLink = async (platform: SharePlatform) => {
    const url = encodeURIComponent(window.location.href);
    const title = encodeURIComponent(postQuery.data?.data?.post?.title || "");

    let shareUrl = "";
    switch (platform) {
      case "wa":
        shareUrl = `https://api.whatsapp.com/send?text=${title}%20${url}`;
        break;
      case "fb":
        shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${url}`;
        break;
      case "tw":
        shareUrl = `https://twitter.com/intent/tweet?url=${url}&text=${title}`;
        break;
      case "copy":
        try {
          await navigator.clipboard.writeText(window.location.href);
          setCopied(true);
          if (copyTimerRef.current !== null) {
            window.clearTimeout(copyTimerRef.current);
          }
          copyTimerRef.current = window.setTimeout(() => setCopied(false), 2000);
          toast.success("Tautan berhasil disalin ke clipboard");
        } catch {
          toast.error("Gagal menyalin tautan. Silakan salin manual dari address bar.");
        }
        return;
    }

    if (shareUrl) {
      window.open(shareUrl, "_blank", "noopener,noreferrer");
    }
  };

  return {
    postQuery,
    isNotFound,
    parsedHtml,
    toc,
    activeHeadingId,
    copied,
    scrollToHeading,
    shareLink,
  };
}
