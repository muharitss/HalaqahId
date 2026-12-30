import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";
import { useAuth } from "@/features/auth/components/auth-provider";
import { authService } from "@/features/auth/api/services/authService";
import { Role } from "@/types/domain/enums";
import { useMuhafizInit, useAbsensiMuhafizDaily, useBulkCatatAbsensiAsatidz } from "../../../api";
import { type Muhafiz, type AbsensiStatus } from "@/features/muhafiz/types";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { getErrorMessage } from "@/utils/error";

export const useMuhafiz = () => {
  const navigate = useNavigate();
  const { user, impersonate, isImpersonating } = useAuth();
  const queryClient = useQueryClient();
  
  // Modal States
  const [editingMuhafiz, setEditingMuhafiz] = useState<Muhafiz | null>(null);
  const [deletingMuhafiz, setDeletingMuhafiz] = useState<Muhafiz | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  // Absensi States
  const [selectedDate, setSelectedDate] = useState<string>(format(new Date(), "yyyy-MM-dd"));
  const [selectedSesi, setSelectedSesi] = useState<number | null>(null);
  const [attendanceMap, setAttendanceMap] = useState<Record<number, AbsensiStatus>>({});

  // Fetch Muhafiz List & Active IDs & Sesi
  const { data: initData, isLoading: isLoadingInit, refetch: loadMuhafiz } = useMuhafizInit(user?.id_user);

  // Derive current active sesi ID from loaded list if not explicitly selected
  const activeSesiId = selectedSesi ?? initData?.sesiList?.[0]?.id_sesi ?? null;

  // Track prev date/sesi to clear attendance map during render if date/sesi changes
  const [prevDate, setPrevDate] = useState(selectedDate);
  const [prevSesi, setPrevSesi] = useState<number | null>(activeSesiId);

  if (selectedDate !== prevDate || activeSesiId !== prevSesi) {
    setPrevDate(selectedDate);
    setPrevSesi(activeSesiId);
    setAttendanceMap({});
  }

  // Sinkronisasi status absensi yang sudah tersimpan dari database untuk tanggal & sesi terpilih.
  const { data: submittedAttendance = {} } = useAbsensiMuhafizDaily(selectedDate, activeSesiId);

  // Modals Actions
  const openEditModal = (muhafiz: Muhafiz) => { setEditingMuhafiz(muhafiz); setIsEditOpen(true); };
  const openDeleteModal = (muhafiz: Muhafiz) => { setDeletingMuhafiz(muhafiz); setIsDeleteOpen(true); };
  const closeEditModal = () => { setIsEditOpen(false); setEditingMuhafiz(null); };
  const closeDeleteModal = () => { setIsDeleteOpen(false); setDeletingMuhafiz(null); };

  const handleCreateSuccess = () => { toast.success("Akun muhafidz berhasil dibuat"); queryClient.invalidateQueries({ queryKey: ["muhafiz-init"] }); };
  const handleEditSuccess = () => { toast.success("Data muhafidz berhasil diperbarui"); queryClient.invalidateQueries({ queryKey: ["muhafiz-init"] }); };
  const handleDeleteSuccess = () => { toast.success("Muhafidz berhasil dihapus"); queryClient.invalidateQueries({ queryKey: ["muhafiz-init"] }); };

  // Impersonate
  const handleImpersonate = async (muhafiz: Muhafiz) => {
    if (isImpersonating) {
      toast.error("Keluar dari mode impersonasi terlebih dahulu");
      return;
    }

    const promise = async () => {
      const response = await authService.impersonateUser(muhafiz.id_user);
      if (response.success && response.data && user) {
        const impersonatedUser = {
          ...response.data.user,
          token: response.data.token,
          isImpersonating: true,
        };
        await impersonate(impersonatedUser, user);
        if (
          response.data.user.role === Role.ADMIN ||
          response.data.user.role === Role.KOORDINATOR_TAHFIZ
        ) {
          navigate("/kepala-muhafidz");
        } else {
          navigate("/muhafidz");
        }
        return response;
      }
      throw new Error("Gagal login");
    };

    toast.promise(promise(), {
      loading: `Menyiapkan sesi untuk ${muhafiz.name}...`,
      success: `Berhasil login sebagai ${muhafiz.name}`,
      error: (err) => getErrorMessage(err, "Gagal login sebagai muhafidz"),
    });
  };

  const handleStatusChange = (userId: number, status: AbsensiStatus) => {
    setAttendanceMap(prev => {
      if (prev[userId] === status) {
        const newMap = { ...prev };
        delete newMap[userId];
        return newMap;
      }
      return { ...prev, [userId]: status };
    });
  };

  const handleMarkAllHadir = (userIds: number[]) => {
    setAttendanceMap((prev) => {
      const next = { ...prev };
      userIds.forEach((id) => {
        if (submittedAttendance[id] !== "HADIR") {
          next[id] = "HADIR";
        }
      });
      return next;
    });
  };

  const handleResetDraft = () => {
    setAttendanceMap({});
  };

  const draftCount = Object.entries(attendanceMap).filter(
    ([id, st]) => submittedAttendance[Number(id)] !== st
  ).length;

  const saveAbsensiMutation = useBulkCatatAbsensiAsatidz(
    (_data: unknown, variables: Array<{ tanggal: string; id_sesi?: number }>) => {
      toast.success("Absensi berhasil disimpan/diperbarui");
      setAttendanceMap({});
      const firstDate = variables?.[0]?.tanggal ?? selectedDate;
      const firstSesi = variables?.[0]?.id_sesi ?? activeSesiId;
      queryClient.invalidateQueries({
        queryKey: ["absensi-muhafiz", firstDate, firstSesi],
      });
      queryClient.invalidateQueries({
        queryKey: ["absensi-muhafiz-rekap"],
      });
    },
    (err: unknown) => {
      toast.error(err instanceof Error ? err.message : "Gagal menyimpan absensi");
    }
  );

  const handleSaveAllAbsensi = async () => {
    const changedIds = Object.keys(attendanceMap)
      .map(Number)
      .filter((userId) => submittedAttendance[userId] !== attendanceMap[userId]);
    if (changedIds.length === 0) {
      toast.error("Pilih atau ubah status absensi terlebih dahulu");
      return;
    }
    const payloads = changedIds.map((userId) => ({
      id_user: userId,
      id_sesi: activeSesiId ?? undefined,
      status: attendanceMap[userId],
      tanggal: selectedDate,
    }));
    try {
      await saveAbsensiMutation.mutateAsync(payloads);
    } catch {
      // Error toast handled by mutation onError
    }
  };

  const isSubmitting = saveAbsensiMutation.isPending;

  return {
    muhafizList: initData?.muhafizList || [],
    isLoading: isLoadingInit,
    editingMuhafiz,
    deletingMuhafiz,
    isEditOpen,
    isDeleteOpen,
    
    selectedDate,
    attendanceMap,
    isSubmitting,
    submittedAttendance,
    
    loadMuhafiz,
    handleCreateSuccess,
    handleEditSuccess,
    handleDeleteSuccess,
    handleImpersonate,
    openEditModal,
    openDeleteModal,
    closeEditModal,
    closeDeleteModal,
    
    setSelectedDate,
    selectedSesi: activeSesiId,
    setSelectedSesi,
    sesiList: initData?.sesiList || [],
    handleStatusChange,
    handleMarkAllHadir,
    handleResetDraft,
    draftCount,
    handleSaveAllAbsensi,
  };
};
