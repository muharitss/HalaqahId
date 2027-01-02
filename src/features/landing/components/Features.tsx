import React from "react";
import { Link } from "react-router-dom";

interface FeaturesProps {
  section?: {
    title?: string;
    subtitle?: string;
  };
}

const WAVE_BARS = [
  { id: "w1", h: 12, active: false },
  { id: "w2", h: 20, active: true },
  { id: "w3", h: 28, active: true },
  { id: "w4", h: 16, active: false },
  { id: "w5", h: 24, active: true },
  { id: "w6", h: 32, active: true },
  { id: "w7", h: 18, active: false },
  { id: "w8", h: 26, active: true },
  { id: "w9", h: 30, active: true },
  { id: "w10", h: 14, active: false },
  { id: "w11", h: 22, active: true },
  { id: "w12", h: 16, active: false },
  { id: "w13", h: 28, active: true },
  { id: "w14", h: 12, active: false },
] as const;

const ATTENDANCE_PREVIEW = [
  {
    name: "Ahmad Naufal",
    status: "Hadir",
    className: "bg-[var(--pub-meadow)] text-[var(--pub-moss)]",
  },
  {
    name: "Sarah Amira",
    status: "Izin",
    className: "bg-[var(--pub-warn-bg)] text-[var(--pub-warn-text)]",
  },
  {
    name: "Rizky Ramadhan",
    status: "Alfa",
    className: "bg-[var(--pub-danger-bg)] text-[var(--pub-danger-text)]",
  },
] as const;

