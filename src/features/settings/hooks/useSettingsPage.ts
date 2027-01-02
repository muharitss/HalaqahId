import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/features/auth/components/auth-provider";
import { useExitImpersonation } from "@/features/auth/hooks/useExitImpersonation";
import { isKepalaRole, Role } from "@/types/domain/enums";
import { sekolahService } from "@/features/sekolah";
import { buildPublicPortalUrl } from "@/features/sekolah/utils/sekolah.utils";
import { systemSettingsService } from "@/features/settings/api/services/systemSettingsService";
import { seoService } from "@/features/landing/api";
import { toast } from "sonner";
import {
  extractPlatformHealthSummary,
  resolveSettingsBasePath,
  resolveSettingsRoleVariant,
} from "../utils/settings-hub.utils";
import { useOnlineStatus } from "./useOnlineStatus";

export function useSettingsPage() {
  const navigate = useNavigate();
  const { user, isLoading, logout, isImpersonating, activeSekolah, sekolahList } =
    useAuth();
  const handleBackToSuperadmin = useExitImpersonation();
  const isOnline = useOnlineStatus();

  const variant = useMemo(() => resolveSettingsRoleVariant(user), [user]);
  const isKepala = user ? isKepalaRole(user.role) : false;

  const basePath = resolveSettingsBasePath(user);
  const dashboardPath =
    user?.role === Role.SUPERADMIN
      ? "/superadmin"
      : isKepala
        ? "/kepala-muhafidz"
        : "/muhafidz";

  const { data: systemSettings } = useQuery({
    queryKey: ["system-settings-summary"],
    queryFn: async () => {
      const res = await systemSettingsService.getSettings();
      return res.data ?? [];
    },
    enabled: variant === "PLATFORM_SUPERADMIN",
    staleTime: 60_000,
  });

  const { data: redirectsData } = useQuery({
    queryKey: ["seo-redirects-summary"],
    queryFn: async () => {
      const res = await seoService.getRedirects();
      return res.data ?? [];
    },
    enabled: variant === "PLATFORM_SUPERADMIN",
    staleTime: 60_000,
  });

  const platformHealth = useMemo(
    () =>
      variant === "PLATFORM_SUPERADMIN" && systemSettings
        ? extractPlatformHealthSummary(systemSettings)
        : null,
    [variant, systemSettings]
  );

  const redirectsCount =
    variant === "PLATFORM_SUPERADMIN" && redirectsData
      ? redirectsData.length
      : undefined;

  const handleCopyPortalLink = async (): Promise<boolean> => {
    try {
      let slug: string | null | undefined;
      try {
        const profile = await sekolahService.getProfile();
        slug = profile.data?.slug;
      } catch (fetchError) {
        if (!activeSekolah?.slug) {
          throw fetchError;
        }
        slug = activeSekolah.slug;
      }

      const portalLink = buildPublicPortalUrl(
        window.location.origin,
        slug ?? activeSekolah?.slug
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
      const message =
        error instanceof Error ? error.message : "Terjadi kesalahan";
      toast.error(`Terjadi kesalahan saat menyalin link: ${message}`);
      return false;
    }
  };

  return {
    navigate,
    user,
    variant,
    isLoading,
    isOnline,
    logout,
    isImpersonating,
    isKepala,
    activeSekolah,
    sekolahList,
    platformHealth,
    redirectsCount,
    basePath,
    dashboardPath,
    handleBackToSuperadmin,
    handleCopyDisplayLink: handleCopyPortalLink,
  };
}
