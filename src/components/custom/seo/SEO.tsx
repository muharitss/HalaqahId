import React from "react";
import { Helmet } from "react-helmet-async";
import { usePublicSeoSettings } from "./usePublicSeoSettings";
import { getSiteOrigin, isSafeAssetUrl, normalizeLandingPath } from "./seo-utils";
import { useOptionalTenant } from "@/store/tenant-context";
import { normalizeHexColor } from "@/utils/brand-theme";

export interface SEOProps {
  title?: string;
  description?: string;
  keywords?: string;
  canonical?: string;
  robots?: string;
  author?: string;
  ogType?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  ogUrl?: string;
  twitterCard?: string;
  twitterTitle?: string;
  twitterDescription?: string;
  twitterImage?: string;
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
  language?: string;
  themeColor?: string;
}

function parseOrganizationSchema(
  rawSchema?: string,
  socialLinksRaw?: string,
  logoRaw?: string
): Record<string, unknown> | null {
  if (!rawSchema) return null;
  try {
    const parsed = JSON.parse(rawSchema);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    if (Object.keys(parsed).length === 0) return null;

    const schema: Record<string, unknown> = { ...parsed };
    if (!schema.logo && isSafeAssetUrl(logoRaw)) {
      schema.logo = logoRaw!.trim();
    }
    if (!schema.sameAs && socialLinksRaw) {
      const links = JSON.parse(socialLinksRaw);
      if (Array.isArray(links) && links.length > 0) {
        schema.sameAs = links;
      }
    }
    return schema;
  } catch {
    return null;
  }
}

export const SEO: React.FC<SEOProps> = ({
  title,
  description,
  keywords,
  canonical,
  robots = "index, follow",
  author = "Halaqah ID Team",
  ogType = "website",
  ogTitle,
  ogDescription,
  ogImage,
  ogUrl,
  twitterCard = "summary_large_image",
  twitterTitle,
  twitterDescription,
  twitterImage,
  jsonLd,
  language = "id",
  themeColor,
}) => {
  const { data: settings } = usePublicSeoSettings();
  const tenantCtx = useOptionalTenant();
  const brand = tenantCtx?.brand;
  const brandAppName = brand?.nama_aplikasi?.trim() || null;
  const brandPrimary = normalizeHexColor(brand?.warna_primer);
  const effectiveSiteName = brandAppName || "Halaqah ID";
  const effectiveThemeColor = themeColor || brandPrimary || "#0284c7";

  const resolvedTitle = title || settings?.seo_site_title || effectiveSiteName;
  const resolvedDescription =
    description ||
    settings?.seo_default_description ||
    "Aplikasi manajemen halaqah, monitoring perkembangan hafalan santri, dan administrasi tahfidz modern.";
  const resolvedKeywords =
    keywords ||
    settings?.seo_default_keywords ||
    "aplikasi halaqah, aplikasi tahfidz, monitoring hafalan, administrasi tahfidz, tahfidz quran";

  const finalTitle = brandAppName
    ? resolvedTitle.includes(brandAppName)
      ? resolvedTitle
      : `${brandAppName} - ${resolvedTitle}`
    : resolvedTitle.startsWith("Halaqah ID")
    ? resolvedTitle
    : resolvedTitle.includes("Halaqah ID")
    ? resolvedTitle
    : `Halaqah ID - ${resolvedTitle}`;

  const siteOrigin = getSiteOrigin();
  const cleanPath =
    typeof window !== "undefined" ? normalizeLandingPath(window.location.pathname) : "/";
  const safeCanonicalProp = isSafeAssetUrl(canonical) ? canonical!.trim() : null;
  const currentUrl = safeCanonicalProp || `${siteOrigin}${cleanPath}`;

  const fallbackOgFromSettings = isSafeAssetUrl(settings?.seo_og_image_default)
    ? settings!.seo_og_image_default!.trim()
    : null;
  const fallbackTwitterFromSettings = isSafeAssetUrl(settings?.seo_twitter_image_default)
    ? settings!.seo_twitter_image_default!.trim()
    : null;

  const safeOgProp = isSafeAssetUrl(ogImage) ? ogImage!.trim() : null;
  const safeTwitterProp = isSafeAssetUrl(twitterImage) ? twitterImage!.trim() : null;

  const defaultOgImage =
    safeOgProp || fallbackOgFromSettings || `${siteOrigin}/og-image-default.png`;
  const defaultTwitterImage =
    safeTwitterProp || fallbackTwitterFromSettings || defaultOgImage;

  const resolvedJsonLd =
    jsonLd ||
    parseOrganizationSchema(
      settings?.seo_organization_schema,
      settings?.seo_social_links,
      settings?.seo_logo
    );

  return (
    <Helmet>
      {/* HTML Language */}
      <html lang={language} />

      {/* Basic Metadata */}
      <title>{finalTitle}</title>
      <meta name="description" content={resolvedDescription} />
      <meta name="keywords" content={resolvedKeywords} />
      <meta name="author" content={author} />
      <meta name="robots" content={robots} />
      <link rel="canonical" href={currentUrl} />
      <meta name="theme-color" content={effectiveThemeColor} />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />

      {/* Open Graph Tags */}
      <meta property="og:site_name" content={effectiveSiteName} />
      <meta property="og:type" content={ogType} />
      <meta property="og:title" content={ogTitle || finalTitle} />
      <meta property="og:description" content={ogDescription || resolvedDescription} />
      <meta property="og:image" content={defaultOgImage} />
      <meta property="og:url" content={ogUrl || currentUrl} />

      {/* Twitter Card Tags */}
      <meta name="twitter:card" content={twitterCard} />
      <meta name="twitter:title" content={twitterTitle || ogTitle || finalTitle} />
      <meta name="twitter:description" content={twitterDescription || ogDescription || resolvedDescription} />
      <meta name="twitter:image" content={defaultTwitterImage} />

      {/* JSON-LD Structured Data */}
      {resolvedJsonLd && (
        <script type="application/ld+json">
          {JSON.stringify(resolvedJsonLd)}
        </script>
      )}
    </Helmet>
  );
};
