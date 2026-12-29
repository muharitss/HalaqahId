import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { useTerminology } from "@/hooks/useTerminology";

export interface SettingsNavItem {
  id: string;
  label: string;
  icon?: ReactNode;
  hasError?: boolean;
}

export interface SettingsRelatedLink {
  label: string;
  description?: string;
  to: string;
}

interface SettingsDetailLayoutProps {
  title: ReactNode;
  description: ReactNode;
  backPath: string;
  backLabel?: string;
  activeSection?: "profil" | "sekolah";
  showQuickSwitcher?: boolean;
  headerStrip?: ReactNode;
  banners?: ReactNode;
  navItems: SettingsNavItem[];
  activeTab: string;
  onTabChange: (tabId: string) => void;
  relatedLinks?: SettingsRelatedLink[];
  children: ReactNode;
  stickyBar?: ReactNode;
}

export function SettingsDetailLayout({
  title,
  description,
  backPath,
  backLabel = "Kembali ke Pengaturan",
  activeSection,
  showQuickSwitcher = false,
  headerStrip,
  banners,
  navItems,
  activeTab,
  onTabChange,
  relatedLinks,
  children,
  stickyBar,
}: SettingsDetailLayoutProps) {
  const navigate = useNavigate();
  const labelSekolah = useTerminology("SEKOLAH");

  return (
    <div className="w-full space-y-6 text-left pb-20 md:pb-12">
      {/* Header Row — konsisten dengan BrandingSettingsPage & TerminologySettingsPage */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
        <div className="flex items-center gap-3 min-w-0">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => navigate(backPath)}
            className="rounded-xl h-9 w-9 shrink-0 bg-card hover:bg-muted shadow-xs"
            title={backLabel}
            aria-label={backLabel}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground mb-0 truncate">
              {title}
            </h1>
            <p className="text-sm text-muted-foreground mt-1 mb-0">
              {description}
            </p>
          </div>
        </div>

        {showQuickSwitcher && (
          <div
            role="group"
            aria-label="Berpindah antara Profil Saya dan Profil Sekolah"
            className="inline-flex items-center rounded-lg border bg-muted p-1 shrink-0 self-start sm:self-center"
          >
            <button
              type="button"
              onClick={() => navigate("/kepala-muhafidz/profil")}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                activeSection === "profil"
                  ? "bg-card text-foreground font-semibold shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Profil Saya
            </button>
            <button
              type="button"
              onClick={() => navigate("/kepala-muhafidz/profil-sekolah")}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                activeSection === "sekolah"
                  ? "bg-card text-foreground font-semibold shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Profil {labelSekolah}
            </button>
          </div>
        )}
      </div>

      {banners}
      {headerStrip}

      {/* Mobile Horizontal Scrollable Tabs */}
      <div
        role="tablist"
        aria-label="Navigasi seksi pengaturan"
        className="flex md:hidden items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1"
      >
        {navItems.map((item) => {
          const isActive = item.id === activeTab;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onTabChange(item.id)}
              className={cn(
                "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors shrink-0 border cursor-pointer",
                isActive
                  ? "bg-sidebar-accent text-sidebar-accent-foreground border-transparent font-semibold"
                  : "bg-card text-muted-foreground border-border hover:text-foreground"
              )}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.hasError && (
                <span
                  className="h-2 w-2 rounded-full bg-destructive shrink-0"
                  aria-label="Ada kesalahan validasi"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Desktop 2-Column Settings Workspace */}
      <div className="flex flex-col md:flex-row gap-6 items-start">
        <aside className="hidden md:flex w-[220px] shrink-0 flex-col gap-1 sticky top-20">
          <nav aria-label="Navigasi seksi" className="flex flex-col gap-1">
            {navItems.map((item) => {
              const isActive = item.id === activeTab;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "w-full flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm text-left transition-colors cursor-pointer",
                    isActive
                      ? "bg-sidebar-accent text-sidebar-accent-foreground font-semibold"
                      : "text-muted-foreground font-medium hover:bg-muted/70 hover:text-foreground"
                  )}
                >
                  <span className="flex items-center gap-2 min-w-0 truncate">
                    {item.icon}
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.hasError && (
                    <span
                      className="h-2 w-2 rounded-full bg-destructive shrink-0"
                      aria-label="Ada kesalahan validasi"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {relatedLinks && relatedLinks.length > 0 && (
            <div className="mt-4 space-y-2">
              <Separator />
              <p className="px-3 pt-1 text-xs font-medium text-muted-foreground">
                Tautan Terkait
              </p>
              <div className="flex flex-col gap-1">
                {relatedLinks.map((link) => (
                  <button
                    key={link.to}
                    type="button"
                    onClick={() => navigate(link.to)}
                    className="w-full text-left rounded-lg px-3 py-1.5 hover:bg-muted/70 transition-colors cursor-pointer group"
                  >
                    <span className="flex items-center justify-between text-xs font-medium text-foreground group-hover:text-primary">
                      <span>{link.label}</span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" />
                    </span>
                    {link.description && (
                      <span className="block text-[11px] text-muted-foreground mt-0.5">
                        {link.description}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
        </aside>

        <div className="flex-1 min-w-0 w-full max-w-3xl">
          {children}
          {stickyBar}
        </div>
      </div>
    </div>
  );
}
