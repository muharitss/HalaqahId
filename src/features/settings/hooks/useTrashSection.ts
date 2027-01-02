import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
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

export const TRASH_RETENTION_DAYS = 30;
const MS_PER_DAY = 86_400_000;

export interface TrashRetentionInfo {
  deletedDateLabel: string;
  daysRemaining: number;
  remainingLabel: string;
  isUrgent: boolean;
}

export function getTrashRetentionInfo(
  deletedAt?: string | null,
  now: Date = new Date()
): TrashRetentionInfo | null {
  if (!deletedAt) return null;
  const parsed = new Date(deletedAt);
  if (Number.isNaN(parsed.getTime())) return null;

  const deletedDateLabel = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(parsed);

  const elapsedMs = Math.max(0, now.getTime() - parsed.getTime());
  const elapsedDays = Math.floor(elapsedMs / MS_PER_DAY);
  const daysRemaining = Math.max(0, TRASH_RETENTION_DAYS - elapsedDays);
  const remainingLabel =
    daysRemaining === 0 ? "Segera dibersihkan" : `${daysRemaining} hari lagi`;

  return {
    deletedDateLabel,
    daysRemaining,
    remainingLabel,
    isUrgent: daysRemaining <= 7,
  };
}

export function resolveTrashTab(
  rawTab: string | null | undefined,
  options: { isSuperadmin: boolean; canManageUjian: boolean }
): string {
  if (options.isSuperadmin) {
    const allowed = new Set(["sekolah", "muhafiz"]);
    return rawTab && allowed.has(rawTab) ? rawTab : "sekolah";
  }

  const allowed = options.canManageUjian
    ? new Set(["muhafiz", "halaqah", "ujian-template", "ujian-jadwal"])
    : new Set(["muhafiz", "halaqah"]);

  return rawTab && allowed.has(rawTab) ? rawTab : "muhafiz";
}

export function useTrashSection() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const isSuperadmin = user?.role === "SUPERADMIN";
  const canManageUjian = Boolean(user && !isSuperadmin && isKepalaRole(user.role));
  const basePath = isSuperadmin
    ? "/superadmin/settings"
    : user && isKepalaRole(user.role)
      ? "/kepala-muhafidz/settings"
      : "/muhafidz/settings";

  const activeTab = resolveTrashTab(searchParams.get("tab"), {
    isSuperadmin,
    canManageUjian,
  });

  const setActiveTab = useCallback(
    (nextTab: string) => {
      const resolved = resolveTrashTab(nextTab, { isSuperadmin, canManageUjian });
      const nextParams = new URLSearchParams(searchParams);
      nextParams.set("tab", resolved);
      setSearchParams(nextParams, { replace: true });
    },
    [isSuperadmin, canManageUjian, searchParams, setSearchParams]
  );

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [processingKey, setProcessingKey] = useState<string | null>(null);

  const [deletedHalaqah, setDeletedHalaqah] = useState<Halaqah[]>([]);
  const [deletedMuhafiz, setDeletedMuhafiz] = useState<Muhafiz[]>([]);
  const [deletedSchools, setDeletedSchools] = useState<Sekolah[]>([]);
  const [deletedUjianTemplates, setDeletedUjianTemplates] = useState<ExamTemplate[]>([]);
  const [deletedUjianSchedules, setDeletedUjianSchedules] = useState<ExamSchedule[]>([]);
  const requestIdRef = useRef(0);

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
        canManageUjian ? ujianService.getDeletedTemplates() : Promise.resolve(null),
        canManageUjian ? ujianService.getDeletedSchedules() : Promise.resolve(null),
      ]);
      if (reqId !== requestIdRef.current) return;

      if (halaqahRes.status === "fulfilled") setDeletedHalaqah(halaqahRes.value.data || []);
      else failedParts.push("halaqah");

      if (muhafizRes.status === "fulfilled") setDeletedMuhafiz(muhafizRes.value || []);
      else failedParts.push("muhafiz");

      if (ujianTplRes.status === "fulfilled") {
        setDeletedUjianTemplates(ujianTplRes.value?.data || []);
      } else {
        failedParts.push("templat ujian");
      }

      if (ujianJadwalRes.status === "fulfilled") {
        setDeletedUjianSchedules(ujianJadwalRes.value?.data || []);
      } else {
        failedParts.push("jadwal ujian");
      }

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

  const counts = {
    sekolah: deletedSchools.length,
    muhafiz: deletedMuhafiz.length,
    halaqah: deletedHalaqah.length,
    "ujian-template": deletedUjianTemplates.length,
    "ujian-jadwal": deletedUjianSchedules.length,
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
    counts,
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
