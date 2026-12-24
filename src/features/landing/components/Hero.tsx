import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { HeroDashboardMockup } from "./hero/HeroDashboardMockup";
import { HERO_TRUST_INDICATORS, splitHeroHeadline } from "./hero/hero-data";

export interface HeroProps {
  title?: string;
  subtitle?: string;
  keyword?: string;
  hasFeaturesSection?: boolean;
}

export const Hero: React.FC<HeroProps> = ({
  title = "Mengelola Halaqah, Lebih Mudah dan Terarah.",
  subtitle = "Platform digital untuk membantu pengelolaan halaqah, santri, pengajar, dan perkembangan hafalan Al-Qur'an dalam satu tempat.",
  keyword = "Platform Manajemen Halaqah",
  hasFeaturesSection = true,
}) => {
  const { leading, accent } = splitHeroHeadline(title);

  return (
    <section className="relative overflow-hidden bg-[var(--hero-bg)] text-[var(--hero-text)] border-b border-[var(--hero-border)] font-hero-body pt-14 pb-20 sm:pt-20 sm:pb-24 lg:pt-24 lg:pb-32 transition-colors duration-300">
      {/* Subtle ambient radial lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-0 w-[680px] h-[540px] opacity-80"
        style={{ background: "var(--hero-ambient-glow)" }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 xl:gap-14 items-center">
          {/* Left Column: Editorial Copy, CTAs & Trust Indicators */}
          <div className="lg:col-span-5 flex flex-col items-center text-center lg:items-start lg:text-left">
            <Badge
              variant="outline"
              className="hero-animate-in bg-[var(--hero-soft-green)] text-[var(--hero-text)] border-[var(--hero-brand)]/25 px-3.5 py-1.5 text-xs font-medium tracking-wide rounded-full gap-2 select-none"
            >
              <span
                className="w-1.5 h-1.5 rounded-full bg-[var(--hero-brand)] shrink-0"
                aria-hidden="true"
              />
              {keyword}
            </Badge>

            <h1
              style={{ animationDelay: "80ms" }}
              className="hero-animate-in mt-6 font-hero-heading font-extrabold text-[2.25rem] sm:text-5xl lg:text-[2.75rem] xl:text-[3.35rem] leading-[1.08] tracking-[-0.03em] text-[var(--hero-text)]"
            >
              {leading}
              {accent ? (
                <>
                  {leading.endsWith(",") ? (
                    <br className="hidden sm:inline" />
                  ) : null}{" "}
                  <span className="text-[var(--hero-brand)]">{accent}</span>
                </>
              ) : null}
            </h1>

            <p
              style={{ animationDelay: "150ms" }}
              className="hero-animate-in mt-6 text-base sm:text-[17px] leading-[1.7] text-[var(--hero-text-muted)] max-w-xl"
            >
              {subtitle}
            </p>

            <div
              style={{ animationDelay: "220ms" }}
              className="hero-animate-in mt-8 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 w-full sm:w-auto"
            >
              <Button
                asChild
                size="lg"
                className="bg-[var(--hero-cta-bg)] hover:bg-[var(--hero-cta-hover)] text-white rounded-xl h-12 px-7 text-sm font-semibold shadow-[0_12px_24px_-8px_rgba(96,165,14,0.45)] hover:shadow-[0_16px_28px_-8px_rgba(96,165,14,0.55)] hover:-translate-y-0.5 transition-all duration-200 w-full sm:w-auto group"
              >
                <Link to="/register-tenant">
                  Mulai Sekarang
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
              </Button>

              <Button
                asChild
                variant="outline"
                size="lg"
                className="bg-[var(--hero-surface)] text-[var(--hero-text)] border-[var(--hero-border)] hover:bg-[var(--hero-soft-green)] hover:border-[var(--hero-brand)]/35 hover:text-[var(--hero-text)] hover:-translate-y-0.5 rounded-xl h-12 px-6 text-sm font-semibold shadow-none transition-all duration-200 w-full sm:w-auto"
              >
                {hasFeaturesSection ? (
                  <a href="#fitur">
                    Pelajari Fitur
                    <ChevronRight className="w-4 h-4 text-[var(--hero-text-muted)]" />
                  </a>
                ) : (
                  <Link to="/features">
                    Pelajari Fitur
                    <ChevronRight className="w-4 h-4 text-[var(--hero-text-muted)]" />
                  </Link>
                )}
              </Button>
            </div>

            <div
              style={{ animationDelay: "290ms" }}
              className="hero-animate-in mt-10 pt-6 border-t border-[var(--hero-border)] w-full flex flex-wrap items-center justify-center lg:justify-start gap-x-5 gap-y-2.5 text-xs font-medium text-[var(--hero-text-muted)]"
            >
              {HERO_TRUST_INDICATORS.map((item) => (
                <div key={item} className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[var(--hero-brand)] shrink-0" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column: Custom HTML/CSS Application Dashboard Mockup */}
          <div
            style={{ animationDelay: "180ms" }}
            className="lg:col-span-7 w-full hero-animate-in"
          >
            <HeroDashboardMockup />
          </div>
        </div>
      </div>
    </section>
  );
};
