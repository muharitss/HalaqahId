import { useState, useMemo } from "react";
import { useAuth } from "@/features/auth/components/auth-provider";
import { useExitImpersonation } from "@/features/auth/hooks/useExitImpersonation";
import { Link, useLocation } from "react-router-dom";
import { Term } from "@/components/ui/Term";
import { FeatureGate } from "@/components/ui/FeatureGate";
import { PermissionGate } from "@/components/ui/PermissionGate";
import {
  getMobileQuickItems,
  getNavigationGroups,
  getProfilePath,
  getSettingsPath,
} from "@/config/navigation";
import { Role } from "@/types/domain/enums";
import { isPlatformSuperadminUser } from "@/routes/guards";
import { cn } from "@/lib/utils";
import { Menu, Settings, LogOut, ArrowLeft, UserCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const DASHBOARD_ROOTS = ["/superadmin", "/kepala-muhafidz", "/muhafidz"];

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

  const isRouteActive = (path: string) => {
    if (DASHBOARD_ROOTS.includes(path)) {
      return location.pathname === path;
    }
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  const handleBackFromImpersonation = async () => {
    setDrawerOpen(false);
    await exitImpersonation();
  };

  return (
    <nav
      aria-label="Navigasi Mobile"
      className="dock fixed bottom-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-md border-t border-border/60 shadow-[0_-4px_16px_rgba(0,0,0,0.06)] pb-[calc(0.5rem+env(safe-area-inset-bottom))] pt-2"
    >
      {quickItems.map((item) => {
        const IconComp = item.icon;
        const isActive = isRouteActive(item.path);
        let dockLink = (
          <Link
            key={item.path}
            to={item.path}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "transition-all duration-200 ease-in-out",
              isActive ? "dock-active text-primary scale-105" : "text-muted-foreground/80 hover:text-foreground"
            )}
          >
            <IconComp className={cn("size-5 transition-transform duration-200", isActive && "scale-110")} />
            <span className="dock-label text-[10px] tracking-tight">
              {item.termCode ? <Term code={item.termCode} /> : item.label}
            </span>
          </Link>
        );

        if (item.featureCode) {
          dockLink = (
            <FeatureGate key={`feature-${item.path}`} code={item.featureCode}>
              {dockLink}
            </FeatureGate>
          );
        }

        if (item.permission) {
          dockLink = (
            <PermissionGate key={item.path} permission={item.permission}>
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
              drawerOpen ? "dock-active text-primary" : "text-muted-foreground/80 hover:text-foreground"
            )}
            aria-label="Menu Lainnya"
          >
            <Menu className="size-5" />
            <span className="dock-label text-[10px] tracking-tight">Menu</span>
          </button>
        </SheetTrigger>

        <SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto rounded-t-2xl pb-8">
          <SheetHeader className="text-left pb-2">
            <SheetTitle className="flex items-center justify-between">
              <span>Menu Navigasi</span>
              <span className="text-xs font-normal text-muted-foreground capitalize">
                {user?.name} ({user?.role?.toLowerCase().replace(/_/g, " ")})
              </span>
            </SheetTitle>
          </SheetHeader>

          <div className="space-y-5 py-2">
            {isImpersonating && (
              <Button
                variant="outline"
                className="w-full justify-start gap-2 bg-amber-500/10 text-amber-600 border-amber-500/30"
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
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground px-1">
                  {group.title}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {group.items.map((item) => {
                    const IconComp = item.icon;
                    const isActive = isRouteActive(item.path);
                    let node = (
                      <Link
                        key={item.path}
                        to={item.path}
                        onClick={() => setDrawerOpen(false)}
                        className={cn(
                          "flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-xs font-medium transition-colors",
                          isActive
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border/60 bg-card hover:bg-muted/50 text-foreground"
                        )}
                      >
                        <IconComp className="h-4 w-4 shrink-0" />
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
                    );

                    if (item.featureCode) {
                      node = (
                        <FeatureGate key={`feature-${item.path}`} code={item.featureCode}>
                          {node}
                        </FeatureGate>
                      );
                    }

                    if (item.permission) {
                      node = (
                        <PermissionGate key={`perm-${item.path}`} permission={item.permission}>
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
