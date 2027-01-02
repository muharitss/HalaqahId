import React from "react";

interface HowItWorksProps {
  section?: {
    title?: string;
    subtitle?: string;
  };
}

const STEPS = [
  {
    num: "01",
    title: "Daftarkan Lembaga & Atur Halaqah",
    desc: "Tambahkan unit sekolah, akun muhafiz, kelompok halaqah, dan impor data santri dari file Excel secara praktis.",
  },
  {
    num: "02",
    title: "Catat Kehadiran & Setoran di Kelas",
    desc: "Muhafiz mengisi presensi dan memilih rentang ayat langsung di mushaf digital dari ponsel atau tablet.",
  },
  {
    num: "03",
    title: "Pantau Progres & Terbitkan Rapor",
    desc: "Koordinator meninjau grafik target bulanan, menyelenggarakan ujian, dan mencetak rapor PDF secara kolektif.",
  },
] as const;

export const HowItWorks: React.FC<HowItWorksProps> = ({ section }) => {
  const labelText = section?.title || "Alur Kerja";
  const headingText =
    section?.subtitle || "Tiga Langkah Memulai Digitalisasi Halaqah";

  return (
    <section
      id="cara-kerja"
      className="bg-[var(--pub-bg)] py-16 lg:py-20 text-left scroll-mt-20"
    >
      <div className="max-w-[1200px] mx-auto px-5 sm:px-6 lg:px-8 xl:px-0 space-y-12">
        {/* Centered Header */}
        <div className="max-w-[680px] mx-auto text-center space-y-3">
          <span className="inline-flex items-center rounded-full bg-[var(--pub-meadow)] px-3 py-1 text-[12px] leading-[16px] font-semibold text-[var(--pub-moss)]">
            {labelText}
          </span>
          <h2 className="text-[28px] leading-[36px] sm:text-[32px] sm:leading-[40px] font-semibold tracking-[-0.02em] text-[var(--pub-ink)]">
            {headingText}
          </h2>
          <p className="mt-0 text-[14px] leading-[22px] text-[var(--pub-slate)]">
            Peralihan dari catatan kertas ke ekosistem digital tanpa mengganggu jadwal kelas.
          </p>
        </div>

        {/* 3 Step Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          {STEPS.map((step) => (
            <div
              key={step.num}
              className="rounded-[16px] bg-[var(--pub-surface)] border border-[var(--pub-border)] p-6 sm:p-7 flex flex-col gap-4"
            >
              <span className="w-10 h-10 rounded-[8px] bg-[var(--pub-meadow)] text-[var(--pub-moss)] text-[14px] leading-[20px] font-semibold inline-flex items-center justify-center shrink-0 tabular-nums">
                {step.num}
              </span>
              <h3 className="text-[20px] leading-[28px] font-semibold text-[var(--pub-ink)]">
                {step.title}
              </h3>
              <p className="mt-0 text-[14px] leading-[22px] text-[var(--pub-slate)]">
                {step.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
