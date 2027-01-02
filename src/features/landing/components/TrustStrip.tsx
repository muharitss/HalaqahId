import React from "react";
import { Link } from "react-router-dom";

const INSTITUTIONS = [
  { label: "Pondok Pesantren", href: "/aplikasi-pondok-pesantren" },
  { label: "Rumah Tahfidz", href: "/aplikasi-rumah-tahfidz" },
  { label: "Sekolah Islam Terpadu", href: "/aplikasi-tahfidz" },
  { label: "TPQ & Madrasah", href: "/aplikasi-tpq" },
] as const;

export const TrustStrip: React.FC = () => {
  return (
    <section
      aria-label="Jenis lembaga yang didukung"
      className="bg-[var(--pub-surface)] border-y border-[var(--pub-border)] py-6"
    >
      <div className="max-w-[1200px] mx-auto px-5 sm:px-6 lg:px-8 xl:px-0 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <span className="text-[12px] leading-[16px] font-semibold text-[var(--pub-slate)] shrink-0">
          Dirancang untuk lembaga tahfidz
        </span>

        <div className="flex flex-wrap items-center gap-3">
          {INSTITUTIONS.map((item) => (
            <Link
              key={item.href}
              to={item.href}
              className="inline-flex items-center justify-center rounded-[8px] border border-[var(--pub-border)] bg-[var(--pub-bg)] hover:border-[var(--pub-brand)] hover:text-[var(--pub-moss)] px-4 py-2 text-[14px] leading-[20px] font-semibold text-[var(--pub-ink)] transition-colors whitespace-nowrap"
            >
              {item.label}
            </Link>
          ))}
        </div>

        <span className="inline-flex self-start lg:self-auto items-center rounded-full bg-[var(--pub-meadow)] px-3 py-2 text-[12px] leading-[16px] font-semibold text-[var(--pub-moss)] whitespace-nowrap shrink-0">
          Mushaf 15 Baris · Mode Offline PWA
        </span>
      </div>
    </section>
  );
};
