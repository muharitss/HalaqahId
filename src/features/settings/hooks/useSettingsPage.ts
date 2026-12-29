import { useNavigate } from "react-router-dom";
import { useAuth } from "@/features/auth/components/auth-provider";
import { useExitImpersonation } from "@/features/auth/hooks/useExitImpersonation";
import { isKepalaRole } from "@/types/domain/enums";
import { sekolahService } from "@/features/sekolah";
import { buildPublicPortalUrl } from "@/features/sekolah/utils/sekolah.utils";
import { toast } from "sonner";

export function useSettingsPage() {
  const navigate = useNavigate();
  const { user, isLoading, logout, isImpersonating } = useAuth();
  const handleBackToSuperadmin = useExitImpersonation();
  const isKepala = user ? isKepalaRole(user.role) : false;

  const basePath = isKepala ? "/kepala-muhafidz/settings" : "/muhafidz/settings";
  const dashboardPath = isKepala ? "/kepala-muhafidz" : "/muhafidz";

  const handleCopyPortalLink = async (): Promise<boolean> => {
    try {
      const profile = await sekolahService.getProfile();
      const portalLink = buildPublicPortalUrl(
        window.location.origin,
        profile.data?.slug
      );

      if (!portalLink) {
        toast.error(
          "Slug sekolah belum diatur. Simpan profil sekolah terlebih dahulu untuk mengaktifkan link portal wali."
        );
        return false;
      }

      await navigator.clipboard.writeText(portalLink);
      toast.success("Link portal wali berhasil disalin ke clipboard!");
      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Terjadi kesalahan";
      toast.error(`Terjadi kesalahan saat menyalin link: ${message}`);
      return false;
    }
  };

  return {
    navigate,
    user,
    isLoading,
    logout,
    isImpersonating,
    isKepala,
    basePath,
    dashboardPath,
    handleBackToSuperadmin,
    handleCopyDisplayLink: handleCopyPortalLink,
  };
}
