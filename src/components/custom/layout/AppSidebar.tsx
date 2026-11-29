import { useAuth } from "@/features/auth/components/auth-provider";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faSignOutAlt,
  faBookOpen,
  faArrowLeft,
  faUserShield,
  faUserTie,
  faGear,
} from "@fortawesome/free-solid-svg-icons";
import { ChevronDown } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  useSidebar,
} from "@/components/ui/sidebar";
import { useEffect, useState, useMemo } from "react";
import { Role } from "@/types/domain/enums";
import { useTenant } from "@/store/tenant-context";
import { Term } from "@/components/ui/Term";
import { getNavigationGroups, getSettingsPath } from "@/config/navigation";
import { cn } from "@/lib/utils";

const DASHBOARD_ROOTS = ["/superadmin", "/kepala-muhafidz", "/muhafidz"];

export function AppSidebar() {
  const { user, logout, stopImpersonating, isImpersonating } = useAuth();
  const { brand } = useTenant();
  const location = useLocation();
  const navigate = useNavigate();
  const { isMobile, setOpenMobile } = useSidebar();

  const navGroups = useMemo(() => getNavigationGroups(user?.role), [user?.role]);
  const settingsPath = getSettingsPath(user?.role);

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (isMobile) {
      setOpenMobile(false);
    }
  }, [location.pathname, isMobile, setOpenMobile]);

  const toggleGroup = (id: string, currentlyOpen: boolean) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !currentlyOpen }));
  };

  const handleBackToSuperadmin = async () => {
    const originalRole = user?.originalUser?.role;
    await stopImpersonating();

    if (originalRole === Role.SUPERADMIN) {
      navigate("/superadmin");
    } else {
      navigate("/kepala-muhafidz");
    }
  };

  const isRouteActive = (path: string) => {
    if (DASHBOARD_ROOTS.includes(path)) {
      return location.pathname === path;
    }
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  return (
    <Sidebar collapsible="icon" className="bg-sidebar text-sidebar-foreground">
      <SidebarHeader className="h-16 border-b flex flex-row items-center gap-3">
        {brand?.logo_url ? (
          <div className="flex h-8 w-8 items-center justify-center rounded-lg overflow-hidden bg-background">
            <img src={brand.logo_url} alt="Logo" className="max-h-full max-w-full object-contain" />
          </div>
        ) : (
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-md">
            <FontAwesomeIcon icon={faBookOpen} className="text-sm" />
          </div>
        )}
        <div className="flex flex-col overflow-hidden whitespace-nowrap group-data-[collapsible=icon]:hidden">
          <span className="font-bold tracking-tight">{brand?.nama_aplikasi || "HalaqahId"}</span>
          {isImpersonating && (
            <span className="text-[10px] text-amber-500 font-semibold uppercase">
              Mode Impersonasi
            </span>
          )}
        </div>
      </SidebarHeader>

      <SidebarContent>
        {isImpersonating && (
          <SidebarGroup className="group-data-[collapsible=icon]:hidden">
            <SidebarGroupContent>
              <SidebarMenuButton
                onClick={handleBackToSuperadmin}
                className="bg-yellow-500/10 text-yellow-600 hover:bg-yellow-500/20 hover:text-yellow-700"
              >
                <FontAwesomeIcon icon={faArrowLeft} />
                <span>
                  {user?.originalUser?.role === Role.SUPERADMIN
                    ? "Kembali ke Superadmin"
                    : "Kembali ke Admin"}
                </span>
              </SidebarMenuButton>
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        {navGroups.map((group) => {
          const hasActiveItem = group.items.some((item) => isRouteActive(item.path));
          const isOpen = openGroups[group.id] ?? (group.defaultOpen || hasActiveItem);

          return (
            <SidebarGroup key={group.id} className="py-1">
              <SidebarGroupLabel asChild>
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id, isOpen)}
                  className="flex w-full items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors"
                >
                  <span>{group.title}</span>
                  <ChevronDown
                    className={cn(
                      "h-3.5 w-3.5 transition-transform duration-200",
                      isOpen ? "rotate-0" : "-rotate-90"
                    )}
                  />
                </button>
              </SidebarGroupLabel>

              {isOpen && (
                <SidebarGroupContent>
                  <SidebarMenu>
                    {group.items.map((item) => {
                      const IconComp = item.icon;
                      const isActive = isRouteActive(item.path);
                      return (
                        <SidebarMenuItem key={item.path}>
                          <SidebarMenuButton asChild isActive={isActive} tooltip={item.label}>
                            <Link to={item.path}>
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
                    })}
                  </SidebarMenu>
                </SidebarGroupContent>
              )}
            </SidebarGroup>
          );
        })}
      </SidebarContent>

      <SidebarFooter className="border-t p-4 group-data-[collapsible=icon]:p-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <div className="flex items-center gap-3 px-2 py-2 group-data-[collapsible=icon]:hidden">
              <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                <FontAwesomeIcon
                  icon={user?.role === Role.SUPERADMIN ? faUserShield : faUserTie}
                  className="text-primary"
                />
              </div>
              <div className="flex flex-1 flex-col overflow-hidden text-left">
                <span className="text-sm font-medium truncate">{user?.name}</span>
                <span className="text-xs text-muted-foreground capitalize">
                  {user?.role?.toLowerCase()}
                </span>
              </div>
            </div>
            <SidebarMenuButton
              asChild
              isActive={
                location.pathname === settingsPath ||
                location.pathname.startsWith(settingsPath + "/")
              }
              tooltip="Pengaturan"
            >
              <Link to={settingsPath}>
                <FontAwesomeIcon icon={faGear} />
                <span>Pengaturan</span>
              </Link>
            </SidebarMenuButton>
            <SidebarMenuButton
              onClick={logout}
              className="text-destructive hover:text-destructive hover:bg-destructive/10"
            >
              <FontAwesomeIcon icon={faSignOutAlt} />
              <span>Keluar</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
