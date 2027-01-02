import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  UserCircle2,
  Building2,
  Palette,
  Languages,
  ShieldCheck,
  WifiOff,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  SettingsDetailLayout,
  UnsavedChangesBar,
  type SettingsNavItem,
} from "@/features/settings/components";
import { useOnlineStatus } from "@/features/settings/hooks/useOnlineStatus";
import { useUnsavedChangesGuard } from "@/features/settings/hooks/useUnsavedChangesGuard";
import { useAuth } from "@/features/auth/components/auth-provider";
import { useTenant } from "@/store/tenant-context";
import { useTerminology } from "@/hooks/useTerminology";
import {
  TenantBrandForm,
  type TenantBrandDirtyActions,
} from "@/features/tenant/components/TenantBrandForm";
import { isKepalaRole, Role } from "@/types/domain/enums";

const INITIAL_BRAND_STATE: TenantBrandDirtyActions = {
  isDirty: false,
  isSaving: false,
  hasValidationError: false,
  discard: () => {},
  resetToDefault: () => {},
  save: async () => false,
};

export default function BrandingSettingsPage() {
  const navigate = useNavigate();
  const isOnline = useOnlineStatus();
  const { user } = useAuth();
  const { tenant } = useTenant();
  const labelSekolah = useTerminology("SEKOLAH");

  const [brandState, setBrandState] =
    useState<TenantBrandDirtyActions>(INITIAL_BRAND_STATE);

  const handleDirtyStateChange = useCallback((next: TenantBrandDirtyActions) => {
    setBrandState(next);
  }, []);

  const isSuperAdmin = user?.role === Role.SUPERADMIN;
  const backPath = isSuperAdmin
    ? "/superadmin/settings"
    : user && isKepalaRole(user.role)
      ? "/kepala-muhafidz/settings"
      : "/muhafidz/settings";

  const tenantId = user?.id_tenant || tenant?.id_tenant || 0;

  const {
    isDialogOpen,
    requestTabChange,
    cancelLeave,
    confirmDiscard,
    confirmSaveAndProceed,
  } = useUnsavedChangesGuard({
    isDirty: brandState.isDirty,
    onDiscard: brandState.discard,
    onSave: brandState.save,
  });

  const routeMap: Record<string, string> = isSuperAdmin
    ? {
        profil: "/superadmin/profil",
        brand: "/superadmin/settings/brand",
        terminology: "/superadmin/settings/terminology",
        roles: "/superadmin/roles",
      }
    : {
        profil: "/kepala-muhafidz/profil",
        "profil-sekolah": "/kepala-muhafidz/profil-sekolah",
        brand: "/kepala-muhafidz/settings/brand",
        terminology: "/kepala-muhafidz/settings/terminology",
        roles: "/kepala-muhafidz/settings/roles",
      };

  const navItems: SettingsNavItem[] = [
    {
      id: "profil",
      label: "Profil Saya",
      icon: <UserCircle2 className="h-4 w-4 shrink-0" />,
    },
    ...(!isSuperAdmin
      ? [
          {
            id: "profil-sekolah",
            label: `Profil ${labelSekolah}`,
            icon: <Building2 className="h-4 w-4 shrink-0" />,
          },
        ]
      : []),
    {
      id: "brand",
      label: "Branding & Tema",
      icon: <Palette className="h-4 w-4 shrink-0" />,
    },
    {
      id: "terminology",
      label: "Terminologi",
      icon: <Languages className="h-4 w-4 shrink-0" />,
    },
    {
      id: "roles",
      label: "Role & RBAC",
      icon: <ShieldCheck className="h-4 w-4 shrink-0" />,
    },
  ];

  const handleNavChange = (tabId: string) => {
    if (tabId === "brand") return;
    const target = routeMap[tabId];
    if (!target) return;
    requestTabChange(tabId, () => navigate(target));
  };

  return (
    <>
      <SettingsDetailLayout
        title={
          <span className="inline-flex flex-wrap items-center gap-2">
            <span>Branding &amp; Tema Lembaga</span>
            <Badge variant="secondary" className="text-xs font-medium">
              Khusus Admin
            </Badge>
          </span>
        }
        description="Kustomisasi logo, warna tema, nama aplikasi, dan tampilan portal white-label tenant."
        backPath={backPath}
        backLabel="Kembali ke Pengaturan"
        navItems={navItems}
        activeTab="brand"
        onTabChange={handleNavChange}
        banners={
          !isOnline ? (
            <Alert className="border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/30 dark:text-amber-200">
              <WifiOff className="h-4 w-4" />
              <AlertTitle>Koneksi Internet Terputus</AlertTitle>
              <AlertDescription>
                Perubahan branding memerlukan koneksi internet aktif.
              </AlertDescription>
            </Alert>
          ) : undefined
        }
        stickyBar={
          tenantId > 0 ? (
            <UnsavedChangesBar
              visible={brandState.isDirty}
              isSaving={brandState.isSaving}
              isOnline={isOnline}
              errorCount={brandState.hasValidationError ? 1 : 0}
              message="Perubahan konfigurasi brand belum disimpan"
              onDiscard={brandState.discard}
              onSave={() => void brandState.save()}
            />
          ) : undefined
        }
      >
        {tenantId > 0 ? (
          <TenantBrandForm
            tenantId={tenantId}
            hideFooter
            isOnline={isOnline}
            onDirtyStateChange={handleDirtyStateChange}
          />
        ) : (
          <Card>
            <CardContent className="py-10 text-center text-sm text-muted-foreground">
              Konteks tenant tidak ditemukan. Silakan muat ulang halaman atau hubungi administrator.
            </CardContent>
          </Card>
        )}
      </SettingsDetailLayout>

      <AlertDialog open={isDialogOpen} onOpenChange={(open) => !open && cancelLeave()}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Perubahan Belum Disimpan</AlertDialogTitle>
            <AlertDialogDescription>
              Anda memiliki perubahan branding yang belum disimpan. Pilih tindakan sebelum berpindah halaman.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:gap-2">
            <AlertDialogCancel onClick={cancelLeave}>Tetap di Sini</AlertDialogCancel>
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                confirmDiscard((nextTab) => {
                  const target = routeMap[nextTab];
                  if (target) navigate(target);
                })
              }
            >
              Abaikan
            </Button>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                void confirmSaveAndProceed((nextTab) => {
                  const target = routeMap[nextTab];
                  if (target) navigate(target);
                });
              }}
              disabled={brandState.isSaving || !isOnline}
            >
              Simpan &amp; Lanjutkan
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
