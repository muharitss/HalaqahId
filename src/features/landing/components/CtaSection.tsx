import React from "react";
import { Link } from "react-router-dom";

interface CtaSectionProps {
  section?: {
    title?: string;
    subtitle?: string;
  };
}

export const CtaSection: React.FC<CtaSectionProps> = ({ section }) => {
  const titleText =
    section?.title || "Mulai Transformasi Digital Program Tahfidz Lembaga Anda";
  const subtitleText =
    section?.subtitle ||
    "Tinggalkan pencatatan manual yang rawan hilang. Wujudkan administrasi tahfidz yang tertib, aman, dan transparan bersama HalaqahId.";

  return (
    <section className="bg-[var(--pub-bg)] pt-14 pb-16 lg:pt-16 lg:pb-20">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-6 lg:px-8 xl:px-0">
        <div className="rounded-[20px] bg-[var(--pub-dark-bg)] border border-[var(--pub-dark-border)] px-6 py-12 sm:px-12 lg:px-20 lg:py-16 flex flex-col items-center text-center space-y-5">
          <span className="inline-flex items-center rounded-full bg-[var(--pub-dark-surface)] border border-[var(--pub-dark-border)] px-4 py-2 text-[12px] leading-[16px] font-semibold text-[var(--pub-dark-accent)]">
            Siap Memulai dalam 5 Menit
          </span>

          <h2 className="text-[28px] leading-[36px] sm:text-[32px] sm:leading-[40px] font-semibold tracking-[-0.02em] text-[var(--pub-dark-ink)] max-w-[720px]">
            {titleText}
          </h2>

          <p className="mt-0 text-[14px] leading-[22px] text-[var(--pub-dark-muted)] max-w-[620px]">
            {subtitleText}
          </p>

          <div className="pt-1 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 w-full sm:w-auto">
            <Link
              to="/register-tenant"
              className="inline-flex items-center justify-center h-11 px-6 rounded-[8px] bg-[var(--pub-brand)] hover:bg-[var(--pub-brand-hover)] text-white text-[14px] leading-[20px] font-semibold transition-colors whitespace-nowrap"
            >
              Mulai Uji Coba Gratis 14 Hari
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center justify-center h-11 px-6 rounded-[8px] bg-[var(--pub-dark-surface)] hover:bg-[var(--pub-dark-border)] border border-[var(--pub-dark-border)] text-[var(--pub-dark-ink)] text-[14px] leading-[20px] font-medium transition-colors whitespace-nowrap"
            >
              Jadwalkan Demo
            </Link>
          </div>

          <p className="mt-0 text-[12px] leading-[16px] text-[var(--pub-dark-muted)]">
            Gratis panduan migrasi data santri dari Excel untuk seluruh lembaga baru
          </p>
        </div>
      </div>
    </section>
  );
};
