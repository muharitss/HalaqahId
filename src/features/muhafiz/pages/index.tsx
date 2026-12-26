import { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/features/auth/components/auth-provider";
import { usePermission } from "@/lib/hooks/usePermission";
import { Term } from "@/components/ui/Term";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Users, CalendarCheck, ClipboardList, Search, Calendar as CalendarIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";
import { id } from "date-fns/locale";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";

// Hooks & Components
import { useMuhafiz, BuatAkun, DaftarAkun, EditAkun, DeleteAkun, RekapAbsensiAsatidz, InputAbsensiAsatidz } from "../modules";
import { AccessDenied } from "../components/AccessDenied";
import { isKepalaRole } from "@/types/domain/enums";
import { type Muhafiz } from "../types";
import { type SesiHalaqah } from "@/types/domain/sesi-halaqah";
import { useTerminology } from "@/hooks/useTerminology";

export default function KelolaMuhafizPage() {
  const { user } = useAuth();
  const canManageMuhafiz = usePermission("muhafiz:manage");
  const labelMuhafiz = useTerminology("MUHAFIZ");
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

    // Absensi States & Actions
    selectedDate,
    setSelectedDate,
    selectedSesi,
    setSelectedSesi,
    sesiList,
    attendanceMap,
    submittedAttendance,
    handleStatusChange,
    handleSaveAllAbsensi,
    isSubmitting,
  } = useMuhafiz();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [showAll, setShowAll] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  // Reset page when search term changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  const filteredMuhafizList = useMemo(() => {
    return muhafizList.filter((m: Muhafiz) => {
      if (!selectedSesi) return true;
      const sesiList = m.halaqah?.sesi_halaqahs || m.halaqah?.halaqah_sesi;
      return sesiList?.some((s: { id_sesi: number }) => s.id_sesi === selectedSesi) ?? false;
    });
  }, [muhafizList, selectedSesi]);

  const filteredMuhafiz = useMemo(() => {
    return muhafizList.filter((m: Muhafiz) =>
      m.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.email.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [muhafizList, searchTerm]);

  const totalPages = useMemo(() => Math.max(1, Math.ceil(filteredMuhafiz.length / 10)), [filteredMuhafiz.length]);
  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const displayedMuhafiz = useMemo(() => {
    return showAll
      ? filteredMuhafiz
      : filteredMuhafiz.slice((currentPage - 1) * 10, currentPage * 10);
  }, [filteredMuhafiz, showAll, currentPage]);

  if (!user || !isKepalaRole(user.role)) return <AccessDenied />;

  return (
    <div className="w-full space-y-6">
      
      {/* ── HEADER ──────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground mb-0">
            Kelola <Term code="MUHAFIZ" />
          </h3>
          <p className="text-sm text-muted-foreground mt-1 mb-0">
            Kelola data akun {labelMuhafiz.toLowerCase()}, monitoring absensi, serta rekap keaktifan mengajar.
          </p>
        </div>
        {canManageMuhafiz && (
          <div className="flex items-center gap-2">
            <BuatAkun open={isCreateOpen} onOpenChange={setIsCreateOpen} onSuccess={handleCreateSuccess} />
          </div>
        )}
      </div>

      <Tabs defaultValue="daftar" className="w-full space-y-6">
        <TabsList className="flex w-full items-center justify-start overflow-x-auto overflow-y-hidden bg-muted/50 p-1 md:grid md:grid-cols-3 md:max-w-[550px] scrollbar-hide h-auto">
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
            <span>Monitoring</span>
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: DAFTAR AKUN */}
        <TabsContent value="daftar" className="mt-0 outline-none">
          <div className="border rounded-xl overflow-hidden bg-card shadow-sm">
            <div className="p-4 sm:p-6 border-b flex flex-col sm:flex-row justify-between items-center gap-4">
              <div className="relative w-full sm:w-72">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input 
                  placeholder="Cari nama atau email..." 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>
            
            <DaftarAkun
              muhafizList={displayedMuhafiz}
              isLoading={isLoading}
              canManage={canManageMuhafiz}
              onEditClick={openEditModal}
              onDeleteClick={openDeleteModal}
              onImpersonateClick={handleImpersonate}
              onCreateClick={() => setIsCreateOpen(true)}
            />

            {/* Pagination Section */}
            {!isLoading && (filteredMuhafiz.length > 10 || showAll) && (
              <div className="p-4 border-t flex flex-col sm:flex-row items-center justify-between gap-4 bg-muted/10">
                <div className="text-xs text-muted-foreground">
                  {showAll ? (
                    <span>Menampilkan semua <strong>{filteredMuhafiz.length}</strong> {labelMuhafiz.toLowerCase()}</span>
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
                        onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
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
                        onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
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

        {/* TAB 2: INPUT ABSENSI (100% IDENTIK LAYOUTNYA) */}
        <TabsContent value="input" className="space-y-6 mt-0">
          <div className="flex flex-col md:flex-row md:items-center justify-end gap-4">
            <Select
              value={selectedSesi ? selectedSesi.toString() : ""}
              onValueChange={(val) => setSelectedSesi(Number(val))}
              disabled={isLoading || sesiList.length === 0}
            >
              <SelectTrigger className="w-full md:w-60 border-primary/20 hover:border-primary">
                <SelectValue placeholder="Pilih Sesi" />
              </SelectTrigger>
              <SelectContent>
                {sesiList.map((sesi: SesiHalaqah) => (
                  <SelectItem key={sesi.id_sesi} value={sesi.id_sesi.toString()}>
                    {sesi.nama_sesi} ({sesi.jam_mulai} - {sesi.jam_selesai})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className="w-full md:w-60 justify-start text-left font-normal border-primary/20 hover:border-primary">
                  <CalendarIcon className="mr-2 h-4 w-4 text-primary" />
                  {format(new Date(selectedDate), "dd MMMM yyyy", { locale: id })}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="end">
                <Calendar
                  mode="single"
                  selected={new Date(selectedDate)}
                  onSelect={(date) => {
                    if (date) {
                      const year = date.getFullYear();
                      const month = String(date.getMonth() + 1).padStart(2, '0');
                      const day = String(date.getDate()).padStart(2, '0');
                      setSelectedDate(`${year}-${month}-${day}`);
                    }
                  }}
                  disabled={(date) => date > new Date()}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>

          <div className="min-h-75">
            {isLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : (
              <InputAbsensiAsatidz
                muhafizList={filteredMuhafizList}
                attendanceMap={attendanceMap}
                submittedAttendance={submittedAttendance} 
                onStatusChange={handleStatusChange}
              />
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t pt-6">
            <p className="text-sm text-muted-foreground italic text-center sm:text-left">
              * Pastikan semua data benar. Klik status kembali untuk mengubah absensi yang sudah tercatat.
            </p>
            <Button 
              onClick={handleSaveAllAbsensi} 
              disabled={isSubmitting || isLoading || muhafizList.length === 0}
              className="w-full sm:w-auto px-10 h-11"
            >
              {isSubmitting ? "Menyimpan..." : "Simpan / Update Absensi"}
            </Button>
          </div>
        </TabsContent>

        {/* TAB 3: REKAP */}
        <TabsContent value="monitoring" className="space-y-6 mt-0">
          <RekapAbsensiAsatidz muhafizList={muhafizList} sesiList={sesiList} />
        </TabsContent>
      </Tabs>

      {/* MODALS */}
      <EditAkun muhafiz={editingMuhafiz} isOpen={isEditOpen} onClose={closeEditModal} onSuccess={handleEditSuccess} />
      <DeleteAkun muhafiz={deletingMuhafiz} isOpen={isDeleteOpen} onClose={closeDeleteModal} onSuccess={handleDeleteSuccess} />
    </div>
  );
}
