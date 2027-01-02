import { Link } from "react-router-dom";
import { Heart, ShieldCheck, Sparkles } from "lucide-react";
import { SEO } from "@/components/custom/seo/SEO";
import { Header } from "../components/Header";
import { Footer } from "../components/Footer";

const PILLARS = [
  { value: "100%", label: "Fokus pada alur kerja tahfidz", accent: true },
  { value: "4 Peran", label: "Yayasan, koordinator, muhafiz, wali", accent: false },
  { value: "30 Juz", label: "Korpus mushaf 15 baris terintegrasi", accent: false },
  { value: "Harian", label: "Pencadangan cloud otomatis & aman", accent: false },
] as const;

const MISSIONS = [
  {
    num: "01",
    title: "Memberdayakan Asatidz",
    desc: "Menyediakan pencatatan setoran dan absensi cepat agar guru tidak terbebani tumpukan kertas administrasi.",
  },
  {
    num: "02",
    title: "Menjalin Kemitraan Orang Tua",
    desc: "Menghadirkan transparansi perkembangan hafalan harian melalui laporan WhatsApp dan portal wali santri.",
  },
  {
    num: "03",
    title: "Menyediakan Analitik Kurikulum",
    desc: "Merancang instrumen pemantauan target, ujian, dan rapor yang akurat bagi pimpinan serta evaluator lembaga.",
  },
] as const;

const APPROACH_ITEMS = [
  {
    title: "Kejelasan di Atas Dekorasi",
    desc: "Setiap layar dirancang tenang tanpa iklan atau pop-up agar muhafiz tetap fokus menyimak setoran santri selama jam kelas.",
  },
  {
    title: "Dibangun untuk Perangkat Nyata",
    desc: "Antarmuka web yang ringan, responsif di ponsel harian guru, dan tetap dapat mencatat saat koneksi internet terbatas.",
  },
  {
    title: "Menghormati Konteks Pendidikan Islam",
    desc: "Keagungan program tahfidz dihadirkan melalui kualitas rekayasa perangkat lunak dan kerapian desain, bukan ornamen berlebihan.",
  },
  {
    title: "Keamanan Data Jangka Panjang",
    desc: "Isolasi data multi-tenant, enkripsi penyimpanan, Tempat Sampah 30 hari, serta log audit aktivitas untuk akuntabilitas penuh.",
  },
] as const;

const VALUES = [
  {
    icon: ShieldCheck,
    title: "Amanah",
    desc: "Menjaga integritas dan kerahasiaan data hafalan serta privasi santri dengan standar keamanan ketat.",
  },
  {
    icon: Sparkles,
    title: "Inovasi",
    desc: "Menghadirkan teknologi yang benar-benar membantu guru, dari mushaf interaktif hingga verifikasi suara bacaan.",
  },
  {
    icon: Heart,
    title: "Peduli",
    desc: "Mendengarkan masukan para muhafiz dan koordinator di lapangan agar aplikasi selalu mudah dipelajari.",
  },
] as const;

