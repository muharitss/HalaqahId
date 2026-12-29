import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Building2,
  Info,
  LogOut,
  Settings,
  UserCircle,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Term } from "@/components/ui/Term";
import { useAuth } from "@/features/auth/components/auth-provider";
import { useExitImpersonation } from "@/features/auth/hooks/useExitImpersonation";
import { getInitials } from "@/features/profil/utils/format-initials";
import {
  getInfoPath,
  getProfilePath,
  getSettingsPath,
} from "@/config/navigation";
import { isKepalaRole, Role } from "@/types/domain/enums";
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
      return "Pengguna";
  }
}

export function UserAccountMenu() {
  const { user, logout, isImpersonating } = useAuth();
  const exitImpersonation = useExitImpersonation();
  const navigate = useNavigate();

  const avatarUrl = user?.foto_url || user?.foto || user?.avatarUrl || undefined;
  const profilePath = getProfilePath(user?.role);
  const settingsPath = getSettingsPath(user?.role);
  const infoPath = getInfoPath(user?.role);
  const showSekolahProfile = Boolean(user?.role && isKepalaRole(user.role));

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Menu akun pengguna"
          className="relative ml-1 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 cursor-pointer group"
        >
          <Avatar
            className={cn(
              "h-9 w-9 border border-border transition-all group-hover:ring-2 group-hover:ring-primary/30",
              isImpersonating && "ring-2 ring-amber-500/60 border-amber-500/50"
            )}
          >
            <AvatarImage
              src={avatarUrl}
              alt={user?.name || "Foto profil"}
              className="object-cover"
            />
            <AvatarFallback
              className={cn(
                "text-xs font-semibold",
                isImpersonating
                  ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                  : "bg-sidebar-accent text-sidebar-accent-foreground"
              )}
            >
              {getInitials(user?.name)}
            </AvatarFallback>
          </Avatar>
          {isImpersonating && (
            <span className="absolute -top-0.5 -right-0.5 flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-500 border-2 border-background" />
            </span>
          )}
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col space-y-1">
            <p className="text-sm font-semibold leading-none text-foreground truncate">
              {user?.name || "Pengguna"}
            </p>
            {user?.email && (
              <p className="text-xs leading-none text-muted-foreground truncate">
                {user.email}
              </p>
            )}
            <p className="text-[11px] font-medium text-muted-foreground pt-0.5">
              {formatRoleLabel(user?.role)}
            </p>
          </div>
        </DropdownMenuLabel>

        {isImpersonating && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={exitImpersonation}
              className="gap-2 text-amber-700 dark:text-amber-300 focus:text-amber-800 focus:bg-amber-500/10 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>
                {user?.originalUser?.role === Role.SUPERADMIN
                  ? "Kembali ke Superadmin"
                  : "Kembali ke Admin"}
              </span>
            </DropdownMenuItem>
          </>
        )}

        <DropdownMenuSeparator />

        <DropdownMenuItem
          onClick={() => navigate(profilePath)}
          className="gap-2 cursor-pointer"
        >
          <UserCircle className="h-4 w-4 text-muted-foreground" />
          <span>Profil Saya</span>
        </DropdownMenuItem>

        {showSekolahProfile && (
          <DropdownMenuItem
            onClick={() => navigate("/kepala-muhafidz/profil-sekolah")}
            className="gap-2 cursor-pointer"
          >
            <Building2 className="h-4 w-4 text-muted-foreground" />
            <span>
              Profil <Term code="SEKOLAH" />
            </span>
          </DropdownMenuItem>
        )}

        <DropdownMenuItem
          onClick={() => navigate(settingsPath)}
          className="gap-2 cursor-pointer"
        >
          <Settings className="h-4 w-4 text-muted-foreground" />
          <span>Pengaturan</span>
        </DropdownMenuItem>

        <DropdownMenuItem
          onClick={() => navigate(infoPath)}
          className="gap-2 cursor-pointer"
        >
          <Info className="h-4 w-4 text-muted-foreground" />
          <span>Informasi & SOP</span>
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem
          onClick={logout}
          variant="destructive"
          className="gap-2 cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          <span>Keluar</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
