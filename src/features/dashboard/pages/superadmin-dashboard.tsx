import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { isPlatformSuperadminUser } from "@/routes/guards";
import { useSekolahList } from "@/features/sekolah/hooks/useSekolahList";
import { sekolahService } from "@/features/sekolah/api/services/sekolahService";
import { useAuditLogs } from "@/features/auth/api/queries/useAuditLogs";
import { SuperadminKpiCards } from "../components/SuperadminKpiCards";
import { SekolahTable } from "../components/SekolahTable";
import { JenisLembagaChart } from "../components/JenisLembagaChart";
import { TenantGrowthChart } from "../components/TenantGrowthChart";
import { RecentActivityCard } from "../components/RecentActivityCard";
import { SekolahDetailSheet } from "../components/SekolahDetailSheet";
import { SystemHealthPanel } from "../components/SystemHealthPanel";
import type { SekolahWithCount, JenisLembaga } from "@/types/domain/sekolah";

export function SuperadminDashboard() {
  const { user } = useAuth();
  const isPlatformSuperadmin = isPlatformSuperadminUser(user);

  const {
    sekolahList,
    isLoading,
    isError: isSekolahError,
    refetch: refetchSekolah,
    search,
    setSearch,
    page,
    setPage,
    totalPages,
    total,
    filterJenis,
    setFilterJenis,
  } = useSekolahList();

  const [selectedSekolah, setSelectedSekolah] = useState<SekolahWithCount | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  // Scoped aggregate summary (global for platform superadmin, tenant-scoped otherwise)
  const {
    data: summaryData,
    isLoading: isSummaryLoading,
    isError: isSummaryError,
    refetch: refetchSummary,
  } = useQuery({
    queryKey: ["superadmin-dashboard-summary", isPlatformSuperadmin ? "platform" : user?.id_tenant ?? 0],
    queryFn: async () => {
      const res = await sekolahService.getSuperadminSummary();
      return res.data;
    },
  });

  // Live server health metrics (Platform Superadmin only)
  const {
    data: healthData,
    isLoading: isHealthLoading,
    isError: isHealthError,
    refetch: refetchHealth,
  } = useQuery({
    queryKey: ["superadmin-system-health"],
    queryFn: async () => {
      const res = await sekolahService.getSystemHealth();
      return res.data;
    },
    enabled: isPlatformSuperadmin,
    refetchInterval: 30000,
  });

  // Recent audit logs for activity feed
  const {
    data: auditLogData,
    isLoading: isLogsLoading,
    isError: isLogsError,
    refetch: refetchLogs,
  } = useAuditLogs({ limit: 6 });

  const stats = summaryData?.stats ?? healthData?.stats;
  const platformKpis = {
    totalTenant: stats?.totalTenants ?? 0,
    totalSekolah: stats?.totalSchools ?? 0,
    totalSantri: stats?.totalSantri ?? 0,
    totalHalaqah: stats?.totalHalaqah ?? 0,
    totalUser: stats?.totalUsers ?? 0,
  };

  const handleDetail = (sekolah: SekolahWithCount) => {
    setSelectedSekolah(sekolah);
    setSheetOpen(true);
  };

  return (
    <div className="w-full space-y-6">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground mb-0">
            Superadmin Dashboard
          </h3>
          <p className="text-sm text-muted-foreground mt-1 mb-0">
            {isPlatformSuperadmin
              ? "Monitor semua tenant sekolah dan aktivitas platform secara terpusat."
              : "Monitor unit sekolah dan aktivitas tenant Anda secara terpusat."}
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <SuperadminKpiCards
        kpi={platformKpis}
        isLoading={isSummaryLoading}
        isPlatformSuperadmin={isPlatformSuperadmin}
        isError={isSummaryError}
        onRetry={() => refetchSummary()}
      />

      {/* Section: Growth Chart (Platform only) & Recent Activity */}
      {isPlatformSuperadmin ? (
        <div className="grid gap-5 grid-cols-1 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <TenantGrowthChart
              data={summaryData?.tenantGrowth}
              isLoading={isSummaryLoading}
              isError={isSummaryError}
              onRetry={() => refetchSummary()}
            />
          </div>
          <div className="lg:col-span-2">
            <RecentActivityCard
              logs={auditLogData?.data || []}
              isLoading={isLogsLoading}
              isError={isLogsError}
              onRetry={() => refetchLogs()}
            />
          </div>
        </div>
      ) : (
        <RecentActivityCard
          logs={auditLogData?.data || []}
          isLoading={isLogsLoading}
          isError={isLogsError}
          onRetry={() => refetchLogs()}
        />
      )}

      {/* Section: Sekolah Table + Jenis & Health (Platform only) */}
      <div className="grid gap-5 grid-cols-1 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <SekolahTable
            sekolahList={sekolahList}
            isLoading={isLoading}
            isError={isSekolahError}
            onRetry={() => refetchSekolah()}
            search={search}
            onSearch={setSearch}
            page={page}
            totalPages={totalPages}
            total={total}
            onPageChange={setPage}
            filterJenis={filterJenis}
            onFilterJenis={(v) => setFilterJenis(v as JenisLembaga | "ALL")}
            onDetail={handleDetail}
          />
        </div>

        <div className="lg:col-span-2 flex flex-col gap-5">
          <JenisLembagaChart
            data={summaryData?.jenisDistribution || []}
            isLoading={isSummaryLoading}
            isError={isSummaryError}
            onRetry={() => refetchSummary()}
          />
          {isPlatformSuperadmin && (
            <SystemHealthPanel
              health={healthData?.health}
              isLoading={isHealthLoading}
              isError={isHealthError}
              onRetry={() => refetchHealth()}
            />
          )}
        </div>
      </div>

      {/* Detail Sheet */}
      <SekolahDetailSheet
        sekolah={selectedSekolah}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
      />
    </div>
  );
}
