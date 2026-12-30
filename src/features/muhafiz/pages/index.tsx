import { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/features/auth/components/auth-provider";
import { usePermission } from "@/lib/hooks/usePermission";
import { Term } from "@/components/ui/Term";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Users,
  CalendarCheck,
  ClipboardList,
  Search,
  Calendar as CalendarIcon,
  CheckCheck,
  RotateCcw,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";
import { id } from "date-fns/locale";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { useResendVerification } from "@/features/auth/api/mutations/useResendVerification";
import { getErrorMessage } from "@/utils/error";

import {
  useMuhafiz,
  BuatAkun,
  DaftarAkun,
  EditAkun,
  DeleteAkun,
  RekapAbsensiAsatidz,
  InputAbsensiAsatidz,
} from "../modules";
import { MuhafizDetailDrawer } from "../modules/akun-management/components/MuhafizDetailDrawer";
import { AccessDenied } from "../components/AccessDenied";
import { isKepalaRole } from "@/types/domain/enums";
import { type Muhafiz } from "../types";
import { type SesiHalaqah } from "@/types/domain/sesi-halaqah";
import { useTerminology } from "@/hooks/useTerminology";
import { cn } from "@/lib/utils";

type AkunFilter = "ALL" | "ACTIVE" | "UNVERIFIED" | "UNASSIGNED";

function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  if (y && m && d) return new Date(y, m - 1, d);
  return new Date();
}

