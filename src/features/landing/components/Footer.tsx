import React from "react";
import { Link } from "react-router-dom";
import { CONTACT_INFO } from "../constants/contact";
import { BrandMark } from "./BrandMark";

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-[var(--pub-border)] bg-[var(--pub-surface)] text-left font-[family-name:var(--font-display)]">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-6 lg:px-8 xl:px-0 pt-16 pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
          {/* Brand & Description */}
          <div className="lg:col-span-4 space-y-4">
            <Link to="/" className="inline-flex items-center" aria-label="HalaqahId Beranda">
              <BrandMark />
            </Link>
            <p className="mt-0 text-[14px] leading-[22px] text-[var(--pub-slate)]">
              Platform manajemen tahfidz Quran berbasis web untuk mendigitalisasi setoran, mempermudah pelaporan kepada wali santri, serta mendampingi muhafiz dengan verifikasi bacaan berbasis suara.
            </p>
            <div className="pt-1 space-y-2 text-[14px] leading-[20px] text-[var(--pub-slate)]">
              <div className="font-medium">
                Email:{" "}
                <a
                  href={`mailto:${CONTACT_INFO.email}`}
                  className="hover:text-[var(--pub-ink)] transition-colors"
                >
                  {CONTACT_INFO.email}
                </a>
              </div>
              <div className="font-medium">
                WhatsApp:{" "}
                <a
                  href={CONTACT_INFO.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[var(--pub-ink)] transition-colors"
                >
                  {CONTACT_INFO.phoneDisplay}
                </a>
              </div>
              <div className="font-normal">
                Alamat:{" "}
                <span className="leading-[20px]">{CONTACT_INFO.address}</span>
              </div>
            </div>
          </div>

          {/* Link Columns */}
          <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-3 gap-8 lg:gap-12">
            <div className="space-y-3">
              <h4 className="text-[14px] leading-[20px] font-semibold text-[var(--pub-ink)]">
                Produk
              </h4>
              <ul className="space-y-3 text-[14px] leading-[20px]">
                <li>
                  <Link
                    to="/features"
                    className="text-[var(--pub-slate)] hover:text-[var(--pub-ink)] transition-colors"
                  >
                    Fitur Lengkap
                  </Link>
                </li>
                <li>
                  <Link
                    to="/features#mushaf"
                    className="text-[var(--pub-slate)] hover:text-[var(--pub-ink)] transition-colors"
                  >
                    Input dari Mushaf
                  </Link>
                </li>
                <li>
                  <Link
                    to="/features#tahfidz-ai"
                    className="text-[var(--pub-slate)] hover:text-[var(--pub-ink)] transition-colors"
                  >
                    Asisten Tahfidz AI
                  </Link>
                </li>
                <li>
                  <Link
                    to="/features#ujian"
                    className="text-[var(--pub-slate)] hover:text-[var(--pub-ink)] transition-colors"
                  >
                    Evaluasi &amp; Ujian
                  </Link>
                </li>
                <li>
                  <Link
                    to="/portal"
                    className="text-[var(--pub-slate)] hover:text-[var(--pub-ink)] transition-colors"
                  >
                    Portal Wali Santri
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <h4 className="text-[14px] leading-[20px] font-semibold text-[var(--pub-ink)]">
                Solusi Lembaga
              </h4>
              <ul className="space-y-3 text-[14px] leading-[20px]">
                <li>
                  <Link
                    to="/aplikasi-pondok-pesantren"
                    className="text-[var(--pub-slate)] hover:text-[var(--pub-ink)] transition-colors"
                  >
                    Pondok Pesantren
                  </Link>
                </li>
                <li>
                  <Link
                    to="/aplikasi-rumah-tahfidz"
                    className="text-[var(--pub-slate)] hover:text-[var(--pub-ink)] transition-colors"
                  >
                    Rumah Tahfidz
                  </Link>
                </li>
                <li>
                  <Link
                    to="/aplikasi-tahfidz"
                    className="text-[var(--pub-slate)] hover:text-[var(--pub-ink)] transition-colors"
                  >
                    Sekolah Islam Terpadu
                  </Link>
                </li>
                <li>
                  <Link
                    to="/aplikasi-tpq"
                    className="text-[var(--pub-slate)] hover:text-[var(--pub-ink)] transition-colors"
                  >
                    TPQ &amp; Madrasah
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <h4 className="text-[14px] leading-[20px] font-semibold text-[var(--pub-ink)]">
                Perusahaan
              </h4>
              <ul className="space-y-3 text-[14px] leading-[20px]">
                <li>
                  <Link
                    to="/about"
                    className="text-[var(--pub-slate)] hover:text-[var(--pub-ink)] transition-colors"
                  >
                    Tentang Kami
                  </Link>
                </li>
                <li>
                  <Link
                    to="/contact"
                    className="text-[var(--pub-slate)] hover:text-[var(--pub-ink)] transition-colors"
                  >
                    Hubungi Kami
                  </Link>
                </li>
                <li>
                  <Link
                    to="/blog"
                    className="text-[var(--pub-slate)] hover:text-[var(--pub-ink)] transition-colors"
                  >
                    Blog &amp; Wawasan
                  </Link>
                </li>
                <li>
                  <Link
                    to="/faq"
                    className="text-[var(--pub-slate)] hover:text-[var(--pub-ink)] transition-colors"
                  >
                    Tanya Jawab
                  </Link>
                </li>
                <li>
                  <Link
                    to="/ijazah/verify"
                    className="text-[var(--pub-slate)] hover:text-[var(--pub-ink)] transition-colors"
                  >
                    Verifikasi Ijazah
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="border-t border-[var(--pub-border)] mt-12 pt-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-[12px] leading-[16px] text-[var(--pub-slate)]">
          <p className="mt-0">
            © 2026 HalaqahId. Dibuat dengan khidmat untuk pendidikan Al-Quran di Indonesia.
          </p>
          <div className="flex flex-wrap items-center gap-6 font-medium">
            <Link to="/features#keamanan" className="hover:text-[var(--pub-ink)] transition-colors">
              Kebijakan Privasi
            </Link>
            <Link to="/faq" className="hover:text-[var(--pub-ink)] transition-colors">
              Syarat Layanan
            </Link>
            <Link to="/contact" className="hover:text-[var(--pub-ink)] transition-colors">
              Status Sistem
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
