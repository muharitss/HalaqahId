import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { useAuth } from "@/features/auth/components/auth-provider";
import { ThemeToggle } from "@/components/custom/theme/ThemeToggle";
import { BrandMark } from "./BrandMark";

export const Header: React.FC = () => {
  const { user } = useAuth();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navigation = [
    { name: "Fitur", href: "/features" },
    { name: "Tentang", href: "/about" },
    { name: "Tanya Jawab", href: "/faq" },
    { name: "Blog", href: "/blog" },
    { name: "Portal Wali", href: "/portal" },
    { name: "Kontak", href: "/contact" },
  ];

  const isActive = (href: string) => {
    if (href === "/blog") {
      return location.pathname === "/blog" || location.pathname.startsWith("/blog/");
    }
    return location.pathname === href;
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[var(--pub-border)] bg-[var(--pub-bg)]/95 backdrop-blur-md supports-[backdrop-filter]:bg-[var(--pub-bg)]/90 pt-[env(safe-area-inset-top)] font-[family-name:var(--font-display)]">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-6 lg:px-8 xl:px-0 h-[72px] flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <Link
          to="/"
          className="inline-flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pub-brand)] rounded-lg"
          aria-label="HalaqahId Beranda"
        >
          <BrandMark />
        </Link>

        {/* Desktop Nav */}
        <nav aria-label="Navigasi utama" className="hidden lg:flex items-center gap-1">
          {navigation.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.name}
                to={item.href}
                aria-current={active ? "page" : undefined}
                className={`rounded-lg px-3 py-2 text-[14px] leading-[20px] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pub-brand)] ${
                  active
                    ? "bg-[var(--pub-meadow)] text-[var(--pub-moss)] font-semibold"
                    : "text-[var(--pub-slate)] hover:text-[var(--pub-ink)] hover:bg-[var(--pub-surface)] font-medium"
                }`}
              >
                {item.name}
              </Link>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <ThemeToggle />
          {user ? (
            <Link
              to="/dashboard"
              className="hidden sm:inline-flex items-center justify-center h-10 px-5 rounded-lg bg-[var(--pub-brand)] hover:bg-[var(--pub-brand-hover)] text-white text-[14px] leading-[20px] font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pub-brand)] focus-visible:ring-offset-2"
            >
              Ke Dashboard
            </Link>
          ) : (
            <div className="hidden sm:flex items-center gap-3">
              <Link
                to="/login"
                className="inline-flex items-center justify-center h-10 px-4 rounded-lg border border-[var(--pub-border)] bg-[var(--pub-bg)] hover:bg-[var(--pub-surface)] text-[var(--pub-ink)] text-[14px] leading-[20px] font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pub-brand)]"
              >
                Masuk
              </Link>
              <Link
                to="/register-tenant"
                className="inline-flex items-center justify-center h-10 px-5 rounded-lg bg-[var(--pub-brand)] hover:bg-[var(--pub-brand-hover)] text-white text-[14px] leading-[20px] font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pub-brand)] focus-visible:ring-offset-2"
              >
                Uji Coba Gratis
              </Link>
            </div>
          )}

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Toggle menu"
            aria-expanded={mobileMenuOpen}
            aria-controls="public-mobile-menu"
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[var(--pub-border)] bg-[var(--pub-bg)] hover:bg-[var(--pub-surface)] text-[var(--pub-ink)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pub-brand)]"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Nav Menu */}
      {mobileMenuOpen && (
        <div
          id="public-mobile-menu"
          className="lg:hidden border-t border-[var(--pub-border)] bg-[var(--pub-bg)] px-5 py-4 space-y-1.5"
        >
          <nav aria-label="Navigasi mobile" className="flex flex-col gap-1">
            {navigation.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`rounded-lg px-3 py-2.5 text-[14px] leading-[20px] transition-colors ${
                    active
                      ? "bg-[var(--pub-meadow)] text-[var(--pub-moss)] font-semibold"
                      : "text-[var(--pub-slate)] hover:text-[var(--pub-ink)] hover:bg-[var(--pub-surface)] font-medium"
                  }`}
                >
                  {item.name}
                </Link>
              );
            })}
          </nav>

          <div className="border-t border-[var(--pub-border)] pt-4 mt-3 flex flex-col gap-2.5">
            {user ? (
              <Link
                to="/dashboard"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex items-center justify-center h-10 w-full rounded-lg bg-[var(--pub-brand)] hover:bg-[var(--pub-brand-hover)] text-white text-[14px] font-semibold transition-colors"
              >
                Ke Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex items-center justify-center h-10 w-full rounded-lg border border-[var(--pub-border)] bg-[var(--pub-bg)] hover:bg-[var(--pub-surface)] text-[var(--pub-ink)] text-[14px] font-medium transition-colors"
                >
                  Masuk
                </Link>
                <Link
                  to="/register-tenant"
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex items-center justify-center h-10 w-full rounded-lg bg-[var(--pub-brand)] hover:bg-[var(--pub-brand-hover)] text-white text-[14px] font-semibold transition-colors"
                >
                  Uji Coba Gratis
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
