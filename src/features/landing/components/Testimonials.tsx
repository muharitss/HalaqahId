import React, { useMemo } from "react";

export interface TestimonialItem {
  id?: string;
  name: string;
  role: string;
  quote: string;
  initials?: string;
}

export const DEFAULT_TESTIMONIALS: readonly TestimonialItem[] = [
  {
    id: "ahmad-fauzi",
    initials: "AF",
    name: "Ust. Ahmad Fauzi",
    role: "Koordinator Tahfidz · Ponpes Al-Hidayah",
    quote:
      "Sebelumnya kami membutuhkan waktu tiga hari setiap akhir bulan untuk merekap kartu setoran santri menjadi laporan bulanan. Sekarang laporan tersebut siap dalam hitungan detik.",
  },
  {
    id: "sarah-anindita",
    initials: "SA",
    name: "Ustadzah Sarah Anindita",
    role: "Pengajar · Rumah Tahfidz Ar-Rahman",
    quote:
      "Mushaf virtual sangat membantu mempercepat input setoran di kelas. Dengan adanya laporan WhatsApp harian, wali santri senang karena dapat memantau hafalan anak secara rutin.",
  },
  {
    id: "rahmawati",
    initials: "RW",
    name: "Ibu Rahmawati",
    role: "Wali Santri Pondok Pesantren",
    quote:
      "Setiap sore saya menerima pesan rincian surah dan ayat yang disetorkan anak saya hari itu. Sebagai orang tua di luar kota, saya merasa lebih tenang memantau dari jauh.",
  },
];

function getInitials(name: string, provided?: string): string {
  if (provided?.trim()) return provided.trim().slice(0, 2).toUpperCase();
  const words = name
    .replace(/^(ust\.?|ustadz|ustadzah|ibu|bapak|pak|bu|kh\.?)\s+/i, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "HI";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

interface TestimonialsProps {
  section?: {
    title?: string;
    subtitle?: string;
    content?: unknown;
  };
}

export const Testimonials: React.FC<TestimonialsProps> = ({ section }) => {
  const reviews = useMemo<readonly TestimonialItem[]>(() => {
    if (Array.isArray(section?.content) && section.content.length > 0) {
      const valid = section.content.filter(
        (item): item is TestimonialItem =>
          Boolean(item) &&
          typeof item === "object" &&
          typeof (item as TestimonialItem).name === "string" &&
          typeof (item as TestimonialItem).quote === "string"
      );
      if (valid.length > 0) return valid;
    }
    return DEFAULT_TESTIMONIALS;
  }, [section?.content]);

  const titleText = section?.title || "Testimoni Pengguna";
  const subtitleText =
    section?.subtitle || "Dipercaya Pengajar, Koordinator, dan Wali Santri";

  return (
    <section className="bg-[var(--pub-surface)] border-y border-[var(--pub-border)] py-16 lg:py-20 text-left">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-6 lg:px-8 xl:px-0 space-y-10">
        {/* Header */}
        <div className="max-w-[700px] space-y-3">
          <span className="inline-flex items-center rounded-full bg-[var(--pub-meadow)] px-3 py-1 text-[12px] leading-[16px] font-semibold text-[var(--pub-moss)]">
            {titleText}
          </span>
          <h2 className="text-[28px] leading-[36px] sm:text-[32px] sm:leading-[40px] font-semibold tracking-[-0.02em] text-[var(--pub-ink)]">
            {subtitleText}
          </h2>
        </div>

        {/* 3 Testimonial Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          {reviews.map((rev, idx) => (
            <div
              key={rev.id || `${rev.name}-${idx}`}
              className="rounded-[16px] bg-[var(--pub-bg)] border border-[var(--pub-border)] p-6 sm:p-7 flex flex-col justify-between gap-5"
            >
              <p className="mt-0 text-[14px] leading-[22px] text-[var(--pub-ink)]">
                “{rev.quote.replace(/^[“"]|[”"]$/g, "")}”
              </p>

              <div className="pt-4 border-t border-[var(--pub-border)] flex items-center gap-3">
                <span
                  className="w-9 h-9 rounded-full bg-[var(--pub-meadow)] text-[var(--pub-moss)] text-[12px] leading-[16px] font-semibold inline-flex items-center justify-center shrink-0"
                  aria-hidden="true"
                >
                  {getInitials(rev.name, rev.initials)}
                </span>
                <div className="min-w-0">
                  <div className="text-[14px] leading-[20px] font-semibold text-[var(--pub-ink)] truncate">
                    {rev.name}
                  </div>
                  <div className="text-[12px] leading-[16px] text-[var(--pub-slate)] mt-0.5 truncate">
                    {rev.role}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