export default function KelolaMuhafizPage() {
  const { user } = useAuth();
  const canManageMuhafiz = usePermission("muhafiz:manage");
  const labelMuhafiz = useTerminology("MUHAFIZ");
  const resendMutation = useResendVerification();

  const {
    muhafizList,
    isLoading,
    editingMuhafiz,
    deletingMuhafiz,
    isEditOpen,
    isDeleteOpen,
    openEditModal,
    openDeleteModal,
    closeEditModal,
    closeDeleteModal,
    handleCreateSuccess,
    handleEditSuccess,
    handleDeleteSuccess,
    handleImpersonate,

    selectedDate,
    setSelectedDate,
    selectedSesi,
    setSelectedSesi,
    sesiList,
    attendanceMap,
    submittedAttendance,
    handleStatusChange,
    handleMarkAllHadir,
    handleResetDraft,
    draftCount,
    handleSaveAllAbsensi,
    isSubmitting,
  } = useMuhafiz();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [detailMuhafiz, setDetailMuhafiz] = useState<Muhafiz | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [showAll, setShowAll] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [akunFilter, setAkunFilter] = useState<AkunFilter>("ALL");

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, akunFilter]);

  // Split scheduled vs unscheduled active muhafidz for the selected session
  const { scheduledMuhafiz, unscheduledMuhafiz } = useMemo(() => {
    const activeMuhafizList = muhafizList.filter(
      (m: Muhafiz) => !m.status || m.status === "ACTIVE"
    );
    if (!selectedSesi) {
      return { scheduledMuhafiz: activeMuhafizList, unscheduledMuhafiz: [] as Muhafiz[] };
    }
    const scheduled: Muhafiz[] = [];
    const unscheduled: Muhafiz[] = [];
    activeMuhafizList.forEach((m: Muhafiz) => {
      const mSesiList = m.halaqah?.sesi_halaqahs || m.halaqah?.halaqah_sesi;
      const isInSesi = mSesiList?.some((s: { id_sesi: number }) => s.id_sesi === selectedSesi) ?? false;
      if (isInSesi) scheduled.push(m);
      else unscheduled.push(m);
    });
    return { scheduledMuhafiz: scheduled, unscheduledMuhafiz: unscheduled };
  }, [muhafizList, selectedSesi]);

  const filteredMuhafiz = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return muhafizList.filter((m: Muhafiz) => {
      const matchesSearch =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q);
      if (!matchesSearch) return false;
      if (akunFilter === "ACTIVE") return m.is_verified && m.status !== "INACTIVE" && m.status !== "SUSPENDED";
      if (akunFilter === "UNVERIFIED") return !m.is_verified;
      if (akunFilter === "UNASSIGNED") {
        return !(m.halaqah_assignments?.length || m.halaqah?.name_halaqah);
      }
      return true;
    });
  }, [muhafizList, searchTerm, akunFilter]);

  const hasActiveFilter = Boolean(searchTerm.trim()) || akunFilter !== "ALL";

  const totalPages = useMemo(
    () => Math.max(1, Math.ceil(filteredMuhafiz.length / 10)),
    [filteredMuhafiz.length]
  );

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  const displayedMuhafiz = useMemo(
    () =>
      showAll
        ? filteredMuhafiz
        : filteredMuhafiz.slice((currentPage - 1) * 10, currentPage * 10),
    [filteredMuhafiz, showAll, currentPage]
  );

  const parsedDate = useMemo(() => parseLocalDate(selectedDate), [selectedDate]);

  const currentSesiObj = useMemo(
    () => sesiList.find((s: SesiHalaqah) => s.id_sesi === selectedSesi),
    [sesiList, selectedSesi]
  );

  const isDateValidForSesi = useMemo(() => {
    if (!currentSesiObj || !currentSesiObj.hari || currentSesiObj.hari.length === 0) return true;
    const jsDay = parsedDate.getDay();
    const mappedDay = jsDay === 0 ? 7 : jsDay;
    return currentSesiObj.hari.includes(mappedDay);
  }, [currentSesiObj, parsedDate]);

  const handleResendFromDrawer = (email: string) => {
    if (resendMutation.isPending) return;
    toast.promise(resendMutation.mutateAsync(email), {
      loading: "Mengirim email verifikasi...",
      success: "Email verifikasi berhasil dikirim ulang!",
      error: (err) => getErrorMessage(err, "Gagal mengirim ulang email verifikasi."),
    });
  };

  if (!user || !isKepalaRole(user.role)) return <AccessDenied />;

  const filterChips: Array<{ value: AkunFilter; label: string }> = [
    { value: "ALL", label: "Semua" },
    { value: "ACTIVE", label: "Aktif" },
    { value: "UNVERIFIED", label: "Belum Verifikasi" },
    { value: "UNASSIGNED", label: "Tanpa Halaqah" },
  ];

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground mb-0">
            Kelola <Term code="MUHAFIZ" />
          </h3>
          <p className="text-sm text-muted-foreground mt-1 mb-0">
            Kelola data akun {labelMuhafiz.toLowerCase()}, absensi mengajar, serta rekap keaktifan bulanan.
          </p>
        </div>
        {canManageMuhafiz && (
          <div className="flex items-center gap-2">
            <BuatAkun
              open={isCreateOpen}
              onOpenChange={setIsCreateOpen}
              onSuccess={handleCreateSuccess}
            />
          </div>
        )}
      </div>

      <Tabs defaultValue="daftar" className="w-full space-y-5">
        <TabsList className="flex w-full items-center justify-start overflow-x-auto overflow-y-hidden bg-muted/50 p-1 md:grid md:grid-cols-3 md:max-w-[520px] scrollbar-hide h-auto">
          <TabsTrigger value="daftar" className="flex items-center gap-2 shrink-0 whitespace-nowrap py-2 px-4 md:px-2">
            <Users className="h-4 w-4" />
            <span>Daftar Akun</span>
          </TabsTrigger>
          <TabsTrigger value="input" className="flex items-center gap-2 shrink-0 whitespace-nowrap py-2 px-4 md:px-2">
            <ClipboardList className="h-4 w-4" />
            <span>Input Absensi</span>
          </TabsTrigger>
          <TabsTrigger value="monitoring" className="flex items-center gap-2 shrink-0 whitespace-nowrap py-2 px-4 md:px-2">
            <CalendarCheck className="h-4 w-4" />
            <span>Rekap</span>
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: DAFTAR AKUN */}
        <TabsContent value="daftar" className="mt-0 outline-none">
          <div className="border rounded-lg overflow-hidden bg-card">
            <div className="p-4 border-b flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="relative w-full lg:w-72">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Cari nama atau email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9 h-9 text-xs sm:text-sm"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {filterChips.map((chip) => {
                  const active = akunFilter === chip.value;
                  return (
                    <button
                      key={chip.value}
                      type="button"
                      onClick={() => setAkunFilter(chip.value)}
                      className={cn(
                        "px-2.5 py-1 rounded-md text-xs font-medium border transition-colors",
                        active
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-background text-muted-foreground border-border hover:bg-muted/50 hover:text-foreground"
                      )}
                    >
                      {chip.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <DaftarAkun
              muhafizList={displayedMuhafiz}
              isLoading={isLoading}
              canManage={canManageMuhafiz}
              hasActiveFilter={hasActiveFilter}
              onResetFilter={() => {
                setSearchTerm("");
                setAkunFilter("ALL");
              }}
              onViewDetail={(m) => setDetailMuhafiz(m)}
              onEditClick={openEditModal}
              onDeleteClick={openDeleteModal}
              onImpersonateClick={handleImpersonate}
              onCreateClick={() => setIsCreateOpen(true)}
            />

            {!isLoading && (filteredMuhafiz.length > 10 || showAll) && (
              <div className="p-4 border-t flex flex-col sm:flex-row items-center justify-between gap-4 bg-muted/10">
                <div className="text-xs text-muted-foreground">
                  {showAll ? (
                    <span>
                      Menampilkan semua <strong>{filteredMuhafiz.length}</strong> {labelMuhafiz.toLowerCase()}
                    </span>
                  ) : (
                    <span>
                      Menampilkan <strong>{Math.min((currentPage - 1) * 10 + 1, filteredMuhafiz.length)}</strong> -{" "}
                      <strong>{Math.min(currentPage * 10, filteredMuhafiz.length)}</strong> dari{" "}
                      <strong>{filteredMuhafiz.length}</strong> {labelMuhafiz.toLowerCase()}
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
                    {showAll ? "Batasi 10 per Halaman" : "Tampilkan Semua"}
                  </Button>
                  {!showAll && totalPages > 1 && (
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
        </TabsContent>

        {/* TAB 2: INPUT ABSENSI (Desktop 1-Klik + Simple Mobile) */}
        <TabsContent value="input" className="space-y-4 mt-0">
          {/* Compact Single Filter Bar (Responsive) */}
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={selectedSesi ? selectedSesi.toString() : ""}
              onValueChange={(val) => setSelectedSesi(Number(val))}
              disabled={isLoading || sesiList.length === 0}
            >
              <SelectTrigger className="flex-1 min-w-[140px] sm:flex-none sm:w-52 h-9 text-xs sm:text-sm">
                <SelectValue placeholder="Pilih Sesi" />
              </SelectTrigger>
              <SelectContent>
                {sesiList.map((sesi: SesiHalaqah) => (
                  <SelectItem key={sesi.id_sesi} value={sesi.id_sesi.toString()}>
                    {sesi.nama_sesi} ({sesi.jam_mulai}–{sesi.jam_selesai})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="h-9 justify-start text-left font-normal text-xs sm:text-sm px-3"
                >
                  <CalendarIcon className="mr-1.5 h-3.5 w-3.5 text-primary shrink-0" />
                  <span className="hidden sm:inline">
                    {format(parsedDate, "dd MMMM yyyy", { locale: id })}
                  </span>
                  <span className="sm:hidden">
                    {format(parsedDate, "dd MMM", { locale: id })}
                  </span>
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={parsedDate}
                  onSelect={(date) => {
                    if (date) {
                      setSelectedDate(format(date, "yyyy-MM-dd"));
                    }
                  }}
                  disabled={(date) => date > new Date()}
                  initialFocus
                />
              </PopoverContent>
            </Popover>

            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9 text-xs gap-1.5 sm:ml-auto"
              disabled={scheduledMuhafiz.length === 0 || isLoading || !isDateValidForSesi}
              onClick={() => handleMarkAllHadir(scheduledMuhafiz.map((m) => m.id_user))}
            >
              <CheckCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Semua Hadir</span>
            </Button>
          </div>

          <div className="min-h-[240px]">
            {isLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-14 w-full rounded-lg" />
                <Skeleton className="h-14 w-full rounded-lg" />
                <Skeleton className="h-14 w-full rounded-lg" />
              </div>
            ) : !isDateValidForSesi ? (
              <div className="bg-card rounded-xl border shadow-sm p-12 text-center">
                <AlertCircle className="mx-auto h-10 w-10 text-amber-500 mb-4" />
                <p className="text-amber-600 font-medium text-lg">
                  Sesi {currentSesiObj?.nama_sesi} tidak dijadwalkan pada hari ini.
                </p>
                <p className="text-sm text-amber-600 mt-1">
                  Jadwal sesi ini:{" "}
                  <span className="font-bold">
                    {(currentSesiObj?.hari || [])
                      .map((h) => ["", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"][h])
                      .join(", ")}
                  </span>
                </p>
                <p className="text-xs text-amber-500 mt-3">
                  Silakan pilih sesi yang sesuai atau ubah tanggal.
                </p>
              </div>
            ) : (
              <InputAbsensiAsatidz
                muhafizList={scheduledMuhafiz}
                unscheduledMuhafiz={unscheduledMuhafiz}
                attendanceMap={attendanceMap}
                submittedAttendance={submittedAttendance}
                onStatusChange={handleStatusChange}
              />
            )}
          </div>

          {/* Sticky / Clean Save Bar */}
          <div className="sticky bottom-0 z-10 -mx-1 px-1 py-3 bg-background/95 backdrop-blur border-t flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="hidden sm:flex items-center gap-2 text-xs text-muted-foreground">
              {draftCount > 0 ? (
                <span className="font-medium text-amber-700 dark:text-amber-400">
                  {draftCount} perubahan belum disimpan
                </span>
              ) : (
                <span>Semua perubahan sudah tersimpan.</span>
              )}
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              {draftCount > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleResetDraft}
                  disabled={isSubmitting}
                  className="hidden sm:inline-flex gap-1.5 text-xs"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Draft
                </Button>
              )}
              <Button
                onClick={handleSaveAllAbsensi}
                disabled={isSubmitting || isLoading || draftCount === 0 || !isDateValidForSesi}
                className="w-full sm:w-auto px-6 h-10"
              >
                {isSubmitting
                  ? "Menyimpan..."
                  : draftCount > 0
                  ? `Simpan ${draftCount} Perubahan`
                  : "Simpan Absensi"}
              </Button>
            </div>
          </div>
        </TabsContent>

        {/* TAB 3: REKAP */}
        <TabsContent value="monitoring" className="space-y-6 mt-0">
          <RekapAbsensiAsatidz muhafizList={muhafizList} sesiList={sesiList} />
        </TabsContent>
      </Tabs>

      {/* Detail Slide-over Drawer */}
      <MuhafizDetailDrawer
        muhafiz={detailMuhafiz}
        isOpen={Boolean(detailMuhafiz)}
        onClose={() => setDetailMuhafiz(null)}
        canManage={canManageMuhafiz}
        onEditClick={openEditModal}
        onDeleteClick={openDeleteModal}
        onImpersonateClick={handleImpersonate}
        onResendVerification={handleResendFromDrawer}
        isResending={resendMutation.isPending}
      />

      {/* Modals */}
      <EditAkun
        muhafiz={editingMuhafiz}
        isOpen={isEditOpen}
        onClose={closeEditModal}
        onSuccess={handleEditSuccess}
      />
      <DeleteAkun
        muhafiz={deletingMuhafiz}
        isOpen={isDeleteOpen}
        onClose={closeDeleteModal}
        onSuccess={handleDeleteSuccess}
      />
    </div>
  );
}
