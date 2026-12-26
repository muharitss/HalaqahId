import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/features/auth/components/auth-provider";
import { isKepalaRole } from "@/types/domain/enums";
import { halaqahManagementService as halaqahService } from "@/features/halaqah/api/halaqahManagementService";
import type { Halaqah } from "@/features/halaqah/types";
import { muhafizService, type Muhafiz } from "@/features/muhafiz";
import { sekolahService } from "@/features/sekolah/api/services/sekolahService";
import type { Sekolah } from "@/types/domain/sekolah";
import { toast } from "sonner";

export function useTrashSection() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const isSuperadmin = user?.role === "SUPERADMIN";
  const basePath = isSuperadmin
    ? "/superadmin/settings"
    : user && isKepalaRole(user.role)
      ? "/kepala-muhafidz/settings"
      : "/muhafidz/settings";
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<number | null>(null);
  
  const [deletedHalaqah, setDeletedHalaqah] = useState<Halaqah[]>([]);
  const [deletedMuhafiz, setDeletedMuhafiz] = useState<Muhafiz[]>([]);
  const [deletedSchools, setDeletedSchools] = useState<Sekolah[]>([]);

  const fetchData = async () => {
    try {
      if (isSuperadmin) {
        const [resSchools, resMuhafiz] = await Promise.all([
          sekolahService.getDeletedSchools(),
          muhafizService.getDeletedMuhafiz()
        ]);
        setDeletedSchools(resSchools.data || []);
        setDeletedMuhafiz(resMuhafiz);
      } else {
        const [resHalaqah, resMuhafiz] = await Promise.all([
          halaqahService.getDeletedHalaqah(),
          muhafizService.getDeletedMuhafiz()
        ]);
        setDeletedHalaqah(resHalaqah.data || []);
        setDeletedMuhafiz(resMuhafiz);
      }
    } catch {
      toast.error("Gagal mengambil data sampah");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleRestoreHalaqah = async (id: number) => {
    setProcessingId(id);
    try {
      await halaqahService.restoreHalaqah(id);
      toast.success("Halaqah berhasil dipulihkan");
      await Promise.all([
        fetchData(),
        queryClient.invalidateQueries({ queryKey: ["halaqah-management"] }),
      ]);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Gagal memulihkan halaqah");
    } finally {
      setProcessingId(null);
    }
  };

  const handleRestoreMuhafiz = async (id: number) => {
    setProcessingId(id);
    try {
      await muhafizService.restoreMuhafiz(id);
      toast.success("Akun berhasil dipulihkan");
      await Promise.all([
        fetchData(),
        queryClient.invalidateQueries({ queryKey: ["muhafiz-init"] }),
      ]);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Gagal memulihkan akun");
    } finally {
      setProcessingId(null);
    }
  };

  const handleRestoreSchool = async (id: number) => {
    setProcessingId(id);
    try {
      await sekolahService.restoreSekolah(id);
      toast.success("Sekolah berhasil dipulihkan");
      await Promise.all([
        fetchData(),
        queryClient.invalidateQueries({ queryKey: ["sekolah-list"] }),
      ]);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Gagal memulihkan sekolah");
    } finally {
      setProcessingId(null);
    }
  };

  return {
    navigate,
    isSuperadmin,
    basePath,
    loading,
    processingId,
    deletedHalaqah,
    deletedMuhafiz,
    deletedSchools,
    handleRestoreHalaqah,
    handleRestoreMuhafiz,
    handleRestoreSchool,
  };
}
