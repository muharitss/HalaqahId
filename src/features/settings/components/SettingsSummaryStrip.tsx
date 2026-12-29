import { ArrowRight, Building2, ShieldAlert, ShieldCheck } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { useTerminology } from "@/hooks/useTerminology";
import { getInitials } from "@/features/profil/utils/format-initials";
import { getRoleBadgeLabel } from "@/features/profil/utils/format-role";
import { useProfilSekolahQuery } from "@/features/sekolah/api/queries/useProfilSekolahQuery";
import { calculateSekolahCompleteness } from "@/features/sekolah/utils/sekolah.utils";
import type { AuthUser } from "@/types/domain/auth";

interface SettingsSummaryStripProps {
  user: AuthUser;
  isKepala: boolean;
  onNavigate: (path: string) => void;
}

export function SettingsSummaryStrip({
  user,
  isKepala,
  onNavigate,
}: SettingsSummaryStripProps) {
  const labelSekolah = useTerminology("SEKOLAH");
  const { data: sekolah } = useProfilSekolahQuery();

  const avatarUrl = user.foto_url || user.foto || user.avatarUrl || undefined;
  const profilePath =
    user.role === "SUPERADMIN"
      ? "/superadmin/profil"
      : isKepala
        ? "/kepala-muhafidz/profil"
        : "/muhafidz/profil";

  const completeness = sekolah ? calculateSekolahCompleteness(sekolah) : null;

  return (
    <Card className="p-0 overflow-hidden">
      <CardContent className="p-0">
        {/* User Summary Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:px-5">
          <div className="flex items-center gap-3.5 min-w-0">
            <Avatar className="h-11 w-11 shrink-0 border">
              <AvatarImage
                src={avatarUrl}
                alt={user.name || "Pengguna"}
                className="object-cover"
              />
              <AvatarFallback className="bg-sidebar-accent text-sidebar-accent-foreground text-sm font-semibold">
                {getInitials(user.name)}
              </AvatarFallback>
            </Avatar>

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm sm:text-base font-semibold text-foreground truncate">
                  {user.name || "Pengguna"}
                </span>
                <Badge variant="secondary" className="text-xs font-medium">
                  {getRoleBadgeLabel(user.role)}
                </Badge>
                {user.is_verified ? (
                  <Badge
                    variant="outline"
                    className="text-xs gap-1 border-transparent bg-sidebar-accent text-sidebar-accent-foreground"
                  >
                    <ShieldCheck className="h-3 w-3" />
                    Terverifikasi
                  </Badge>
                ) : (
                  <Badge
                    variant="outline"
                    className="text-xs gap-1 border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700/60 dark:bg-amber-950/30 dark:text-amber-300"
                  >
                    <ShieldAlert className="h-3 w-3" />
                    Belum Terverifikasi
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground truncate">
                {user.email}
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

        {/* School Summary Row (Kepala Muhafidz) */}
        {isKepala && user.id_sekolah && (
          <>
            <Separator />
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:px-5">
              <div className="flex items-center gap-3.5 min-w-0 flex-1">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border bg-muted overflow-hidden">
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
                    <span className="text-sm sm:text-base font-semibold text-foreground truncate">
                      {sekolah?.nama_sekolah || `${labelSekolah} Aktif`}
                    </span>
                    {sekolah?.nama_singkat && (
                      <Badge variant="secondary" className="text-xs font-medium">
                        {sekolah.nama_singkat}
                      </Badge>
                    )}
                  </div>
                  {completeness && (
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                      <Progress
                        value={completeness.percentage}
                        className="h-2 w-full sm:w-48"
                      />
                      <span className="text-xs text-muted-foreground">
                        Kelengkapan {completeness.percentage}%
                        {completeness.missingLabels.length > 0
                          ? ` · Lengkapi ${completeness.missingLabels[0]}`
                          : " · Lengkap"}
                      </span>
                    </div>
                  )}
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
      </CardContent>
    </Card>
  );
}
