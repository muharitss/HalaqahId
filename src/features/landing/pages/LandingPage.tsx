import { useMemo } from "react";
import { useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { landingService } from "../api";
import { SEO } from "@/components/custom/seo/SEO";
import { Header } from "../components/Header";
import { Hero } from "../components/Hero";
import { Description } from "../components/Description";
import { Features } from "../components/Features";
import { Advantages } from "../components/Advantages";
import { HowItWorks } from "../components/HowItWorks";
import { Testimonials } from "../components/Testimonials";
import { FaqSection } from "../components/FaqSection";
import { BlogPreview } from "../components/BlogPreview";
import { CtaSection } from "../components/CtaSection";
import { Footer } from "../components/Footer";
import {
  resolveLandingHeroContent,
  resolveVisibleLandingSections,
  type LandingSectionKey,
  type LandingSectionRecord,
} from "../constants/seo-landings";

export default function LandingPage() {
  const location = useLocation();

  const { data: sectionsList } = useQuery<LandingSectionRecord[]>({
    queryKey: ["landing-sections"],
    queryFn: async () => {
      const res = await landingService.getSections();
      if (res && res.success && Array.isArray(res.data)) {
        return res.data as LandingSectionRecord[];
      }
      return [];
    },
    staleTime: 60_000,
    retry: 1,
  });

  const dbSections = useMemo(() => {
    const map: Record<string, LandingSectionRecord> = {};
    if (sectionsList) {
      for (const sec of sectionsList) {
        map[sec.section_key] = sec;
      }
    }
    return map;
  }, [sectionsList]);

  const { config, heroTitle, heroSubtitle, pageTitle } = resolveLandingHeroContent(
    location.pathname,
    dbSections
  );

  const visibleSections = useMemo(
    () => resolveVisibleLandingSections(sectionsList),
    [sectionsList]
  );

  const hasFeaturesSection = visibleSections.some((item) => item.key === "features");

  const renderSection = (key: LandingSectionKey, section?: LandingSectionRecord) => {
    const normalizedSection = section
      ? {
          title: section.title ?? undefined,
          subtitle: section.subtitle ?? undefined,
          content: section.content,
        }
      : undefined;

    switch (key) {
      case "description":
        return <Description key={key} section={normalizedSection} />;
      case "advantages":
        return <Advantages key={key} section={normalizedSection} />;
      case "features":
        return <Features key={key} section={normalizedSection} />;
      case "howitworks":
        return <HowItWorks key={key} section={normalizedSection} />;
      case "testimonials":
        return <Testimonials key={key} section={normalizedSection} />;
      case "faq":
        return <FaqSection key={key} section={normalizedSection} />;
      case "blogpreview":
        return <BlogPreview key={key} section={normalizedSection} />;
      case "cta":
        return <CtaSection key={key} section={normalizedSection} />;
    }
  };

  return (
    <div className="flex flex-col min-h-screen text-foreground bg-background font-sans">
      <SEO
        title={pageTitle}
        description={config.metaDesc}
        keywords={`${config.keyword.toLowerCase()}, aplikasi halaqah, aplikasi tahfidz, monitoring hafalan, setoran hafalan quran`}
      />

      <Header />

      <main className="flex-1">
        <Hero
          title={heroTitle}
          subtitle={heroSubtitle}
          keyword={config.keyword}
          hasFeaturesSection={hasFeaturesSection}
        />

        {visibleSections.map(({ key, section }) => renderSection(key, section))}
      </main>

      <Footer />
    </div>
  );
}
