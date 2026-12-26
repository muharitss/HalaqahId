import { useState, useEffect, useCallback, useRef } from "react";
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

  const [activeTab, setActiveTab] = useState<string>(isSuperadmin ? "sekolah" : "muhafiz");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [processingKey, setProcessingKey] = useState<string | null>(null);

  const [deletedHalaqah, setDeletedHalaqah] = useState<Halaqah[]>([]);
  const [deletedMuhafiz, setDeletedMuhafiz] = useState<Muhafiz[]>([]);
  const [deletedSchools, setDeletedSchools] = useState<Sekolah[]>([]);
  const requestIdRef = useRef(0);

  useEffect(() => {
    setActiveTab(isSuperadmin ? "sekolah" : "muhafiz");
  }, [isSuperadmin]);

  const fetchData = useCallback(async () => {
    const reqId = ++requestIdRef.current;
    setLoading(true);
    setError(null);
    const failedParts: string[] = [];

    if (isSuperadmin) {
      const [schoolsRes, muhafizRes] = await Promise.allSettled([
        sekolahService.getDeletedSchools(),
        muhafizService.getDeletedMuhafiz(),
      ]);
      if (reqId !== requestIdRef.current) return;

      if (schoolsRes.status === "fulfilled") {
        setDeletedSchools(schoolsRes.value.data || []);
      } else {
        failedParts.push("sekolah");
      }
      if (muhafizRes.status === "fulfilled") {
        setDeletedMuhafiz(muhafizRes.value || []);
      } else {
        failedParts.push("pengguna");
      }
      setDeletedHalaqah([]);
    } else {
      const [halaqahRes, muhafizRes] = await Promise.allSettled([
        halaqahService.getDeletedHalaqah(),
        muhafizService.getDeletedMuhafiz(),
      ]);
      if (reqId !== requestIdRef.current) return;

      if (halaqahRes.status === "fulfilled") {
        setDeletedHalaqah(halaqahRes.value.data || []);
      } else {
        failedParts.push("halaqah");
      }
      if (muhafizRes.status === "fulfilled") {
        setDeletedMuhafiz(muhafizRes.value || []);
      } else {
        failedParts.push("muhafiz");
      }
      setDeletedSchools([]);
    }

    if (failedParts.length > 0) {
      const msg = `Gagal mengambil data sampah: ${failedParts.join(", ")}`;
      setError(msg);
      toast.error(msg);
    }
    setLoading(false);
  }, [isSuperadmin]);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  const handleRestoreHalaqah = async (id: number) => {
    setProcessingKey(`halaqah:${id}`);
    try {
      await halaqahService.restoreHalaqah(id);
      toast.success("Halaqah berhasil dipulihkan");
      await Promise.all([
        fetchData(),
        queryClient.invalidateQueries({ queryKey: ["halaqah-management"] }),
      ]);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Gagal memulihkan halaqah");
    } finally {
      setProcessingKey(null);
    }
  };

  const handleRestoreMuhafiz = async (id: number) => {
    setProcessingKey(`muhafiz:${id}`);
    try {
      await muhafizService.restoreMuhafiz(id);
      toast.success("Akun berhasil dipulihkan");
      await Promise.all([
        fetchData(),
        queryClient.invalidateQueries({ queryKey: ["muhafiz-init"] }),
      ]);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Gagal memulihkan akun");
    } finally {
      setProcessingKey(null);
    }
  };

  const handleRestoreSchool = async (id: number) => {
    setProcessingKey(`sekolah:${id}`);
    try {
      await sekolahService.restoreSekolah(id);
      toast.success("Sekolah berhasil dipulihkan");
      await Promise.all([
        fetchData(),
        queryClient.invalidateQueries({ queryKey: ["sekolah-list"] }),
      ]);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Gagal memulihkan sekolah");
    } finally {
      setProcessingKey(null);
    }
  };

  return {
    navigate,
    isSuperadmin,
    basePath,
    activeTab,
    setActiveTab,
    loading,
    error,
    refetch: fetchData,
    processingKey,
    deletedHalaqah,
    deletedMuhafiz,
    deletedSchools,
    handleRestoreHalaqah,
    handleRestoreMuhafiz,
    handleRestoreSchool,
  };
}
