import { useState, useMemo, useEffect } from "react";
import { useParams } from "react-router-dom";
import { format } from "date-fns";
import { useSantri } from "@/features/santri";
import { useAbsensiUrlState } from "./use-absensi-url-state";
import { useSesiHalaqahQuery, useAbsensiSesiQuery, useAbsensiMutation } from "../api";
import { type AbsensiStatusType, bulkCreateAbsensiSantriSchema } from "../validation/absensi.schema";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useAnyPermission } from "@/lib/hooks/usePermission";
import { toast } from "sonner";

export function useAbsensiProvider() {
  const { halaqahId: paramHalaqahId } = useParams();
  const halaqahId = paramHalaqahId ? Number(paramHalaqahId) : undefined;

  const urlState = useAbsensiUrlState();
  const { user } = useAuth();
  const { santriList, isLoading: loadingSantri } = useSantri();
  const hasCreatePerm = useAnyPermission([
    "absensi:santri:create-own",
    "absensi:santri:create-all",
  ]);
  // Fallback true when permissions array is empty only for legacy tokens is not needed;
  // checkPermission already handles SUPERADMIN.
  const canWriteAbsensi = hasCreatePerm;
  
  // Local state for draft attendance
  const [attendanceMap, setAttendanceMap] = useState<Record<number, AbsensiStatusType>>({});
  const [offlineQueuedIds, setOfflineQueuedIds] = useState<Set<number>>(() => new Set());

  // Queries & Mutations
  const { data: sesiList = [] } = useSesiHalaqahQuery();
  const { data: sesiAbsensiRecords = [], isLoading: isLoadingSync, isError: isErrorSync } = useAbsensiSesiQuery(
    urlState.selectedSesi,
    urlState.selectedDate
  );
  const { submitAbsensiBulk, isSubmitting } = useAbsensiMutation();

  // Derived Sesi Data
  const uniqueHalaqahIds = useMemo(() => {
    if (halaqahId) return [halaqahId];
    return Array.from(new Set(santriList.map((s) => s.id_halaqah).filter(Boolean)));
  }, [halaqahId, santriList]);

  const filteredSesiList = useMemo(() => {
    return sesiList.filter(
      (sesi) => !sesi.halaqahs || sesi.halaqahs.length === 0 || sesi.halaqahs.some(h => uniqueHalaqahIds.includes(h.id_halaqah))
    );
  }, [sesiList, uniqueHalaqahIds]);

  const currentSesiObj = useMemo(() => {
    return filteredSesiList.find((s) => s.id_sesi === urlState.selectedSesi);
  }, [filteredSesiList, urlState.selectedSesi]);

  const sesiSantriList = useMemo(() => {
    const activeOnly = santriList.filter((s) => (s.status ?? "AKTIF") === "AKTIF");
    const base = halaqahId
      ? activeOnly.filter((s) => s.id_halaqah === halaqahId)
      : activeOnly;
    if (!currentSesiObj?.halaqahs || currentSesiObj.halaqahs.length === 0) {
      return base;
    }
    const allowedIds = new Set(currentSesiObj.halaqahs.map((h) => h.id_halaqah));
    return base.filter((s) => allowedIds.has(s.id_halaqah));
  }, [santriList, halaqahId, currentSesiObj]);

  const isDateValidForSesi = useMemo(() => {
    if (!currentSesiObj || !currentSesiObj.hari || currentSesiObj.hari.length === 0) return true;
    const jsDay = urlState.selectedDate.getDay();
    const mappedDay = jsDay === 0 ? 7 : jsDay;
    return currentSesiObj.hari.includes(mappedDay);
  }, [currentSesiObj, urlState.selectedDate]);

  // Handle otomatisasi pilihan Sesi
  useEffect(() => {
    if (filteredSesiList.length > 0) {
      const currentSelectedSesiObj = filteredSesiList.find(s => s.id_sesi === urlState.selectedSesi);
      const jsDay = urlState.selectedDate.getDay();
      const mappedDay = jsDay === 0 ? 7 : jsDay;
      const isCurrentSesiValidForDate = currentSelectedSesiObj && (
        !currentSelectedSesiObj.hari || 
        currentSelectedSesiObj.hari.length === 0 || 
        currentSelectedSesiObj.hari.includes(mappedDay)
      );

      if (!currentSelectedSesiObj || !isCurrentSesiValidForDate) {
        // Cari sesi yang valid untuk hari terpilih terlebih dahulu
        const validSesi = filteredSesiList.find(s => 
          !s.hari || 
          s.hari.length === 0 || 
          s.hari.includes(mappedDay)
        );
        if (validSesi) {
          urlState.setSelectedSesi(validSesi.id_sesi);
        } else if (!currentSelectedSesiObj) {
          urlState.setSelectedSesi(filteredSesiList[0].id_sesi);
        }
      }
    } else if (sesiList.length > 0 && uniqueHalaqahIds.length > 0) {
      urlState.setSelectedSesi(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredSesiList, sesiList.length, uniqueHalaqahIds.length, urlState.selectedDate]);

  // Sync Submitted Attendance
  const submittedAttendance = useMemo(() => {
    const map: Record<number, AbsensiStatusType> = {};
    sesiAbsensiRecords.forEach((rec) => {
      map[rec.id_santri] = rec.status;
    });
    return map;
  }, [sesiAbsensiRecords]);

  // Clear draft when selected date or sesi changes
  useEffect(() => {
    setAttendanceMap({});
    setOfflineQueuedIds(new Set());
  }, [urlState.selectedDate, urlState.selectedSesi, user?.id_user]);

  // Actions
  const handleStatusChange = (id: number, status: AbsensiStatusType) => {
    if (!canWriteAbsensi) return;
    setAttendanceMap((prev) => {
      if (prev[id] === status) {
        const newMap = { ...prev };
        delete newMap[id];
        return newMap;
      }
      return { ...prev, [id]: status };
    });
  };

  const handleBulkHadir = () => {
    if (!canWriteAbsensi) return;
    setAttendanceMap((prev) => {
      const next = { ...prev };
      sesiSantriList.forEach((s) => {
        if (!submittedAttendance[s.id_santri] && !next[s.id_santri]) {
          next[s.id_santri] = "HADIR";
        }
      });
      return next;
    });
  };

  const handleBulkReset = () => setAttendanceMap({});

  const isBulkAllHadir = useMemo(() => {
    const unrecorded = sesiSantriList.filter((s) => !submittedAttendance[s.id_santri]);
    return (
      Object.keys(attendanceMap).length > 0 &&
      unrecorded.length > 0 &&
      unrecorded.every((s) => attendanceMap[s.id_santri] === "HADIR")
    );
  }, [sesiSantriList, attendanceMap, submittedAttendance]);

  const handleSave = async () => {
    if (!canWriteAbsensi) return;
    const draftEntries = Object.entries(attendanceMap);
    if (draftEntries.length === 0) return;

    const payloads = draftEntries.map(([id, status]) => {
      const santriId = Number(id);
      const existingRec = sesiAbsensiRecords.find((r) => r.id_santri === santriId);
      return {
        id_santri: santriId,
        id_sesi: urlState.selectedSesi!,
        status,
        tanggal: format(urlState.selectedDate, "yyyy-MM-dd"),
        ...(existingRec?.keterangan ? { keterangan: existingRec.keterangan } : {}),
      };
    });

    // Client-side Zod validation
    const validation = bulkCreateAbsensiSantriSchema.safeParse(payloads);
    if (!validation.success) {
      toast.error("Data absensi tidak valid");
      return;
    }

    try {
      const result = await submitAbsensiBulk(validation.data);
      if (result.offlineQueued) {
        setOfflineQueuedIds((prev) => {
          const next = new Set(prev);
          result.queuedIds.forEach((id) => next.add(id));
          return next;
        });
      } else {
        setOfflineQueuedIds(new Set());
      }
      setAttendanceMap({}); // Kosongkan draft setelah berhasil
    } catch (error) {
      console.error(error);
    }
  };

  return {
    halaqahId,
    ...urlState,
    santriList,
    sesiSantriList,
    loadingSantri,
    filteredSesiList,
    currentSesiObj,
    isDateValidForSesi,
    canWriteAbsensi,
    attendanceMap,
    submittedAttendance,
    offlineQueuedIds,
    isLoadingSync,
    isErrorSync,
    handleStatusChange,
    handleBulkHadir,
    handleBulkReset,
    isBulkAllHadir,
    handleSave,
    isSubmitting,
  };
}
