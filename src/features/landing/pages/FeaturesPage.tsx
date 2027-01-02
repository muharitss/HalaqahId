import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { SEO } from "@/components/custom/seo/SEO";
import { Header } from "../components/Header";
import { Footer } from "../components/Footer";

const JUMP_LINKS = [
  { label: "Setoran & Mushaf", href: "#mushaf" },
  { label: "Tahfidz AI", href: "#tahfidz-ai" },
  { label: "Ujian & Rapor", href: "#ujian" },
  { label: "Wali & WhatsApp", href: "#whatsapp" },
  { label: "Multi-Tenant & Keamanan", href: "#keamanan" },
] as const;

const ROLES = [
  {
    tag: "Yayasan",
    title: "Superadmin",
    desc: "Kelola multi-tenant, switcher multi-sekolah, branding white-label, feature flag, dan audit log keamanan.",
  },
  {
    tag: "Koordinator",
    title: "Kepala Tahfidz",
    desc: "Susun target juz, pembagian halaqah, jadwal ujian, persetujuan izin, serta penerbitan rapor massal.",
  },
  {
    tag: "Pengajar",
    title: "Muhafiz",
    desc: "Isi absensi harian cepat, catat setoran via mushaf, gunakan asisten Tahfidz AI, dan jadwal murajaah.",
  },
  {
    tag: "Orang Tua",
    title: "Wali Santri",
    desc: "Akses Portal OTP, pantau grafik surah dan juz, riwayat kehadiran, unduh rapor, serta cek ijazah.",
  },
] as const;

const CAPABILITIES = [
  {
    id: "tahfidz-ai",
    code: "AI",
    title: "Asisten Verifikasi Tahfidz AI",
    desc: "Transkripsi rekaman suara bacaan santri, pencocokan ayat, serta pencarian ayat mutasyabihat yang mirip.",
  },
  {
    id: "kurikulum",
    code: "AK",
    title: "Akademik & Kenaikan Massal",
    desc: "Kelola kalender semester, libur nasional, mutasi halaqah, hingga kenaikan level tahun ajaran secara batch.",
  },
  {
    id: "sanad",
    code: "SN",
    title: "Sanad & Verifikasi Ijazah",
    desc: "Pencatatan silsilah sanad Al-Quran serta halaman publik untuk memverifikasi keaslian nomor ijazah santri.",
  },
  {
    id: "keamanan",
    code: "AM",
    title: "Tempat Sampah & Audit Log",
    desc: "Pemulihan data terhapus hingga 30 hari disertai rekam jejak aktivitas pengguna yang lengkap untuk akuntabilitas.",
  },
  {
    id: "offline",
    code: "OF",
    title: "Mode Offline-First & PWA",
    desc: "Tetap dapat mencatat absensi dan setoran saat jaringan terbatas dengan antrean sinkronisasi otomatis.",
  },
  {
    id: "developer",
    code: "API",
    title: "Portal Developer & Webhook",
    desc: "Integrasi terbuka melalui manajemen API Client dan webhook bertanda tangan HMAC-SHA256 untuk sistem sekolah.",
  },
] as const;

