import React, { useState } from "react";
import { SEO } from "@/components/custom/seo/SEO";
import { Header } from "../components/Header";
import { Footer } from "../components/Footer";
import { Mail, Phone, MapPin, Send } from "lucide-react";
import { toast } from "sonner";
import { landingService } from "../api";
import { CONTACT_INFO } from "../constants/contact";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedMessage = message.trim();

    if (!trimmedName || !trimmedEmail || !trimmedMessage) {
      toast.error("Semua field wajib diisi");
      return;
    }
    if (trimmedMessage.length < 10) {
      toast.error("Isi pesan minimal 10 karakter");
      return;
    }

    setSending(true);
    try {
      const res = await landingService.submitContact({
        name: trimmedName,
        email: trimmedEmail,
        message: trimmedMessage,
      });
      toast.success(
        res?.message || "Pesan Anda telah dikirim! Tim support kami akan segera menghubungi Anda."
      );
      setName("");
      setEmail("");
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
    <div className="flex flex-col min-h-screen text-foreground bg-background">
      <SEO
        title="Hubungi Kami - Konsultasi & Layanan Support"
        description="Hubungi tim support dan layanan pelanggan Halaqah ID. Tanyakan seputar harga paket, panduan migrasi data sekolah, atau request demo gratis."
        keywords="hubungi halaqah id, nomor support halaqah id, demo tahfidz gratis"
      />

      <Header />

      <main className="flex-1 py-16 sm:py-24 text-left">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            {/* Contact info */}
            <div className="lg:col-span-5 space-y-8">
              <div className="space-y-4">
                <h1 className="text-4xl font-black tracking-tight text-foreground">
                  Hubungi Kami
                </h1>
                <p className="text-muted-foreground leading-relaxed font-medium">
                  Apakah Anda ingin menanyakan detail integrasi WhatsApp, ingin request panduan demo bagi guru, atau butuh bantuan teknis migrasi? Tim kami siap menjawab pertanyaan Anda.
                </p>
              </div>

              <div className="space-y-6 pt-4">
                <div className="flex gap-4 items-start">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <Phone size={18} />
                  </div>
                  <div>
                    <h2 className="font-bold text-foreground text-sm">Nomor WhatsApp Support</h2>
                    <a
                      href={CONTACT_INFO.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-muted-foreground hover:text-primary transition-colors mt-1 inline-block"
                    >
                      {CONTACT_INFO.phoneDisplay}
                    </a>
                  </div>
                </div>

                <div className="flex gap-4 items-start">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <Mail size={18} />
                  </div>
                  <div>
                    <h2 className="font-bold text-foreground text-sm">Surat Elektronik (Email)</h2>
                    <a
                      href={`mailto:${CONTACT_INFO.email}`}
                      className="text-sm text-muted-foreground hover:text-primary transition-colors mt-1 inline-block"
                    >
                      {CONTACT_INFO.email}
                    </a>
                  </div>
                </div>

                <div className="flex gap-4 items-start">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <MapPin size={18} />
                  </div>
                  <div>
                    <h2 className="font-bold text-foreground text-sm">Kantor Pusat</h2>
                    <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
                      {CONTACT_INFO.address}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Form */}
            <div className="lg:col-span-7 bg-muted/40 dark:bg-card border border-border p-8 sm:p-10 rounded-3xl shadow-xs">
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <label htmlFor="contact-name" className="text-sm font-bold text-foreground">
                    Nama Lengkap Anda
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={100}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Masukkan nama lengkap Anda"
                    className="w-full px-4 py-3 bg-background text-foreground placeholder:text-muted-foreground border border-border rounded-xl text-sm focus:outline-none focus:border-primary transition-colors"
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="contact-email" className="text-sm font-bold text-foreground">
                    Alamat Email Aktif
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    maxLength={150}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@lembagaanda.com"
                    className="w-full px-4 py-3 bg-background text-foreground placeholder:text-muted-foreground border border-border rounded-xl text-sm focus:outline-none focus:border-primary transition-colors"
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="contact-message" className="text-sm font-bold text-foreground">
                    Isi Pesan / Pertanyaan
                  </label>
                  <textarea
                    id="contact-message"
                    required
                    minLength={10}
                    maxLength={2000}
                    rows={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tuliskan pertanyaan detail Anda di sini (minimal 10 karakter)..."
                    className="w-full px-4 py-3 bg-background text-foreground placeholder:text-muted-foreground border border-border rounded-xl text-sm focus:outline-none focus:border-primary transition-colors resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={sending}
                  className="w-full py-4 bg-primary hover:bg-primary/95 text-primary-foreground font-bold text-sm rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-primary/20 transition-all disabled:opacity-50"
                >
                  {sending ? (
                    <span>Mengirim pesan...</span>
                  ) : (
                    <>
                      <span>Kirim Pesan Sekarang</span>
                      <Send size={16} />
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
