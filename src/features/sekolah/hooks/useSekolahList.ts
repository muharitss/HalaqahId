import { useState } from "react";
import { useSekolahQueryList } from "../api/queries/useSekolahQueryList";
import type { SekolahWithCount, JenisLembaga } from "@/types/domain/sekolah";

const PAGE_SIZE = 10;

export const useSekolahList = () => {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [filterJenis, setFilterJenis] = useState<JenisLembaga | "ALL">("ALL");
  const [tenantFilter, setTenantFilter] = useState<number | undefined>(undefined);

  const { data, isLoading, isError, refetch, isPlaceholderData } =
    useSekolahQueryList(page, PAGE_SIZE, search, filterJenis, tenantFilter);

  const sekolahList: SekolahWithCount[] = data?.data ?? [];
  const total: number = data?.pagination?.total ?? sekolahList.length;
  const totalPages: number = Math.max(
    1,
    data?.pagination?.totalPages ?? Math.ceil(total / PAGE_SIZE)
  );

  const handleSearch = (value: string) => {
    const trimmed = value.trim();
    if (trimmed === search.trim()) return;
    setSearch(trimmed);
    setPage(1);
  };

  const handleFilterJenis = (value: JenisLembaga | "ALL") => {
    if (value === filterJenis) return;
    setFilterJenis(value);
    setPage(1);
  };

  const handleTenantFilter = (value: number | undefined) => {
    if (value === tenantFilter) return;
    setTenantFilter(value);
    setPage(1);
  };

  return {
    sekolahList,
    isLoading,
    isError,
    isPlaceholderData,
    refetch,
    search,
    setSearch: handleSearch,
    page,
    setPage,
    totalPages,
    total,
    filterJenis,
    setFilterJenis: handleFilterJenis,
    tenantFilter,
    setTenantFilter: handleTenantFilter,
  };
};
