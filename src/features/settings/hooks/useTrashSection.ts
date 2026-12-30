import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/features/auth/components/auth-provider";
import { isKepalaRole } from "@/types/domain/enums";
import { halaqahManagementService as halaqahService } from "@/features/halaqah/api/halaqahManagementService";
import type { Halaqah } from "@/features/halaqah/types";
import { muhafizService, type Muhafiz } from "@/features/muhafiz";
import { sekolahService } from "@/features/sekolah/api/services/sekolahService";
import {
  ujianService,
  type ExamSchedule,
  type ExamTemplate,
} from "@/features/setoran/api/ujian-api";
import type { Sekolah } from "@/types/domain/sekolah";
import { toast } from "sonner";

export function useTrashSection() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const isSuperadmin = user?.role === "SUPERADMIN";
  const canManageUjian = Boolean(user && !isSuperadmin && isKepalaRole(user.role));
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
  const [deletedUjianTemplates, setDeletedUjianTemplates] = useState<ExamTemplate[]>([]);
  const [deletedUjianSchedules, setDeletedUjianSchedules] = useState<ExamSchedule[]>([]);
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

      if (schoolsRes.status === "fulfilled") setDeletedSchools(schoolsRes.value.data || []);
      else failedParts.push("sekolah");

      if (muhafizRes.status === "fulfilled") setDeletedMuhafiz(muhafizRes.value || []);
      else failedParts.push("pengguna");

      setDeletedHalaqah([]);
      setDeletedUjianTemplates([]);
      setDeletedUjianSchedules([]);
    } else {
      const [halaqahRes, muhafizRes, ujianTplRes, ujianJadwalRes] = await Promise.allSettled([
        halaqahService.getDeletedHalaqah(),
        muhafizService.getDeletedMuhafiz(),
        canManageUjian ? ujianService.getDeletedTemplates() : Promise.resolve({ data: [] }),
        canManageUjian ? ujianService.getDeletedSchedules() : Promise.resolve({ data: [] }),
      ]);
      if (reqId !== requestIdRef.current) return;

      if (halaqahRes.status === "fulfilled") setDeletedHalaqah(halaqahRes.value.data || []);
      else failedParts.push("halaqah");

      if (muhafizRes.status === "fulfilled") setDeletedMuhafiz(muhafizRes.value || []);
      else failedParts.push("muhafiz");

      if (ujianTplRes.status === "fulfilled") setDeletedUjianTemplates((ujianTplRes.value as any)?.data || []);
      if (ujianJadwalRes.status === "fulfilled") setDeletedUjianSchedules((ujianJadwalRes.value as any)?.data || []);

      setDeletedSchools([]);
    }

    if (failedParts.length > 0) {
      const msg = `Gagal mengambil data sampah: ${failedParts.join(", ")}`;
      setError(msg);
      toast.error(msg);
    }
    setLoading(false);
  }, [isSuperadmin, canManageUjian]);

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
        queryClient.invalidateQueries({ queryKey: ["schools"] }),
      ]);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Gagal memulihkan sekolah");
    } finally {
      setProcessingKey(null);
    }
  };

  const handleRestoreUjianTemplate = async (id: number) => {
    setProcessingKey(`ujian-template:${id}`);
    try {
      await ujianService.restoreTemplate(id);
      toast.success("Templat ujian berhasil dipulihkan");
      await Promise.all([
        fetchData(),
        queryClient.invalidateQueries({ queryKey: ["exam-templates"] }),
      ]);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Gagal memulihkan templat ujian");
    } finally {
      setProcessingKey(null);
    }
  };

  const handleRestoreUjianSchedule = async (id: number) => {
    setProcessingKey(`ujian-jadwal:${id}`);
    try {
      await ujianService.restoreSchedule(id);
      toast.success("Jadwal ujian berhasil dipulihkan");
      await Promise.all([
        fetchData(),
        queryClient.invalidateQueries({ queryKey: ["exam-schedules"] }),
        queryClient.invalidateQueries({ queryKey: ["ujian-schedules-workspace"] }),
      ]);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Gagal memulihkan jadwal ujian");
    } finally {
      setProcessingKey(null);
    }
  };

  return {
    navigate,
    isSuperadmin,
    canManageUjian,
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
    deletedUjianTemplates,
    deletedUjianSchedules,
    handleRestoreHalaqah,
    handleRestoreMuhafiz,
    handleRestoreSchool,
    handleRestoreUjianTemplate,
    handleRestoreUjianSchedule,
  };
}
