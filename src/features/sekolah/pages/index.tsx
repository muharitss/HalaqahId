import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Archive,
  Building2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Loader2,
  MoreHorizontal,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { isPlatformSuperadminUser } from "@/routes/guards";
import { useTenants } from "@/features/tenant/hooks/useTenants";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ManagementKpiStrip,
  ManagementSegmentedBar,
  StatusPill,
  TableEmptyState,
  TableSkeletonRows,
} from "@/components/management/ManagementPrimitives";
import { sekolahService } from "../api/services/sekolahService";
import { useSekolahList } from "../hooks/useSekolahList";
import { SekolahDetailDrawer } from "../components/SekolahDetailDrawer";
import {
  type Sekolah,
  type SekolahWithCount,
  type JenisLembaga,
  JENIS_LEMBAGA_OPTIONS,
  JENIS_LEMBAGA_LABEL,
} from "@/types/domain/sekolah";
import { JENIS_LEMBAGA_NONE_VALUE, validateCreateSekolahForm } from "../utils/sekolah.utils";

const INITIAL_ADD_FORM = {
  nama_sekolah: "",
  jenis_lembaga: "",
  alamat: "",
  admin_name: "",
  admin_email: "",
  admin_password: "",
};

type SchoolStatusView = "ACTIVE" | "TRASH";

const JENIS_SEGMENT_OPTIONS: Array<{ value: JenisLembaga | "ALL"; label: string }> = [
  { value: "ALL", label: "Semua" },
  { value: "PESANTREN", label: "Pesantren" },
  { value: "RUMAH_TAHFIDZ", label: "Rumah Tahfidz" },
  { value: "SEKOLAH_FORMAL", label: "Sekolah Formal" },
  { value: "TPQ", label: "TPQ" },
  { value: "MASJID", label: "Masjid" },
  { value: "YAYASAN", label: "Yayasan" },
];

