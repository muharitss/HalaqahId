import { useEffect, useState, useMemo, useCallback } from "react";
import { toast } from "sonner";
import { getErrorMessage } from "@/utils/error";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { halaqahManagementService } from "@/features/halaqah/api/halaqahManagementService";
import { type Halaqah } from "@/features/halaqah/types";
import { useTargetList } from "@/features/settings";
import { usePermission } from "@/lib/hooks/usePermission";
import { SantriTable, SantriModal } from "../modules";
import type { SantriFormPayload } from "../modules/data-management/components/SantriModal";
import { buildCreateSantriPayload } from "../validation/santri.schema";
import {
  useSantriPaginated,
  useCreateSantri,
  useUpdateSantri,
  useDeleteSantri,
} from "../api";
import type { Santri, UpdateSantriData } from "../types";
import { useAuth } from "@/features/auth/components/auth-provider";
import { isKepalaRole } from "@/types/domain/enums";
import { useTour } from "@/hooks/useTour";
import { type DriveStep } from "driver.js";
import { HelpCircle, Plus, Search, GraduationCap, RotateCcw } from "lucide-react";

import { Term } from "@/components/ui/Term";
import { useTerminology } from "@/hooks/useTerminology";
import { PermissionGate } from "@/components/ui/PermissionGate";
import { SantriDetailDrawer } from "../components/SantriDetailDrawer";
import { PindahHalaqahDialog } from "../components/PindahHalaqahDialog";
import { BatchNaikTahunModal } from "../components/BatchNaikTahunModal";

const EMPTY_SANTRI_LIST: Santri[] = [];

