import React from "react";
import { Check, X } from "lucide-react";

interface DescriptionProps {
  section?: {
    title?: string;
    subtitle?: string;
  };
}

const PROBLEMS = [
  {
    title: "Buku setoran rentan hilang atau rusak",
    desc: "Catatan fisik yang sobek atau tercecer menghilangkan riwayat hafalan santri tanpa cadangan.",
  },
  {
    title: "Wali santri menunggu akhir semester",
    desc: "Orang tua sulit mengetahui perkembangan harian anak hingga pembagian rapor tiba.",
  },
  {
    title: "Koordinator menghabiskan hari merekap Excel",
    desc: "Rekapitulasi bulanan untuk pimpinan yayasan harus dikerjakan ulang dari catatan kertas.",
  },
] as const;

const SOLUTIONS = [
  {
    title: "Arsip cloud terenkripsi & Tempat Sampah 30 hari",
    desc: "Seluruh progres dicadangkan otomatis setiap hari dan dapat dipulihkan jika terhapus tidak sengaja.",
  },
  {
    title: "Portal wali OTP & notifikasi WhatsApp harian",
    desc: "Orang tua menerima ringkasan surah, ayat, serta absensi setiap hari tanpa menunggu rapor semester.",
  },
  {
    title: "Grafik progres & rapor PDF siap cetak sekali klik",
    desc: "Data setoran harian langsung terolah menjadi statistik target bulanan dan rapor PDF terformat rapi.",
  },
] as const;

export const Description: React.FC<DescriptionProps> = ({ section }) => {
  const labelText = section?.title || "Mengapa Beralih ke Digital";
  const headingText =
    section?.subtitle || "Pusat Kontrol Tenang untuk Kemajuan Tahfidz Lembaga Anda";

  return (
    <section className="bg-[var(--pub-bg)] py-16 lg:py-20 text-left">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-6 lg:px-8 xl:px-0 space-y-10">
        {/* Header */}
        <div className="max-w-[680px] space-y-3">
          <span className="inline-flex items-center rounded-full bg-[var(--pub-meadow)] px-3 py-1 text-[12px] leading-[16px] font-semibold text-[var(--pub-moss)]">
            {labelText}
          </span>
          <h2 className="text-[28px] leading-[36px] sm:text-[32px] sm:leading-[40px] font-semibold tracking-[-0.02em] text-[var(--pub-ink)]">
            {headingText}
          </h2>
          <p className="mt-0 text-[14px] leading-[22px] text-[var(--pub-slate)]">
            HalaqahId menggantikan tumpukan buku saku dan rekap manual agar ustadz, koordinator, dan orang tua berada dalam satu alur kerja yang tertib.
          </p>
        </div>

        {/* Comparison Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
          {/* Problem Card */}
          <div className="rounded-[16px] bg-[var(--pub-surface)] border border-[var(--pub-border)] p-6 sm:p-8 flex flex-col gap-5">
            <div className="pb-4 border-b border-[var(--pub-border)] flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center rounded-full bg-[var(--pub-danger-bg)] border border-[var(--pub-danger-border)] px-3 py-1 text-[12px] leading-[16px] font-semibold text-[var(--pub-danger-text)]">
                Administrasi Manual
              </span>
              <span className="text-[12px] leading-[16px] font-medium text-[var(--pub-slate)]">
                Rentan hilang &amp; menyita waktu
              </span>
            </div>

            <div className="space-y-5 flex-1">
              {PROBLEMS.map((item) => (
                <div key={item.title} className="flex items-start gap-4">
                  <span
                    className="w-6 h-6 rounded-[8px] bg-[var(--pub-danger-bg)] text-[var(--pub-danger-text)] flex items-center justify-center shrink-0 mt-0.5"
                    aria-hidden="true"
                  >
                    <X className="w-3.5 h-3.5" strokeWidth={2.2} />
                  </span>
                  <div className="space-y-1 min-w-0">
                    <h3 className="text-[14px] leading-[20px] font-semibold text-[var(--pub-ink)]">
                      {item.title}
                    </h3>
                    <p className="mt-0 text-[14px] leading-[22px] text-[var(--pub-slate)]">
                      {item.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Solution Card */}
          <div className="rounded-[16px] bg-[var(--pub-bg)] border border-[var(--pub-brand)] p-6 sm:p-8 flex flex-col gap-5">
            <div className="pb-4 border-b border-[var(--pub-border)] flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center rounded-full bg-[var(--pub-meadow)] px-3 py-1 text-[12px] leading-[16px] font-semibold text-[var(--pub-moss)]">
                Ekosistem HalaqahId
              </span>
              <span className="text-[12px] leading-[16px] font-medium text-[var(--pub-moss)]">
                Tersimpan aman &amp; otomatis
              </span>
            </div>

            <div className="space-y-5 flex-1">
              {SOLUTIONS.map((item) => (
                <div key={item.title} className="flex items-start gap-4">
                  <span
                    className="w-6 h-6 rounded-[8px] bg-[var(--pub-meadow)] text-[var(--pub-moss)] flex items-center justify-center shrink-0 mt-0.5"
                    aria-hidden="true"
                  >
                    <Check className="w-3.5 h-3.5" strokeWidth={2.2} />
                  </span>
                  <div className="space-y-1 min-w-0">
                    <h3 className="text-[14px] leading-[20px] font-semibold text-[var(--pub-ink)]">
                      {item.title}
                    </h3>
                    <p className="mt-0 text-[14px] leading-[22px] text-[var(--pub-slate)]">
                      {item.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
