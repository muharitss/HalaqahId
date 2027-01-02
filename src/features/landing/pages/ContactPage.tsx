import React, { useState } from "react";
import { SEO } from "@/components/custom/seo/SEO";
import { Header } from "../components/Header";
import { Footer } from "../components/Footer";
import { toast } from "sonner";
import { landingService } from "../api";
import {
  CONTACT_INFO,
  CONTACT_TOPICS,
  formatContactPayloadMessage,
  type ContactTopic,
} from "../constants/contact";

const FREE_ASSISTANCE = [
  "Sesi demo daring 30 menit untuk pimpinan & koordinator",
  "Bantuan impor data santri dan halaqah dari Excel",
  "Konsultasi struktur multi-sekolah & white-label",
] as const;

const QUICK_FAQS = [
  {
    q: "Bagaimana cara menjadwalkan demo?",
    a: "Pilih topik Permintaan Demo pada formulir atau hubungi WhatsApp kami untuk menentukan waktu sesi daring bersama tim.",
  },
  {
    q: "Apakah migrasi data Excel berbayar?",
    a: "Tidak. Tim teknis kami membantu menyiapkan format dan mengimpor data awal santri serta halaqah tanpa biaya tambahan.",
  },
  {
    q: "Berapa lama lembaga bisa mulai aktif?",
    a: "Akun lembaga langsung aktif setelah registrasi mandiri dan siap digunakan di kelas dalam hitungan menit.",
  },
] as const;

