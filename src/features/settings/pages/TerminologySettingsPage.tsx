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
import { Skeleton } from "@/components/ui/skeleton";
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
import {
  TerminologySettingsCard,
  useTerminologySettings,
} from "../modules/terminology";
import { useAuth } from "@/features/auth/components/auth-provider";
import { useTerminology } from "@/hooks/useTerminology";
import { isKepalaRole, Role } from "@/types/domain/enums";

function TerminologySkeleton() {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[1, 2, 3, 4].map((idx) => (
          <div
            key={idx}
            className="rounded-xl border border-border bg-card p-5 space-y-3"
          >
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-3.5 w-full" />
            <Skeleton className="h-10 w-full rounded-md" />
            <div className="flex gap-2">
              <Skeleton className="h-6 w-16 rounded-full" />
              <Skeleton className="h-6 w-16 rounded-full" />
              <Skeleton className="h-6 w-16 rounded-full" />
            </div>
          </div>
        ))}
      </div>
      <Skeleton className="h-36 w-full rounded-xl" />
    </div>
  );
}

export default function TerminologySettingsPage() {
  const navigate = useNavigate();
  const isOnline = useOnlineStatus();
  const { user } = useAuth();
  const labelSekolah = useTerminology("SEKOLAH");

  const isSuperAdmin = user?.role === Role.SUPERADMIN;
  const backPath = isSuperAdmin
    ? "/superadmin/settings"
    : user && isKepalaRole(user.role)
      ? "/kepala-muhafidz/settings"
      : "/muhafidz/settings";

  const {
    targetTenantId,
    isLoadingTerminology,
    terminologyError,
    refetchTerminology,
    entityConfigs,
    savedLabels,
    customLabels,
    hasChanges,
    changedCount,
    savingKey,
    isSavingAll,
    handleLabelChange,
    handleDiscardChanges,
    handleResetItem,
    handleSaveAll,
  } = useTerminologySettings();

  const {
    isDialogOpen,
    requestTabChange,
    cancelLeave,
    confirmDiscard,
    confirmSaveAndProceed,
  } = useUnsavedChangesGuard({
    isDirty: hasChanges,
    onDiscard: handleDiscardChanges,
    onSave: () => handleSaveAll(),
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
    if (tabId === "terminology") return;
    const target = routeMap[tabId];
    if (!target) return;
    requestTabChange(tabId, () => navigate(target));
  };

  return (
    <>
      <SettingsDetailLayout
        title={
          <span className="inline-flex flex-wrap items-center gap-2">
            <span>Terminologi Lembaga</span>
            <Badge variant="secondary" className="text-xs font-medium">
              Khusus Admin
            </Badge>
          </span>
        }
        description="Sesuaikan label entitas utama di seluruh menu, tabel, dan rapor sesuai penyebutan di lembaga Anda."
        backPath={backPath}
        backLabel="Kembali ke Pengaturan"
        navItems={navItems}
        activeTab="terminology"
        onTabChange={handleNavChange}
        banners={
          !isOnline ? (
            <Alert className="border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/30 dark:text-amber-200">
              <WifiOff className="h-4 w-4" />
              <AlertTitle>Koneksi Internet Terputus</AlertTitle>
              <AlertDescription>
                Perubahan terminologi memerlukan koneksi internet aktif.
              </AlertDescription>
            </Alert>
          ) : undefined
        }
        stickyBar={
          targetTenantId && !isLoadingTerminology && !terminologyError ? (
            <UnsavedChangesBar
              visible={hasChanges}
              isSaving={isSavingAll}
              isOnline={isOnline}
              message={`${entityConfigs.length} istilah siap disinkronisasi · ${changedCount} diubah`}
              onDiscard={handleDiscardChanges}
              onSave={() => void handleSaveAll()}
            />
          ) : undefined
        }
      >
        {!targetTenantId ? (
          <Card>
            <CardContent className="py-12 text-center text-sm text-muted-foreground">
              Tenant aktif tidak ditemukan. Silakan muat ulang halaman atau login kembali.
            </CardContent>
          </Card>
        ) : isLoadingTerminology ? (
          <TerminologySkeleton />
        ) : terminologyError ? (
          <Card>
            <CardContent className="py-12 flex flex-col justify-center items-center gap-3 text-destructive">
              <p className="text-sm font-medium">Gagal memuat konfigurasi terminologi</p>
              <Button variant="outline" size="sm" onClick={() => void refetchTerminology()}>
                Coba Lagi
              </Button>
            </CardContent>
          </Card>
        ) : (
          <TerminologySettingsCard
            entityConfigs={entityConfigs}
            savedLabels={savedLabels}
            customLabels={customLabels}
            hasChanges={hasChanges}
            savingKey={savingKey}
            isSavingAll={isSavingAll}
            hideFooter
            handleLabelChange={handleLabelChange}
            handleResetItem={handleResetItem}
            handleSaveAll={handleSaveAll}
            onDiscardChanges={handleDiscardChanges}
          />
        )}
      </SettingsDetailLayout>

      <AlertDialog open={isDialogOpen} onOpenChange={(open) => !open && cancelLeave()}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Perubahan Belum Disimpan</AlertDialogTitle>
            <AlertDialogDescription>
              Anda memiliki perubahan terminologi yang belum disimpan. Pilih tindakan sebelum berpindah halaman.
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
              disabled={isSavingAll || !isOnline}
            >
              Simpan &amp; Lanjutkan
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
