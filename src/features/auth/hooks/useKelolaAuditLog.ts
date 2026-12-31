import { useState, useEffect, useMemo } from "react";
import { toast } from "sonner";
import { format } from "date-fns";
import { useAuditLogs, useAuditLogSummary } from "../api/queries/useAuditLogs";
import { authService } from "../api/services/authService";
import { useAuth } from "./useAuth";
import { useSekolahQueryList } from "@/features/sekolah";
import { Role } from "@/types/domain/enums";
import { downloadBlob } from "@/utils/download";
import { type AuditLog, type AuditSeverityFilter } from "../types";

const PAGE_SIZE = 15;

export function useKelolaAuditLog() {
  const { user } = useAuth();
  const canFilterSchool = user?.role === Role.SUPERADMIN;

  // Filters
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [actionFilter, setActionFilter] = useState<string>("ALL");
  const [actorRoleFilter, setActorRoleFilter] = useState<string>("ALL");
  const [severityFilter, setSeverityFilter] = useState<AuditSeverityFilter>("ALL");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [schoolFilter, setSchoolFilter] = useState<string>("ALL");

  // UI state
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  // Pagination
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  // Only fetch school directory for Superadmin to avoid 403 for school-scoped roles
  const { data: schoolsData } = useSekolahQueryList(1, 100, undefined, undefined, undefined, {
    enabled: canFilterSchool,
  });
  const schools = schoolsData?.data || [];

  const isDateRangeInvalid = Boolean(startDate && endDate && startDate > endDate);

  const filterParams = useMemo(
    () => ({
      search: debouncedSearch || undefined,
      action: actionFilter !== "ALL" ? actionFilter : undefined,
      actor_role: actorRoleFilter !== "ALL" ? actorRoleFilter : undefined,
      severity: severityFilter !== "ALL" ? severityFilter : undefined,
      start_date: startDate || undefined,
      end_date: endDate || undefined,
      id_sekolah:
        canFilterSchool && schoolFilter !== "ALL" ? parseInt(schoolFilter, 10) : undefined,
    }),
    [
      debouncedSearch,
      actionFilter,
      actorRoleFilter,
      severityFilter,
      startDate,
      endDate,
      canFilterSchool,
      schoolFilter,
    ]
  );

  // React Query Hook for Audit Logs
  const {
    data: logsData,
    isLoading,
    isError,
    error,
    refetch,
  } = useAuditLogs(
    {
      page,
      limit: PAGE_SIZE,
      ...filterParams,
    },
    { enabled: !isDateRangeInvalid }
  );

  const { data: summaryData, isLoading: isSummaryLoading } = useAuditLogSummary(filterParams, {
    enabled: !isDateRangeInvalid,
  });

  const logs = (logsData?.data || []) as AuditLog[];
  const totalLogs = logsData?.pagination?.total ?? logsData?.data?.length ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalLogs / PAGE_SIZE));

  const hasActiveFilters = Boolean(
    search.trim() ||
      actionFilter !== "ALL" ||
      actorRoleFilter !== "ALL" ||
      severityFilter !== "ALL" ||
      startDate ||
      endDate ||
      (canFilterSchool && schoolFilter !== "ALL")
  );

  const resetFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setActionFilter("ALL");
    setActorRoleFilter("ALL");
    setSeverityFilter("ALL");
    setStartDate("");
    setEndDate("");
    setSchoolFilter("ALL");
    setPage(1);
  };

  const handleSetSearch = (val: string) => {
    setSearch(val);
    setPage(1);
  };

  const handleSetActionFilter = (val: string) => {
    setActionFilter(val);
    setPage(1);
  };

  const handleSetActorRoleFilter = (val: string) => {
    setActorRoleFilter(val);
    setPage(1);
  };

  const handleSetSeverityFilter = (val: AuditSeverityFilter) => {
    setSeverityFilter(val);
    setPage(1);
  };

  const handleSetStartDate = (val: string) => {
    setStartDate(val);
    setPage(1);
  };

  const handleSetEndDate = (val: string) => {
    setEndDate(val);
    setPage(1);
  };

  const handleSetSchoolFilter = (val: string) => {
    setSchoolFilter(val);
    setPage(1);
  };

  const handleExportCsv = async () => {
    if (isDateRangeInvalid) {
      toast.error("Tanggal awal tidak boleh lebih besar dari tanggal akhir");
      return;
    }
    setIsExporting(true);
    try {
      const blob = await authService.exportAuditLogsCsv(filterParams);
      const stamp = format(new Date(), "yyyy-MM-dd");
      downloadBlob(blob, `audit-logs-${stamp}.csv`);
      toast.success("Laporan audit log CSV berhasil diunduh");
    } catch (err: unknown) {
      toast.error(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          "Gagal mengekspor CSV log audit"
      );
    } finally {
      setIsExporting(false);
    }
  };

  return {
    search,
    setSearch: handleSetSearch,
    actionFilter,
    setActionFilter: handleSetActionFilter,
    actorRoleFilter,
    setActorRoleFilter: handleSetActorRoleFilter,
    severityFilter,
    setSeverityFilter: handleSetSeverityFilter,
    startDate,
    setStartDate: handleSetStartDate,
    endDate,
    setEndDate: handleSetEndDate,
    schoolFilter,
    setSchoolFilter: handleSetSchoolFilter,
    canFilterSchool,
    hasActiveFilters,
    resetFilters,
    selectedLog,
    setSelectedLog,
    isExporting,
    handleExportCsv,
    page,
    setPage,
    schools,
    logs,
    summary: summaryData?.data,
    isLoading,
    isSummaryLoading,
    isError: isError || isDateRangeInvalid,
    error: isDateRangeInvalid
      ? new Error("Rentang tanggal tidak valid: Dari Tanggal tidak boleh lebih besar dari Sampai Tanggal")
      : error,
    refetch,
    totalLogs,
    totalPages,
  };
}
