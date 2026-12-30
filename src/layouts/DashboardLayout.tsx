import { Suspense } from "react";
import { Outlet } from "react-router-dom";
import { BookOpen, LogOut, ShieldAlert } from "lucide-react";
import {
  AppBreadcrumb,
  AppSidebar,
  CommandNavigation,
  MobileDock,
  PageSubNav,
  UserAccountMenu,
} from "@/components/custom/layout";
import { OfflineSyncIndicator } from "@/components/custom/layout/OfflineSyncIndicator";
import { SubscriptionRequiredModal } from "@/components/custom/SubscriptionRequiredModal";
import { ThemeToggle } from "@/components/custom/theme/ThemeToggle";
import { SekolahSwitcher } from "@/components/ui/SekolahSwitcher";
import { NotificationBell } from "@/features/pengumuman/components/NotificationBell";
import { useAuth } from "@/features/auth/components/auth-provider";
import { useExitImpersonation } from "@/features/auth/hooks/useExitImpersonation";
import { PageSkeleton } from "@/components/custom/loading/PageSkeleton";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { useTenant } from "@/store/tenant-context";
import { DEFAULT_BRAND_NAME, resolveHeaderBrandLogo } from "@/utils/brand-theme";
import { useIsMobile } from "@/utils/use-mobile";
import { cn } from "@/lib/utils";

export default function DashboardLayout() {
  const { user, activeSekolah, isImpersonating } = useAuth();
  const exitImpersonation = useExitImpersonation();
  const { brand } = useTenant();
  const isMobile = useIsMobile();
  const headerLogo = resolveHeaderBrandLogo({
    userSchoolId: user?.id_sekolah,
    activeSekolah,
    brand,
  });

  return (
    <SidebarProvider>
      {!isMobile && <AppSidebar />}

      <SidebarInset
        className={cn(
          "flex-1 min-w-0 flex flex-col h-dvh overflow-hidden",
          isMobile ? "pb-[calc(5rem+env(safe-area-inset-bottom))]" : ""
        )}
      >
        <header className="flex h-[calc(4rem+env(safe-area-inset-top))] pt-[env(safe-area-inset-top)] shrink-0 items-center justify-between gap-2 border-b px-4 md:px-6 sticky top-0 bg-background/95 backdrop-blur z-40 shadow-sm/5 print:hidden">
          <div className="flex items-center gap-3 min-w-0">
            {isMobile ? (
              <>
                <BrandLogo
                  src={headerLogo.src}
                  alt={headerLogo.alt}
                  className="h-9 w-9 rounded-lg bg-background border shadow-xs shrink-0"
                  fallback={
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                      <BookOpen className="h-4 w-4" />
                    </div>
                  }
                />
                <Separator orientation="vertical" className="h-6 hidden sm:block" />
                <span className="text-sm font-bold tracking-tight truncate">
                  {brand?.nama_aplikasi || DEFAULT_BRAND_NAME}
                </span>
              </>
            ) : (
              <CommandNavigation variant="desktop" />
            )}
          </div>

          <div className="flex items-center gap-1 sm:gap-2">
            {isMobile && <CommandNavigation variant="mobile" />}
            <OfflineSyncIndicator enabled={!!user} />
            <NotificationBell />
            <SekolahSwitcher />
            <ThemeToggle />
            <UserAccountMenu />
          </div>
        </header>

        <main className="flex-1 overflow-y-auto overflow-x-hidden w-full bg-slate-50/50 dark:bg-transparent flex flex-col justify-between">
          {isImpersonating && (
            <div
              role="alert"
              className="flex items-center justify-between gap-3 px-4 md:px-6 py-2 bg-amber-500/15 border-b border-amber-500/30 text-amber-900 dark:text-amber-200 text-xs sm:text-sm print:hidden"
            >
              <div className="flex items-center gap-2 min-w-0">
                <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <span className="truncate">
                  Mode Impersonasi: masuk sebagai <strong>{user?.name}</strong> ({user?.role})
                </span>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={exitImpersonation}
                className="h-7 shrink-0 border-amber-500/40 bg-background/80 hover:bg-amber-500/20 text-amber-900 dark:text-amber-100 text-xs gap-1.5"
              >
                <LogOut className="h-3.5 w-3.5" />
                Keluar
              </Button>
            </div>
          )}

          <div className="w-full p-4 md:p-6 box-border flex-1 space-y-4">
            <AppBreadcrumb />
            <PageSubNav />
            <Suspense fallback={<PageSkeleton />}>
              <Outlet />
            </Suspense>
          </div>

          <SubscriptionRequiredModal />

          <footer className="py-4 px-4 md:px-6 text-center text-xs text-muted-foreground border-t bg-background/50 print:hidden">
            {brand?.copyright_text ||
              `© ${new Date().getFullYear()} ${brand?.nama_aplikasi || DEFAULT_BRAND_NAME}. All rights reserved.`}
          </footer>
        </main>

        {isMobile && <MobileDock />}
      </SidebarInset>
    </SidebarProvider>
  );
}
