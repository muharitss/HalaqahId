import { useEffect, useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowLeft, BookOpen, LogOut, Settings } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Term } from "@/components/ui/Term";
import { FeatureGate } from "@/components/ui/FeatureGate";
import { PermissionGate } from "@/components/ui/PermissionGate";
import { useAuth } from "@/features/auth/components/auth-provider";
import { useExitImpersonation } from "@/features/auth/hooks/useExitImpersonation";
import { getInitials } from "@/features/profil/utils/format-initials";
import { useTenant } from "@/store/tenant-context";
import { DEFAULT_BRAND_NAME, resolveHeaderBrandLogo } from "@/utils/brand-theme";
import { resolveTerminologyLabel } from "@/hooks/useTerminology";
import {
  getNavigationGroups,
  getProfilePath,
  getSettingsPath,
  isNavItemActive,
  isSettingsRouteActive,
} from "@/config/navigation";
import { isPlatformSuperadminUser } from "@/routes/guards";
import { Role } from "@/types/domain/enums";
import { cn } from "@/lib/utils";

function formatRoleLabel(role?: Role): string {
  switch (role) {
    case Role.SUPERADMIN:
      return "Superadmin";
    case Role.ADMIN:
      return "Admin";
    case Role.KOORDINATOR_TAHFIZ:
      return "Koordinator Tahfidz";
    case Role.MUHAFIZ:
      return "Muhafiz";
    default:
      return "";
  }
}

export function AppSidebar() {
  const { user, activeSekolah, logout, isImpersonating } = useAuth();
  const handleBackToSuperadmin = useExitImpersonation();
  const { brand, terminology } = useTenant();
  const location = useLocation();
  const { isMobile, setOpenMobile, state, toggleSidebar } = useSidebar();
  const headerLogo = resolveHeaderBrandLogo({
    userSchoolId: user?.id_sekolah,
    activeSekolah,
    brand,
  });

  const isPlatformSuperadmin = isPlatformSuperadminUser(user);
  const navGroups = useMemo(
    () => getNavigationGroups(user?.role, { isPlatformSuperadmin }),
    [user?.role, isPlatformSuperadmin]
  );
  const settingsPath = getSettingsPath(user?.role);
  const profilePath = getProfilePath(user?.role);
  const settingsActive = isSettingsRouteActive(user?.role, location.pathname);
  const avatarUrl = user?.foto_url || user?.foto || user?.avatarUrl || undefined;

  useEffect(() => {
    if (isMobile) {
      setOpenMobile(false);
    }
  }, [location.pathname, isMobile, setOpenMobile]);

  return (
    <Sidebar collapsible="icon" className="bg-sidebar text-sidebar-foreground">
      <SidebarHeader
        onClick={state === "collapsed" ? toggleSidebar : undefined}
        onKeyDown={(e) => {
          if (state === "collapsed" && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            toggleSidebar();
          }
        }}
        role={state === "collapsed" ? "button" : undefined}
        tabIndex={state === "collapsed" ? 0 : undefined}
        title={state === "collapsed" ? "Buka Sidebar" : undefined}
        className={cn(
          "h-16 border-b flex flex-row items-center gap-3 px-3 transition-colors",
          state === "collapsed" &&
            "cursor-pointer justify-center px-2 hover:bg-sidebar-accent/50"
        )}
      >
        <div
          className={cn(
            "flex h-8 w-8 items-center justify-center rounded-lg overflow-hidden shrink-0 transition-opacity",
            state === "collapsed" && "hover:opacity-80"
          )}
        >
          <BrandLogo
            src={headerLogo.src}
            alt={headerLogo.alt}
            className="h-full w-full bg-background"
            fallback={
              <div className="flex h-full w-full items-center justify-center bg-primary text-primary-foreground">
                <BookOpen className="h-4 w-4" />
              </div>
            }
          />
        </div>
        <div className="flex flex-col overflow-hidden whitespace-nowrap group-data-[collapsible=icon]:hidden">
          <span className="font-bold tracking-tight">
            {brand?.nama_aplikasi || DEFAULT_BRAND_NAME}
          </span>
          {isImpersonating && (
            <span className="text-[11px] text-amber-600 dark:text-amber-400 font-medium">
              Mode Impersonasi
            </span>
          )}
        </div>
        <SidebarTrigger className="ml-auto group-data-[collapsible=icon]:hidden" />
      </SidebarHeader>

      <SidebarContent className="py-2">
        {isImpersonating && (
          <SidebarGroup className="group-data-[collapsible=icon]:hidden pb-1">
            <SidebarGroupContent>
              <SidebarMenuButton
                onClick={handleBackToSuperadmin}
                className="bg-amber-500/10 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 hover:text-amber-800"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" />
                <span>
                  {user?.originalUser?.role === Role.SUPERADMIN
                    ? "Kembali ke Superadmin"
                    : "Kembali ke Admin"}
                </span>
              </SidebarMenuButton>
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        {navGroups.map((group) => (
          <SidebarGroup key={group.id} className="py-1.5">
            <SidebarGroupLabel className="text-xs font-medium text-muted-foreground px-2">
              {group.title}
            </SidebarGroupLabel>

            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => {
                  const IconComp = item.icon;
                  const isActive = isNavItemActive(item, location.pathname);
                  const tooltipLabel = item.termCode
                    ? `${item.termPrefix || ""}${resolveTerminologyLabel(terminology, item.termCode)}`
                    : item.label;

                  let node = (
                    <SidebarMenuItem key={item.id}>
                      <SidebarMenuButton
                        asChild
                        isActive={isActive}
                        tooltip={tooltipLabel}
                      >
                        <Link
                          to={item.path}
                          aria-current={isActive ? "page" : undefined}
                        >
                          <IconComp className="h-4 w-4 shrink-0" />
                          <span>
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
                      </SidebarMenuButton>
                    </SidebarMenuItem>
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
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter className="border-t p-3 group-data-[collapsible=icon]:p-2">
        <SidebarMenu className="space-y-0.5">
          <SidebarMenuItem className="group-data-[collapsible=icon]:hidden">
            <Link
              to={profilePath}
              className="flex items-center gap-2.5 rounded-lg px-2 py-2 mb-1 hover:bg-muted/70 transition-colors"
            >
              <Avatar className="h-8 w-8 shrink-0 border border-border">
                <AvatarImage
                  src={avatarUrl}
                  alt={user?.name || "Profil"}
                  className="object-cover"
                />
                <AvatarFallback className="bg-sidebar-accent text-sidebar-accent-foreground text-xs font-semibold">
                  {getInitials(user?.name)}
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-1 flex-col overflow-hidden text-left">
                <span className="text-sm font-medium truncate text-foreground">
                  {user?.name}
                </span>
                <span className="text-xs text-muted-foreground truncate">
                  {formatRoleLabel(user?.role)}
                </span>
              </div>
            </Link>
          </SidebarMenuItem>

          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              isActive={settingsActive}
              tooltip="Pengaturan"
            >
              <Link
                to={settingsPath}
                aria-current={settingsActive ? "page" : undefined}
              >
                <Settings className="h-4 w-4 shrink-0" />
                <span>Pengaturan</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>

          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={logout}
              tooltip="Keluar"
              className="text-destructive hover:text-destructive hover:bg-destructive/10"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              <span>Keluar</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