export const Features: React.FC<FeaturesProps> = ({ section }) => {
  const labelText = section?.title || "Fitur Sistem";
  const headingText =
    section?.subtitle || "Dirancang Khusus untuk Alur Kerja Kelas Tahfidz";

  return (
    <section
      id="fitur"
      className="bg-[var(--pub-surface)] border-y border-[var(--pub-border)] py-16 lg:py-20 text-left scroll-mt-20"
    >
      <div className="max-w-[1200px] mx-auto px-5 sm:px-6 lg:px-8 xl:px-0 space-y-8">
        {/* Header Row */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="max-w-[680px] space-y-3">
            <span className="inline-flex items-center rounded-full bg-[var(--pub-meadow)] px-3 py-1 text-[12px] leading-[16px] font-semibold text-[var(--pub-moss)]">
              {labelText}
            </span>
            <h2 className="text-[28px] leading-[36px] sm:text-[32px] sm:leading-[40px] font-semibold tracking-[-0.02em] text-[var(--pub-ink)]">
              {headingText}
            </h2>
          </div>

          <Link
            to="/features"
            className="inline-flex self-start sm:self-auto items-center justify-center h-10 px-5 rounded-[8px] border border-[var(--pub-border)] bg-[var(--pub-bg)] hover:bg-[var(--pub-muted)] text-[14px] leading-[20px] font-medium text-[var(--pub-ink)] transition-colors whitespace-nowrap shrink-0"
          >
            Lihat Semua Fitur
          </Link>
        </div>

        {/* Row 1: 7 / 5 asymmetric split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Card 1: Mushaf 15 Baris */}
          <div className="lg:col-span-7 rounded-[16px] bg-[var(--pub-bg)] border border-[var(--pub-border)] p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-2">
              <h3 className="text-[20px] leading-[28px] font-semibold text-[var(--pub-ink)]">
                Input Setoran dari Mushaf 15 Baris
              </h3>
              <p className="mt-0 text-[14px] leading-[22px] text-[var(--pub-slate)]">
                Muhafiz cukup memilih ayat awal dan akhir langsung pada lembar mushaf digital interaktif. Surah, halaman, dan juz tersimpan otomatis dalam hitungan detik.
              </p>
            </div>

            <div className="rounded-[12px] bg-[var(--pub-surface)] border border-[var(--pub-border)] p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[14px] leading-[20px] font-semibold text-[var(--pub-ink)]">
                  Surah Al-Baqarah · Juz 1
                </span>
                <span className="inline-flex items-center rounded-full bg-[var(--pub-meadow)] px-3 py-1 text-[12px] leading-[16px] font-semibold text-[var(--pub-moss)]">
                  Ayat 1–16 dipilih
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-[8px] bg-[var(--pub-brand)] px-4 py-2 text-[12px] leading-[16px] font-semibold text-white">
                  Sabaq
                </span>
                <span className="inline-flex items-center rounded-[8px] bg-[var(--pub-bg)] border border-[var(--pub-border)] px-4 py-2 text-[12px] leading-[16px] font-medium text-[var(--pub-slate)]">
                  Sabqi
                </span>
                <span className="inline-flex items-center rounded-[8px] bg-[var(--pub-bg)] border border-[var(--pub-border)] px-4 py-2 text-[12px] leading-[16px] font-medium text-[var(--pub-slate)]">
                  Manzil
                </span>
                <span className="inline-flex items-center rounded-full bg-[var(--pub-meadow)] px-3 py-2 text-[12px] leading-[16px] font-semibold text-[var(--pub-moss)]">
                  Mutqin · 94
                </span>
              </div>

              <div className="grid grid-cols-5 gap-2 pt-1" aria-hidden="true">
                <span className="h-1.5 rounded-full bg-[var(--pub-vivid)]" />
                <span className="h-1.5 rounded-full bg-[var(--pub-vivid)]" />
                <span className="h-1.5 rounded-full bg-[var(--pub-vivid)]" />
                <span className="h-1.5 rounded-full bg-[var(--pub-border)]" />
                <span className="h-1.5 rounded-full bg-[var(--pub-border)]" />
              </div>
            </div>
          </div>

          {/* Card 2: Tahfidz AI */}
          <div className="lg:col-span-5 rounded-[16px] bg-[var(--pub-bg)] border border-[var(--pub-border)] p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-2">
              <h3 className="text-[20px] leading-[28px] font-semibold text-[var(--pub-ink)]">
                Asisten Verifikasi Tahfidz AI
              </h3>
              <p className="mt-0 text-[14px] leading-[22px] text-[var(--pub-slate)]">
                Verifikasi rekaman bacaan santri terhadap ayat Al-Quran dan deteksi ayat mutasyabihat yang mirip.
              </p>
            </div>

            <div className="rounded-[12px] bg-[var(--pub-surface)] border border-[var(--pub-border)] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 text-[12px] leading-[16px]">
                <span className="font-semibold text-[var(--pub-ink)]">
                  Rekaman Setoran Santri
                </span>
                <span className="font-semibold text-[var(--pub-moss)] tabular-nums">
                  99,8% Cocok
                </span>
              </div>

              <div className="h-8 flex items-center justify-center gap-1.5 sm:gap-2" aria-hidden="true">
                {WAVE_BARS.map((bar) => (
                  <span
                    key={bar.id}
                    style={{ height: `${bar.h}px` }}
                    className={`w-1 rounded-full shrink-0 ${
                      bar.active ? "bg-[var(--pub-vivid)]" : "bg-[var(--pub-border)]"
                    }`}
                  />
                ))}
              </div>

              <p className="mt-0 text-[12px] leading-[16px] text-[var(--pub-slate)]">
                Rujukan: Al-Baqarah 1–5 · Deteksi mutasyabihat aktif
              </p>
            </div>
          </div>
        </div>

        {/* Row 2: 3 equal columns */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          {/* Card 3: Absensi */}
          <div className="rounded-[16px] bg-[var(--pub-bg)] border border-[var(--pub-border)] p-6 sm:p-7 flex flex-col justify-between gap-5">
            <div className="space-y-2">
              <h3 className="text-[20px] leading-[28px] font-semibold text-[var(--pub-ink)]">
                Absensi Harian Santri &amp; Muhafiz
              </h3>
              <p className="mt-0 text-[14px] leading-[22px] text-[var(--pub-slate)]">
                Catat status Hadir, Sakit, Izin, dan Alfa per sesi halaqah beserta rekapitulasi PDF.
              </p>
            </div>

            <div className="rounded-[12px] bg-[var(--pub-surface)] border border-[var(--pub-border)] p-4 space-y-2">
              {ATTENDANCE_PREVIEW.map((row) => (
                <div key={row.name} className="flex items-center justify-between gap-2 text-[12px] leading-[16px]">
                  <span className="font-medium text-[var(--pub-ink)]">{row.name}</span>
                  <span className={`inline-flex items-center rounded-full px-3 py-1 font-semibold ${row.className}`}>
                    {row.status}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Card 4: Ujian & Rapor */}
          <div className="rounded-[16px] bg-[var(--pub-bg)] border border-[var(--pub-border)] p-6 sm:p-7 flex flex-col justify-between gap-5">
            <div className="space-y-2">
              <h3 className="text-[20px] leading-[28px] font-semibold text-[var(--pub-ink)]">
                Ruang Ujian, Rapor &amp; Ijazah
              </h3>
              <p className="mt-0 text-[14px] leading-[22px] text-[var(--pub-slate)]">
                Rubrik ujian fleksibel, predikat otomatis, rapor PDF kolektif, hingga verifikasi ijazah publik.
              </p>
            </div>

            <div className="rounded-[12px] bg-[var(--pub-surface)] border border-[var(--pub-border)] p-4 space-y-2.5 text-[12px] leading-[16px]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--pub-slate)]">Tajwid &amp; Makhorijul</span>
                <span className="font-semibold text-[var(--pub-ink)] tabular-nums">94</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--pub-slate)]">Kelancaran (Fashahah)</span>
                <span className="font-semibold text-[var(--pub-ink)] tabular-nums">90</span>
              </div>
              <div className="pt-2 border-t border-[var(--pub-border)] flex items-center justify-between gap-2">
                <span className="font-semibold text-[var(--pub-ink)]">Predikat Akhir</span>
                <span className="inline-flex items-center rounded-full bg-[var(--pub-meadow)] px-3 py-1 font-semibold text-[var(--pub-moss)] tabular-nums">
                  Mumtaz · 92,0
                </span>
              </div>
            </div>
          </div>

          {/* Card 5: Portal Wali & WA */}
          <div className="rounded-[16px] bg-[var(--pub-bg)] border border-[var(--pub-border)] p-6 sm:p-7 flex flex-col justify-between gap-5">
            <div className="space-y-2">
              <h3 className="text-[20px] leading-[28px] font-semibold text-[var(--pub-ink)]">
                Portal Wali &amp; Laporan WhatsApp
              </h3>
              <p className="mt-0 text-[14px] leading-[22px] text-[var(--pub-slate)]">
                Kirim ringkasan hafalan otomatis ke ponsel wali santri beserta akses Portal OTP.
              </p>
            </div>

            <div className="rounded-[12px] bg-[var(--pub-meadow)] border border-[var(--pub-border)] p-4 space-y-2">
              <div className="flex items-center justify-between gap-2 text-[12px] leading-[16px]">
                <span className="font-semibold text-[var(--pub-moss)]">Laporan Setoran Harian</span>
                <span className="text-[var(--pub-slate)] tabular-nums">16:15</span>
              </div>
              <p className="mt-0 text-[12px] leading-[18px] text-[var(--pub-ink)]">
                Ahmad Fauzan telah menyelesaikan setoran Sabaq Surah An-Naba ayat 1–15 dengan predikat Mutqin. Kehadiran: Hadir.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