export default function FeaturesPage() {
  const location = useLocation();
  const [selectedHash, setSelectedHash] = useState<string>("");
  const activeHash = selectedHash || location.hash || "#mushaf";

  return (
    <div className="pub-page flex flex-col min-h-screen">
      <SEO
        title="Fitur Terlengkap Aplikasi Tahfidz & Halaqah"
        description="Jelajahi fitur lengkap Halaqah ID dari pencatatan setoran cepat, pelaporan otomatis WhatsApp, ujian tahfidz kustom, audit log, hingga manajemen multi-tenant."
        keywords="fitur halaqah id, aplikasi tahfidz whatsapp, rapor tahfidz pdf"
      />

      <Header />

      <main className="flex-1 text-left">
        {/* Hero & Jump Bar */}
        <section className="bg-[var(--pub-bg)] border-b border-[var(--pub-border)] pt-14 pb-12 lg:pt-16 lg:pb-14">
          <div className="max-w-[1200px] mx-auto px-5 sm:px-6 lg:px-8 xl:px-0 space-y-6">
            <div className="space-y-4">
              <span className="inline-flex items-center gap-2 rounded-full bg-[var(--pub-meadow)] px-4 py-2 text-[12px] leading-[16px] font-semibold text-[var(--pub-moss)]">
                <span
                  className="w-2 h-2 rounded-full bg-[var(--pub-brand)] shrink-0"
                  aria-hidden="true"
                />
                Fitur Sistem HalaqahId
              </span>

              <h1 className="text-[36px] leading-[44px] sm:text-[44px] sm:leading-[52px] lg:text-[48px] lg:leading-[56px] font-semibold tracking-[-0.02em] text-[var(--pub-ink)] max-w-[880px]">
                Satu Sistem Terpadu untuk Seluruh Ekosistem Tahfidz
              </h1>

              <p className="mt-0 text-[14px] leading-[22px] text-[var(--pub-slate)] max-w-[720px]">
                Dirancang khusus untuk memudahkan alur kerja harian muhafiz, koordinator tahfidz, pimpinan yayasan, dan wali santri dalam satu platform yang tenang dan terukur.
              </p>
            </div>

            <nav
              aria-label="Lompat ke kategori fitur"
              className="pt-2 flex flex-wrap items-center gap-2"
            >
              {JUMP_LINKS.map((item) => {
                const isActive = activeHash === item.href;
                return (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setSelectedHash(item.href)}
                    className={`inline-flex items-center rounded-full px-4 py-2 text-[12px] leading-[16px] transition-colors whitespace-nowrap ${
                      isActive
                        ? "bg-[var(--pub-meadow)] border border-[var(--pub-brand)] text-[var(--pub-moss)] font-semibold"
                        : "bg-[var(--pub-bg)] border border-[var(--pub-border)] text-[var(--pub-slate)] hover:text-[var(--pub-ink)] hover:bg-[var(--pub-surface)] font-medium"
                    }`}
                  >
                    {item.label}
                  </a>
                );
              })}
            </nav>
          </div>
        </section>

        {/* Showcase 1: Mushaf */}
        <section id="mushaf" className="bg-[var(--pub-bg)] py-16 lg:py-[72px] scroll-mt-24">
          <div className="max-w-[1200px] mx-auto px-5 sm:px-6 lg:px-8 xl:px-0 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,520px)] gap-10 lg:gap-16 items-center">
            <div className="space-y-4">
              <span className="inline-flex items-center rounded-full bg-[var(--pub-meadow)] px-3 py-1 text-[12px] leading-[16px] font-semibold text-[var(--pub-moss)]">
                Pencatatan Kelas
              </span>
              <h2 className="text-[28px] leading-[36px] sm:text-[32px] sm:leading-[40px] font-semibold tracking-[-0.02em] text-[var(--pub-ink)]">
                Input Setoran dalam Hitungan Detik via Mushaf Interaktif
              </h2>
              <p className="mt-0 text-[14px] leading-[22px] text-[var(--pub-slate)]">
                Hilangkan salah ketik nama surah dan nomor ayat. Muhafiz cukup mengetuk ayat awal dan akhir pada lembar mushaf 15 baris yang sudah dilengkapi draf otomatis.
              </p>
              <ul className="pt-1 space-y-3 text-[14px] leading-[22px] font-medium text-[var(--pub-ink)]">
                <li className="flex items-start gap-3">
                  <span className="w-2 h-2 rounded-full bg-[var(--pub-brand)] shrink-0 mt-2" aria-hidden="true" />
                  <span>Pemilihan rentang ayat langsung pada Mushaf 15 baris</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-2 h-2 rounded-full bg-[var(--pub-brand)] shrink-0 mt-2" aria-hidden="true" />
                  <span>Kategori Sabaq, Sabqi, dan Manzil dengan draf otomatis</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-2 h-2 rounded-full bg-[var(--pub-brand)] shrink-0 mt-2" aria-hidden="true" />
                  <span>Antrean murajaah terjadwal berbasis kalkulator SRS SM-2</span>
                </li>
              </ul>
            </div>

            <div
              className="rounded-[16px] bg-[var(--pub-surface)] border border-[var(--pub-border)] p-6 space-y-4"
              style={{ boxShadow: "var(--pub-card-shadow)" }}
            >
              <div className="pb-3 border-b border-[var(--pub-border)] flex items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="text-[12px] leading-[16px] font-medium text-[var(--pub-slate)]">
                    Santri Aktif
                  </div>
                  <div className="text-[14px] leading-[20px] font-semibold text-[var(--pub-ink)] truncate">
                    Ahmad Fauzan · Halaqah Al-Fatih
                  </div>
                </div>
                <span className="inline-flex items-center rounded-full bg-[var(--pub-meadow)] px-3 py-1 text-[12px] leading-[16px] font-semibold text-[var(--pub-moss)] shrink-0">
                  Sesi Sore
                </span>
              </div>

              <div className="rounded-[12px] bg-[var(--pub-bg)] border border-[var(--pub-border)] p-4 space-y-3">
                <div className="text-[14px] leading-[20px] font-semibold text-[var(--pub-ink)]">
                  Surah Al-Mulk · Juz 29 · Halaman 562
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-[8px] bg-[var(--pub-meadow)] border border-[var(--pub-brand)] px-4 py-2 text-[12px] leading-[16px] font-semibold text-[var(--pub-moss)]">
                    Mulai: Ayat 1
                  </div>
                  <div className="rounded-[8px] bg-[var(--pub-meadow)] border border-[var(--pub-brand)] px-4 py-2 text-[12px] leading-[16px] font-semibold text-[var(--pub-moss)]">
                    Selesai: Ayat 12
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-[8px] bg-[var(--pub-brand)] px-4 py-2 text-[12px] leading-[16px] font-semibold text-white">
                    Sabaq
                  </span>
                  <span className="rounded-[8px] bg-[var(--pub-bg)] border border-[var(--pub-border)] px-4 py-2 text-[12px] leading-[16px] font-medium text-[var(--pub-slate)]">
                    Sabqi
                  </span>
                  <span className="rounded-[8px] bg-[var(--pub-bg)] border border-[var(--pub-border)] px-4 py-2 text-[12px] leading-[16px] font-medium text-[var(--pub-slate)]">
                    Manzil
                  </span>
                </div>
              </div>

              <div className="h-11 rounded-[8px] bg-[var(--pub-brand)] text-white text-[14px] leading-[20px] font-semibold flex items-center justify-center">
                Simpan Setoran
              </div>
            </div>
          </div>
        </section>

        {/* Showcase 2: Ujian & Rapor */}
        <section
          id="ujian"
          className="bg-[var(--pub-surface)] border-y border-[var(--pub-border)] py-16 lg:py-[72px] scroll-mt-24"
        >
          <div className="max-w-[1200px] mx-auto px-5 sm:px-6 lg:px-8 xl:px-0 grid grid-cols-1 lg:grid-cols-[minmax(0,520px)_minmax(0,1fr)] gap-10 lg:gap-16 items-center">
            <div
              className="order-2 lg:order-1 rounded-[16px] bg-[var(--pub-bg)] border border-[var(--pub-border)] p-6 space-y-4"
              style={{ boxShadow: "var(--pub-card-shadow)" }}
            >
              <div className="pb-3 border-b border-[var(--pub-border)] flex items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="text-[12px] leading-[16px] font-medium text-[var(--pub-slate)]">
                    Ruang Ujian · Antrean Aktif
                  </div>
                  <div className="text-[14px] leading-[20px] font-semibold text-[var(--pub-ink)] truncate">
                    Aisyah Rahma · Ujian Juz 29
                  </div>
                </div>
                <span className="inline-flex items-center rounded-full bg-[var(--pub-meadow)] px-3 py-1 text-[12px] leading-[16px] font-semibold text-[var(--pub-moss)] shrink-0">
                  Lulus KKM
                </span>
              </div>

              <div className="rounded-[12px] bg-[var(--pub-surface)] border border-[var(--pub-border)] p-4 space-y-3 text-[14px] leading-[20px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--pub-slate)]">Kelancaran Hafalan</span>
                  <span className="font-semibold text-[var(--pub-ink)] tabular-nums">92</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--pub-slate)]">Ketepatan Tajwid</span>
                  <span className="font-semibold text-[var(--pub-ink)] tabular-nums">95</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--pub-slate)]">Fashahah &amp; Adab</span>
                  <span className="font-semibold text-[var(--pub-ink)] tabular-nums">90</span>
                </div>
                <div className="pt-3 border-t border-[var(--pub-border)] flex items-center justify-between gap-2">
                  <span className="font-semibold text-[var(--pub-ink)]">Nilai Akhir Otomatis</span>
                  <span className="text-[16px] sm:text-[20px] leading-[24px] sm:leading-[28px] font-semibold text-[var(--pub-moss)] tabular-nums whitespace-nowrap shrink-0">
                    92,3 · Mumtaz
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="h-10 rounded-[8px] bg-[var(--pub-brand)] text-white text-[12px] leading-[16px] font-semibold flex items-center justify-center">
                  Cetak Rapor PDF
                </div>
                <div className="h-10 rounded-[8px] bg-[var(--pub-bg)] border border-[var(--pub-border)] text-[var(--pub-ink)] text-[12px] leading-[16px] font-semibold flex items-center justify-center">
                  Terbitkan Ijazah
                </div>
              </div>
            </div>

            <div className="order-1 lg:order-2 space-y-4">
              <span className="inline-flex items-center rounded-full bg-[var(--pub-meadow)] px-3 py-1 text-[12px] leading-[16px] font-semibold text-[var(--pub-moss)]">
                Evaluasi &amp; Akreditasi
              </span>
              <h2 className="text-[28px] leading-[36px] sm:text-[32px] sm:leading-[40px] font-semibold tracking-[-0.02em] text-[var(--pub-ink)]">
                Ruang Ujian Terpadu, Rapor PDF, dan Ijazah Digital
              </h2>
              <p className="mt-0 text-[14px] leading-[22px] text-[var(--pub-slate)]">
                Jalankan ujian tahfidz dengan standar baku lembaga Anda dari antrean peserta hingga laporan rubrik dan ijazah terverifikasi publik.
              </p>
              <ul className="pt-1 space-y-3 text-[14px] leading-[22px] font-medium text-[var(--pub-ink)]">
                <li className="flex items-start gap-3">
                  <span className="w-2 h-2 rounded-full bg-[var(--pub-brand)] shrink-0 mt-2" aria-hidden="true" />
                  <span>Formula rubrik, KKM, dan predikat kustom sesuai SOP lembaga</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-2 h-2 rounded-full bg-[var(--pub-brand)] shrink-0 mt-2" aria-hidden="true" />
                  <span>Penilaian adaptif, remedial, dan revisi hasil beraudit</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-2 h-2 rounded-full bg-[var(--pub-brand)] shrink-0 mt-2" aria-hidden="true" />
                  <span>Penerbitan rapor massal, ijazah, silsilah sanad, dan verifikasi publik</span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* Showcase 3: Komunikasi */}
        <section id="whatsapp" className="bg-[var(--pub-bg)] py-16 lg:py-[72px] scroll-mt-24">
          <div className="max-w-[1200px] mx-auto px-5 sm:px-6 lg:px-8 xl:px-0 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,520px)] gap-10 lg:gap-16 items-center">
            <div className="space-y-4">
              <span className="inline-flex items-center rounded-full bg-[var(--pub-meadow)] px-3 py-1 text-[12px] leading-[16px] font-semibold text-[var(--pub-moss)]">
                Transparansi &amp; Komunikasi
              </span>
              <h2 className="text-[28px] leading-[36px] sm:text-[32px] sm:leading-[40px] font-semibold tracking-[-0.02em] text-[var(--pub-ink)]">
                Laporan Harian WhatsApp, Portal Wali, dan Display TV
              </h2>
              <p className="mt-0 text-[14px] leading-[22px] text-[var(--pub-slate)]">
                Pererat keterlibatan orang tua tanpa menambah beban komunikasi guru. Setiap setoran tersampaikan rapi ke wali santri dan layar monitoring sekolah.
              </p>
              <ul className="pt-1 space-y-3 text-[14px] leading-[22px] font-medium text-[var(--pub-ink)]">
                <li className="flex items-start gap-3">
                  <span className="w-2 h-2 rounded-full bg-[var(--pub-brand)] shrink-0 mt-2" aria-hidden="true" />
                  <span>Notifikasi setoran &amp; absensi otomatis via WhatsApp Gateway</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-2 h-2 rounded-full bg-[var(--pub-brand)] shrink-0 mt-2" aria-hidden="true" />
                  <span>Portal wali santri dengan login OTP tanpa perlu mengingat sandi</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-2 h-2 rounded-full bg-[var(--pub-brand)] shrink-0 mt-2" aria-hidden="true" />
                  <span>Layar monitoring publik TV sekolah untuk leaderboard &amp; progres</span>
                </li>
              </ul>
            </div>

            <div className="rounded-[16px] bg-[var(--pub-surface)] border border-[var(--pub-border)] p-6 space-y-4">
              <div className="rounded-[12px] bg-[var(--pub-meadow)] border border-[var(--pub-brand)] p-5 space-y-2">
                <div className="flex items-center justify-between gap-2 text-[12px] leading-[16px]">
                  <span className="font-semibold text-[var(--pub-moss)]">
                    HalaqahId · Laporan Harian
                  </span>
                  <span className="text-[var(--pub-slate)] tabular-nums">16:15 WIB</span>
                </div>
                <p className="mt-0 text-[14px] leading-[22px] text-[var(--pub-ink)]">
                  Assalamu&apos;alaikum Wali Santri Ahmad Fauzan. Setoran hari ini: Surah An-Naba ayat 1–20 (Sabaq) dengan nilai Mutqin. Kehadiran: Hadir. Total hafalan: 4 Juz 12 halaman.
                </p>
              </div>

              <div className="rounded-[12px] bg-[var(--pub-bg)] border border-[var(--pub-border)] p-4 flex items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="text-[14px] leading-[20px] font-semibold text-[var(--pub-ink)]">
                    Portal Wali · Akses OTP Aktif
                  </div>
                  <div className="text-[12px] leading-[16px] text-[var(--pub-slate)]">
                    Grafik surah, absensi, ujian &amp; unduh rapor PDF
                  </div>
                </div>
                <span className="inline-flex items-center rounded-full bg-[var(--pub-meadow)] px-3 py-2 text-[14px] leading-[20px] font-semibold text-[var(--pub-moss)] tabular-nums shrink-0">
                  84%
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Role Matrix */}
        <section
          id="multi-role"
          className="bg-[var(--pub-surface)] border-y border-[var(--pub-border)] py-16 lg:py-[72px] scroll-mt-24"
        >
          <div className="max-w-[1200px] mx-auto px-5 sm:px-6 lg:px-8 xl:px-0 space-y-9">
            <div className="max-w-[720px] space-y-3">
              <span className="inline-flex items-center rounded-full bg-[var(--pub-meadow)] px-3 py-1 text-[12px] leading-[16px] font-semibold text-[var(--pub-moss)]">
                Manfaat per Peran
              </span>
              <h2 className="text-[28px] leading-[36px] sm:text-[32px] sm:leading-[40px] font-semibold tracking-[-0.02em] text-[var(--pub-ink)]">
                Dirancang Spesifik untuk Setiap Peran di Lembaga
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
              {ROLES.map((role) => (
                <div
                  key={role.title}
                  className="rounded-[16px] bg-[var(--pub-bg)] border border-[var(--pub-border)] p-6 flex flex-col gap-3 items-start"
                >
                  <span className="inline-flex items-center rounded-full bg-[var(--pub-meadow)] px-3 py-1 text-[12px] leading-[16px] font-semibold text-[var(--pub-moss)]">
                    {role.tag}
                  </span>
                  <h3 className="text-[20px] leading-[28px] font-semibold text-[var(--pub-ink)]">
                    {role.title}
                  </h3>
                  <p className="mt-0 text-[14px] leading-[22px] text-[var(--pub-slate)]">
                    {role.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Capabilities 3x2 */}
        <section className="bg-[var(--pub-bg)] py-16 lg:py-[72px]">
          <div className="max-w-[1200px] mx-auto px-5 sm:px-6 lg:px-8 xl:px-0 space-y-8">
            <div className="max-w-[720px] space-y-3">
              <span className="inline-flex items-center rounded-full bg-[var(--pub-meadow)] px-3 py-1 text-[12px] leading-[16px] font-semibold text-[var(--pub-moss)]">
                Kapabilitas Platform
              </span>
              <h2 className="text-[28px] leading-[36px] sm:text-[32px] sm:leading-[40px] font-semibold tracking-[-0.02em] text-[var(--pub-ink)]">
                Infrastruktur Andal untuk Operasional Jangka Panjang
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
              {CAPABILITIES.map((cap) => (
                <div
                  key={cap.id}
                  id={cap.id}
                  className="scroll-mt-24 rounded-[16px] bg-[var(--pub-surface)] border border-[var(--pub-border)] p-6 sm:p-7 flex flex-col gap-3 items-start"
                >
                  <span className="h-9 min-w-[36px] px-2.5 rounded-[8px] bg-[var(--pub-meadow)] text-[var(--pub-moss)] text-[12px] leading-[16px] font-semibold inline-flex items-center justify-center shrink-0">
                    {cap.code}
                  </span>
                  <h3 className="text-[20px] leading-[28px] font-semibold text-[var(--pub-ink)]">
                    {cap.title}
                  </h3>
                  <p className="mt-0 text-[14px] leading-[22px] text-[var(--pub-slate)]">
                    {cap.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Closing Horizontal Dark CTA Banner */}
        <section className="bg-[var(--pub-bg)] pb-16 lg:pb-20">
          <div className="max-w-[1200px] mx-auto px-5 sm:px-6 lg:px-8 xl:px-0">
            <div className="rounded-[20px] bg-[var(--pub-dark-bg)] border border-[var(--pub-dark-border)] px-6 py-10 sm:px-12 lg:px-14 lg:py-12 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              <div className="space-y-2 max-w-[685px]">
                <h2 className="text-[28px] leading-[36px] sm:text-[32px] sm:leading-[40px] font-semibold tracking-[-0.02em] text-[var(--pub-dark-ink)]">
                  Siap Mencoba Seluruh Fitur di Lembaga Anda?
                </h2>
                <p className="mt-0 text-[14px] leading-[22px] text-[var(--pub-dark-muted)]">
                  Aktifkan uji coba gratis 14 hari atau jadwalkan demo singkat bersama tim kami.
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