export default function AboutPage() {
  return (
    <div className="pub-page flex flex-col min-h-screen">
      <SEO
        title="Tentang Kami - Digitalisasi Tahfidz Indonesia"
        description="Pelajari visi, misi, dan latar belakang Halaqah ID dalam membangun infrastruktur teknologi terbaik untuk program tahfidz Al-Quran di Indonesia."
        keywords="tentang halaqah id, visi misi halaqah id, monitoring hafalan, startup islami"
      />

      <Header />

      <main className="flex-1 text-left">
        {/* Hero & Pillars */}
        <section className="bg-[var(--pub-bg)] py-14 lg:py-16">
          <div className="max-w-[1200px] mx-auto px-5 sm:px-6 lg:px-8 xl:px-0 space-y-10">
            <div className="space-y-4">
              <span className="inline-flex items-center gap-2 rounded-full bg-[var(--pub-meadow)] px-4 py-2 text-[12px] leading-[16px] font-semibold text-[var(--pub-moss)]">
                <span
                  className="w-2 h-2 rounded-full bg-[var(--pub-brand)] shrink-0"
                  aria-hidden="true"
                />
                Tentang HalaqahId
              </span>

              <h1 className="text-[36px] leading-[44px] sm:text-[44px] sm:leading-[52px] lg:text-[48px] lg:leading-[56px] font-semibold tracking-[-0.02em] text-[var(--pub-ink)] max-w-[960px]">
                Membangun Masa Depan Pendidikan Al-Quran dengan Teknologi yang Tenang
              </h1>

              <p className="mt-0 text-[18px] leading-[28px] sm:text-[20px] sm:leading-[28px] text-[var(--pub-slate)] max-w-[840px]">
                HalaqahId hadir untuk menjembatani peran pengajar, pengelola lembaga, dan orang tua dalam satu sistem digital yang tertib agar para asatidz dapat fokus membina hafalan santri.
              </p>
            </div>

            <div className="pt-8 border-t border-[var(--pub-border)] grid grid-cols-2 lg:grid-cols-4 gap-8">
              {PILLARS.map((pillar) => (
                <div key={pillar.label} className="space-y-1">
                  <div
                    className={`text-[28px] leading-[36px] sm:text-[32px] sm:leading-[40px] font-semibold tracking-[-0.02em] ${
                      pillar.accent ? "text-[var(--pub-moss)]" : "text-[var(--pub-ink)]"
                    }`}
                  >
                    {pillar.value}
                  </div>
                  <div className="text-[14px] leading-[20px] text-[var(--pub-slate)]">
                    {pillar.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Story Section */}
        <section className="bg-[var(--pub-surface)] border-y border-[var(--pub-border)] py-16 lg:py-[72px]">
          <div className="max-w-[1200px] mx-auto px-5 sm:px-6 lg:px-8 xl:px-0 grid grid-cols-1 lg:grid-cols-[minmax(0,440px)_1fr] gap-10 lg:gap-16 items-start">
            <div className="space-y-4">
              <span className="inline-flex items-center rounded-full bg-[var(--pub-meadow)] px-3 py-1 text-[12px] leading-[16px] font-semibold text-[var(--pub-moss)]">
                Mengapa HalaqahId Lahir
              </span>
              <h2 className="text-[28px] leading-[36px] sm:text-[32px] sm:leading-[40px] font-semibold tracking-[-0.02em] text-[var(--pub-ink)]">
                Berawal dari Keprihatinan atas Hilangnya Riwayat Hafalan
              </h2>
              <blockquote className="rounded-[12px] bg-[var(--pub-bg)] border border-[var(--pub-border)] p-5 text-[14px] leading-[22px] font-semibold text-[var(--pub-ink)]">
                “Teknologi seharusnya menenangkan ruang kelas, bukan menambah kerumitan administrasi.”
              </blockquote>
            </div>

            <div className="space-y-5 lg:pt-2 text-[14px] leading-[22px] text-[var(--pub-slate)]">
              <p className="mt-0">
                Proses pencatatan tahfidz di banyak lembaga pendidikan Islam masih bergantung pada buku saku kertas dan rekap manual. Ketika buku tersebut rusak, basah, atau hilang, sejarah perjuangan santri menghafal puluhan juz dapat lenyap tanpa cadangan. Di sisi lain, koordinator harus menghabiskan berhari-hari menyalin ulang catatan di akhir bulan hanya untuk laporan pimpinan.
              </p>
              <p className="mt-0">
                Kami percaya teknologi hadir untuk melayani pendidikan secara sederhana dan amanah. HalaqahId dirancang dengan menggabungkan penyimpanan cloud, mushaf digital interaktif, serta verifikasi suara berbasis AI yang tetap ringan dijalankan pada perangkat harian para guru. Konteks mulia hafalan Al-Quran dihormati melalui kerapian antarmuka dan ketenangan pengalaman, bukan ornamen yang mengganggu konsentrasi.
              </p>
            </div>
          </div>
        </section>

        {/* Vision & Mission */}
        <section className="bg-[var(--pub-bg)] py-16 lg:py-[72px]">
          <div className="max-w-[1200px] mx-auto px-5 sm:px-6 lg:px-8 xl:px-0 grid grid-cols-1 lg:grid-cols-[minmax(0,460px)_1fr] gap-8 lg:gap-10 items-stretch">
            {/* Dark Vision Card */}
            <div className="rounded-[16px] bg-[var(--pub-dark-bg)] border border-[var(--pub-dark-border)] p-8 sm:p-9 flex flex-col justify-center gap-4 items-start">
              <span className="inline-flex items-center rounded-full bg-[var(--pub-dark-surface)] border border-[var(--pub-dark-border)] px-3 py-1 text-[12px] leading-[16px] font-semibold text-[var(--pub-dark-accent)]">
                Visi 2030
              </span>
              <h2 className="text-[20px] leading-[28px] font-semibold text-[var(--pub-dark-ink)]">
                Menjadi platform teknologi pendidikan Al-Quran pilihan di Asia Tenggara
              </h2>
              <p className="mt-0 text-[14px] leading-[22px] text-[var(--pub-dark-muted)]">
                Mendigitalisasi dan memudahkan operasional satu juta halaqah Al-Quran dengan infrastruktur yang tertib, ringan, terjangkau, dan amanah bagi setiap ukuran lembaga.
              </p>
            </div>

            {/* Mission Stack */}
            <div className="flex flex-col gap-4">
              <h2 className="text-[20px] leading-[28px] font-semibold text-[var(--pub-ink)]">
                Misi Kami
              </h2>
              {MISSIONS.map((item) => (
                <div
                  key={item.num}
                  className="rounded-[12px] bg-[var(--pub-surface)] border border-[var(--pub-border)] p-5 flex items-start gap-4 flex-1"
                >
                  <span className="w-9 h-9 rounded-[8px] bg-[var(--pub-meadow)] text-[var(--pub-moss)] text-[12px] leading-[16px] font-semibold inline-flex items-center justify-center shrink-0 tabular-nums">
                    {item.num}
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
        </section>

        {/* Approach 2x2 Grid */}
        <section className="bg-[var(--pub-surface)] border-y border-[var(--pub-border)] py-16 lg:py-[72px]">
          <div className="max-w-[1200px] mx-auto px-5 sm:px-6 lg:px-8 xl:px-0 space-y-7">
            <div className="max-w-[680px] space-y-3">
              <span className="inline-flex items-center rounded-full bg-[var(--pub-meadow)] px-3 py-1 text-[12px] leading-[16px] font-semibold text-[var(--pub-moss)]">
                Pendekatan Desain &amp; Produk
              </span>
              <h2 className="text-[28px] leading-[36px] sm:text-[32px] sm:leading-[40px] font-semibold tracking-[-0.02em] text-[var(--pub-ink)]">
                Bagaimana Kami Merancang HalaqahId
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
              {APPROACH_ITEMS.map((item) => (
                <div
                  key={item.title}
                  className="rounded-[16px] bg-[var(--pub-bg)] border border-[var(--pub-border)] p-6 sm:p-7 space-y-2"
                >
                  <h3 className="text-[20px] leading-[28px] font-semibold text-[var(--pub-ink)]">
                    {item.title}
                  </h3>
                  <p className="mt-0 text-[14px] leading-[22px] text-[var(--pub-slate)]">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Core Values */}
        <section className="bg-[var(--pub-bg)] py-16 lg:py-[72px]">
          <div className="max-w-[1200px] mx-auto px-5 sm:px-6 lg:px-8 xl:px-0 space-y-8">
            <div className="max-w-[680px] space-y-3">
              <span className="inline-flex items-center rounded-full bg-[var(--pub-meadow)] px-3 py-1 text-[12px] leading-[16px] font-semibold text-[var(--pub-moss)]">
                Prinsip Kerja
              </span>
              <h2 className="text-[28px] leading-[36px] sm:text-[32px] sm:leading-[40px] font-semibold tracking-[-0.02em] text-[var(--pub-ink)]">
                Nilai-Nilai Inti yang Kami Pegang
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
              {VALUES.map((val) => {
                const Icon = val.icon;
                return (
                  <div
                    key={val.title}
                    className="rounded-[16px] bg-[var(--pub-surface)] border border-[var(--pub-border)] p-6 sm:p-7 flex flex-col gap-3 items-start"
                  >
                    <span
                      className="w-10 h-10 rounded-[12px] bg-[var(--pub-meadow)] text-[var(--pub-moss)] inline-flex items-center justify-center shrink-0"
                      aria-hidden="true"
                    >
                      <Icon className="w-5 h-5" strokeWidth={1.9} />
                    </span>
                    <h3 className="text-[20px] leading-[28px] font-semibold text-[var(--pub-ink)]">
                      {val.title}
                    </h3>
                    <p className="mt-0 text-[14px] leading-[22px] text-[var(--pub-slate)]">
                      {val.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Closing Horizontal Dark CTA Banner */}
        <section className="bg-[var(--pub-bg)] pb-16 lg:pb-20">
          <div className="max-w-[1200px] mx-auto px-5 sm:px-6 lg:px-8 xl:px-0">
            <div className="rounded-[20px] bg-[var(--pub-dark-bg)] border border-[var(--pub-dark-border)] px-6 py-10 sm:px-12 lg:px-14 lg:py-12 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              <div className="space-y-2 max-w-[685px]">
                <h2 className="text-[28px] leading-[36px] sm:text-[32px] sm:leading-[40px] font-semibold tracking-[-0.02em] text-[var(--pub-dark-ink)]">
                  Mari Berkolaborasi Memajukan Program Tahfidz Lembaga Anda
                </h2>
                <p className="mt-0 text-[14px] leading-[22px] text-[var(--pub-dark-muted)]">
                  Coba gratis selama 14 hari atau diskusikan kebutuhan migrasi lembaga bersama tim kami.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
                <Link
                  to="/register-tenant"
                  className="inline-flex items-center justify-center h-11 px-6 rounded-[8px] bg-[var(--pub-brand)] hover:bg-[var(--pub-brand-hover)] text-white text-[14px] leading-[20px] font-semibold transition-colors whitespace-nowrap"
                >
                  Mulai Uji Coba Gratis
                </Link>
                <Link
                  to="/contact"
                  className="inline-flex items-center justify-center h-11 px-6 rounded-[8px] bg-[var(--pub-dark-surface)] hover:bg-[var(--pub-dark-border)] border border-[var(--pub-dark-border)] text-[var(--pub-dark-ink)] text-[14px] leading-[20px] font-medium transition-colors whitespace-nowrap"
                >
                  Hubungi Tim Kami
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
