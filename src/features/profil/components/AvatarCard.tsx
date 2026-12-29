import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ShieldCheck, ShieldAlert, Loader2, Mail } from "lucide-react";
import type { AuthUser } from "@/types/domain/auth";
import type { UserProfileData } from "../types";
import { getInitials } from "../utils/format-initials";
import { getRoleBadgeLabel } from "../utils/format-role";

interface AvatarCardProps {
  user: AuthUser | UserProfileData;
  avatarSlot?: React.ReactNode;
  resendCooldown?: number;
  isResendingVerification?: boolean;
  onResendVerification?: () => void;
}

export function AvatarCard({
  user,
  avatarSlot,
  resendCooldown = 0,
  isResendingVerification = false,
  onResendVerification,
}: AvatarCardProps) {
  const displayName =
    ("nama_lengkap" in user && user.nama_lengkap) || user.name || "Pengguna";
  const photoUrl =
    ("foto" in user && user.foto) ||
    ("foto_url" in user && user.foto_url) ||
    ("avatarUrl" in user && user.avatarUrl) ||
    null;

  const initials = getInitials(displayName);

  return (
    <Card className="p-0">
      <CardContent className="p-5 sm:p-6 flex flex-col sm:flex-row items-center sm:items-center gap-5">
        {/* Avatar / Slot */}
        <div className="relative shrink-0">
          {avatarSlot ? (
            avatarSlot
          ) : (
            <Avatar className="h-[72px] w-[72px] rounded-full border">
              <AvatarImage
                src={photoUrl || undefined}
                alt={displayName}
                className="object-cover"
              />
              <AvatarFallback className="bg-sidebar-accent text-sidebar-accent-foreground text-xl font-bold">
                {initials}
              </AvatarFallback>
            </Avatar>
          )}
        </div>

        {/* Info Details */}
        <div className="flex-1 min-w-0 text-center sm:text-left space-y-2">
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-semibold tracking-tight text-foreground truncate">
              {displayName}
            </h2>
            <p className="text-sm text-muted-foreground truncate">
              {user.email}
            </p>
          </div>

          {/* Badges */}
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <Badge variant="secondary" className="text-xs font-medium">
              {getRoleBadgeLabel(user.role)}
            </Badge>

            {user.is_verified ? (
              <Badge
                variant="outline"
                className="text-xs gap-1 border-transparent bg-sidebar-accent text-sidebar-accent-foreground font-semibold"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Terverifikasi
              </Badge>
            ) : (
              <>
                <Badge
                  variant="outline"
                  className="text-xs gap-1 border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700/60 dark:bg-amber-950/30 dark:text-amber-300 font-semibold"
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  Belum Terverifikasi
                </Badge>
                {onResendVerification && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={onResendVerification}
                    disabled={isResendingVerification || resendCooldown > 0}
                    className="h-7 px-2.5 text-xs gap-1.5"
                  >
                    {isResendingVerification ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Mail className="h-3 w-3" />
                    )}
                    {resendCooldown > 0
                      ? `Kirim ulang (${resendCooldown}d)`
                      : "Kirim Ulang Verifikasi"}
                  </Button>
                )}
              </>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
