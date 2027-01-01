import { useEffect, useState } from "react";
import {
  Ban,
  Building2,
  Check,
  Key,
  LogIn,
  Phone,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserX,
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StatusPill } from "@/components/management/ManagementPrimitives";
import { UserRoleManager } from "./UserRoleManager";
import { UserSchoolManager } from "./UserSchoolManager";
import type { GlobalUser } from "../types";

export type UserAccessDrawerTab = "roles" | "schools" | "security";

interface UserAccessDrawerProps {
  user: GlobalUser | null;
  currentUserId?: number;
  currentUserRole?: string;
  isPlatformCaller: boolean;
  open: boolean;
  initialTab?: UserAccessDrawerTab;
  onOpenChange: (open: boolean) => void;
  onVerifyEmail: (id: number) => void;
  onImpersonate: (user: GlobalUser) => void;
  onOpenResetPassword: (user: GlobalUser) => void;
  onUpdateStatus: (
    user: GlobalUser,
    status: "ACTIVE" | "INACTIVE" | "SUSPENDED"
  ) => void;
  onOpenDelete: (user: GlobalUser) => void;
}

const formatWhatsApp = (phone: string | null | undefined) => {
  if (!phone) return "#";
  let cleaned = phone.replace(/\D/g, "");
  if (cleaned.startsWith("0")) {
    cleaned = "62" + cleaned.substring(1);
  }
  return `https://wa.me/${cleaned}`;
};