export default function KelolaSekolahPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const isPlatformSuperadmin = isPlatformSuperadminUser(user);

  const {
    sekolahList,
    isLoading,
    isError,
    isPlaceholderData,
    refetch,
    search,
    setSearch,
    page,
    setPage,
    totalPages,
    total,
    filterJenis,
    setFilterJenis,
    tenantFilter,
    setTenantFilter,
  } = useSekolahList();

  const [statusView, setStatusView] = useState<SchoolStatusView>("ACTIVE");
  const [searchInput, setSearchInput] = useState(search);
  const [trashPage, setTrashPage] = useState(1);
  const [restoringId, setRestoringId] = useState<number | null>(null);

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (searchInput.trim() !== search.trim()) {
        setSearch(searchInput);
        setTrashPage(1);
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput, search, setSearch]);

  // Tenant lookup map for Platform Superadmin
  const { data: tenantsData } = useTenants(
    isPlatformSuperadmin ? { page: 1, limit: 100 } : undefined
  );
  const tenantsList = useMemo(
    () => (isPlatformSuperadmin ? tenantsData?.tenants ?? [] : []),
    [isPlatformSuperadmin, tenantsData]
  );
  const tenantMap = useMemo(() => {
    const map = new Map<number, { nama_tenant: string; slug: string }>();
    for (const t of tenantsList) {
      map.set(t.id_tenant, { nama_tenant: t.nama_tenant, slug: t.slug });
    }
    return map;
  }, [tenantsList]);

  // Aggregate KPI Summary (reuses dashboard summary endpoint)
  const { data: summaryData, isLoading: isSummaryLoading } = useQuery({
    queryKey: [
      "superadmin-dashboard-summary",
      isPlatformSuperadmin ? "platform" : user?.id_tenant ?? 0,
    ],
    queryFn: async () => {
      const res = await sekolahService.getSuperadminSummary();
      return res.data;
    },
  });

  // Deleted schools (Trash) query
  const {
    data: deletedData,
    isLoading: isDeletedLoading,
    refetch: refetchDeleted,
  } = useQuery({
    queryKey: ["sekolah-deleted-list", trashPage, search.trim()],
    queryFn: () =>
      sekolahService.getDeletedSchools({
        page: trashPage,
        limit: 10,
        search: search.trim() || undefined,
      }),
  });

  const deletedSchools: Sekolah[] = deletedData?.data ?? [];
  const totalDeleted = deletedData?.pagination?.total ?? deletedSchools.length;
  const trashTotalPages = Math.max(
    1,
    deletedData?.pagination?.totalPages ?? Math.ceil(totalDeleted / 10)
  );

  // Drawer state
  const [drawerSekolah, setDrawerSekolah] = useState<SekolahWithCount | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Modal Add State
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState(INITIAL_ADD_FORM);

  // Modal Edit State
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selectedSekolah, setSelectedSekolah] = useState<SekolahWithCount | null>(null);
  const [editFormData, setEditFormData] = useState({
    nama_sekolah: "",
    jenis_lembaga: "",
    alamat: "",
  });

  // Modal Delete State
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [sekolahToDelete, setSekolahToDelete] = useState<SekolahWithCount | null>(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");

  const invalidateSchoolQueries = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["sekolah-list"] }),
      queryClient.invalidateQueries({ queryKey: ["sekolah-deleted-list"] }),
      queryClient.invalidateQueries({ queryKey: ["superadmin-dashboard-summary"] }),
      queryClient.invalidateQueries({ queryKey: ["profil-sekolah"] }),
      queryClient.invalidateQueries({ queryKey: ["tenants"] }),
    ]);
  };

  const hasActiveFilter =
    Boolean(searchInput.trim()) ||
    filterJenis !== "ALL" ||
    tenantFilter !== undefined ||
    statusView === "TRASH";

  const handleResetFilter = () => {
    setSearchInput("");
    setSearch("");
    setFilterJenis("ALL");
    setTenantFilter(undefined);
    setStatusView("ACTIVE");
    setTrashPage(1);
  };

  const handleOpenDrawer = (sekolah: SekolahWithCount) => {
    setDrawerSekolah(sekolah);
    setIsDrawerOpen(true);
  };

  const handleAddOpenChange = (open: boolean) => {
    setIsAddOpen(open);
    if (!open) {
      setShowPassword(false);
    }
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateCreateSekolahForm(formData);
    if (!validation.valid) {
      toast.error(validation.error);
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await sekolahService.createSekolah(validation.payload);
      if (res.success) {
        toast.success("Sekolah, Tenant & Admin berhasil dibuat!");
        setIsAddOpen(false);
        setShowPassword(false);
        setFormData(INITIAL_ADD_FORM);
        await invalidateSchoolQueries();
      } else {
        toast.error(res.message || "Gagal membuat sekolah");
      }
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Terjadi kesalahan");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditClick = (sekolah: SekolahWithCount) => {
    setSelectedSekolah(sekolah);
    setEditFormData({
      nama_sekolah: sekolah.nama_sekolah,
      jenis_lembaga: sekolah.jenis_lembaga || "",
      alamat: sekolah.alamat || "",
    });
    setIsEditOpen(true);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSekolah) return;

    const trimmedName = editFormData.nama_sekolah.trim();
    if (trimmedName.length < 3) {
      toast.error("Nama sekolah minimal 3 karakter");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await sekolahService.updateSekolah(selectedSekolah.id_sekolah, {
        nama_sekolah: trimmedName,
        jenis_lembaga: editFormData.jenis_lembaga
          ? (editFormData.jenis_lembaga as JenisLembaga)
          : "",
        alamat: editFormData.alamat.trim(),
      });
      if (res.success) {
        toast.success("Data sekolah berhasil diperbarui!");
        setIsEditOpen(false);
        if (drawerSekolah?.id_sekolah === selectedSekolah.id_sekolah) {
          setDrawerSekolah({
            ...drawerSekolah,
            nama_sekolah: trimmedName,
            jenis_lembaga: editFormData.jenis_lembaga
              ? (editFormData.jenis_lembaga as JenisLembaga)
              : null,
            alamat: editFormData.alamat.trim() || null,
          });
        }
        await invalidateSchoolQueries();
      } else {
        toast.error(res.message || "Gagal memperbarui data sekolah");
      }
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Terjadi kesalahan");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteClick = (sekolah: SekolahWithCount) => {
    setSekolahToDelete(sekolah);
    setDeleteConfirmText("");
    setIsDeleteOpen(true);
  };

  const isDeleteConfirmed =
    Boolean(sekolahToDelete) &&
    deleteConfirmText.trim() === sekolahToDelete?.nama_sekolah.trim();

  const handleDeleteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sekolahToDelete) return;
    if (!isDeleteConfirmed) {
      toast.error("Nama sekolah yang Anda masukkan tidak cocok!");
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await sekolahService.deleteSekolah(sekolahToDelete.id_sekolah);
      if (res.success) {
        toast.success("Sekolah berhasil dinonaktifkan!");
        if (drawerSekolah?.id_sekolah === sekolahToDelete.id_sekolah) {
          setIsDrawerOpen(false);
          setDrawerSekolah(null);
        }
        setIsDeleteOpen(false);
        setSekolahToDelete(null);
        await invalidateSchoolQueries();
      } else {
        toast.error(res.message || "Gagal menonaktifkan sekolah");
      }
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Terjadi kesalahan");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRestore = async (sekolah: Sekolah) => {
    setRestoringId(sekolah.id_sekolah);
    try {
      const res = await sekolahService.restoreSekolah(sekolah.id_sekolah);
      if (res.success) {
        toast.success(`Sekolah "${sekolah.nama_sekolah}" berhasil dipulihkan!`);
        await invalidateSchoolQueries();
      } else {
        toast.error(res.message || "Gagal memulihkan sekolah");
      }
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Terjadi kesalahan");
    } finally {
      setRestoringId(null);
    }
  };

  const stats = summaryData?.stats;
  const activeSchoolsTotal = stats?.totalSchools ?? total;
  const totalSchoolsWithTrash = activeSchoolsTotal + totalDeleted;
  const totalSantri =
    stats?.totalSantri ??
    sekolahList.reduce((acc, s) => acc + (s._count?.santri ?? 0), 0);
  const totalHalaqah =
    stats?.totalHalaqah ??
    sekolahList.reduce((acc, s) => acc + (s._count?.halaqah ?? 0), 0);

  const rangeStart =
    statusView === "ACTIVE"
      ? total === 0
        ? 0
        : (page - 1) * 10 + 1
      : totalDeleted === 0
      ? 0
      : (trashPage - 1) * 10 + 1;
  const rangeEnd =
    statusView === "ACTIVE"
      ? Math.min((page - 1) * 10 + sekolahList.length, total)
      : Math.min((trashPage - 1) * 10 + deletedSchools.length, totalDeleted);

  const colCount = isPlatformSuperadmin ? 6 : 5;

  return (
    <div className="w-full space-y-5 pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Kelola Sekolah
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Kelola unit sekolah, relasi tenant induk, jenjang pendidikan, dan kapasitas halaqah.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            type="button"
            variant={statusView === "TRASH" ? "secondary" : "outline"}
            size="sm"
            onClick={() => {
              setStatusView(statusView === "TRASH" ? "ACTIVE" : "TRASH");
              setTrashPage(1);
            }}
            className="h-9 gap-1.5"
          >
            <Archive className="h-4 w-4" />
            <span>Tempat Sampah ({totalDeleted})</span>
          </Button>
          <Button onClick={() => setIsAddOpen(true)} size="sm" className="h-9 gap-2">
            <Plus className="h-4 w-4" />
            Tambah Sekolah
          </Button>
        </div>
      </div>

      {/* Unified KPI Strip */}
      <ManagementKpiStrip
        isLoading={isSummaryLoading}
        items={[
          {
            label: "Total Sekolah",
            value: `${totalSchoolsWithTrash} unit`,
            hint: isPlatformSuperadmin
              ? `${tenantsList.length || stats?.totalTenants || "-"} tenant terdaftar`
              : "Unit dalam organisasi",
          },
          {
            label: "Sekolah Aktif",
            value: `${activeSchoolsTotal} aktif`,
            hint:
              totalDeleted > 0
                ? `${totalDeleted} nonaktif di tempat sampah`
                : "Seluruh unit beroperasi",
            tone: "positive",
          },
          {
            label: "Total Santri",
            value: `${totalSantri.toLocaleString("id-ID")} santri`,
            hint:
              activeSchoolsTotal > 0
                ? `Rata-rata ${Math.round(totalSantri / activeSchoolsTotal)} / sekolah`
                : "Belum ada santri",
          },
          {
            label: "Total Halaqah",
            value: `${totalHalaqah.toLocaleString("id-ID")} halaqah`,
            hint: `${(stats?.totalUsers ?? 0).toLocaleString("id-ID")} pengguna terdaftar`,
          },
        ]}
      />

      {/* Segmented Jenis Filter Bar (Active view) */}
      {statusView === "ACTIVE" && (
        <ManagementSegmentedBar
          ariaLabel="Filter jenis lembaga"
          value={filterJenis}
          onChange={(val) => setFilterJenis(val as JenisLembaga | "ALL")}
          items={JENIS_SEGMENT_OPTIONS}
        />
      )}

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Cari nama sekolah..."
            className="h-9 pl-9 bg-card"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                setSearch(searchInput);
                setTrashPage(1);
              }
            }}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isPlatformSuperadmin && statusView === "ACTIVE" && (
            <Select
              value={tenantFilter ? tenantFilter.toString() : "ALL"}
              onValueChange={(val) =>
                setTenantFilter(val === "ALL" ? undefined : Number(val))
              }
            >
              <SelectTrigger className="h-9 w-full sm:w-[210px] text-xs bg-card">
                <SelectValue placeholder="Tenant: Semua Tenant" />
              </SelectTrigger>
              <SelectContent className="max-h-64">
                <SelectItem value="ALL">Semua Tenant</SelectItem>
                {tenantsList.map((t) => (
                  <SelectItem key={t.id_tenant} value={t.id_tenant.toString()}>
                    {t.nama_tenant}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          <Select
            value={statusView}
            onValueChange={(val) => {
              setStatusView(val as SchoolStatusView);
              setTrashPage(1);
            }}
          >
            <SelectTrigger className="h-9 w-full sm:w-[180px] text-xs bg-card">
              <SelectValue placeholder="Status: Aktif" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ACTIVE">Status: Aktif</SelectItem>
              <SelectItem value="TRASH">
                Nonaktif / Sampah ({totalDeleted})
              </SelectItem>
            </SelectContent>
          </Select>

          {hasActiveFilter && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleResetFilter}
              className="h-9 gap-1.5 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </Button>
          )}
        </div>
      </div>

      {/* Table Card */}
      <div className="border border-border rounded-xl bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-muted/40">
              <TableRow className="hover:bg-transparent">
                <TableHead className="min-w-[260px] text-xs font-semibold text-muted-foreground">
                  Sekolah / Lembaga
                </TableHead>
                {isPlatformSuperadmin && (
                  <TableHead className="min-w-[180px] text-xs font-semibold text-muted-foreground">
                    Tenant Induk
                  </TableHead>
                )}
                <TableHead className="min-w-[150px] text-xs font-semibold text-muted-foreground">
                  Jenis &amp; Jenjang
                </TableHead>
                <TableHead className="min-w-[140px] text-xs font-semibold text-muted-foreground">
                  Santri / Halaqah
                </TableHead>
                <TableHead className="min-w-[110px] text-xs font-semibold text-muted-foreground">
                  Status
                </TableHead>
                <TableHead className="min-w-[150px] text-right text-xs font-semibold text-muted-foreground">
                  Aksi
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {statusView === "TRASH" ? (
                isDeletedLoading ? (
                  <TableSkeletonRows rows={4} columns={colCount} />
                ) : deletedSchools.length === 0 ? (
                  <TableEmptyState
                    colSpan={colCount}
                    icon={Archive}
                    title="Tempat sampah kosong"
                    description="Tidak ada sekolah nonaktif yang tersimpan saat ini."
                    onReset={() => setStatusView("ACTIVE")}
                    resetLabel="Lihat Sekolah Aktif"
                  />
                ) : (
                  deletedSchools.map((sekolah) => {
                    const tInfo = sekolah.id_tenant
                      ? tenantMap.get(sekolah.id_tenant)
                      : undefined;
                    const lokasi = [sekolah.kota, sekolah.provinsi]
                      .filter(Boolean)
                      .join(", ");
                    return (
                      <TableRow
                        key={sekolah.id_sekolah}
                        className="hover:bg-muted/30 transition-colors"
                      >
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="h-9 w-9 rounded-lg bg-muted border border-border flex items-center justify-center text-muted-foreground shrink-0">
                              <Building2 className="h-4 w-4" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-muted-foreground truncate">
                                {sekolah.nama_sekolah}
                              </p>
                              <p className="text-xs text-muted-foreground truncate">
                                {lokasi || sekolah.alamat || "-"}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        {isPlatformSuperadmin && (
                          <TableCell>
                            {tInfo ? (
                              <div className="min-w-0">
                                <p className="text-xs font-medium text-muted-foreground truncate">
                                  {tInfo.nama_tenant}
                                </p>
                                <p className="text-[11px] font-mono text-muted-foreground">
                                  {tInfo.slug}
                                </p>
                              </div>
                            ) : (
                              <span className="text-xs text-muted-foreground">-</span>
                            )}
                          </TableCell>
                        )}
                        <TableCell>
                          {sekolah.jenis_lembaga ? (
                            <Badge variant="secondary" className="font-normal text-[11px]">
                              {JENIS_LEMBAGA_LABEL[sekolah.jenis_lembaga] ??
                                sekolah.jenis_lembaga}
                            </Badge>
                          ) : (
                            <span className="text-xs text-muted-foreground">-</span>
                          )}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          Nonaktif
                        </TableCell>
                        <TableCell>
                          <StatusPill variant="inactive" label="Nonaktif" />
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={restoringId === sekolah.id_sekolah}
                            onClick={() => void handleRestore(sekolah)}
                            className="h-8 px-3 text-xs font-semibold bg-[#e2f6d4] text-[#336400] hover:bg-[#d4efc2] dark:bg-emerald-950/60 dark:text-emerald-300"
                          >
                            {restoringId === sekolah.id_sekolah && (
                              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                            )}
                            Pulihkan
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )
              ) : isLoading ? (
                <TableSkeletonRows rows={6} columns={colCount} />
              ) : isError ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={colCount} className="text-center py-10 space-y-3">
                    <p className="text-sm text-destructive font-medium">
                      Gagal memuat daftar sekolah.
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void refetch()}
                      className="gap-1.5"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Muat Ulang
                    </Button>
                  </TableCell>
                </TableRow>
              ) : sekolahList.length === 0 ? (
                <TableEmptyState
                  colSpan={colCount}
                  icon={Building2}
                  title="Tidak ada sekolah ditemukan"
                  description={
                    hasActiveFilter
                      ? "Coba ubah kata kunci pencarian atau reset filter jenis lembaga dan tenant."
                      : "Belum ada data sekolah yang terdaftar."
                  }
                  onReset={hasActiveFilter ? handleResetFilter : undefined}
                />
              ) : (
                sekolahList.map((sekolah) => {
                  const tInfo = sekolah.id_tenant
                    ? tenantMap.get(sekolah.id_tenant)
                    : undefined;
                  const lokasi = [sekolah.kota, sekolah.provinsi]
                    .filter(Boolean)
                    .join(", ");

                  return (
                    <TableRow
                      key={sekolah.id_sekolah}
                      className="hover:bg-muted/30 transition-colors cursor-pointer"
                      onClick={() => handleOpenDrawer(sekolah)}
                    >
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="h-9 w-9 rounded-lg bg-sidebar-accent text-sidebar-accent-foreground flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden">
                            {sekolah.logo_url ? (
                              <img
                                src={sekolah.logo_url}
                                alt={sekolah.nama_sekolah}
                                className="h-full w-full object-contain bg-white p-0.5"
                              />
                            ) : (
                              <span>{sekolah.nama_sekolah.slice(0, 2).toUpperCase()}</span>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-foreground truncate">
                              {sekolah.nama_sekolah}
                            </p>
                            <p className="text-xs text-muted-foreground truncate">
                              {lokasi || sekolah.email || sekolah.alamat || "-"}
                            </p>
                          </div>
                        </div>
                      </TableCell>

                      {isPlatformSuperadmin && (
                        <TableCell>
                          {tInfo ? (
                            <div className="min-w-0">
                              <p className="text-xs font-medium text-foreground truncate">
                                {tInfo.nama_tenant}
                              </p>
                              <p className="text-[11px] font-mono text-muted-foreground truncate">
                                {tInfo.slug}
                              </p>
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground">-</span>
                          )}
                        </TableCell>
                      )}

                      <TableCell>
                        <div className="flex flex-col items-start gap-1">
                          {sekolah.jenis_lembaga ? (
                            <Badge variant="secondary" className="font-medium text-[11px]">
                              {JENIS_LEMBAGA_LABEL[sekolah.jenis_lembaga] ??
                                sekolah.jenis_lembaga}
                            </Badge>
                          ) : (
                            <span className="text-xs text-muted-foreground">-</span>
                          )}
                          {sekolah.jenjang && (
                            <span className="text-[11px] text-muted-foreground">
                              {sekolah.jenjang}
                            </span>
                          )}
                        </div>
                      </TableCell>

                      <TableCell>
                        <span className="text-xs font-medium text-foreground tabular-nums">
                          {sekolah._count?.santri ?? 0} santri ·{" "}
                          {sekolah._count?.halaqah ?? 0} hal.
                        </span>
                      </TableCell>

                      <TableCell>
                        <StatusPill variant="active" label="Aktif" />
                      </TableCell>

                      <TableCell
                        className="text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => handleOpenDrawer(sekolah)}
                            className="h-8 px-3 text-xs font-semibold"
                          >
                            Detail
                          </Button>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="outline"
                                size="icon"
                                className="h-8 w-8"
                                aria-label={`Aksi untuk ${sekolah.nama_sekolah}`}
                              >
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48">
                              <DropdownMenuLabel>Aksi Sekolah</DropdownMenuLabel>
                              <DropdownMenuItem
                                onClick={() => handleOpenDrawer(sekolah)}
                                className="gap-2 cursor-pointer"
                              >
                                <Building2 className="h-4 w-4 text-primary" />
                                Lihat Detail Sekolah
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => handleEditClick(sekolah)}
                                className="gap-2 cursor-pointer"
                              >
                                <Pencil className="h-4 w-4" />
                                Ubah Profil Sekolah
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() => handleDeleteClick(sekolah)}
                                className="gap-2 text-destructive focus:text-destructive cursor-pointer"
                              >
                                <Trash2 className="h-4 w-4" />
                                Nonaktifkan (Trash)
                              </DropdownMenuItem>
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
        {(statusView === "ACTIVE" ? total : totalDeleted) > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-border bg-muted/30 text-xs text-muted-foreground">
            <div>
              Menampilkan{" "}
              <span className="font-semibold text-foreground tabular-nums">
                {rangeStart}–{rangeEnd}
              </span>{" "}
              dari{" "}
              <span className="font-semibold text-foreground tabular-nums">
                {statusView === "ACTIVE" ? total : totalDeleted}
              </span>{" "}
              {statusView === "ACTIVE" ? "sekolah" : "sekolah nonaktif"}
            </div>

            {statusView === "ACTIVE" && totalPages > 1 && (
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1 || isLoading || isPlaceholderData}
                  onClick={() => setPage(page - 1)}
                  className="h-8 gap-1 text-xs"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Sebelumnya
                </Button>
                <span className="text-xs font-semibold text-foreground min-w-12 text-center tabular-nums">
                  {page} / {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages || isLoading || isPlaceholderData}
                  onClick={() => setPage(page + 1)}
                  className="h-8 gap-1 text-xs"
                >
                  Berikutnya
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}

            {statusView === "TRASH" && trashTotalPages > 1 && (
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={trashPage <= 1 || isDeletedLoading}
                  onClick={() => setTrashPage((p) => Math.max(p - 1, 1))}
                  className="h-8 gap-1 text-xs"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Sebelumnya
                </Button>
                <span className="text-xs font-semibold text-foreground min-w-12 text-center tabular-nums">
                  {trashPage} / {trashTotalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={trashPage >= trashTotalPages || isDeletedLoading}
                  onClick={() => {
                    setTrashPage((p) => Math.min(p + 1, trashTotalPages));
                    void refetchDeleted();
                  }}
                  className="h-8 gap-1 text-xs"
                >
                  Berikutnya
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Quick Detail Drawer */}
      <SekolahDetailDrawer
        sekolah={drawerSekolah}
        tenantInfo={
          drawerSekolah?.id_tenant
            ? tenantMap.get(drawerSekolah.id_tenant) ?? null
            : null
        }
        open={isDrawerOpen}
        onOpenChange={setIsDrawerOpen}
        onEdit={(s) => handleEditClick(s)}
        onDelete={(s) => handleDeleteClick(s)}
        onNavigateTenant={
          isPlatformSuperadmin
            ? (tenantId) => {
                setIsDrawerOpen(false);
                navigate(`/superadmin/tenants/${tenantId}`);
              }
            : undefined
        }
      />

      {/* MODAL ADD SEKOLAH */}
      <Dialog open={isAddOpen} onOpenChange={handleAddOpenChange}>
        <DialogContent className="sm:max-w-[584px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg">Tambah Sekolah &amp; Admin Utama</DialogTitle>
            <DialogDescription className="text-xs">
              Buat sekolah beserta tenant baru dan akun Administrator utamanya.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAddSubmit} className="space-y-5 pt-2">
            {/* DATA SEKOLAH */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#336400] dark:text-emerald-400">
                1. Informasi Sekolah
              </h3>
              <div className="grid gap-1.5">
                <Label htmlFor="nama_sekolah" className="text-xs font-semibold">
                  Nama Sekolah <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="nama_sekolah"
                  required
                  placeholder="Contoh: Pesantren Daarul Qur'an"
                  value={formData.nama_sekolah}
                  onChange={(e) =>
                    setFormData({ ...formData, nama_sekolah: e.target.value })
                  }
                  className="h-9"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div className="grid gap-1.5">
                  <Label htmlFor="jenis_lembaga" className="text-xs font-semibold">
                    Jenis Lembaga
                  </Label>
                  <Select
                    value={formData.jenis_lembaga || undefined}
                    onValueChange={(val) =>
                      setFormData({
                        ...formData,
                        jenis_lembaga: val === JENIS_LEMBAGA_NONE_VALUE ? "" : val,
                      })
                    }
                  >
                    <SelectTrigger id="jenis_lembaga" className="h-9">
                      <SelectValue placeholder="Pilih jenis lembaga" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={JENIS_LEMBAGA_NONE_VALUE}>
                        Tidak dipilih
                      </SelectItem>
                      {JENIS_LEMBAGA_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid gap-1.5">
                  <Label htmlFor="alamat" className="text-xs font-semibold">
                    Alamat
                  </Label>
                  <Input
                    id="alamat"
                    placeholder="Jl. Sukamaju No. 12, Bandung"
                    value={formData.alamat}
                    onChange={(e) =>
                      setFormData({ ...formData, alamat: e.target.value })
                    }
                    className="h-9"
                  />
                </div>
              </div>
            </div>

            {/* DATA ADMIN */}
            <div className="space-y-3 pt-3 border-t border-border">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#336400] dark:text-emerald-400">
                2. Akun Administrator Utama
              </h3>
              <div className="grid gap-1.5">
                <Label htmlFor="admin_name" className="text-xs font-semibold">
                  Nama Lengkap Admin <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="admin_name"
                  required
                  placeholder="Contoh: Ust. Muhammad Akhyar"
                  value={formData.admin_name}
                  onChange={(e) =>
                    setFormData({ ...formData, admin_name: e.target.value })
                  }
                  className="h-9"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div className="grid gap-1.5">
                  <Label htmlFor="admin_email" className="text-xs font-semibold">
                    Email Admin <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="admin_email"
                    type="email"
                    required
                    placeholder="admin@daarulquran.id"
                    value={formData.admin_email}
                    onChange={(e) =>
                      setFormData({ ...formData, admin_email: e.target.value })
                    }
                    className="h-9"
                  />
                </div>

                <div className="grid gap-1.5">
                  <Label htmlFor="admin_password" className="text-xs font-semibold">
                    Password Awal <span className="text-destructive">*</span>
                  </Label>
                  <div className="relative">
                    <Input
                      id="admin_password"
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={8}
                      maxLength={72}
                      placeholder="Minimal 8 karakter"
                      value={formData.admin_password}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          admin_password: e.target.value,
                        })
                      }
                      className="pr-10 h-9"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="absolute right-0 top-0 h-full w-9 hover:bg-transparent"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? "Sembunyikan password" : "Lihat password"}
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4 text-muted-foreground" />
                      ) : (
                        <Eye className="h-4 w-4 text-muted-foreground" />
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            <DialogFooter className="pt-4 border-t border-border gap-2 sm:gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => handleAddOpenChange(false)}
              >
                Batal
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isSubmitting ? "Menyimpan..." : "Simpan & Buat Admin"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL EDIT SEKOLAH */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="text-lg">Ubah Profil Sekolah</DialogTitle>
            <DialogDescription className="text-xs">
              Perbarui data dasar unit sekolah yang terdaftar.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleEditSubmit} className="space-y-4 pt-2">
            <div className="grid gap-1.5">
              <Label htmlFor="edit_nama_sekolah" className="text-xs font-semibold">
                Nama Sekolah <span className="text-destructive">*</span>
              </Label>
              <Input
                id="edit_nama_sekolah"
                required
                value={editFormData.nama_sekolah}
                onChange={(e) =>
                  setEditFormData({
                    ...editFormData,
                    nama_sekolah: e.target.value,
                  })
                }
                className="h-9"
              />
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="edit_jenis_lembaga" className="text-xs font-semibold">
                Jenis Lembaga
              </Label>
              <Select
                value={editFormData.jenis_lembaga || undefined}
                onValueChange={(val) =>
                  setEditFormData({
                    ...editFormData,
                    jenis_lembaga: val === JENIS_LEMBAGA_NONE_VALUE ? "" : val,
                  })
                }
              >
                <SelectTrigger id="edit_jenis_lembaga" className="h-9">
                  <SelectValue placeholder="Pilih jenis lembaga" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={JENIS_LEMBAGA_NONE_VALUE}>
                    Tidak dipilih
                  </SelectItem>
                  {JENIS_LEMBAGA_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="edit_alamat" className="text-xs font-semibold">
                Alamat
              </Label>
              <Input
                id="edit_alamat"
                value={editFormData.alamat}
                onChange={(e) =>
                  setEditFormData({ ...editFormData, alamat: e.target.value })
                }
                className="h-9"
              />
            </div>

            <DialogFooter className="pt-4 border-t border-border gap-2 sm:gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsEditOpen(false)}
              >
                Batal
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isSubmitting ? "Menyimpan..." : "Simpan Perubahan"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL DELETE SEKOLAH */}
      <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle className="text-destructive flex items-center gap-2 text-lg">
              <Trash2 className="h-5 w-5" />
              Konfirmasi Nonaktifkan Sekolah
            </DialogTitle>
            <DialogDescription className="text-xs leading-relaxed">
              Menonaktifkan sekolah akan membekukan sementara akses akun satu-sekolah, halaqah, dan data santri. Data dapat dipulihkan melalui Tempat Sampah.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleDeleteSubmit} className="space-y-4 pt-1">
            <div className="bg-red-50 dark:bg-red-950/40 p-3 rounded-lg text-xs text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900">
              <strong>Peringatan:</strong> Seluruh akses pengguna yang hanya terhubung ke{" "}
              <strong>{sekolahToDelete?.nama_sekolah}</strong> akan ditutup sementara setelah dinonaktifkan.
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="delete_confirm_text" className="text-xs">
                Ketik nama sekolah{" "}
                <strong className="text-foreground">
                  &quot;{sekolahToDelete?.nama_sekolah}&quot;
                </strong>{" "}
                untuk konfirmasi:
              </Label>
              <Input
                id="delete_confirm_text"
                required
                placeholder="Masukkan nama sekolah dengan tepat..."
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                className="h-9"
              />
            </div>

            <DialogFooter className="pt-3 border-t border-border gap-2 sm:gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsDeleteOpen(false)}
              >
                Batal
              </Button>
              <Button
                type="submit"
                variant="destructive"
                disabled={isSubmitting || !isDeleteConfirmed}
              >
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isSubmitting ? "Menonaktifkan..." : "Ya, Nonaktifkan"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
