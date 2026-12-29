import { useNavigate } from "react-router-dom";
import { ChevronLeft, UserCircle2, KeyRound, AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { isKepalaRole } from "@/types/domain/enums";
import { useProfilMuhafiz } from "../hooks/useProfilMuhafiz";
import { AvatarCard } from "../components/AvatarCard";
import { AvatarUpload } from "../components/AvatarUpload";
import { EditProfilForm } from "../components/EditProfilForm";
import { InfoHalaqahCard } from "../components/InfoHalaqahCard";
import { GantiPasswordForm } from "../components/GantiPasswordForm";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Spinner } from "@/components/ui/spinner";

export function UserProfilePage() {
  const navigate = useNavigate();
  const {
    user,
    isLoadingProfile,
    isError,
    error,
    refetch,
    isImpersonating,
    isEditingProfil,
    isSubmittingProfil,
    setIsEditingProfil,
    handleUpdateProfil,
    handleCancelEditProfil,
    handleUploadAvatar,
    handleRemoveAvatar,
    isEditingPassword,
    isSubmittingPassword,
    setIsEditingPassword,
    handleGantiPassword,
    handleCancelEditPassword,
  } = useProfilMuhafiz();

  if (isLoadingProfile && !user) {
    return (
      <div className="flex flex-col items-center justify-center min-h-100 space-y-3">
        <Spinner className="w-8 h-8 text-primary" />
        <p className="text-sm text-muted-foreground">Memuat data profil...</p>
      </div>
    );
  }

  if (!user) return null;

  const basePath =
    user.role === "SUPERADMIN"
      ? "/superadmin/settings"
      : isKepalaRole(user.role)
      ? "/kepala-muhafidz/settings"
      : "/muhafidz/settings";

  const showHalaqahCard =
    user.role === "MUHAFIZ" ||
    user.role === "KOORDINATOR_TAHFIZ" ||
    Boolean(user.has_halaqah);

  const errorMessage =
    error instanceof Error
      ? error.message
      : "Gagal memuat data profil terbaru dari server.";

  return (
    <div className="w-full space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="icon"
            onClick={() => navigate(basePath)}
            className="rounded-full h-9 w-9 shrink-0 shadow-sm"
            title="Kembali ke Pengaturan"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div>
            <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground mb-0">
              Profil Pengguna
            </h3>
            <p className="text-sm text-muted-foreground mt-1 mb-0">
              Kelola foto profil, data pribadi, dan keamanan akun Anda.
            </p>
          </div>
        </div>
      </div>

      {isError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 w-full">
            <div>
              <AlertTitle>Gagal Memuat Profil Terbaru</AlertTitle>
              <AlertDescription>{errorMessage}</AlertDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void refetch()}
              className="gap-1.5 shrink-0"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Coba Lagi
            </Button>
          </div>
        </Alert>
      )}

      {/* 1. Avatar Card with Integrated AvatarUpload */}
      <AvatarCard
        user={user}
        avatarSlot={
          <AvatarUpload
            name={user.nama_lengkap || user.name || "User"}
            currentPhotoUrl={user.foto || user.foto_url || user.avatarUrl}
            onUpload={handleUploadAvatar}
            onRemove={handleRemoveAvatar}
          />
        }
      />

      {/* 2. Tabs Navigation for Profile and Security */}
      <Tabs defaultValue="profil" className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-6 h-11 p-1 bg-muted/50 rounded-xl">
          <TabsTrigger
            value="profil"
            className="flex items-center gap-2 text-xs sm:text-sm font-semibold rounded-lg"
          >
            <UserCircle2 className="h-4 w-4" />
            Informasi Pribadi
          </TabsTrigger>
          <TabsTrigger
            value="keamanan"
            className="flex items-center gap-2 text-xs sm:text-sm font-semibold rounded-lg"
          >
            <KeyRound className="h-4 w-4" />
            Keamanan & Password
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: Profil */}
        <TabsContent value="profil" className="space-y-6 focus-visible:outline-none">
          {/* Edit Profil Form */}
          <EditProfilForm
            user={user}
            isEditing={isEditingProfil}
            isSubmitting={isSubmittingProfil}
            onEdit={() => setIsEditingProfil(true)}
            onCancel={handleCancelEditProfil}
            onSave={handleUpdateProfil}
          />

          {/* Info Halaqah Card (Read-Only) */}
          {showHalaqahCard && <InfoHalaqahCard user={user} />}
        </TabsContent>

        {/* TAB 2: Keamanan */}
        <TabsContent value="keamanan" className="space-y-6 focus-visible:outline-none">
          <GantiPasswordForm
            isExpanded={isEditingPassword}
            isSubmitting={isSubmittingPassword}
            isImpersonating={isImpersonating}
            onToggle={() => setIsEditingPassword((v) => !v)}
            onCancel={handleCancelEditPassword}
            onSave={handleGantiPassword}
          />
        </TabsContent>
      </Tabs>

      {/* Footer */}
      <div className="text-center pt-6 border-t border-dashed">
        <p className="text-[11px] text-muted-foreground uppercase tracking-widest font-semibold">
          HalaqahId System &bull; Manajemen Profil
        </p>
      </div>
    </div>
  );
}

export default UserProfilePage;
