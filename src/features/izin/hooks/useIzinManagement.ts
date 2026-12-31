import { useState, useMemo, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { santriService } from "@/features/santri/api/services/santriService";
import { useAuthStore } from "@/store/useAuthStore";
import { usePermission } from "@/lib/hooks/usePermission";
import { isKepalaRole, Role } from "@/types/domain/enums";
import { useIzinList } from "../api/queries/useIzinQueries";
import { useIzinMutations } from "../api/mutations/useIzinMutations";
import {
  normalizeIzinCounts,
  parseIzinStatusParam,
} from "../utils/izinHelpers";
import {
  type IzinFilterState,
  type IzinStatusTab,
  type IzinSantri,
} from "../types";
import type { AjukanIzinFormValues } from "../validation/izin.schema";

export function useIzinManagement() {
  const user = useAuthStore((s) => s.user);
  const [searchParams, setSearchParams] = useSearchParams();

  // Permission evaluation: Kepala, Superadmin, or explicit izin:approve permission
  const hasApprovePerm = usePermission("izin:approve");
  const isSuperadminOrKepala = Boolean(
    user && (user.role === Role.SUPERADMIN || isKepalaRole(user.role))
  );
  const canApprove = hasApprovePerm || isSuperadminOrKepala;

  const urlStatusParam = searchParams.get("status");

  // Filter state — default to Menunggu Persetujuan for approvers when URL has no status
  const [filterState, setFilterState] = useState<IzinFilterState>(() => ({
    statusTab: parseIzinStatusParam(urlStatusParam, canApprove),
    idSantri: undefined,
    tanggal: undefined,
    page: 1,
    limit: 50,
  }));

  useEffect(() => {
    if (urlStatusParam) {
      const next = parseIzinStatusParam(urlStatusParam, canApprove);
      setFilterState((prev) =>
        prev.statusTab === next ? prev : { ...prev, statusTab: next, page: 1 }
      );
    }
  }, [urlStatusParam, canApprove]);

  const queryParams = useMemo(() => {
    return {
      status: filterState.statusTab === "ALL" ? undefined : filterState.statusTab,
      santri: filterState.idSantri,
      tanggal: filterState.tanggal,
      page: filterState.page,
      limit: filterState.limit,
    };
  }, [filterState]);

  const {
    data: izinResponse,
    isLoading: isLoadingIzin,
    isError: isErrorIzin,
    refetch: refetchIzin,
  } = useIzinList(queryParams);

  const counts = useMemo(
    () =>
      normalizeIzinCounts(
        izinResponse?.pagination?.counts,
        izinResponse?.pagination?.total ?? 0
      ),
    [izinResponse?.pagination]
  );

  const { data: santriList = [] } = useQuery({
    queryKey: ["santri", "options-list"],
    queryFn: async () => {
      try {
        return await santriService.getAll();
      } catch {
        return [];
      }
    },
    staleTime: 5 * 60 * 1000,
  });

  const [isAjukanOpen, setIsAjukanOpen] = useState(false);
  const [processingIzinId, setProcessingIzinId] = useState<number | null>(null);
  const [approvalDialog, setApprovalDialog] = useState<{
    open: boolean;
    type: "approve" | "reject";
    item: IzinSantri | null;
  }>({
    open: false,
    type: "approve",
    item: null,
  });

  const { ajukanIzinMutation, approveIzinMutation, rejectIzinMutation } = useIzinMutations();

  const setStatusTab = (statusTab: IzinStatusTab) => {
    setFilterState((prev) => ({ ...prev, statusTab, page: 1 }));
    const nextParams = new URLSearchParams(searchParams);
    if (statusTab === "ALL") {
      nextParams.set("status", "ALL");
    } else {
      nextParams.set("status", statusTab);
    }
    setSearchParams(nextParams, { replace: true });
  };

  const setSantriFilter = (idSantri?: number) => {
    setFilterState((prev) => ({ ...prev, idSantri, page: 1 }));
  };

  const setTanggalFilter = (tanggal?: string) => {
    setFilterState((prev) => ({ ...prev, tanggal, page: 1 }));
  };

  const resetFilters = () => {
    setFilterState((prev) => ({
      ...prev,
      idSantri: undefined,
      tanggal: undefined,
      page: 1,
    }));
  };

  const setPage = (page: number) => {
    setFilterState((prev) => ({ ...prev, page: Math.max(1, page) }));
  };

  const openApproveDialog = (item: IzinSantri) => {
    setApprovalDialog({ open: true, type: "approve", item });
  };

  const openRejectDialog = (item: IzinSantri) => {
    setApprovalDialog({ open: true, type: "reject", item });
  };

  const closeApprovalDialog = () => {
    setApprovalDialog((prev) => ({ ...prev, open: false, item: null }));
  };

  const handleAjukanSubmit = (values: AjukanIzinFormValues) => {
    ajukanIzinMutation.mutate(
      {
        id_santri: values.id_santri,
        jenis: values.jenis,
        alasan: values.alasan,
        tanggal_mulai: values.tanggal_mulai,
        tanggal_selesai: values.tanggal_selesai,
      },
      {
        onSuccess: () => {
          setIsAjukanOpen(false);
        },
      }
    );
  };

  const handleQuickApprove = (item: IzinSantri, catatan_approval?: string) => {
    setProcessingIzinId(item.id_izin);
    approveIzinMutation.mutate(
      {
        id: item.id_izin,
        payload: catatan_approval?.trim()
          ? { catatan_approval: catatan_approval.trim() }
          : undefined,
      },
      {
        onSettled: () => setProcessingIzinId(null),
      }
    );
  };

  const handleQuickReject = (item: IzinSantri, catatan_approval?: string) => {
    setProcessingIzinId(item.id_izin);
    rejectIzinMutation.mutate(
      {
        id: item.id_izin,
        payload: catatan_approval?.trim()
          ? { catatan_approval: catatan_approval.trim() }
          : undefined,
      },
      {
        onSettled: () => setProcessingIzinId(null),
      }
    );
  };

  const handleConfirmApproval = (catatan_approval?: string) => {
    if (!approvalDialog.item) return;

    const id = approvalDialog.item.id_izin;
    const isApprove = approvalDialog.type === "approve";
    setProcessingIzinId(id);

    if (isApprove) {
      approveIzinMutation.mutate(
        { id, payload: { catatan_approval } },
        {
          onSuccess: () => closeApprovalDialog(),
          onSettled: () => setProcessingIzinId(null),
        }
      );
    } else {
      rejectIzinMutation.mutate(
        { id, payload: { catatan_approval } },
        {
          onSuccess: () => closeApprovalDialog(),
          onSettled: () => setProcessingIzinId(null),
        }
      );
    }
  };

  return {
    izinList: izinResponse?.data || [],
    pagination: izinResponse?.pagination,
    isLoading: isLoadingIzin,
    isError: isErrorIzin,
    counts,
    santriList,
    filterState,
    canApprove,
    isAjukanOpen,
    approvalDialog,
    processingIzinId,
    isSubmittingAjukan: ajukanIzinMutation.isPending,
    isSubmittingApproval:
      approveIzinMutation.isPending || rejectIzinMutation.isPending,
    refetchIzin,
    setIsAjukanOpen,
    setStatusTab,
    setSantriFilter,
    setTanggalFilter,
    resetFilters,
    setPage,
    openApproveDialog,
    openRejectDialog,
    closeApprovalDialog,
    handleAjukanSubmit,
    handleQuickApprove,
    handleQuickReject,
    handleConfirmApproval,
  };
}
