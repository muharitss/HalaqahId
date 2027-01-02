import {
  ArrowRight,
  BookOpen,
  Building2,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { useTerminology } from "@/hooks/useTerminology";
import { getInitials } from "@/features/profil/utils/format-initials";
import { useProfilSekolahQuery } from "@/features/sekolah/api/queries/useProfilSekolahQuery";
import { calculateSekolahCompleteness } from "@/features/sekolah/utils/sekolah.utils";
import type { AuthUser } from "@/types/domain/auth";
import {
  getMuhafizHalaqahSummary,
  type PlatformHealthSummary,
  type SettingsHubRoleVariant,
} from "../utils/settings-hub.utils";
import { cn } from "@/lib/utils";

interface SettingsSummaryStripProps {
  user: AuthUser;
  variant: SettingsHubRoleVariant;
  activeSekolahName?: string | null;
  schoolsCount?: number;
  platformHealth?: PlatformHealthSummary | null;
  redirectsCount?: number;
  onNavigate: (path: string) => void;
}

const ROLE_LABELS: Record<SettingsHubRoleVariant, string> = {
  PLATFORM_SUPERADMIN: "Platform Superadmin",
  TENANT_SUPERADMIN: "Superadmin Tenant",
  ADMIN: "Admin",
  KOORDINATOR_TAHFIZ: "Koordinator Tahfidz",
  MUHAFIZ: "Muhafiz",
};

const ROLE_SUBMETA: Record<SettingsHubRoleVariant, string> = {
  PLATFORM_SUPERADMIN: "Akses penuh konfigurasi global & multi-tenant",
  TENANT_SUPERADMIN: "Pengelola tata kelola tingkat tenant",
  ADMIN: "Peran utama koordinasi lembaga",
  KOORDINATOR_TAHFIZ: "Pengelolaan kurikulum & halaqah",
  MUHAFIZ: "Pengampu harian halaqah tahfidz",
};

export function SettingsSummaryStrip({
  user,
  variant,
  activeSekolahName,
  schoolsCount = 0,
  platformHealth,
  redirectsCount,
  onNavigate,
}: SettingsSummaryStripProps) {
  const labelSekolah = useTerminology("SEKOLAH");
  const isKepalaVariant =
    variant === "ADMIN" || variant === "KOORDINATOR_TAHFIZ";
  const { data: sekolah, isLoading: isLoadingSekolah } = useProfilSekolahQuery();

  const avatarUrl = user.foto_url || user.foto || user.avatarUrl || undefined;
  const profilePath =
    variant === "PLATFORM_SUPERADMIN" || variant === "TENANT_SUPERADMIN"
      ? "/superadmin/profil"
      : isKepalaVariant
        ? "/kepala-muhafidz/profil"
        : "/muhafidz/profil";

  const completeness =
    variant === "ADMIN" && sekolah
      ? calculateSekolahCompleteness(sekolah)
      : null;

  const halaqahSummary =
    variant === "MUHAFIZ" ? getMuhafizHalaqahSummary(user) : null;

  const emailMeta =
    variant === "TENANT_SUPERADMIN" && schoolsCount > 0
      ? `${user.email} · ${schoolsCount} ${labelSekolah} Terkelola`
      : `${user.email} · ${ROLE_SUBMETA[variant]}`;

  const schoolDisplayName =
    sekolah?.nama_sekolah || activeSekolahName || `${labelSekolah} Aktif`;

  return (
    <Card className="p-0 overflow-hidden shadow-sm">
      <CardContent className="p-0">
        {/* Row 1: User Summary */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:px-5">
          <div className="flex items-center gap-3.5 min-w-0">
            <Avatar className="h-11 w-11 shrink-0 border border-border">
              <AvatarImage
                src={avatarUrl}
                alt={user.name || "Pengguna"}
                className="object-cover"
              />
              <AvatarFallback className="bg-sidebar-accent text-sidebar-accent-foreground text-sm font-bold">
                {getInitials(user.name)}
              </AvatarFallback>
            </Avatar>

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm sm:text-[15px] font-semibold text-foreground truncate">
                  {user.name || "Pengguna"}
                </span>
                <Badge
                  variant="secondary"
                  className="text-[11px] font-medium px-2 py-0.5"
                >
                  {ROLE_LABELS[variant]}
                </Badge>
                {user.is_verified ? (
                  <Badge
                    variant="outline"
                    className="text-[11px] font-medium gap-1 px-2 py-0.5 border-transparent bg-sidebar-accent text-sidebar-accent-foreground"
                  >
                    <ShieldCheck className="h-3 w-3" />
                    Terverifikasi
                  </Badge>
                ) : (
                  <Badge
                    variant="outline"
                    className="text-[11px] font-medium gap-1 px-2 py-0.5 border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-300"
                  >
                    <ShieldAlert className="h-3 w-3" />
                    Belum Terverifikasi
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground truncate">
                {emailMeta}
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onNavigate(profilePath)}
            className="shrink-0 self-start sm:self-center gap-1.5"
          >
            Profil Saya
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>

        {/* Row 2: Platform Superadmin Health Strip */}
        {variant === "PLATFORM_SUPERADMIN" && (
          <>
            <Separator />
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 sm:px-5 bg-muted/40">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-foreground">
                <span
                  className={cn(
                    "h-2 w-2 rounded-full shrink-0",
                    platformHealth?.isMaintenance
                      ? "bg-amber-500"
                      : "bg-primary"
                  )}
                />
                <span>
                  Status Platform:{" "}
                  {platformHealth?.isMaintenance
                    ? "Mode Maintenance"
                    : "Operasional"}
                </span>
                {typeof platformHealth?.connectedIntegrationsCount ===
                  "number" && (
                  <>
                    <span className="text-muted-foreground">·</span>
                    <span className="text-muted-foreground font-normal">
                      {platformHealth.connectedIntegrationsCount} integrasi
                      terhubung
                    </span>
                  </>
                )}
                {typeof redirectsCount === "number" && (
                  <>
                    <span className="text-muted-foreground">·</span>
                    <span className="text-muted-foreground font-normal">
                      {redirectsCount} aturan redirect
                    </span>
                  </>
                )}
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onNavigate("/superadmin/settings/platform")}
                className="shrink-0 self-start sm:self-center gap-1.5 h-8 text-xs"
              >
                Buka Config Platform
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </>
        )}

        {/* Row 2: Admin School Completeness Strip */}
        {variant === "ADMIN" && user.id_sekolah && (
          <>
            <Separator />
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:px-5 bg-muted/40">
              <div className="flex items-center gap-3.5 min-w-0 flex-1">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border bg-background overflow-hidden">
                  {sekolah?.logo_url ? (
                    <img
                      src={sekolah.logo_url}
                      alt={sekolah.nama_sekolah}
                      className="h-full w-full object-contain p-1"
                    />
                  ) : (
                    <Building2 className="h-5 w-5 text-muted-foreground" />
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-foreground truncate">
                      {schoolDisplayName}
                    </span>
                    {sekolah?.nama_singkat && (
                      <Badge
                        variant="secondary"
                        className="text-[11px] font-medium px-2 py-0.5"
                      >
                        {sekolah.nama_singkat}
                      </Badge>
                    )}
                  </div>
                  {completeness ? (
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                      <Progress
                        value={completeness.percentage}
                        className="h-1.5 w-full sm:w-44"
                      />
                      <span className="text-xs text-muted-foreground">
                        Kelengkapan {completeness.percentage}%
                        {completeness.missingLabels.length > 0
                          ? ` · Lengkapi ${completeness.missingLabels[0]}`
                          : " · Lengkap"}
                      </span>
                    </div>
                  ) : isLoadingSekolah ? (
                    <Skeleton className="h-3.5 w-44 rounded-md" />
                  ) : null}
                </div>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onNavigate("/kepala-muhafidz/profil-sekolah")}
                className="shrink-0 self-start sm:self-center gap-1.5"
              >
                Profil {labelSekolah}
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </>
        )}

        {/* Row 2: Koordinator Tahfidz Operational Scope Strip */}
        {variant === "KOORDINATOR_TAHFIZ" && user.id_sekolah && (
          <>
            <Separator />
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:px-5 bg-muted/40">
              <div className="flex items-center gap-3.5 min-w-0 flex-1">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border bg-background overflow-hidden">
                  {sekolah?.logo_url ? (
                    <img
                      src={sekolah.logo_url}
                      alt={sekolah.nama_sekolah}
                      className="h-full w-full object-contain p-1"
                    />
                  ) : (
                    <Building2 className="h-5 w-5 text-muted-foreground" />
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-foreground truncate">
                      {schoolDisplayName}
                    </span>
                    <Badge
                      variant="outline"
                      className="text-[11px] font-medium px-2 py-0.5 border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-300"
                    >
                      Akses Operasional
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground max-w-[65ch] leading-relaxed">
                    Email resmi, slug publik &amp; rotasi Display Token dibatasi
                    untuk Admin
                  </p>
                </div>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onNavigate("/kepala-muhafidz/profil-sekolah")}
                className="shrink-0 self-start sm:self-center gap-1.5"
              >
                Profil {labelSekolah}
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </>
        )}

        {/* Row 2: Muhafiz Halaqah Status Strip */}
        {variant === "MUHAFIZ" && halaqahSummary && (
          <>
            <Separator />
            <div className="flex items-center gap-3.5 p-4 sm:px-5 bg-muted/40">
              <div
                className={cn(
                  "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border",
                  halaqahSummary.hasHalaqah
                    ? "bg-sidebar-accent text-sidebar-accent-foreground border-transparent"
                    : "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60"
                )}
              >
                <BookOpen className="h-4 w-4" />
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-foreground truncate">
                    {halaqahSummary.hasHalaqah
                      ? halaqahSummary.primaryName || "Halaqah Aktif"
                      : "Belum Terdaftar di Halaqah"}
                  </span>
                  {halaqahSummary.hasHalaqah ? (
                    <Badge
                      variant="outline"
                      className="text-[11px] font-medium px-2 py-0.5 border-transparent bg-sidebar-accent text-sidebar-accent-foreground"
                    >
                      Halaqah Aktif
                    </Badge>
                  ) : (
                    <Badge
                      variant="outline"
                      className="text-[11px] font-medium px-2 py-0.5 border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-300"
                    >
                      Menunggu Penugasan
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground max-w-[65ch] leading-relaxed">
                  {halaqahSummary.hasHalaqah
                    ? [
                        activeSekolahName,
                        halaqahSummary.count > 1
                          ? `${halaqahSummary.count} halaqah diampu`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(" · ") || "Terdaftar sebagai pengajar halaqah"
                    : "Hubungi Admin atau Koordinator Tahfidz untuk penugasan halaqah. Profil & SOP tetap dapat diakses."}
                </p>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