export default function ContactPage() {
  const [topic, setTopic] = useState<ContactTopic>(CONTACT_TOPICS[0]);
  const [name, setName] = useState("");
  const [institution, setInstitution] = useState("");
  const [email, setEmail] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedMessage = message.trim();

    if (trimmedName.length < 2) {
      toast.error("Nama lengkap wajib diisi (minimal 2 karakter)");
      return;
    }
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      toast.error("Alamat email tidak valid");
      return;
    }
    if (trimmedMessage.length < 10) {
      toast.error("Detail pertanyaan minimal 10 karakter");
      return;
    }

    const formattedMessage = formatContactPayloadMessage({
      topic,
      institution,
      whatsapp,
      message: trimmedMessage,
    });

    setSending(true);
    try {
      const res = await landingService.submitContact({
        name: trimmedName,
        email: trimmedEmail,
        message: formattedMessage,
      });
      toast.success(
        res?.message || "Pesan Anda telah dikirim! Tim support kami akan segera menghubungi Anda."
      );
      setTopic(CONTACT_TOPICS[0]);
      setName("");
      setInstitution("");
      setEmail("");
      setWhatsapp("");
      setMessage("");
    } catch (err: unknown) {
      const apiMessage = (err as { response?: { data?: { message?: string } } })?.response?.data
        ?.message;
      toast.error(
        apiMessage || "Gagal mengirim pesan. Silakan coba lagi atau hubungi WhatsApp support kami."
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="pub-page flex flex-col min-h-screen">
      <SEO
        title="Hubungi Kami - Konsultasi & Layanan Support"
        description="Hubungi tim support dan layanan pelanggan Halaqah ID. Tanyakan seputar harga paket, panduan migrasi data sekolah, atau request demo gratis."
        keywords="hubungi halaqah id, nomor support halaqah id, demo tahfidz gratis"
      />

      <Header />

      <main className="flex-1 text-left">
        {/* Header Section */}
        <section className="bg-[var(--pub-bg)] pt-14 pb-10 lg:pt-16">
          <div className="max-w-[1200px] mx-auto px-5 sm:px-6 lg:px-8 xl:px-0 space-y-4">
            <span className="inline-flex items-center gap-2 rounded-full bg-[var(--pub-meadow)] px-4 py-2 text-[12px] leading-[16px] font-semibold text-[var(--pub-moss)]">
              <span
                className="w-2 h-2 rounded-full bg-[var(--pub-brand)] shrink-0"
                aria-hidden="true"
              />
              Layanan &amp; Konsultasi
            </span>
            <h1 className="text-[36px] leading-[44px] sm:text-[44px] sm:leading-[52px] lg:text-[48px] lg:leading-[56px] font-semibold tracking-[-0.02em] text-[var(--pub-ink)]">
              Hubungi Tim HalaqahId
            </h1>
            <p className="mt-0 text-[14px] leading-[22px] text-[var(--pub-slate)] max-w-[680px]">
              Tanyakan seputar paket lembaga, jadwalkan demo bersama tim kurikulum, atau minta bantuan migrasi data santri dari Excel. Kami membalas kurang dari 24 jam pada hari kerja.
            </p>
          </div>
        </section>

        {/* Main Workspace */}
        <section className="bg-[var(--pub-bg)] pb-16 lg:pb-[72px]">
          <div className="max-w-[1200px] mx-auto px-5 sm:px-6 lg:px-8 xl:px-0 grid grid-cols-1 lg:grid-cols-[minmax(0,456px)_1fr] gap-8 lg:gap-10 items-start">
            {/* Left Info Column */}
            <div className="space-y-5">
              {/* WhatsApp Card */}
              <div className="rounded-[16px] bg-[var(--pub-meadow)] border border-[var(--pub-brand)] p-6 space-y-3 items-start flex flex-col">
                <span className="text-[12px] leading-[16px] font-semibold text-[var(--pub-moss)]">
                  Respons Tercepat · WhatsApp Support
                </span>
                <a
                  href={CONTACT_INFO.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[20px] leading-[28px] font-semibold text-[var(--pub-ink)] hover:text-[var(--pub-moss)] transition-colors"
                >
                  {CONTACT_INFO.phoneDisplay}
                </a>
                <p className="mt-0 text-[14px] leading-[20px] text-[var(--pub-slate)]">
                  Senin – Sabtu, 08.00 – 17.00 WIB
                </p>
                <a
                  href={CONTACT_INFO.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center h-9 px-5 rounded-[8px] bg-[var(--pub-brand)] hover:bg-[var(--pub-brand-hover)] text-white text-[14px] leading-[20px] font-semibold transition-colors"
                >
                  Chat via WhatsApp
                </a>
              </div>

              {/* Email & Address Card */}
              <div className="rounded-[16px] bg-[var(--pub-surface)] border border-[var(--pub-border)] p-6 space-y-4">
                <div className="pb-4 border-b border-[var(--pub-border)] space-y-1">
                  <div className="text-[12px] leading-[16px] font-semibold text-[var(--pub-slate)]">
                    Surat Elektronik (Email)
                  </div>
                  <a
                    href={`mailto:${CONTACT_INFO.email}`}
                    className="inline-block text-[14px] leading-[20px] font-semibold text-[var(--pub-ink)] hover:text-[var(--pub-moss)] transition-colors break-all"
                  >
                    {CONTACT_INFO.email}
                  </a>
                  <p className="mt-0 text-[12px] leading-[16px] text-[var(--pub-slate)]">
                    Untuk penawaran kerja sama yayasan &amp; bantuan teknis
                  </p>
                </div>

                <div className="space-y-1">
                  <div className="text-[12px] leading-[16px] font-semibold text-[var(--pub-slate)]">
                    Kantor Pusat
                  </div>
                  <p className="mt-0 text-[14px] leading-[22px] font-medium text-[var(--pub-ink)]">
                    {CONTACT_INFO.address}
                  </p>
                </div>
              </div>

              {/* Free Assistance Card */}
              <div className="rounded-[16px] bg-[var(--pub-bg)] border border-[var(--pub-border)] p-6 space-y-3">
                <h2 className="text-[14px] leading-[20px] font-semibold text-[var(--pub-ink)]">
                  Layanan Pendampingan Gratis
                </h2>
                <ul className="space-y-3 text-[14px] leading-[20px] text-[var(--pub-slate)]">
                  {FREE_ASSISTANCE.map((item) => (
                    <li key={item} className="flex items-start gap-3">
                      <span
                        className="w-2 h-2 rounded-full bg-[var(--pub-brand)] shrink-0 mt-1.5"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Right Form Card */}
            <div
              className="rounded-[16px] bg-[var(--pub-bg)] border border-[var(--pub-border)] p-6 sm:p-9 space-y-5"
              style={{ boxShadow: "var(--pub-card-shadow)" }}
            >
              <div className="space-y-1">
                <h2 className="text-[20px] leading-[28px] font-semibold text-[var(--pub-ink)]">
                  Kirim Pesan Langsung
                </h2>
                <p className="mt-0 text-[14px] leading-[22px] text-[var(--pub-slate)]">
                  Isi formulir singkat berikut dan tim kami akan menghubungi Anda melalui email atau WhatsApp.
                </p>
              </div>

              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                {/* Topic Chips */}
                <div className="space-y-2">
                  <span className="block text-[14px] leading-[20px] font-medium text-[var(--pub-ink)]">
                    Topik Keperluan
                  </span>
                  <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Topik Keperluan">
                    {CONTACT_TOPICS.map((item) => {
                      const active = topic === item;
                      return (
                        <button
                          key={item}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setTopic(item)}
                          className={`rounded-full px-4 py-2 text-[12px] leading-[16px] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pub-brand)] ${
                            active
                              ? "bg-[var(--pub-meadow)] border border-[var(--pub-brand)] text-[var(--pub-moss)] font-semibold"
                              : "bg-[var(--pub-surface)] border border-[var(--pub-border)] text-[var(--pub-slate)] hover:text-[var(--pub-ink)] font-medium"
                          }`}
                        >
                          {item}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Row 1 */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label
                      htmlFor="contact-name"
                      className="block text-[14px] leading-[20px] font-medium text-[var(--pub-ink)]"
                    >
                      Nama Lengkap
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      minLength={2}
                      maxLength={100}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Contoh: Ust. Ahmad Fauzi"
                      className="w-full h-11 px-4 rounded-[8px] border border-[var(--pub-border)] bg-[var(--pub-bg)] text-[14px] leading-[20px] text-[var(--pub-ink)] placeholder:text-[var(--pub-slate)] focus:outline-none focus:border-[var(--pub-brand)] focus:ring-2 focus:ring-[var(--pub-brand)]/20 transition-colors"
                    />
                  </div>

                  <div className="space-y-2">
                    <label
                      htmlFor="contact-institution"
                      className="block text-[14px] leading-[20px] font-medium text-[var(--pub-ink)]"
                    >
                      Nama Lembaga / Sekolah
                    </label>
                    <input
                      id="contact-institution"
                      type="text"
                      maxLength={120}
                      value={institution}
                      onChange={(e) => setInstitution(e.target.value)}
                      placeholder="Contoh: Ponpes Darul Huffaz"
                      className="w-full h-11 px-4 rounded-[8px] border border-[var(--pub-border)] bg-[var(--pub-bg)] text-[14px] leading-[20px] text-[var(--pub-ink)] placeholder:text-[var(--pub-slate)] focus:outline-none focus:border-[var(--pub-brand)] focus:ring-2 focus:ring-[var(--pub-brand)]/20 transition-colors"
                    />
                  </div>
                </div>

                {/* Row 2 */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label
                      htmlFor="contact-email"
                      className="block text-[14px] leading-[20px] font-medium text-[var(--pub-ink)]"
                    >
                      Alamat Email Aktif
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      maxLength={150}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nama@lembaga.sch.id"
                      className="w-full h-11 px-4 rounded-[8px] border border-[var(--pub-border)] bg-[var(--pub-bg)] text-[14px] leading-[20px] text-[var(--pub-ink)] placeholder:text-[var(--pub-slate)] focus:outline-none focus:border-[var(--pub-brand)] focus:ring-2 focus:ring-[var(--pub-brand)]/20 transition-colors"
                    />
                  </div>

                  <div className="space-y-2">
                    <label
                      htmlFor="contact-whatsapp"
                      className="block text-[14px] leading-[20px] font-medium text-[var(--pub-ink)]"
                    >
                      Nomor WhatsApp
                    </label>
                    <input
                      id="contact-whatsapp"
                      type="tel"
                      maxLength={30}
                      value={whatsapp}
                      onChange={(e) => setWhatsapp(e.target.value)}
                      placeholder="0812-xxxx-xxxx"
                      className="w-full h-11 px-4 rounded-[8px] border border-[var(--pub-border)] bg-[var(--pub-bg)] text-[14px] leading-[20px] text-[var(--pub-ink)] placeholder:text-[var(--pub-slate)] focus:outline-none focus:border-[var(--pub-brand)] focus:ring-2 focus:ring-[var(--pub-brand)]/20 transition-colors"
                    />
                  </div>
                </div>

                {/* Message */}
                <div className="space-y-2">
                  <label
                    htmlFor="contact-message"
                    className="block text-[14px] leading-[20px] font-medium text-[var(--pub-ink)]"
                  >
                    Detail Pertanyaan atau Kebutuhan Lembaga
                  </label>
                  <textarea
                    id="contact-message"
                    required
                    minLength={10}
                    maxLength={1800}
                    rows={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Ceritakan jumlah santri, jadwal yang diinginkan untuk sesi demo, atau pertanyaan seputar integrasi WhatsApp dan migrasi data..."
                    className="w-full px-4 py-3 rounded-[8px] border border-[var(--pub-border)] bg-[var(--pub-bg)] text-[14px] leading-[22px] text-[var(--pub-ink)] placeholder:text-[var(--pub-slate)] focus:outline-none focus:border-[var(--pub-brand)] focus:ring-2 focus:ring-[var(--pub-brand)]/20 transition-colors resize-y min-h-[128px]"
                  />
                </div>

                {/* Submit */}
                <div className="pt-1 space-y-3">
                  <button
                    type="submit"
                    disabled={sending}
                    className="w-full h-12 rounded-[8px] bg-[var(--pub-brand)] hover:bg-[var(--pub-brand-hover)] text-white text-[14px] leading-[20px] font-semibold transition-colors disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pub-brand)] focus-visible:ring-offset-2"
                  >
                    {sending ? "Mengirim pesan..." : "Kirim Pesan Sekarang"}
                  </button>
                  <p className="mt-0 text-center text-[12px] leading-[16px] text-[var(--pub-slate)]">
                    Data kontak Anda dijaga kerahasiaannya dan hanya digunakan untuk menindaklanjuti permintaan ini.
                  </p>
                </div>
              </form>
            </div>
          </div>
        </section>

        {/* Quick FAQ */}
        <section className="bg-[var(--pub-surface)] border-t border-[var(--pub-border)] py-16">
          <div className="max-w-[1200px] mx-auto px-5 sm:px-6 lg:px-8 xl:px-0 space-y-6">
            <h2 className="text-[20px] leading-[28px] font-semibold text-[var(--pub-ink)]">
              Informasi Cepat Sebelum Menghubungi Kami
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
              {QUICK_FAQS.map((item) => (
                <div
                  key={item.q}
                  className="rounded-[12px] bg-[var(--pub-bg)] border border-[var(--pub-border)] p-6 space-y-2"
                >
                  <h3 className="text-[14px] leading-[20px] font-semibold text-[var(--pub-ink)]">
                    {item.q}
                  </h3>
                  <p className="mt-0 text-[14px] leading-[22px] text-[var(--pub-slate)]">
                    {item.a}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
