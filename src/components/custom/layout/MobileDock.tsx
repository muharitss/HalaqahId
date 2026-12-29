import { useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowLeft, LogOut, Menu, Settings, UserCircle } from "lucide-react";
import { useAuth } from "@/features/auth/components/auth-provider";
import { useExitImpersonation } from "@/features/auth/hooks/useExitImpersonation";
import { Term } from "@/components/ui/Term";
import { FeatureGate } from "@/components/ui/FeatureGate";
import { PermissionGate } from "@/components/ui/PermissionGate";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  getMobileQuickItems,
  getNavigationGroups,
  getProfilePath,
  getSettingsPath,
  isNavItemActive,
  isSubItemActive,
} from "@/config/navigation";
import { Role } from "@/types/domain/enums";
import { isPlatformSuperadminUser } from "@/routes/guards";
import { cn } from "@/lib/utils";

export function MobileDock() {
  const { user, logout, isImpersonating } = useAuth();
  const exitImpersonation = useExitImpersonation();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const isPlatformSuperadmin = isPlatformSuperadminUser(user);
  const quickItems = useMemo(() => getMobileQuickItems(user?.role), [user?.role]);
  const navGroups = useMemo(
    () => getNavigationGroups(user?.role, { isPlatformSuperadmin }),
    [user?.role, isPlatformSuperadmin]
  );
  const settingsPath = getSettingsPath(user?.role);
  const profilePath = getProfilePath(user?.role);

  const handleBackFromImpersonation = async () => {
    setDrawerOpen(false);
    await exitImpersonation();
  };

  return (
    <nav
      aria-label="Navigasi Mobile"
      className="dock fixed bottom-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-md border-t border-border/60 shadow-[0_-4px_16px_rgba(0,0,0,0.06)] pb-[calc(0.5rem+env(safe-area-inset-bottom))] pt-2 print:hidden"
    >
      {quickItems.map((item) => {
        const IconComp = item.icon;
        const isActive = isNavItemActive(item, location.pathname);
        let dockLink = (
          <Link
            key={item.id}
            to={item.path}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "transition-all duration-200 ease-in-out",
              isActive
                ? "dock-active text-primary scale-105"
                : "text-muted-foreground/80 hover:text-foreground"
            )}
          >
            <IconComp
              className={cn(
                "size-5 transition-transform duration-200",
                isActive && "scale-110"
              )}
            />
            <span className="dock-label text-[10px] tracking-tight">
              {item.termCode ? <Term code={item.termCode} /> : item.label}
            </span>
          </Link>
        );

        if (item.featureCode) {
          dockLink = (
            <FeatureGate key={`feature-${item.id}`} code={item.featureCode}>
              {dockLink}
            </FeatureGate>
          );
        }

        if (item.permission) {
          dockLink = (
            <PermissionGate key={`perm-${item.id}`} permission={item.permission}>
              {dockLink}
            </PermissionGate>
          );
        }

        return dockLink;
      })}

      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetTrigger asChild>
          <button
            type="button"
            className={cn(
              "transition-all duration-200 ease-in-out",
              drawerOpen
                ? "dock-active text-primary"
                : "text-muted-foreground/80 hover:text-foreground"
            )}
            aria-label="Menu Lainnya"
          >
            <Menu className="size-5" />
            <span className="dock-label text-[10px] tracking-tight">Menu</span>
          </button>
        </SheetTrigger>

        <SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto rounded-t-2xl pb-8">
          <SheetHeader className="text-left pb-2">
            <SheetTitle className="flex items-center justify-between gap-2">
              <span>Menu Navigasi</span>
              <span className="text-xs font-normal text-muted-foreground capitalize truncate">
                {user?.name} ({user?.role?.toLowerCase().replace(/_/g, " ")})
              </span>
            </SheetTitle>
          </SheetHeader>

          <div className="space-y-5 py-2">
            {isImpersonating && (
              <Button
                variant="outline"
                className="w-full justify-start gap-2 bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30"
                onClick={handleBackFromImpersonation}
              >
                <ArrowLeft className="h-4 w-4" />
                {user?.originalUser?.role === Role.SUPERADMIN
                  ? "Kembali ke Superadmin"
                  : "Kembali ke Admin"}
              </Button>
            )}

            {navGroups.map((group) => (
              <div key={group.id} className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground px-1">
                  {group.title}
                </p>
                <div className="space-y-2">
                  {group.items.map((item) => {
                    const IconComp = item.icon;
                    const isActive = isNavItemActive(item, location.pathname);
                    const hasSubItems = Boolean(item.subItems && item.subItems.length > 0);

                    let node = (
                      <div
                        key={item.id}
                        className={cn(
                          "rounded-xl border transition-colors",
                          isActive
                            ? "border-primary/40 bg-sidebar-accent/50"
                            : "border-border/70 bg-card"
                        )}
                      >
                        <Link
                          to={item.path}
                          onClick={() => setDrawerOpen(false)}
                          className={cn(
                            "flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium",
                            isActive ? "text-sidebar-accent-foreground" : "text-foreground"
                          )}
                        >
                          <IconComp
                            className={cn(
                              "h-4 w-4 shrink-0",
                              isActive ? "text-primary" : "text-muted-foreground"
                            )}
                          />
                          <span className="truncate">
                            {item.termCode ? (
                              <>
                                {item.termPrefix || ""}
                                <Term code={item.termCode} />
                              </>
                            ) : (
                              item.label
                            )}
                          </span>
                        </Link>

                        {hasSubItems && item.subItems && (
                          <div className="flex flex-wrap gap-1.5 px-3 pb-2.5 pt-0.5">
                            {item.subItems.map((sub) => {
                              const subActive = isSubItemActive(sub, location.pathname);
                              let subNode = (
                                <Link
                                  key={sub.path}
                                  to={sub.path}
                                  onClick={() => setDrawerOpen(false)}
                                  className={cn(
                                    "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                                    subActive
                                      ? "border-primary/30 bg-primary/10 text-primary"
                                      : "border-border/70 bg-background text-muted-foreground hover:text-foreground"
                                  )}
                                >
                                  {sub.termCode ? (
                                    <>
                                      {sub.termPrefix || ""}
                                      <Term code={sub.termCode} />
                                    </>
                                  ) : (
                                    sub.label
                                  )}
                                </Link>
                              );

                              if (sub.featureCode) {
                                subNode = (
                                  <FeatureGate key={`sub-f-${sub.path}`} code={sub.featureCode}>
                                    {subNode}
                                  </FeatureGate>
                                );
                              }

                              if (sub.permission) {
                                subNode = (
                                  <PermissionGate key={`sub-p-${sub.path}`} permission={sub.permission}>
                                    {subNode}
                                  </PermissionGate>
                                );
                              }

                              return subNode;
                            })}
                          </div>
                        )}
                      </div>
                    );

                    if (item.featureCode) {
                      node = (
                        <FeatureGate key={`feature-${item.id}`} code={item.featureCode}>
                          {node}
                        </FeatureGate>
                      );
                    }

                    if (item.permission) {
                      node = (
                        <PermissionGate key={`perm-${item.id}`} permission={item.permission}>
                          {node}
                        </PermissionGate>
                      );
                    }

                    return node;
                  })}
                </div>
              </div>
            ))}

            <Separator />

            <div className="grid grid-cols-2 gap-2">
              <Link
                to={profilePath}
                onClick={() => setDrawerOpen(false)}
                className="flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium bg-card hover:bg-muted/50"
              >
                <UserCircle className="h-4 w-4 text-primary" /> Profil Saya
              </Link>
              <Link
                to={settingsPath}
                onClick={() => setDrawerOpen(false)}
                className="flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium bg-card hover:bg-muted/50"
              >
                <Settings className="h-4 w-4 text-primary" /> Pengaturan
              </Link>
            </div>

            <Button
              variant="destructive"
              className="w-full gap-2"
              onClick={() => {
                setDrawerOpen(false);
                logout();
              }}
            >
              <LogOut className="h-4 w-4" /> Keluar Aplikasi
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </nav>
  );
}
