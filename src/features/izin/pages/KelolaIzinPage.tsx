import { Clock, CheckCircle2, XCircle, Plus, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Term } from "@/components/ui/Term";
import { useIzinManagement } from "../hooks/useIzinManagement";
import { IzinFilterBar } from "../components/IzinFilterBar";
import { IzinTable } from "../components/IzinTable";
import { AjukanIzinDialog } from "../components/AjukanIzinDialog";
import { ApprovalConfirmDialog } from "../components/ApprovalConfirmDialog";
import { StatusIzin, type IzinStatusTab } from "../types";

export function KelolaIzinPage() {
  const {
    izinList,
    pagination,
    isLoading,
    isError,
    counts,
    santriList,
    filterState,
    canApprove,
    isAjukanOpen,
    approvalDialog,
    processingIzinId,
    isSubmittingAjukan,
    isSubmittingApproval,
    refetchIzin,
    setIsAjukanOpen,
    setStatusTab,
    setSantriFilter,
    setTanggalFilter,
    resetFilters,
    setPage,
    closeApprovalDialog,
    handleAjukanSubmit,
    handleQuickApprove,
    handleQuickReject,
    handleConfirmApproval,
  } = useIzinManagement();

  return (
    <div className="w-full space-y-5">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Kelola Izin <Term code="SANTRI" />
          </h1>
          <p className="text-sm text-muted-foreground mt-1 max-w-[68ch]">
            Persetujuan izin cepat dari Portal Wali dan ustadz, otomatis tersinkronisasi ke rekap absensi halaqah.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetchIzin()}
            disabled={isLoading}
            className="gap-1.5 text-xs"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </Button>
          <Button
            size="sm"
            onClick={() => setIsAjukanOpen(true)}
            className="gap-1.5 text-xs"
          >
            <Plus className="w-4 h-4" />
            Ajukan Izin
          </Button>
        </div>
      </div>

      {/* Calm Status Summary Strip (no identical KPI card grid) */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-lg border border-border bg-card px-4 py-3 text-sm shadow-xs">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-muted-foreground shrink-0" />
          <span className="text-muted-foreground">Menunggu:</span>
          <strong className="font-semibold text-foreground tabular-nums">
            {counts.pending}
          </strong>
        </div>
        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-muted-foreground shrink-0" />
          <span className="text-muted-foreground">Disetujui:</span>
          <strong className="font-semibold text-foreground tabular-nums">
            {counts.disetujui}
          </strong>
        </div>
        <div className="flex items-center gap-2">
          <XCircle className="h-4 w-4 text-muted-foreground shrink-0" />
          <span className="text-muted-foreground">Ditolak:</span>
          <strong className="font-semibold text-foreground tabular-nums">
            {counts.ditolak}
          </strong>
        </div>
        <div className="sm:ml-auto text-xs text-muted-foreground tabular-nums">
          Total riwayat: <span className="font-medium text-foreground">{counts.all}</span>
        </div>
      </div>

      {/* Priority Callout when viewing non-pending tabs with pending items */}
      {canApprove && counts.pending > 0 && filterState.statusTab !== StatusIzin.PENDING && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-border bg-muted/40 px-4 py-2.5 text-sm">
          <div className="flex items-center gap-2 text-foreground">
            <Clock className="h-4 w-4 text-muted-foreground shrink-0" />
            <span>
              Terdapat <strong className="tabular-nums">{counts.pending}</strong> pengajuan izin menunggu persetujuan.
            </span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 text-xs self-start sm:self-auto"
            onClick={() => setStatusTab(StatusIzin.PENDING)}
          >
            Tampilkan Menunggu Persetujuan ({counts.pending})
          </Button>
        </div>
      )}

      {/* Priority Tabs & Filters */}
      <div className="space-y-4">
        <Tabs
          value={filterState.statusTab}
          onValueChange={(val) => setStatusTab(val as IzinStatusTab)}
          className="w-full"
        >
          <TabsList className="flex w-full overflow-x-auto sm:w-fit h-auto p-1 bg-muted justify-start">
            <TabsTrigger
              value={StatusIzin.PENDING}
              className="text-xs sm:text-sm gap-1.5 py-1.5 shrink-0"
            >
              Menunggu Persetujuan
              <Badge
                variant={counts.pending > 0 ? "default" : "secondary"}
                className="px-1.5 py-0 text-[10px] h-4 tabular-nums"
              >
                {counts.pending}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="ALL" className="text-xs sm:text-sm gap-1.5 py-1.5 shrink-0">
              Semua
              <Badge variant="secondary" className="px-1.5 py-0 text-[10px] h-4 tabular-nums">
                {counts.all}
              </Badge>
            </TabsTrigger>
            <TabsTrigger
              value={StatusIzin.DISETUJUI}
              className="text-xs sm:text-sm gap-1.5 py-1.5 shrink-0"
            >
              Disetujui
              <Badge variant="outline" className="px-1.5 py-0 text-[10px] h-4 tabular-nums">
                {counts.disetujui}
              </Badge>
            </TabsTrigger>
            <TabsTrigger
              value={StatusIzin.DITOLAK}
              className="text-xs sm:text-sm gap-1.5 py-1.5 shrink-0"
            >
              Ditolak
              <Badge variant="outline" className="px-1.5 py-0 text-[10px] h-4 tabular-nums">
                {counts.ditolak}
              </Badge>
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <IzinFilterBar
          santriList={santriList}
          selectedSantriId={filterState.idSantri}
          selectedTanggal={filterState.tanggal}
          onSantriChange={setSantriFilter}
          onTanggalChange={setTanggalFilter}
          onReset={resetFilters}
        />

        {isError ? (
          <div className="rounded-lg border border-destructive/30 bg-card p-10 text-center space-y-3">
            <p className="text-sm font-medium text-destructive">
              Gagal memuat daftar izin santri.
            </p>
            <Button variant="outline" size="sm" onClick={() => refetchIzin()}>
              Coba Lagi
            </Button>
          </div>
        ) : (
          <IzinTable
            data={izinList}
            isLoading={isLoading}
            canApprove={canApprove}
            processingIzinId={processingIzinId}
            emptyActionLabel={
              filterState.statusTab === StatusIzin.PENDING && counts.all > 0
                ? "Lihat Semua Riwayat"
                : undefined
            }
            onEmptyAction={() => setStatusTab("ALL")}
            onQuickApprove={handleQuickApprove}
            onQuickReject={handleQuickReject}
          />
        )}

        {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between pt-2">
            <p className="text-xs text-muted-foreground tabular-nums">
              Halaman {pagination.page} dari {pagination.totalPages} ({pagination.total} data)
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(pagination.page - 1)}
                disabled={pagination.page <= 1 || isLoading}
              >
                Sebelumnya
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(pagination.page + 1)}
                disabled={pagination.page >= pagination.totalPages || isLoading}
              >
                Berikutnya
              </Button>
            </div>
          </div>
        )}
      </div>

      <AjukanIzinDialog
        open={isAjukanOpen}
        onOpenChange={setIsAjukanOpen}
        santriList={santriList}
        onSubmit={handleAjukanSubmit}
        isLoading={isSubmittingAjukan}
      />

      <ApprovalConfirmDialog
        open={approvalDialog.open}
        onOpenChange={(open) => !open && closeApprovalDialog()}
        type={approvalDialog.type}
        item={approvalDialog.item}
        onConfirm={handleConfirmApproval}
        isLoading={isSubmittingApproval}
      />
    </div>
  );
}

export default KelolaIzinPage;
