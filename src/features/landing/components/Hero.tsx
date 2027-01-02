import React from "react";
import { Link } from "react-router-dom";
import { Check } from "lucide-react";
import { HeroDashboardMockup } from "./hero/HeroDashboardMockup";
import { HERO_TRUST_INDICATORS, splitHeroHeadline } from "./hero/hero-data";

export interface HeroProps {
  title?: string;
  subtitle?: string;
  keyword?: string;
  hasFeaturesSection?: boolean;
}

export const Hero: React.FC<HeroProps> = ({
  title = "Mengelola Halaqah, Lebih Mudah dan Terarah",
  subtitle = "Satu sistem tenang dan terstruktur untuk mencatat kehadiran, setoran hafalan via mushaf digital, ujian tahfidz, hingga laporan otomatis ke orang tua santri.",
  keyword = "Platform Manajemen Halaqah & Tahfidz",
  hasFeaturesSection = true,
}) => {
  const { leading, accent } = splitHeroHeadline(title);

  return (
    <section className="bg-[var(--pub-bg)] text-[var(--pub-ink)]">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-6 lg:px-8 xl:px-0 pt-12 pb-16 lg:pt-16 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,512px)_minmax(0,638px)] lg:justify-between gap-10 lg:gap-12 items-center">
          {/* Left Copy Column */}
          <div className="flex flex-col items-start text-left space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full bg-[var(--pub-meadow)] px-4 py-2 text-[12px] leading-[16px] font-semibold text-[var(--pub-moss)]">
              <span
                className="w-2 h-2 rounded-full bg-[var(--pub-brand)] shrink-0"
                aria-hidden="true"
              />
              {keyword}
            </span>

            <h1 className="text-[36px] leading-[44px] sm:text-[44px] sm:leading-[52px] lg:text-[48px] lg:leading-[56px] font-semibold tracking-[-0.02em] text-[var(--pub-ink)]">
              <span className="block">{leading}</span>
              {accent ? (
                <span className="block text-[var(--pub-moss)]">{accent}</span>
              ) : null}
            </h1>

            <p className="mt-0 text-[14px] leading-[22px] text-[var(--pub-slate)] max-w-[512px]">
              {subtitle}
            </p>

            <div className="pt-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
              <Link
                to="/register-tenant"
                className="inline-flex items-center justify-center h-11 px-6 rounded-[8px] bg-[var(--pub-brand)] hover:bg-[var(--pub-brand-hover)] text-white text-[14px] leading-[20px] font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pub-brand)] focus-visible:ring-offset-2"
              >
                Mulai Uji Coba Gratis
              </Link>

              {hasFeaturesSection ? (
                <a
                  href="#fitur"
                  className="inline-flex items-center justify-center h-11 px-5 rounded-[8px] border border-[var(--pub-border)] bg-[var(--pub-bg)] hover:bg-[var(--pub-surface)] text-[var(--pub-ink)] text-[14px] leading-[20px] font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pub-brand)]"
                >
                  Pelajari Fitur Utama
                </a>
              ) : (
                <Link
                  to="/features"
                  className="inline-flex items-center justify-center h-11 px-5 rounded-[8px] border border-[var(--pub-border)] bg-[var(--pub-bg)] hover:bg-[var(--pub-surface)] text-[var(--pub-ink)] text-[14px] leading-[20px] font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pub-brand)]"
                >
                  Pelajari Fitur Utama
                </Link>
              )}
            </div>

            <div className="w-full pt-5 border-t border-[var(--pub-border)] flex flex-wrap items-center gap-x-4 gap-y-2.5 text-[12px] leading-[16px] font-medium text-[var(--pub-slate)]">
              {HERO_TRUST_INDICATORS.map((item) => (
                <div key={item} className="inline-flex items-center gap-2">
                  <Check
                    className="w-3.5 h-3.5 text-[var(--pub-brand)] shrink-0"
                    strokeWidth={2.2}
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right Dashboard Window */}
          <div className="w-full">
            <HeroDashboardMockup />
          </div>
        </div>
      </div>
    </section>
  );
};
