import { useNavigate } from "react-router-dom";
import { useAuth } from "@/features/auth/components/auth-provider";
import { useExitImpersonation } from "@/features/auth/hooks/useExitImpersonation";
import { isKepalaRole } from "@/types/domain/enums";
import { sekolahService } from "@/features/sekolah";
import { buildPublicDisplayUrl } from "@/features/sekolah/utils/sekolah.utils";
import { toast } from "sonner";

export function useSettingsPage() {
  const navigate = useNavigate();
  const { user, isLoading, logout, isImpersonating } = useAuth();
  const handleBackToSuperadmin = useExitImpersonation();
  const isKepala = user ? isKepalaRole(user.role) : false;

  const basePath = isKepala ? "/kepala-muhafidz/settings" : "/muhafidz/settings";
  const dashboardPath = isKepala ? "/kepala-muhafidz" : "/muhafidz";

  const handleCopyDisplayLink = async () => {
    try {
      const profile = await sekolahService.getProfile();
      const publicLink = buildPublicDisplayUrl(
        window.location.origin,
        profile.data?.slug,
        profile.data?.display_token
      );

      if (!publicLink) {
        if (!profile.data?.display_token) {
          toast.error("Display token belum diatur. Perbarui profil sekolah terlebih dahulu untuk mendapatkan link publik.");
        } else {
          toast.error("Slug sekolah belum diatur. Simpan profil sekolah terlebih dahulu untuk mengaktifkan link display publik.");
        }
        return;
      }

      await navigator.clipboard.writeText(publicLink);
      toast.success("Link portal publik berhasil disalin ke clipboard!");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Terjadi kesalahan";
      toast.error(`Terjadi kesalahan saat menyalin link: ${message}`);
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
    handleCopyDisplayLink,
  };
}
