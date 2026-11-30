import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import { useAuth } from "@/features/auth/components/auth-provider";
import { profilService } from "../api";
import type { ProfilFormValues, GantiPasswordFormValues, UserProfileDetail } from "../types";

export function useProfilMuhafiz() {
  const { user, refreshUser } = useAuth();
  const [profileDetail, setProfileDetail] = useState<UserProfileDetail | null>(null);
  const [isUpdatingFoto, setIsUpdatingFoto] = useState(false);

  const fetchProfileDetail = useCallback(async () => {
    try {
      const res = await profilService.getProfil();
      if (res?.profile) setProfileDetail(res.profile);
    } catch {
      // Optional non-blocking fetch; base user remains in auth context
    }
  }, []);

  // Memuat data profil terbaru dari backend saat halaman dibuka
  useEffect(() => {
    void refreshUser();
    void fetchProfileDetail();
  }, [refreshUser, fetchProfileDetail]);

  // ── Edit Profil State ────────────────────────────────────────────────────
  const [isEditingProfil, setIsEditingProfil] = useState(false);
  const [isSubmittingProfil, setIsSubmittingProfil] = useState(false);

  // ── Ganti Password State ─────────────────────────────────────────────────
  const [isEditingPassword, setIsEditingPassword] = useState(false);
  const [isSubmittingPassword, setIsSubmittingPassword] = useState(false);

  // ── Actions: Profil ──────────────────────────────────────────────────────

  const handleUpdateProfil = async (values: ProfilFormValues) => {
    if (!user?.id_user) return;

    setIsSubmittingProfil(true);
    try {
      await profilService.updateProfil(user.id_user, {
        name: values.name,
        nomor_telepon: values.nomor_telepon || "",
        bio: values.bio,
        spesialisasi: values.spesialisasi,
        no_ijazah: values.no_ijazah,
      });
      toast.success("Profil berhasil diperbarui!");
      await Promise.all([refreshUser(), fetchProfileDetail()]);
      setIsEditingProfil(false);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "Terjadi kesalahan";
      toast.error(msg);
    } finally {
      setIsSubmittingProfil(false);
    }
  };

  const handleUpdateFoto = async (fotoUrl: string | null) => {
    setIsUpdatingFoto(true);
    try {
      await profilService.updateFoto(fotoUrl);
      toast.success("Foto profil berhasil diperbarui!");
      await fetchProfileDetail();
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "Gagal memperbarui foto profil";
      toast.error(msg);
    } finally {
      setIsUpdatingFoto(false);
    }
  };

  const handleCancelEditProfil = () => {
    setIsEditingProfil(false);
  };

  // ── Actions: Password ────────────────────────────────────────────────────

  const handleGantiPassword = async (values: GantiPasswordFormValues) => {
    if (!user?.id_user) return;

    if (values.password_baru !== values.konfirmasi_password) {
      toast.error("Konfirmasi password tidak cocok.");
      return;
    }

    setIsSubmittingPassword(true);
    try {
      await profilService.gantiPassword(user.id_user, {
        password_lama: values.password_lama,
        password_baru: values.password_baru,
      });
      toast.success("Password berhasil diganti!");
      setIsEditingPassword(false);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "Terjadi kesalahan";
      toast.error(msg);
    } finally {
      setIsSubmittingPassword(false);
    }
  };

  const handleCancelEditPassword = () => {
    setIsEditingPassword(false);
  };

  return {
    user,
    profileDetail,
    isUpdatingFoto,
    handleUpdateFoto,

    // Profil
    isEditingProfil,
    isSubmittingProfil,
    setIsEditingProfil,
    handleUpdateProfil,
    handleCancelEditProfil,

    // Password
    isEditingPassword,
    isSubmittingPassword,
    setIsEditingPassword,
    handleGantiPassword,
    handleCancelEditPassword,
  };
}