export function KelolaSantriPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const isAdmin = Boolean(user?.role && isKepalaRole(user.role));
  const canCreateAll = usePermission("santri:create-all");

  const labelSantri = useTerminology("SANTRI");
  const labelHalaqah = useTerminology("HALAQAH");

  const { data: halaqahList = [] } = useQuery<Halaqah[]>({
    queryKey: ["halaqah", "all-list"],
    queryFn: async () => {
      try {
        return await halaqahManagementService.getAllHalaqah();
      } catch {
        return [];
      }
    },
  });

  const { data: targetList = [] } = useTargetList();

  // Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [halaqahFilter, setHalaqahFilter] = useState<string>("ALL");
  const [levelFilter, setLevelFilter] = useState<string>("ALL");
  const [targetFilter, setTargetFilter] = useState<string>("ALL");

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [showAll, setShowAll] = useState(false);

  // Debounce search query before calling backend
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearchTerm(searchTerm.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchTerm]);

  const pageLimit = showAll ? 100 : 10;

  const { data: paginatedData, isLoading } = useSantriPaginated(
    {
      page: currentPage,
      limit: pageLimit,
      search: debouncedSearchTerm || undefined,
      status: statusFilter,
      id_halaqah: isAdmin ? halaqahFilter : undefined,
      id_level: levelFilter,
      id_target: targetFilter,
    },
    Boolean(user?.id_user)
  );

  const santriList = paginatedData?.data ?? EMPTY_SANTRI_LIST;
  const paginationMeta = paginatedData?.pagination;
  const totalCount = paginationMeta?.total ?? santriList.length;
  const totalPages = Math.max(1, paginationMeta?.totalPages ?? 1);

  const invalidateSantri = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["santri"] });
    queryClient.invalidateQueries({ queryKey: ["halaqah"] });
    queryClient.invalidateQueries({ queryKey: ["halaqah-management"] });
  }, [queryClient]);

  const createMutation = useCreateSantri();
  const updateMutation = useUpdateSantri(invalidateSantri);
  const deleteMutation = useDeleteSantri(invalidateSantri);
  const isSubmitting = createMutation.isPending || updateMutation.isPending;
  const isDeleting = deleteMutation.isPending;

  // Modals / Drawers
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedSantri, setSelectedSantri] = useState<Santri | null>(null);

  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [detailSantriId, setDetailSantriId] = useState<number | null>(null);
  const [detailSantriFallback, setDetailSantriFallback] = useState<Santri | null>(null);
  const [detailInitialTab, setDetailInitialTab] = useState<"profil" | "wali" | "riwayat" | "akademik">("profil");

  const [isPindahDialogOpen, setIsPindahDialogOpen] = useState(false);
  const [selectedSantriForPindah, setSelectedSantriForPindah] = useState<Santri | null>(null);

  const [deletingSantri, setDeletingSantri] = useState<Santri | null>(null);

  const [isBatchNaikTahunOpen, setIsBatchNaikTahunOpen] = useState(false);
  const [selectedSantriIds, setSelectedSantriIds] = useState<number[]>([]);
  const [selectedSantriMap, setSelectedSantriMap] = useState<Record<number, Santri>>({});
  const [knownLevels, setKnownLevels] = useState<Record<number, string>>({});

  useEffect(() => {
    if (santriList.length === 0) return;
    setKnownLevels((prev) => {
      let changed = false;
      const next = { ...prev };
      santriList.forEach((s) => {
        if (s.level?.id_level && s.level?.nama_level && next[s.level.id_level] !== s.level.nama_level) {
          next[s.level.id_level] = s.level.nama_level;
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  }, [santriList]);

  const selectedSantriForDetail = useMemo(() => {
    if (!detailSantriId) return null;
    return santriList.find((s) => s.id_santri === detailSantriId) ?? detailSantriFallback;
  }, [detailSantriId, santriList, detailSantriFallback]);

  const levelOptions = useMemo(
    () =>
      Object.entries(knownLevels).map(([id, nama_level]) => ({
        id_level: Number(id),
        nama_level,
      })),
    [knownLevels]
  );

  const stats = useMemo(() => {
    if (paginationMeta?.summary) {
      return paginationMeta.summary;
    }
    let aktif = 0;
    let cuti = 0;
    let lulus = 0;
    santriList.forEach((s) => {
      const st = s.status ?? "AKTIF";
      if (st === "AKTIF") aktif++;
      else if (st === "CUTI") cuti++;
      else if (st === "LULUS") lulus++;
    });
    return { total: totalCount, aktif, cuti, lulus };
  }, [paginationMeta?.summary, santriList, totalCount]);

  const steps: DriveStep[] = [
    {
      element: '[data-tour="kelola-santri-header"]',
      popover: {
        title: `Kelola ${labelSantri}`,
        description: `Lihat dan kelola daftar ${labelSantri.toLowerCase()} aktif di ${labelHalaqah.toLowerCase()}.`,
        side: "bottom",
        align: "start",
      },
    },
    {
      element: '[data-tour="kelola-santri-add-btn"]',
      popover: {
        title: `Tambah ${labelSantri} Baru`,
        description: `Daftarkan ${labelSantri.toLowerCase()} baru dengan NIS, level, target hafalan, dan biodata.`,
        side: "bottom",
        align: "end",
      },
    },
    {
      element: '[data-tour="kelola-santri-search-bar"]',
      popover: {
        title: `Cari & Filter ${labelSantri}`,
        description: `Saring berdasarkan nama, NIS, status, ${labelHalaqah.toLowerCase()}, level, atau target.`,
        side: "bottom",
        align: "start",
      },
    },
    {
      element: '[data-tour="kelola-santri-table"]',
      popover: {
        title: `Daftar ${labelSantri}`,
        description: `Klik baris untuk membuka panel detail berisi biodata, data wali, mutasi halaqah, dan riwayat akademik.`,
        side: "top",
        align: "center",
      },
    },
  ];

  const { restartTour } = useTour({
    tourKey: "tour_kelola_santri",
    steps,
    userId: user?.id_user,
    autoStart: true,
    ready: !isLoading,
  });

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearchTerm, statusFilter, halaqahFilter, levelFilter, targetFilter]);

  const hasActiveFilter =
    Boolean(searchTerm.trim()) ||
    statusFilter !== "ALL" ||
    halaqahFilter !== "ALL" ||
    levelFilter !== "ALL" ||
    targetFilter !== "ALL";

  const handleResetFilters = () => {
    setSearchTerm("");
    setDebouncedSearchTerm("");
    setStatusFilter("ALL");
    setHalaqahFilter("ALL");
    setLevelFilter("ALL");
    setTargetFilter("ALL");
  };

  const handleToggleSelect = useCallback(
    (id: number) => {
      setSelectedSantriIds((prev) => {
        if (prev.includes(id)) {
          setSelectedSantriMap((prevMap) => {
            const next = { ...prevMap };
            delete next[id];
            return next;
          });
          return prev.filter((sid) => sid !== id);
        }
        const found = santriList.find((s) => s.id_santri === id);
        if (found) {
          setSelectedSantriMap((prevMap) => ({ ...prevMap, [id]: found }));
        }
        return [...prev, id];
      });
    },
    [santriList]
  );

  const handleToggleSelectAll = useCallback(() => {
    const displayedIds = santriList.map((s) => s.id_santri);
    const isAllDisplayedSelected =
      displayedIds.length > 0 && displayedIds.every((id) => selectedSantriIds.includes(id));

    if (isAllDisplayedSelected) {
      setSelectedSantriIds((prev) => prev.filter((id) => !displayedIds.includes(id)));
      setSelectedSantriMap((prevMap) => {
        const next = { ...prevMap };
        displayedIds.forEach((id) => {
          delete next[id];
        });
        return next;
      });
    } else {
      setSelectedSantriIds((prev) => Array.from(new Set([...prev, ...displayedIds])));
      setSelectedSantriMap((prevMap) => {
        const next = { ...prevMap };
        santriList.forEach((s) => {
          next[s.id_santri] = s;
        });
        return next;
      });
    }
  }, [santriList, selectedSantriIds]);

  const selectedSantriObjects = useMemo(
    () =>
      selectedSantriIds
        .map((id) => santriList.find((s) => s.id_santri === id) ?? selectedSantriMap[id])
        .filter((s): s is Santri => Boolean(s)),
    [selectedSantriIds, santriList, selectedSantriMap]
  );

  const handleViewDetail = useCallback((santri: Santri, tab: "profil" | "wali" | "riwayat" | "akademik" = "profil") => {
    setDetailSantriId(santri.id_santri);
    setDetailSantriFallback(santri);
    setDetailInitialTab(tab);
    setIsDetailOpen(true);
  }, []);

  const handlePindahHalaqah = useCallback((santri: Santri) => {
    setSelectedSantriForPindah(santri);
    setIsPindahDialogOpen(true);
  }, []);

  const handleConfirmDelete = async () => {
    if (!deletingSantri) return;
    try {
      await deleteMutation.mutateAsync(deletingSantri.id_santri);
      toast.success(`${labelSantri} ${deletingSantri.nama_santri} berhasil dihapus`);
      setSelectedSantriIds((prev) => prev.filter((id) => id !== deletingSantri.id_santri));
      setSelectedSantriMap((prevMap) => {
        const next = { ...prevMap };
        delete next[deletingSantri.id_santri];
        return next;
      });
      if (detailSantriId === deletingSantri.id_santri) {
        setIsDetailOpen(false);
        setDetailSantriId(null);
        setDetailSantriFallback(null);
      }
      setDeletingSantri(null);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, `Gagal menghapus ${labelSantri.toLowerCase()}`));
    }
  };

  const handleSave = async (data: SantriFormPayload) => {
    const payload = buildCreateSantriPayload(data);
    try {
      if (selectedSantri) {
        await updateMutation.mutateAsync({
          id: selectedSantri.id_santri,
          data: payload as UpdateSantriData,
        });
        toast.success(`Data ${labelSantri.toLowerCase()} berhasil diperbarui`);
      } else {
        await createMutation.mutateAsync(payload);
        toast.success(`${labelSantri} baru berhasil ditambahkan`);
      }
      setIsModalOpen(false);
      setSelectedSantri(null);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, `Gagal menyimpan data ${labelSantri.toLowerCase()}`));
    }
  };

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        data-tour="kelola-santri-header"
      >
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground mb-0">
              Kelola <Term code="SANTRI" />
            </h3>
            <Button
              onClick={restartTour}
              variant="ghost"
              size="icon"
              className="h-6 w-6 text-muted-foreground hover:text-primary rounded-full"
              title={`Mulai Panduan Kelola ${labelSantri}`}
            >
              <HelpCircle className="h-4 w-4" />
            </Button>
          </div>
          <p className="text-sm text-muted-foreground mt-1 mb-0">
            Kelola biodata, wali, penempatan <Term code="HALAQAH" />, serta riwayat akademik {labelSantri.toLowerCase()}.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {isAdmin && (
            <PermissionGate permission="santri:edit-all">
              <Button
                variant="outline"
                onClick={() => setIsBatchNaikTahunOpen(true)}
                disabled={selectedSantriIds.length === 0}
                className="text-xs sm:text-sm"
              >
                <GraduationCap className="mr-2 h-4 w-4" />
                Naik Tahun
                {selectedSantriIds.length > 0 && (
                  <Badge variant="secondary" className="ml-2 px-1.5 py-0 text-xs font-semibold">
                    {selectedSantriIds.length}
                  </Badge>
                )}
              </Button>
            </PermissionGate>
          )}
          <PermissionGate permission="santri.create">
            <div className="shrink-0" data-tour="kelola-santri-add-btn">
              <Button onClick={() => { setSelectedSantri(null); setIsModalOpen(true); }}>
                <Plus className="mr-2 h-4 w-4" />
                Tambah <Term code="SANTRI" />
              </Button>
            </div>
          </PermissionGate>
        </div>
      </div>

      {/* Calm Horizontal Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-lg border bg-card px-4 py-3">
          <p className="text-xs text-muted-foreground">Total {labelSantri}</p>
          <p className="text-xl font-bold tabular-nums text-foreground mt-0.5">{stats.total}</p>
        </div>
        <div className="rounded-lg border bg-card px-4 py-3">
          <p className="text-xs text-muted-foreground">Aktif</p>
          <p className="text-xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400 mt-0.5">
            {stats.aktif}
          </p>
        </div>
        <div className="rounded-lg border bg-card px-4 py-3">
          <p className="text-xs text-muted-foreground">Cuti</p>
          <p className="text-xl font-bold tabular-nums text-amber-600 dark:text-amber-400 mt-0.5">
            {stats.cuti}
          </p>
        </div>
        <div className="rounded-lg border bg-card px-4 py-3">
          <p className="text-xs text-muted-foreground">Lulus</p>
          <p className="text-xl font-bold tabular-nums text-blue-600 dark:text-blue-400 mt-0.5">
            {stats.lulus}
          </p>
        </div>
      </div>

      {/* Table Card */}
      <div className="rounded-lg border bg-card overflow-hidden">
        {/* Filter Bar */}
        <div
          className="p-4 border-b flex flex-col lg:flex-row lg:items-center gap-3"
          data-tour="kelola-santri-search-bar"
        >
          <div className="relative flex-1 min-w-[200px] lg:max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              placeholder={`Cari nama atau NIS ${labelSantri.toLowerCase()}...`}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 h-9 text-xs sm:text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isAdmin && (
              <Select value={halaqahFilter} onValueChange={setHalaqahFilter}>
                <SelectTrigger className="w-[155px] h-9 text-xs sm:text-sm">
                  <SelectValue placeholder={`Semua ${labelHalaqah}`} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Semua {labelHalaqah}</SelectItem>
                  {halaqahList.map((h) => (
                    <SelectItem key={h.id_halaqah} value={String(h.id_halaqah)}>
                      {h.name_halaqah}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            {levelOptions.length > 0 && (
              <Select value={levelFilter} onValueChange={setLevelFilter}>
                <SelectTrigger className="w-[145px] h-9 text-xs sm:text-sm">
                  <SelectValue placeholder="Semua Level" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Semua Level</SelectItem>
                  <SelectItem value="__none__">Belum Ada Level</SelectItem>
                  {levelOptions.map((lvl) => (
                    <SelectItem key={lvl.id_level} value={String(lvl.id_level)}>
                      {lvl.nama_level}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            {targetList.length > 0 && (
              <Select value={targetFilter} onValueChange={setTargetFilter}>
                <SelectTrigger className="w-[145px] h-9 text-xs sm:text-sm">
                  <SelectValue placeholder="Semua Target" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Semua Target</SelectItem>
                  <SelectItem value="__none__">Bebas (Tanpa Target)</SelectItem>
                  {targetList.map((t) => (
                    <SelectItem key={t.id_target} value={String(t.id_target)}>
                      {t.nama_target}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[135px] h-9 text-xs sm:text-sm">
                <SelectValue placeholder="Semua Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua Status</SelectItem>
                <SelectItem value="AKTIF">Aktif</SelectItem>
                <SelectItem value="CUTI">Cuti</SelectItem>
                <SelectItem value="LULUS">Lulus</SelectItem>
                <SelectItem value="KELUAR">Keluar</SelectItem>
              </SelectContent>
            </Select>

            {hasActiveFilter && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleResetFilters}
                className="h-9 text-xs gap-1.5 text-muted-foreground"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </Button>
            )}
          </div>
        </div>

        {/* Batch Action Bar */}
        {isAdmin && selectedSantriIds.length > 0 && (
          <div className="bg-primary/10 border-b border-primary/20 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
            <div className="flex items-center gap-2 font-medium text-foreground">
              <Badge variant="secondary" className="font-semibold">
                {selectedSantriIds.length}
              </Badge>
              <span>{labelSantri} dipilih</span>
            </div>
            <div className="flex items-center gap-2">
              <PermissionGate permission="santri:edit-all">
                <Button
                  size="sm"
                  className="h-8 gap-1.5 text-xs"
                  onClick={() => setIsBatchNaikTahunOpen(true)}
                >
                  <GraduationCap className="h-3.5 w-3.5" />
                  Batch Naik Tahun ({selectedSantriIds.length})
                </Button>
              </PermissionGate>
              <Button
                size="sm"
                variant="ghost"
                className="h-8 text-xs text-muted-foreground"
                onClick={() => {
                  setSelectedSantriIds([]);
                  setSelectedSantriMap({});
                }}
              >
                Batal Pilih
              </Button>
            </div>
          </div>
        )}

        <div data-tour="kelola-santri-table">
          <SantriTable
            data={santriList}
            searchTerm={searchTerm}
            hasActiveFilter={hasActiveFilter}
            onResetFilter={handleResetFilters}
            isAdmin={isAdmin}
            halaqahList={halaqahList}
            selectedIds={isAdmin ? selectedSantriIds : undefined}
            onToggleSelect={isAdmin ? handleToggleSelect : undefined}
            onToggleSelectAll={isAdmin ? handleToggleSelectAll : undefined}
            onEdit={(santri) => handleViewDetail(santri, "profil")}
            onDelete={(santri) => setDeletingSantri(santri)}
            onViewDetail={(santri) => handleViewDetail(santri, "profil")}
            onPindahHalaqah={handlePindahHalaqah}
            onManageWali={(santri) => handleViewDetail(santri, "wali")}
          />
        </div>

        {/* Pagination */}
        {totalCount > 10 && (
          <div className="p-4 border-t flex flex-col sm:flex-row items-center justify-between gap-4 bg-muted/10">
            <div className="text-xs text-muted-foreground">
              {showAll ? (
                <span>
                  Menampilkan <strong>{santriList.length}</strong> dari <strong>{totalCount}</strong>{" "}
                  {labelSantri.toLowerCase()}
                </span>
              ) : (
                <span>
                  Menampilkan <strong>{Math.min((currentPage - 1) * pageLimit + 1, totalCount)}</strong> -{" "}
                  <strong>{Math.min(currentPage * pageLimit, totalCount)}</strong> dari{" "}
                  <strong>{totalCount}</strong> {labelSantri.toLowerCase()}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                className="text-xs h-8 px-3"
                onClick={() => {
                  setShowAll(!showAll);
                  setCurrentPage(1);
                }}
              >
                {showAll ? "Batasi 10 per Halaman" : "Tampilkan hingga 100"}
              </Button>

              {totalPages > 1 && (
                <div className="flex items-center gap-2 ml-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 px-3"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                  >
                    Sebelumnya
                  </Button>
                  <span className="text-xs text-muted-foreground min-w-[45px] text-center">
                    {currentPage} / {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 px-3"
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                  >
                    Selanjutnya
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Create Santri Modal */}
      <SantriModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedSantri(null);
        }}
        onSave={handleSave}
        selectedSantri={selectedSantri}
        isAdmin={isAdmin}
        mustSelectHalaqah={canCreateAll || halaqahList.length > 1}
        halaqahList={halaqahList}
        isSubmitting={isSubmitting}
      />

      {/* Unified Slide-over Drawer */}
      <SantriDetailDrawer
        isOpen={isDetailOpen}
        onClose={() => {
          setIsDetailOpen(false);
          setDetailSantriId(null);
          setDetailSantriFallback(null);
        }}
        santri={selectedSantriForDetail}
        halaqahList={halaqahList}
        initialTab={detailInitialTab}
        onPindahHalaqahClick={(santri) => {
          handlePindahHalaqah(santri);
        }}
      />

      {/* Official Pindah Halaqah Dialog */}
      <PindahHalaqahDialog
        isOpen={isPindahDialogOpen}
        onClose={() => {
          setIsPindahDialogOpen(false);
          setSelectedSantriForPindah(null);
        }}
        santri={selectedSantriForPindah}
        halaqahList={halaqahList}
      />

      {/* Delete Confirmation AlertDialog */}
      <AlertDialog
        open={Boolean(deletingSantri)}
        onOpenChange={(open) => !open && setDeletingSantri(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Data {labelSantri}?</AlertDialogTitle>
            <AlertDialogDescription>
              Apakah Anda yakin ingin menghapus{" "}
              <strong className="text-foreground">{deletingSantri?.nama_santri}</strong>?
              Data akan dinonaktifkan dari daftar aktif.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              disabled={isDeleting}
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
            >
              {isDeleting ? "Menghapus..." : "Hapus"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Batch Naik Tahun Ajaran Modal */}
      {isAdmin && (
        <BatchNaikTahunModal
          isOpen={isBatchNaikTahunOpen}
          onClose={() => setIsBatchNaikTahunOpen(false)}
          selectedSantri={selectedSantriObjects}
          halaqahList={halaqahList}
          onSuccess={() => {
            setSelectedSantriIds([]);
            setSelectedSantriMap({});
          }}
        />
      )}
    </div>
  );
}