export function UserAccessDrawer({
  user,
  currentUserId,
  currentUserRole,
  isPlatformCaller,
  open,
  initialTab = "roles",
  onOpenChange,
  onVerifyEmail,
  onImpersonate,
  onOpenResetPassword,
  onUpdateStatus,
  onOpenDelete,
}: UserAccessDrawerProps) {
  const [activeTab, setActiveTab] = useState<UserAccessDrawerTab>(initialTab);

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
    }
  }, [open, initialTab, user?.id_user]);

  if (!user) return null;

  const isSelf = user.id_user === currentUserId;
  const isTargetSuperadmin = user.role === "SUPERADMIN";
  const canImpersonate =
    !isSelf &&
    !isTargetSuperadmin &&
    user.is_verified &&
    (!user.status || user.status === "ACTIVE") &&
    (currentUserRole === "SUPERADMIN" || user.role !== "ADMIN");
  const canResetPassword = !isSelf && (isPlatformCaller || !isTargetSuperadmin);
  const canManageLifecycle = !isSelf && !isTargetSuperadmin;

  const roleCount = user.user_roles?.length ?? 0;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-[540px] flex flex-col p-0 gap-0 border-l border-border"
      >
        {/* Header */}
        <SheetHeader className="p-6 pb-4 pr-12 border-b border-border shrink-0">
          <div className="flex items-start gap-3">
            <div className="h-11 w-11 rounded-full bg-sidebar-accent text-sidebar-accent-foreground flex items-center justify-center font-bold text-sm shrink-0">
              {user.name.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <SheetTitle className="text-left text-base font-bold leading-snug truncate">
                {user.name}
              </SheetTitle>
              <SheetDescription className="flex items-center gap-2 flex-wrap text-xs">
                <span className="truncate">{user.email}</span>
                {user.status === "SUSPENDED" ? (
                  <StatusPill variant="suspended" label="Ditangguhkan" />
                ) : user.status === "INACTIVE" ? (
                  <StatusPill variant="inactive" label="Nonaktif" />
                ) : user.is_verified ? (
                  <StatusPill variant="active" label="Aktif · Terverifikasi" />
                ) : (
                  <StatusPill variant="warning" label="Belum Verifikasi" />
                )}
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <Tabs
            value={activeTab}
            onValueChange={(val) => setActiveTab(val as UserAccessDrawerTab)}
            className="space-y-5"
          >
            <TabsList className="grid grid-cols-3 w-full h-9 p-1 bg-muted/60 border border-border">
              <TabsTrigger value="roles" className="text-xs gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5" />
                Role ({roleCount})
              </TabsTrigger>
              <TabsTrigger value="schools" className="text-xs gap-1.5">
                <Building2 className="h-3.5 w-3.5" />
                Sekolah
              </TabsTrigger>
              <TabsTrigger value="security" className="text-xs gap-1.5">
                <Key className="h-3.5 w-3.5" />
                Keamanan
              </TabsTrigger>
            </TabsList>

            <TabsContent value="roles" className="mt-0">
              <UserRoleManager
                user={user}
                onClose={() => onOpenChange(false)}
              />
            </TabsContent>

            <TabsContent value="schools" className="mt-0">
              <UserSchoolManager
                user={user}
                onClose={() => onOpenChange(false)}
              />
            </TabsContent>

            <TabsContent value="security" className="mt-0 space-y-5">
              {/* Kontak & Status Verifikasi */}
              <div className="rounded-xl border border-border bg-muted/25 p-4 space-y-3 text-xs">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] text-muted-foreground">
                      Status Verifikasi Email
                    </p>
                    <p className="text-sm font-semibold text-foreground mt-0.5">
                      {user.is_verified ? "Sudah terverifikasi" : "Menunggu verifikasi"}
                    </p>
                  </div>
                  {!user.is_verified && (
                    <Button
                      type="button"
                      size="sm"
                      className="h-8 gap-1.5 text-xs"
                      onClick={() => onVerifyEmail(user.id_user)}
                    >
                      <Check className="h-3.5 w-3.5" />
                      Verifikasi Manual
                    </Button>
                  )}
                </div>

                <div className="border-t border-border pt-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] text-muted-foreground">
                      Nomor WhatsApp
                    </p>
                    <p className="text-sm font-medium text-foreground mt-0.5">
                      {user.nomor_telepon || "Belum diisi"}
                    </p>
                  </div>
                  {user.nomor_telepon && (
                    <Button
                      asChild
                      variant="outline"
                      size="sm"
                      className="h-8 gap-1.5 text-xs"
                    >
                      <a
                        href={formatWhatsApp(user.nomor_telepon)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Phone className="h-3.5 w-3.5" />
                        Chat WA
                      </a>
                    </Button>
                  )}
                </div>
              </div>

              {/* Aksi Cepat Akun */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-semibold text-foreground">
                  Aksi Cepat Akun
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!canImpersonate}
                    onClick={() => {
                      onOpenChange(false);
                      onImpersonate(user);
                    }}
                    className="h-9 justify-start gap-2 text-xs"
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    Login As (Impersonate)
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!canResetPassword}
                    onClick={() => onOpenResetPassword(user)}
                    className="h-9 justify-start gap-2 text-xs"
                  >
                    <Key className="h-3.5 w-3.5" />
                    Reset Password
                  </Button>
                </div>
              </div>

              {/* Kontrol Status & Hapus */}
              {canManageLifecycle ? (
                <div className="space-y-2.5 pt-2 border-t border-border">
                  <h4 className="text-xs font-semibold text-foreground">
                    Kontrol Status Akun
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {user.status !== "ACTIVE" && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => onUpdateStatus(user, "ACTIVE")}
                        className="h-8 gap-1.5 text-xs text-[#336400] dark:text-emerald-400 border-[#5ea500]/50"
                      >
                        <UserCheck className="h-3.5 w-3.5" />
                        Aktifkan Akun
                      </Button>
                    )}
                    {user.status !== "INACTIVE" && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => onUpdateStatus(user, "INACTIVE")}
                        className="h-8 gap-1.5 text-xs"
                      >
                        <UserX className="h-3.5 w-3.5" />
                        Nonaktifkan
                      </Button>
                    )}
                    {user.status !== "SUSPENDED" && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => onUpdateStatus(user, "SUSPENDED")}
                        className="h-8 gap-1.5 text-xs text-amber-700 dark:text-amber-400 border-amber-400/60"
                      >
                        <Ban className="h-3.5 w-3.5" />
                        Tangguhkan
                      </Button>
                    )}
                  </div>

                  <div className="rounded-lg border border-destructive/30 bg-red-50/70 dark:bg-red-950/30 p-3.5 flex items-center justify-between gap-3 mt-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-destructive">
                        Hapus Akun Permanen
                      </p>
                      <p className="text-[11px] text-destructive/80">
                        Menghentikan seluruh akses login pengguna ini.
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      onClick={() => onOpenDelete(user)}
                      className="h-8 gap-1.5 text-xs shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Hapus
                    </Button>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground italic rounded-lg border border-dashed border-border bg-muted/20 p-3">
                  {isSelf
                    ? "Anda tidak dapat menangguhkan atau menghapus akun Anda sendiri."
                    : "Akun Superadmin dilindungi dan tidak dapat dinonaktifkan atau dihapus dari sini."}
                </p>
              )}
            </TabsContent>
          </Tabs>
        </div>

        {/* Sticky Footer */}
        <div className="p-4 px-6 border-t border-border bg-card flex items-center justify-end shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
          >
            Tutup
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
