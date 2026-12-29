import { useQuery } from "@tanstack/react-query";
import { Building2, BookOpen, CheckCircle2, Info } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { isKepalaRole } from "@/types/domain/enums";
import { sekolahService } from "@/features/sekolah/api/services/sekolahService";
import { getRoleBadgeLabel } from "../utils/format-role";
import type { AuthUser } from "@/types/domain/auth";
import type { UserProfileData } from "../types";

interface InfoHalaqahCardProps {
  user: AuthUser | UserProfileData;
}

export function InfoHalaqahCard({ user }: InfoHalaqahCardProps) {
  const isKepala = isKepalaRole(user.role);
  const hasHalaqah = Boolean(user.has_halaqah && user.halaqah);
  const customRoles =
    "roles" in user && Array.isArray(user.roles)
      ? user.roles.filter((r) => typeof r === "string" && r !== user.role)
      : [];

  const { data: userSchools = [] } = useQuery({
    queryKey: ["user-schools", user.id_user],
    queryFn: async () => {
      const res = await sekolahService.getUserSchools(user.id_user);
      return res.data ?? [];
    },
    enabled: Boolean(user.id_user),
    staleTime: 60_000,
  });

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-base">Peran & Afiliasi Lembaga</CardTitle>
          <Badge variant="outline" className="text-xs font-normal text-muted-foreground">
            Read-only
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Peran Utama & Custom Roles */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
          <span className="text-sm text-muted-foreground w-40 shrink-0">
            Peran Utama
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="text-xs font-medium">
              {getRoleBadgeLabel(user.role)}
            </Badge>
            {customRoles.map((roleName) => (
              <Badge key={roleName} variant="outline" className="text-xs font-medium">
                {roleName}
              </Badge>
            ))}
          </div>
        </div>

        <Separator />

        {/* Afiliasi Sekolah */}
        <div className="flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-4">
          <span className="text-sm text-muted-foreground w-40 shrink-0">
            Afiliasi Sekolah
          </span>
          <div className="space-y-2 flex-1 min-w-0">
            {userSchools.length > 0 ? (
              userSchools.map((item) => (
                <div
                  key={item.id_sekolah}
                  className="flex flex-wrap items-center gap-2 text-sm"
                >
                  <Building2 className="h-4 w-4 text-muted-foreground shrink-0" />
                  <span className="font-medium text-foreground">
                    {item.sekolah.nama_sekolah}
                  </span>
                  {item.is_primary && (
                    <Badge
                      variant="outline"
                      className="text-xs border-transparent bg-sidebar-accent text-sidebar-accent-foreground font-semibold"
                    >
                      Utama
                    </Badge>
                  )}
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">
                {user.id_sekolah ? `Sekolah aktif (#${user.id_sekolah})` : "Belum terhubung ke lembaga"}
              </p>
            )}
          </div>
        </div>

        <Separator />

        {/* Penugasan Halaqah (Kontekstual) */}
        {hasHalaqah ? (
          <div className="flex items-start gap-3 rounded-lg border bg-muted/30 p-3.5">
            <CheckCircle2 className="h-4 w-4 text-sidebar-accent-foreground mt-0.5 shrink-0" />
            <div className="space-y-0.5">
              <p className="text-sm font-medium text-foreground flex items-center gap-1.5">
                <BookOpen className="h-3.5 w-3.5 text-primary" />
                {user.halaqah?.name_halaqah}
              </p>
              <p className="text-xs text-muted-foreground">
                Status halaqah aktif. Data penugasan dikelola oleh Admin atau Koordinator.
              </p>
            </div>
          </div>
        ) : isKepala ? (
          <div className="flex items-start gap-3 rounded-lg border bg-muted/30 p-3.5">
            <Info className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
            <p className="text-sm text-muted-foreground">
              Penugasan Halaqah: Peran Anda berfokus pada koordinasi lembaga. Anda tidak diwajibkan mengampu halaqah secara langsung.
            </p>
          </div>
        ) : (
          <div className="flex items-start gap-3 rounded-lg border bg-muted/30 p-3.5">
            <Info className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
            <p className="text-sm text-muted-foreground">
              Anda belum memiliki penugasan halaqah aktif. Hubungi Admin atau Koordinator Tahfidz untuk penempatan.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
