import { Fragment, type ReactNode } from "react";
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
  badge?: ReactNode;
  group?: string;
  disabled?: boolean;
  hasError?: boolean;
}

export interface SettingsRelatedLink {
  label: string;
  description?: string;
  to: string;
}

export interface SettingsDetailLayoutProps {
  title: ReactNode;
  description: ReactNode;
  backPath: string;
  backLabel?: string;
  onBack?: () => void;
  scopeBadge?: ReactNode;
  actions?: ReactNode;
  activeSection?: "profil" | "sekolah";
  showQuickSwitcher?: boolean;
  headerStrip?: ReactNode;
  banners?: ReactNode;
  navItems?: SettingsNavItem[];
  activeTab?: string;
  onTabChange?: (tabId: string) => void;
  relatedLinks?: SettingsRelatedLink[];
  contentMaxWidth?: "3xl" | "4xl" | "5xl" | "full";
  className?: string;
  children: ReactNode;
  stickyBar?: ReactNode;
}

const MAX_WIDTH_CLASSES: Record<
  NonNullable<SettingsDetailLayoutProps["contentMaxWidth"]>,
  string
> = {
  "3xl": "max-w-3xl",
  "4xl": "max-w-4xl",
  "5xl": "max-w-5xl",
  full: "max-w-full",
};

interface GroupedNavItems {
  group: string | null;
  items: SettingsNavItem[];
}

function groupNavItems(items: SettingsNavItem[]): GroupedNavItems[] {
  const hasAnyGroup = items.some((item) => Boolean(item.group));
  if (!hasAnyGroup) {
    return [{ group: null, items }];
  }

  const groups: GroupedNavItems[] = [];
  for (const item of items) {
    const groupName = item.group ?? null;
    const last = groups[groups.length - 1];
    if (last && last.group === groupName) {
      last.items.push(item);
    } else {
      groups.push({ group: groupName, items: [item] });
    }
  }
  return groups;
}

export function SettingsDetailLayout({
  title,
  description,
  backPath,
  backLabel = "Kembali ke Pengaturan",
  onBack,
  scopeBadge,
  actions,
  activeSection,
  showQuickSwitcher = false,
  headerStrip,
  banners,
  navItems,
  activeTab,
  onTabChange,
  relatedLinks,
  contentMaxWidth,
  className,
  children,
  stickyBar,
}: SettingsDetailLayoutProps) {
  const navigate = useNavigate();
  const labelSekolah = useTerminology("SEKOLAH");

  const hasNav = Boolean(navItems && navItems.length > 0);
  const resolvedMaxWidth = contentMaxWidth ?? (hasNav ? "3xl" : "full");
  const maxWidthClass = MAX_WIDTH_CLASSES[resolvedMaxWidth];
  const groupedNav = hasNav ? groupNavItems(navItems!) : [];

  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }
    navigate(backPath);
  };

  const handleSelectTab = (tabId: string) => {
    onTabChange?.(tabId);
  };

  const hasRightSlot = showQuickSwitcher || Boolean(actions);

  return (
    <div
      className={cn(
        "w-full space-y-6 text-left pb-24 md:pb-12",
        className
      )}
    >
      {/* Unified Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={handleBack}
            className="rounded-xl h-9 w-9 shrink-0 bg-card hover:bg-muted shadow-xs mt-0.5 sm:mt-0"
            title={backLabel}
            aria-label={backLabel}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground mb-0">
                {title}
              </h1>
              {scopeBadge}
            </div>
            <p className="text-sm text-muted-foreground mt-1 mb-0 max-w-[65ch] leading-relaxed">
              {description}
            </p>
          </div>
        </div>

        {hasRightSlot && (
          <div className="flex flex-wrap items-center gap-2 shrink-0 self-start sm:self-center">
            {showQuickSwitcher && (
              <div
                role="group"
                aria-label="Berpindah antara Profil Saya dan Profil Sekolah"
                className="inline-flex items-center rounded-lg border bg-muted p-1 shrink-0"
              >
                <button
                  type="button"
                  onClick={() => navigate("/kepala-muhafidz/profil")}
                  aria-current={activeSection === "profil" ? "page" : undefined}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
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
                  aria-current={activeSection === "sekolah" ? "page" : undefined}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                    activeSection === "sekolah"
                      ? "bg-card text-foreground font-semibold shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  Profil {labelSekolah}
                </button>
              </div>
            )}
            {actions}
          </div>
        )}
      </div>

      {banners}
      {headerStrip}

      {hasNav ? (
        <>
          {/* Mobile Horizontal Scrollable Tabs */}
          <div
            role="tablist"
            aria-label="Navigasi seksi pengaturan"
            className="flex md:hidden items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1"
          >
            {navItems!.map((item) => {
              const isActive = item.id === activeTab;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  disabled={item.disabled}
                  onClick={() => handleSelectTab(item.id)}
                  className={cn(
                    "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors shrink-0 border cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50 disabled:cursor-not-allowed",
                    isActive
                      ? "bg-sidebar-accent text-sidebar-accent-foreground border-transparent font-semibold"
                      : "bg-card text-muted-foreground border-border hover:text-foreground"
                  )}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  {item.badge}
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
              <nav aria-label="Navigasi seksi" className="flex flex-col gap-3">
                {groupedNav.map((grp, groupIndex) => (
                  <Fragment key={grp.group ?? `group-${groupIndex}`}>
                    <div className="flex flex-col gap-1">
                      {grp.group && (
                        <p className="px-3 pb-0.5 text-xs font-medium text-muted-foreground">
                          {grp.group}
                        </p>
                      )}
                      {grp.items.map((item) => {
                        const isActive = item.id === activeTab;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            disabled={item.disabled}
                            onClick={() => handleSelectTab(item.id)}
                            aria-current={isActive ? "page" : undefined}
                            className={cn(
                              "w-full flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50 disabled:cursor-not-allowed",
                              isActive
                                ? "bg-sidebar-accent text-sidebar-accent-foreground font-semibold"
                                : "text-muted-foreground font-medium hover:bg-muted/70 hover:text-foreground"
                            )}
                          >
                            <span className="flex items-center gap-2 min-w-0 truncate">
                              {item.icon}
                              <span className="truncate">{item.label}</span>
                            </span>
                            <span className="flex items-center gap-1.5 shrink-0">
                              {item.badge}
                              {item.hasError && (
                                <span
                                  className="h-2 w-2 rounded-full bg-destructive shrink-0"
                                  aria-label="Ada kesalahan validasi"
                                />
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </Fragment>
                ))}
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
                        className="w-full text-left rounded-lg px-3 py-1.5 hover:bg-muted/70 transition-colors cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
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

            <div className={cn("flex-1 min-w-0 w-full", maxWidthClass)}>
              {children}
              {stickyBar}
            </div>
          </div>
        </>
      ) : (
        <div className={cn("w-full min-w-0", maxWidthClass)}>
          {children}
          {stickyBar}
        </div>
      )}
    </div>
  );
}
