import { useState, useMemo, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Building2,
  Plus,
  Search,
  MoreHorizontal,
  ExternalLink,
  Edit,
  Trash2,
  ShieldCheck,
  Power,
  PowerOff,
  ChevronLeft,
  ChevronRight,
  School,
  Users,
  Loader2,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableHeader,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { BrandLogo } from "@/components/ui/BrandLogo";
import {
  ManagementKpiStrip,
  ManagementSegmentedBar,
  TableEmptyState,
  TableSkeletonRows,
} from "@/components/management/ManagementPrimitives";
import { cn } from "@/lib/utils";
import {
  useTenants,
  useUpdateTenantStatus,
  useDeleteTenant,
} from "../hooks/useTenants";
import { TenantForm } from "../components/TenantForm";
import { TenantStatusBadge } from "../components/TenantStatusBadge";
import { TenantDetailDrawer } from "../components/TenantDetailDrawer";
import type { TenantListItem, TenantStatus } from "../types";

export function KelolaTenantPage() {
  const navigate = useNavigate();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  // Drawer & Dialog state
  const [drawerTenant, setDrawerTenant] = useState<TenantListItem | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTenant, setEditingTenant] = useState<TenantListItem | null>(null);
  const [deletingTenant, setDeletingTenant] = useState<TenantListItem | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const queryParams = useMemo(() => {
    return {
      page,
      limit: 10,
      search: debouncedSearch || undefined,
      status:
        statusFilter !== "ALL" ? (statusFilter as TenantStatus) : undefined,
    };
  }, [page, debouncedSearch, statusFilter]);

  const { data, isLoading, isError, refetch, isPlaceholderData } =
    useTenants(queryParams);

  // Lightweight aggregate count queries per status
  const { data: allCountData, isLoading: isAllCountLoading } = useTenants({
    page: 1,
    limit: 1,
  });
  const { data: activeCountData, isLoading: isActiveCountLoading } = useTenants({
    page: 1,
    limit: 1,
    status: "ACTIVE",
  });
  const { data: trialCountData, isLoading: isTrialCountLoading } = useTenants({
    page: 1,
    limit: 1,
    status: "TRIAL",
  });
  const { data: suspendedCountData, isLoading: isSuspendedCountLoading } =
    useTenants({
      page: 1,
      limit: 1,
      status: "SUSPENDED",
    });

  const updateStatusMutation = useUpdateTenantStatus();
  const deleteMutation = useDeleteTenant();

  const tenants = data?.tenants || [];
  const meta = data?.meta;

  const totalAll = allCountData?.meta?.total ?? meta?.total ?? tenants.length;
  const totalActive = activeCountData?.meta?.total ?? 0;
  const totalTrial = trialCountData?.meta?.total ?? 0;
  const totalSuspended = suspendedCountData?.meta?.total ?? 0;
  const activePct =
    totalAll > 0 ? ((totalActive / totalAll) * 100).toFixed(1) : "0";
  const isKpiLoading =
    isAllCountLoading ||
    isActiveCountLoading ||
    isTrialCountLoading ||
    isSuspendedCountLoading;

  useEffect(() => {
    if (meta && meta.totalPages > 0 && page > meta.totalPages) {
      setPage(meta.totalPages);
    }
  }, [meta, page]);

  const hasActiveFilter = Boolean(search.trim()) || statusFilter !== "ALL";

  const handleResetFilter = () => {
    setSearch("");
    setDebouncedSearch("");
    setStatusFilter("ALL");
    setPage(1);
  };

  const handleOpenCreate = () => {
    setEditingTenant(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (tenant: TenantListItem) => {
    setEditingTenant(tenant);
    setIsFormOpen(true);
  };

  const handleOpenDrawer = (tenant: TenantListItem) => {
    setDrawerTenant(tenant);
    setIsDrawerOpen(true);
  };

  const handleStatusChange = async (
    tenant: TenantListItem,
    newStatus: TenantStatus
  ) => {
    try {
      await updateStatusMutation.mutateAsync({
        id: tenant.id_tenant,
        status: newStatus,
      });
      if (drawerTenant?.id_tenant === tenant.id_tenant) {
        setDrawerTenant({ ...drawerTenant, status: newStatus });
      }
    } catch {
      // Handled in hook toast
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingTenant) return;
    try {
      await deleteMutation.mutateAsync(deletingTenant.id_tenant);
      if (drawerTenant?.id_tenant === deletingTenant.id_tenant) {
        setIsDrawerOpen(false);
        setDrawerTenant(null);
      }
      setDeletingTenant(null);
    } catch {
      // Handled in toast
    }
  };

  const rangeStart =
    meta && meta.total > 0 ? (meta.page - 1) * meta.limit + 1 : 0;
  const rangeEnd = meta
    ? Math.min((meta.page - 1) * meta.limit + tenants.length, meta.total)
    : tenants.length;

  return (
    <div className="w-full space-y-5 pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Kelola Tenant
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Kelola lembaga, identitas subdomain, branding white-label, dan status multi-tenant.
          </p>
        </div>

        <Button onClick={handleOpenCreate} size="sm" className="h-9 gap-2 shrink-0">
          <Plus className="w-4 h-4" />
          Tambah Tenant
        </Button>
      </div>

      {/* Unified KPI Strip */}
      <ManagementKpiStrip
        isLoading={isKpiLoading}
        items={[
          {
            label: "Total Tenant",
            value: `${totalAll} lembaga`,
            hint: "Seluruh tenant terdaftar",
          },
          {
            label: "Tenant Aktif",
            value: `${totalActive} aktif`,
            hint: `${activePct.replace(".", ",")}% beroperasi penuh`,
            tone: "positive",
          },
          {
            label: "Masa Trial",
            value: `${totalTrial} trial`,
            hint: totalTrial > 0 ? "Perlu pemantauan konversi" : "Tidak ada tenant trial",
            tone: totalTrial > 0 ? "warning" : "default",
          },
          {
            label: "Ditangguhkan",
            value: `${totalSuspended} ditangguhkan`,
            hint: totalSuspended > 0 ? "Akses login dibekukan" : "Semua tenant sehat",
            tone: totalSuspended > 0 ? "danger" : "default",
          },
        ]}
      />

      {/* Segmented Status Bar */}
      <ManagementSegmentedBar
        ariaLabel="Filter status tenant"
        value={statusFilter}
        onChange={(val) => {
          setStatusFilter(val);
          setPage(1);
        }}
        items={[
          { value: "ALL", label: "Semua", count: totalAll },
          { value: "ACTIVE", label: "Aktif", count: totalActive },
          {
            value: "TRIAL",
            label: "Trial",
            count: totalTrial,
            tone: totalTrial > 0 ? "warning" : "default",
          },
          {
            value: "SUSPENDED",
            label: "Ditangguhkan",
            count: totalSuspended,
            tone: totalSuspended > 0 ? "danger" : "default",
          },
        ]}
      />

      {/* Search & Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Cari nama lembaga, slug, atau ID tenant..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="pl-9 h-9 bg-card"
          />
        </div>

        {hasActiveFilter && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleResetFilter}
            className="h-9 gap-1.5 text-xs shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Filter
          </Button>
        )}
      </div>

      {/* Tenant Table */}
      <div className="border border-border rounded-xl bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-muted/40">
              <TableRow className="hover:bg-transparent">
                <TableHead className="min-w-[280px] text-xs font-semibold text-muted-foreground">
                  Lembaga / Tenant
                </TableHead>
                <TableHead className="min-w-[200px] text-xs font-semibold text-muted-foreground">
                  Slug &amp; Subdomain
                </TableHead>
                <TableHead className="min-w-[130px] text-xs font-semibold text-muted-foreground">
                  Status
                </TableHead>
                <TableHead className="min-w-[110px] text-xs font-semibold text-muted-foreground">
                  Sekolah
                </TableHead>
                <TableHead className="min-w-[110px] text-xs font-semibold text-muted-foreground">
                  Pengguna
                </TableHead>
                <TableHead className="min-w-[150px] text-right text-xs font-semibold text-muted-foreground">
                  Aksi
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableSkeletonRows rows={6} columns={6} />
              ) : isError ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={6} className="h-36 text-center">
                    <div className="flex flex-col items-center justify-center gap-2 text-destructive">
                      <p className="text-sm font-medium">Gagal memuat daftar tenant</p>
                      <Button variant="outline" size="sm" onClick={() => void refetch()}>
                        Coba Lagi
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ) : tenants.length === 0 ? (
                <TableEmptyState
                  colSpan={6}
                  icon={Building2}
                  title="Tidak ada tenant ditemukan"
                  description={
                    hasActiveFilter
                      ? "Coba ubah kata kunci pencarian atau reset filter status."
                      : "Klik tombol Tambah Tenant untuk mendaftarkan lembaga pertama."
                  }
                  onReset={hasActiveFilter ? handleResetFilter : undefined}
                />
              ) : (
                tenants.map((t) => {
                  const isPlatform = Boolean(t.is_platform) || t.id_tenant === 1;
                  const isSuspended = t.status === "SUSPENDED";
                  const isTrial = t.status === "TRIAL";

                  return (
                    <TableRow
                      key={t.id_tenant}
                      className="hover:bg-muted/30 transition-colors cursor-pointer"
                      onClick={() => handleOpenDrawer(t)}
                    >
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div
                            className={cn(
                              "w-9 h-9 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden",
                              isPlatform
                                ? "bg-primary text-primary-foreground"
                                : isSuspended
                                ? "bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300"
                                : isTrial
                                ? "bg-amber-100/80 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                                : "bg-sidebar-accent text-sidebar-accent-foreground"
                            )}
                          >
                            <BrandLogo
                              src={t.brand?.logo_url}
                              alt={t.nama_tenant}
                              className="w-full h-full"
                              fallback={t.nama_tenant.slice(0, 2).toUpperCase()}
                            />
                          </div>
                          <div className="flex flex-col min-w-0">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="font-semibold text-sm text-foreground truncate">
                                {t.nama_tenant}
                              </span>
                              {isPlatform && (
                                <Badge
                                  variant="outline"
                                  className="text-[11px] px-1.5 py-0 shrink-0 font-medium"
                                >
                                  Platform
                                </Badge>
                              )}
                            </div>
                            <span className="text-xs text-muted-foreground">
                              #{t.id_tenant}
                              {t.created_at
                                ? ` · Dibuat ${new Date(t.created_at).toLocaleDateString("id-ID", {
                                    day: "numeric",
                                    month: "short",
                                    year: "numeric",
                                  })}`
                                : ""}
                            </span>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell>
                        <code className="text-xs px-2 py-0.5 rounded-md bg-muted font-mono text-foreground/85">
                          {t.slug}
                        </code>
                      </TableCell>

                      <TableCell>
                        <TenantStatusBadge status={t.status} />
                      </TableCell>

                      <TableCell>
                        <div className="inline-flex items-center gap-1.5 text-sm text-foreground tabular-nums">
                          <School className="w-3.5 h-3.5 text-muted-foreground" />
                          <span>{t._count?.sekolah ?? 0}</span>
                        </div>
                      </TableCell>

                      <TableCell>
                        <div className="inline-flex items-center gap-1.5 text-sm text-foreground tabular-nums">
                          <Users className="w-3.5 h-3.5 text-muted-foreground" />
                          <span>{t._count?.users ?? 0}</span>
                        </div>
                      </TableCell>

                      <TableCell
                        className="text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {isSuspended && !isPlatform ? (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              disabled={updateStatusMutation.isPending}
                              onClick={() => void handleStatusChange(t, "ACTIVE")}
                              className="h-8 px-3 text-xs font-semibold bg-[#e2f6d4] text-[#336400] hover:bg-[#d4efc2] dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-900/60"
                            >
                              Aktifkan
                            </Button>
                          ) : (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => handleOpenDrawer(t)}
                              className="h-8 px-3 text-xs font-semibold"
                            >
                              Detail
                            </Button>
                          )}

                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="outline"
                                size="icon"
                                className="h-8 w-8"
                                aria-label={`Aksi untuk ${t.nama_tenant}`}
                              >
                                <MoreHorizontal className="w-4 h-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-52">
                              <DropdownMenuLabel>Aksi Tenant</DropdownMenuLabel>
                              <DropdownMenuItem
                                onClick={() => handleOpenDrawer(t)}
                                className="gap-2 cursor-pointer"
                              >
                                <Building2 className="w-4 h-4 text-primary" />
                                <span>Ringkasan Cepat (Drawer)</span>
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() =>
                                  navigate(`/superadmin/tenants/${t.id_tenant}`)
                                }
                                className="gap-2 cursor-pointer"
                              >
                                <ExternalLink className="w-4 h-4" />
                                <span>Buka Halaman Penuh</span>
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => handleOpenEdit(t)}
                                className="gap-2 cursor-pointer"
                              >
                                <Edit className="w-4 h-4" />
                                <span>Edit Info Lembaga</span>
                              </DropdownMenuItem>

                              {!isPlatform && (
                                <>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuLabel className="text-[11px] text-muted-foreground font-normal">
                                    Ubah Status:
                                  </DropdownMenuLabel>
                                  {t.status !== "ACTIVE" && (
                                    <DropdownMenuItem
                                      onClick={() =>
                                        void handleStatusChange(t, "ACTIVE")
                                      }
                                      disabled={updateStatusMutation.isPending}
                                      className="gap-2 text-[#336400] dark:text-emerald-400 cursor-pointer"
                                    >
                                      <Power className="w-4 h-4" />
                                      <span>Aktifkan Tenant</span>
                                    </DropdownMenuItem>
                                  )}
                                  {t.status !== "TRIAL" && (
                                    <DropdownMenuItem
                                      onClick={() =>
                                        void handleStatusChange(t, "TRIAL")
                                      }
                                      disabled={updateStatusMutation.isPending}
                                      className="gap-2 text-amber-700 dark:text-amber-400 cursor-pointer"
                                    >
                                      <ShieldCheck className="w-4 h-4" />
                                      <span>Set ke Masa Trial</span>
                                    </DropdownMenuItem>
                                  )}
                                  {t.status !== "SUSPENDED" && (
                                    <DropdownMenuItem
                                      onClick={() =>
                                        void handleStatusChange(t, "SUSPENDED")
                                      }
                                      disabled={updateStatusMutation.isPending}
                                      className="gap-2 text-destructive cursor-pointer"
                                    >
                                      <PowerOff className="w-4 h-4" />
                                      <span>Tangguhkan Tenant</span>
                                    </DropdownMenuItem>
                                  )}

                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem
                                    onClick={() => setDeletingTenant(t)}
                                    className="gap-2 text-destructive focus:text-destructive cursor-pointer"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                    <span>Hapus Tenant</span>
                                  </DropdownMenuItem>
                                </>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination Footer */}
        {meta && meta.total > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-border bg-muted/30 text-xs text-muted-foreground">
            <div>
              Menampilkan{" "}
              <span className="font-semibold text-foreground tabular-nums">
                {rangeStart}–{rangeEnd}
              </span>{" "}
              dari{" "}
              <span className="font-semibold text-foreground tabular-nums">
                {meta.total}
              </span>{" "}
              tenant
            </div>
            {meta.totalPages > 1 && (
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(p - 1, 1))}
                  disabled={page <= 1 || isPlaceholderData}
                  className="h-8 gap-1 text-xs"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  Sebelumnya
                </Button>
                <span className="text-xs font-semibold text-foreground min-w-12 text-center tabular-nums">
                  {meta.page} / {meta.totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setPage((p) => Math.min(p + 1, meta.totalPages))
                  }
                  disabled={page >= meta.totalPages || isPlaceholderData}
                  className="h-8 gap-1 text-xs"
                >
                  Berikutnya
                  <ChevronRight className="w-3.5 w-3.5" />
                </Button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Quick Detail & Configuration Drawer */}
      <TenantDetailDrawer
        tenant={drawerTenant}
        open={isDrawerOpen}
        onOpenChange={setIsDrawerOpen}
        onEdit={handleOpenEdit}
        onStatusChange={handleStatusChange}
        isStatusPending={updateStatusMutation.isPending}
      />

      {/* Create / Edit Dialog */}
      <TenantForm
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
        initialData={editingTenant}
      />

      {/* Delete Confirmation Alert */}
      <AlertDialog
        open={!!deletingTenant}
        onOpenChange={(open) => !open && setDeletingTenant(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-destructive">
              Hapus Tenant?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Tindakan ini akan menonaktifkan tenant{" "}
              <strong className="text-foreground">
                &quot;{deletingTenant?.nama_tenant}&quot;
              </strong>{" "}
              secara permanen. Pengguna di bawah tenant ini tidak akan dapat login.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteMutation.isPending}>
              Batal
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                void handleDeleteConfirm();
              }}
              disabled={deleteMutation.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteMutation.isPending && (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              )}
              Hapus Tenant
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
