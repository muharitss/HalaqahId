import { useMemo } from "react";
import { useLaporanDataQuery } from "../api/queries";
import {
  useLaporanFilter,
  useLaporanGrouping,
  useLaporanStats,
} from "../modules/laporan/hooks";
import { laporanService } from "../api/laporanService";

const toDateStr = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

export function useLaporanData() {
  const {
    filters,
    selectedMonth,
    selectedYear,
    activeHalaqah: rawActiveHalaqah,
    selectedSantri,
    dateFrom,
    dateTo,
    selectedKategori,
    filterMode,
    selectedWeek,
    setActiveHalaqah,
    setSelectedSantri,
    setSelectedKategori,
    setPeriodFilters,
    resetFilters,
  } = useLaporanFilter();

  // Scope BE fetch to active period so Laporan doesn't pull up to 10,000 rows across all history
  const queryDateRange = useMemo(() => {
    if (filters.dateFrom || filters.dateTo) {
      return {
        startDate: filters.dateFrom ? toDateStr(filters.dateFrom) : undefined,
        endDate: filters.dateTo ? toDateStr(filters.dateTo) : undefined,
      };
    }
    if (filters.selectedMonth !== null && filters.selectedYear !== null) {
      const start = new Date(filters.selectedYear, filters.selectedMonth, 1);
      const end = new Date(filters.selectedYear, filters.selectedMonth + 1, 0);
      return {
        startDate: toDateStr(start),
        endDate: toDateStr(end),
      };
    }
    return undefined;
  }, [filters.dateFrom, filters.dateTo, filters.selectedMonth, filters.selectedYear]);

  const { data, isLoading: loading, refetch: refreshData } = useLaporanDataQuery(queryDateRange);

  const {
    allSetoran = [],
    listHalaqah = [],
    masterSantri = [],
    kategoriList = [],
  } = data || {};

  const kategoriNames = useMemo(() => {
    return kategoriList.map((k) => k.nama_kategori);
  }, [kategoriList]);

  // First compute grouping once with rawActiveHalaqah fallback to determine valid halaqah names
  const {
    groupedDataRaw,
    halaqahNames,
    halaqahMuhafizMap,
  } = useLaporanGrouping({
    allSetoran,
    listHalaqah,
    filters,
    effectiveActiveHalaqah: rawActiveHalaqah,
  });

  const effectiveActiveHalaqah = useMemo(() => {
    if (rawActiveHalaqah === "all" || rawActiveHalaqah === "") return "all";
    if (halaqahNames.length > 0 && !halaqahNames.includes(rawActiveHalaqah)) {
      return "all";
    }
    return rawActiveHalaqah;
  }, [rawActiveHalaqah, halaqahNames]);

  const santriNames = useMemo(() => {
    const names = new Set<string>();
    Object.entries(groupedDataRaw).forEach(([halaqahName, group]) => {
      if (
        effectiveActiveHalaqah !== "all" &&
        effectiveActiveHalaqah !== "" &&
        halaqahName !== effectiveActiveHalaqah
      )
        return;
      Object.values(group.santriGroup).forEach((santri) => {
        names.add(santri.nama);
      });
    });
    return Array.from(names).sort();
  }, [groupedDataRaw, effectiveActiveHalaqah]);

  const activeHalaqahId = useMemo(() => {
    if (effectiveActiveHalaqah === "all") return null;
    return laporanService.getHalaqahIdByName(listHalaqah, effectiveActiveHalaqah);
  }, [listHalaqah, effectiveActiveHalaqah]);

  const { groupedData, periodLabel, isFilterActive } = useLaporanStats({
    groupedDataRaw,
    filters,
    effectiveActiveHalaqah,
  });

  return {
    // Raw data
    allSetoran,
    listHalaqah,
    masterSantri,
    kategoriNames,
    loading,

    // Filter state
    filters,
    selectedMonth,
    selectedYear,
    activeHalaqah: effectiveActiveHalaqah,
    selectedSantri,
    dateFrom,
    dateTo,
    selectedKategori,
    filterMode,
    selectedWeek,

    // Derived
    groupedData,
    halaqahNames,
    halaqahMuhafizMap,
    santriNames,
    activeHalaqahId,
    periodLabel,
    isFilterActive,

    // Setters
    setActiveHalaqah,
    setSelectedSantri,
    setSelectedKategori,
    setPeriodFilters,
    resetFilters,

    // Actions
    refreshData,
  };
}
