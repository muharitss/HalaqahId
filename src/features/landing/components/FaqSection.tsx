import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Minus, Plus } from "lucide-react";

interface FaqItem {
  q: string;
  a: string;
}

interface FaqSectionProps {
  section?: {
    title?: string;
    subtitle?: string;
  };
  asPage?: boolean;
}

const LANDING_FAQS: readonly FaqItem[] = [
  {
    q: "Apakah HalaqahId bisa dicoba secara gratis terlebih dahulu?",
    a: "Ya. Tersedia masa uji coba gratis selama 14 hari dengan akses fitur pencatatan standar untuk menguji alur kerja bersama asatidz di lembaga Anda.",
  },
  {
    q: "Apakah data hafalan santri aman dari kehilangan?",
    a: "Sangat aman. Seluruh data disimpan di cloud database terpusat yang dicadangkan secara harian otomatis. Data yang terhapus juga tersimpan di Tempat Sampah selama 30 hari sebelum dihapus permanen.",
  },
  {
    q: "Bisakah rubrik penilaian dan KKM ujian disesuaikan?",
    a: "Tentu bisa. Administrator lembaga dapat merancang formula rubrik penilaian kustom (kelancaran, tajwid, fashahah, adab), KKM, dan predikat sesuai SOP lembaga Anda.",
  },
  {
    q: "Apakah guru perlu menginstal aplikasi dari Play Store?",
    a: "Tidak perlu. HalaqahId berbasis web PWA yang ringan dan langsung dapat digunakan melalui browser di ponsel, tablet, maupun laptop, termasuk dengan dukungan mode offline.",
  },
];

const EXTRA_PAGE_FAQ: readonly FaqItem[] = [
  {
    q: "Apakah lembaga kami bisa merilis artikel wawasan atau berita?",
    a: "Ya. Melalui dashboard superadmin, pengelola dapat mempublikasikan wawasan baru, tips menghafal, info kegiatan, maupun berita edukasi lainnya yang otomatis tampil pada halaman Blog website.",
  },
];

export const FaqSection: React.FC<FaqSectionProps> = ({ section, asPage = false }) => {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const headingText = section?.subtitle || "Pertanyaan yang Sering Diajukan";
  const faqs = asPage ? [...LANDING_FAQS, ...EXTRA_PAGE_FAQ] : LANDING_FAQS;

  const toggle = (idx: number) => {
    setOpenIdx((prev) => (prev === idx ? null : idx));
  };

  return (
    <section
      id="faq"
      className="bg-[var(--pub-bg)] py-16 lg:py-20 text-left scroll-mt-20 font-[family-name:var(--font-display)]"
    >
      <div className="max-w-[1200px] mx-auto px-5 sm:px-6 lg:px-8 xl:px-0">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,400px)_1fr] gap-10 lg:gap-16 items-start">
          {/* Left Column */}
          <div className="space-y-4">
            {asPage ? (
              <h1 className="text-[32px] leading-[40px] sm:text-[40px] sm:leading-[48px] font-semibold tracking-[-0.02em] text-[var(--pub-ink)]">
                {headingText}
              </h1>
            ) : (
              <h2 className="text-[28px] leading-[36px] sm:text-[32px] sm:leading-[40px] font-semibold tracking-[-0.02em] text-[var(--pub-ink)]">
                {headingText}
              </h2>
            )}
            <p className="mt-0 text-[14px] leading-[22px] text-[var(--pub-slate)]">
              Penjelasan ringkas mengenai uji coba, keamanan data, kustomisasi ujian, dan kemudahan penggunaan bagi pengajar.
            </p>
            {!asPage && (
              <div className="pt-1">
                <Link
                  to="/faq"
                  className="inline-flex items-center justify-center h-10 px-5 rounded-[8px] border border-[var(--pub-border)] bg-[var(--pub-bg)] hover:bg-[var(--pub-surface)] text-[14px] leading-[20px] font-medium text-[var(--pub-ink)] transition-colors whitespace-nowrap"
                >
                  Lihat Semua FAQ
                </Link>
              </div>
            )}
          </div>

          {/* Right Accordion */}
          <div className="space-y-3">
            {faqs.map((faq, idx) => {
              const isOpen = openIdx === idx;
              const panelId = `faq-answer-${idx}`;
              return (
                <div
                  key={faq.q}
                  className={`rounded-[12px] border transition-colors ${
                    isOpen
                      ? "bg-[var(--pub-surface)] border-[var(--pub-brand)]"
                      : "bg-[var(--pub-bg)] border-[var(--pub-border)]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggle(idx)}
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    className="w-full p-5 flex items-center justify-between gap-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pub-brand)] rounded-[12px]"
                  >
                    <span className="text-[14px] leading-[22px] font-semibold text-[var(--pub-ink)]">
                      {faq.q}
                    </span>
                    <span
                      className={`shrink-0 ${
                        isOpen ? "text-[var(--pub-moss)]" : "text-[var(--pub-slate)]"
                      }`}
                      aria-hidden="true"
                    >
                      {isOpen ? (
                        <Minus className="w-4 h-4" strokeWidth={2.2} />
                      ) : (
                        <Plus className="w-4 h-4" strokeWidth={2.2} />
                      )}
                    </span>
                  </button>

                  {isOpen && (
                    <div id={panelId} className="px-5 pb-5">
                      <p className="mt-0 text-[14px] leading-[22px] text-[var(--pub-slate)]">
                        {faq.a}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
