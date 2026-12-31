import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  CalendarDays,
  Plus,
  CalendarCheck,
  CheckCircle2,
  Trash2,
  Edit,
  Clock,
  BookOpen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
import { SetupReadinessChecklist } from "@/features/onboarding";
import { useTahunAjaranList } from "../api/queries/useAkademikQueries";
import { useAkademikMutations } from "../api/mutations/useAkademikMutations";
import { TahunAjaranForm } from "../components/TahunAjaranForm";
import { SemesterForm } from "../components/SemesterForm";
import { AkademikCalendarView } from "../components/AkademikCalendarView";
import { formatDateOnlyId, getLocalDateStr } from "../utils/date";
import { buildDefaultSemestersForYear } from "../utils/academic-helpers";
import { usePermission } from "@/lib/hooks/usePermission";
import { useQueryClient } from "@tanstack/react-query";
import type {
  TahunAjaran,
  Semester,
  CreateTahunAjaranPayload,
  UpdateTahunAjaranPayload,
  CreateSemesterPayload,
  UpdateSemesterPayload,
} from "../types";

export function KalenderAkademikPage() {
  const queryClient = useQueryClient();
  const canManageAkademik = usePermission("akademik:manage");
  const {
    data: tahunAjaranList = [],
    isLoading: isLoadingTA,
    isError: isErrorTA,
    refetch: refetchTA,
  } = useTahunAjaranList();

  const {
    createTahunAjaranMutation,
    updateTahunAjaranMutation,
    setAktifTahunAjaranMutation,
    deleteTahunAjaranMutation,
    createSemesterMutation,
    updateSemesterMutation,
    deleteSemesterMutation,
  } = useAkademikMutations();

  // Inline states for Tahun Ajaran
  const [isTAFormOpen, setIsTAFormOpen] = useState(false);
  const [editingTA, setEditingTA] = useState<TahunAjaran | null>(null);
  const [taToDelete, setTaToDelete] = useState<TahunAjaran | null>(null);

  // Inline states for Semester (scoped to parent Tahun Ajaran card)
  const [selectedTAForSemester, setSelectedTAForSemester] = useState<number | null>(null);
  const [editingSemester, setEditingSemester] = useState<Semester | null>(null);
  const [semesterToDelete, setSemesterToDelete] = useState<{
    idTahunAjaran: number;
    semester: Semester;
  } | null>(null);
  const [autoSplittingTAId, setAutoSplittingTAId] = useState<number | null>(null);

  const activeTahunAjaran = useMemo(
    () => tahunAjaranList.find((ta) => ta.is_aktif) || null,
    [tahunAjaranList]
  );

  const formatDate = (dateString?: string | null) => {
    if (!dateString) return "-";
    return formatDateOnlyId(dateString);
  };

  const handleCreateTA = () => {
    setEditingTA(null);
    setIsTAFormOpen(true);
  };

  const handleEditTA = (ta: TahunAjaran) => {
    setEditingTA(ta);
    setIsTAFormOpen(true);
  };

  const handleSubmitTA = async (
    payload: CreateTahunAjaranPayload | UpdateTahunAjaranPayload
  ) => {
    if (editingTA) {
      await updateTahunAjaranMutation.mutateAsync({
        id: editingTA.id_tahun_ajaran,
        payload,
      });
    } else {
      await createTahunAjaranMutation.mutateAsync(payload as CreateTahunAjaranPayload);
    }
    void queryClient.invalidateQueries({ queryKey: ["onboarding-readiness"] });
  };

  const handleConfirmDeleteTA = async () => {
    if (!taToDelete) return;
    try {
      await deleteTahunAjaranMutation.mutateAsync(taToDelete.id_tahun_ajaran);
      void queryClient.invalidateQueries({ queryKey: ["onboarding-readiness"] });
    } catch {
      // Toast handled by mutation onError
    } finally {
      setTaToDelete(null);
    }
  };

  const handleSetAktif = async (id: number) => {
    try {
      await setAktifTahunAjaranMutation.mutateAsync(id);
      void queryClient.invalidateQueries({ queryKey: ["onboarding-readiness"] });
    } catch {
      // Toast handled by mutation onError
    }
  };

  const handleAddSemester = (idTA: number) => {
    setSelectedTAForSemester(idTA);
    setEditingSemester(null);
  };

  const handleEditSemester = (idTA: number, sem: Semester) => {
    setSelectedTAForSemester(idTA);
    setEditingSemester(sem);
  };

  const handleCloseSemesterForm = (open: boolean) => {
    if (!open) {
      setSelectedTAForSemester(null);
      setEditingSemester(null);
    }
  };

  const handleSubmitSemester = async (
    payload: CreateSemesterPayload | UpdateSemesterPayload
  ) => {
    if (!selectedTAForSemester) return;
    if (editingSemester) {
      await updateSemesterMutation.mutateAsync({
        idTahunAjaran: selectedTAForSemester,
        idSemester: editingSemester.id_semester,
        payload,
      });
    } else {
      await createSemesterMutation.mutateAsync({
        idTahunAjaran: selectedTAForSemester,
        payload: payload as CreateSemesterPayload,
      });
    }
  };

  const handleAutoSplitSemesters = async (ta: TahunAjaran) => {
    const defaults = buildDefaultSemestersForYear(ta.tanggal_mulai, ta.tanggal_selesai);
    if (defaults.length === 0) return;
    setAutoSplittingTAId(ta.id_tahun_ajaran);
    try {
      for (const sem of defaults) {
        await createSemesterMutation.mutateAsync({
          idTahunAjaran: ta.id_tahun_ajaran,
          payload: sem,
        });
      }
    } catch {
      // Error toast handled by mutation onError
    } finally {
      setAutoSplittingTAId(null);
    }
  };

  const handleConfirmDeleteSemester = async () => {
    if (!semesterToDelete) return;
    try {
      await deleteSemesterMutation.mutateAsync({
        idTahunAjaran: semesterToDelete.idTahunAjaran,
        idSemester: semesterToDelete.semester.id_semester,
      });
    } catch {
      // Toast handled by mutation onError
    } finally {
      setSemesterToDelete(null);
    }
  };

  return (
    <div className="w-full space-y-6">
      <SetupReadinessChecklist hideWhenReady defaultCollapsed />

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Kalender Akademik
          </h1>
          <p className="text-sm text-muted-foreground mt-1 max-w-[65ch]">
            Kelola tahun ajaran, pembagian semester, dan pantau jadwal visual kalender lembaga.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <Button asChild variant="outline" size="sm" className="gap-2">
            <Link to="/kepala-muhafidz/akademik/hari-libur">
              <CalendarCheck className="h-4 w-4" aria-hidden="true" />
              Hari Libur
            </Link>
          </Button>

          {canManageAkademik && (
            <Button size="sm" onClick={handleCreateTA} className="gap-2">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Tambah Tahun Ajaran
            </Button>
          )}
        </div>
      </div>

      {/* Inline Tahun Ajaran Form Panel */}
      {canManageAkademik && (
        <TahunAjaranForm
          inline
          open={isTAFormOpen}
          onOpenChange={setIsTAFormOpen}
          initialData={editingTA}
          onSubmit={handleSubmitTA}
          isSubmitting={
            createTahunAjaranMutation.isPending || updateTahunAjaranMutation.isPending
          }
        />
      )}

      {/* Main Tabs */}
      <Tabs defaultValue="tahun-ajaran" className="space-y-4">
        <TabsList className="bg-muted p-1 rounded-lg">
          <TabsTrigger value="tahun-ajaran" className="gap-2 text-xs">
            Tahun Ajaran &amp; Semester
          </TabsTrigger>
          <TabsTrigger value="kalender-visual" className="gap-2 text-xs">
            Kalender Visual
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: TAHUN AJARAN & SEMESTER */}
        <TabsContent value="tahun-ajaran" className="space-y-4">
          {isLoadingTA ? (
            <div className="space-y-4">
              <Skeleton className="h-36 w-full rounded-xl" />
              <Skeleton className="h-36 w-full rounded-xl" />
            </div>
          ) : isErrorTA ? (
            <Card className="text-center py-12 shadow-sm">
              <CardContent className="space-y-3">
                <p className="text-sm text-destructive font-medium">
                  Gagal memuat data tahun ajaran.
                </p>
                <Button variant="outline" size="sm" onClick={() => refetchTA()}>
                  Coba Lagi
                </Button>
              </CardContent>
            </Card>
          ) : tahunAjaranList.length === 0 ? (
            <Card className="text-center py-12 shadow-sm border-dashed">
              <CardContent className="space-y-3">
                <div className="h-12 w-12 rounded-full bg-muted text-muted-foreground flex items-center justify-center mx-auto">
                  <CalendarDays className="h-6 w-6" aria-hidden="true" />
                </div>
                <h2 className="font-semibold text-lg text-foreground">
                  Belum Ada Tahun Ajaran
                </h2>
                <p className="text-sm text-muted-foreground max-w-md mx-auto">
                  Mulai dengan menambahkan tahun ajaran aktif untuk mengorganisasi semester, rapor, dan kalender halaqah. Gunakan tombol isi otomatis di form agar cepat.
                </p>
                {canManageAkademik && (
                  <Button onClick={handleCreateTA} size="sm" className="mt-2 gap-1.5">
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Tambah Tahun Ajaran Pertama
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {tahunAjaranList.map((ta) => {
                const semesters = ta.semesters || [];
                const isEditingThisTASemester = selectedTAForSemester === ta.id_tahun_ajaran;

                return (
                  <Card key={ta.id_tahun_ajaran} className="shadow-sm">
                    <CardHeader className="pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 space-y-0">
                      <div className="flex items-center gap-3">
                        <div
                          className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 ${
                            ta.is_aktif
                              ? "bg-muted text-primary"
                              : "bg-muted/60 text-muted-foreground"
                          }`}
                        >
                          <CalendarDays className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <CardTitle className="text-base font-semibold">
                              {ta.nama}
                            </CardTitle>
                            {ta.is_aktif ? (
                              <Badge variant="default" className="font-medium text-[11px] py-0.5 gap-1">
                                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                                Aktif
                              </Badge>
                            ) : canManageAkademik ? (
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-6 text-[11px] px-2 text-muted-foreground hover:text-foreground"
                                onClick={() => handleSetAktif(ta.id_tahun_ajaran)}
                                disabled={setAktifTahunAjaranMutation.isPending}
                              >
                                Jadikan Aktif
                              </Button>
                            ) : (
                              <Badge variant="outline" className="text-[11px]">
                                Nonaktif
                              </Badge>
                            )}
                          </div>
                          <CardDescription className="text-xs flex items-center gap-1.5 text-muted-foreground mt-0.5">
                            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>
                              {formatDate(ta.tanggal_mulai)} – {formatDate(ta.tanggal_selesai)}
                            </span>
                            <span className="text-muted-foreground/60">•</span>
                            <span>{semesters.length} Semester</span>
                          </CardDescription>
                        </div>
                      </div>

                      {canManageAkademik && (
                        <div className="flex items-center gap-1.5 self-end sm:self-auto">
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-8 gap-1.5 text-xs"
                            onClick={() => handleAddSemester(ta.id_tahun_ajaran)}
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            Tambah Semester
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-foreground"
                            aria-label={`Edit tahun ajaran ${ta.nama}`}
                            title="Edit Tahun Ajaran"
                            onClick={() => handleEditTA(ta)}
                          >
                            <Edit className="h-3.5 w-3.5" aria-hidden="true" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-destructive"
                            aria-label={`Hapus tahun ajaran ${ta.nama}`}
                            title="Hapus Tahun Ajaran"
                            onClick={() => setTaToDelete(ta)}
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </Button>
                        </div>
                      )}
                    </CardHeader>

                    <CardContent className="pt-3">
                      {canManageAkademik && isEditingThisTASemester && (
                        <SemesterForm
                          inline
                          open={isEditingThisTASemester}
                          onOpenChange={handleCloseSemesterForm}
                          initialData={editingSemester}
                          parentBounds={{
                            nama: ta.nama,
                            tanggal_mulai: ta.tanggal_mulai,
                            tanggal_selesai: ta.tanggal_selesai,
                          }}
                          onSubmit={handleSubmitSemester}
                          isSubmitting={
                            createSemesterMutation.isPending ||
                            updateSemesterMutation.isPending
                          }
                        />
                      )}

                      {semesters.length === 0 ? (
                        <div className="text-center py-8 px-4 text-xs text-muted-foreground bg-muted/20 rounded-lg border border-dashed flex flex-col items-center justify-center gap-3">
                          <BookOpen className="h-6 w-6 text-muted-foreground/50" aria-hidden="true" />
                          <span className="max-w-md">
                            Belum ada semester pada tahun ajaran ini. Buat pembagian Semester Ganjil &amp; Genap otomatis dalam sekali klik atau tambahkan manual.
                          </span>
                          {canManageAkademik && (
                            <div className="flex flex-wrap justify-center gap-2">
                              <Button
                                size="sm"
                                className="h-8 text-xs gap-1.5"
                                disabled={autoSplittingTAId === ta.id_tahun_ajaran}
                                onClick={() => handleAutoSplitSemesters(ta)}
                              >
                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                {autoSplittingTAId === ta.id_tahun_ajaran
                                  ? "Membuat Semester..."
                                  : "Buat Semester Ganjil & Genap Otomatis"}
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-8 text-xs"
                                onClick={() => handleAddSemester(ta.id_tahun_ajaran)}
                              >
                                Tambah Manual
                              </Button>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="rounded-lg border overflow-x-auto">
                          <Table>
                            <TableHeader className="bg-muted/40">
                              <TableRow className="hover:bg-transparent">
                                <TableHead className="w-12 text-center text-xs font-medium text-muted-foreground">
                                  #
                                </TableHead>
                                <TableHead className="text-xs font-medium text-muted-foreground">
                                  Nama Semester
                                </TableHead>
                                <TableHead className="text-xs font-medium text-muted-foreground">
                                  Tanggal Mulai
                                </TableHead>
                                <TableHead className="text-xs font-medium text-muted-foreground">
                                  Tanggal Selesai
                                </TableHead>
                                <TableHead className="text-xs font-medium text-muted-foreground">
                                  Status
                                </TableHead>
                                <TableHead className="w-24 text-right text-xs font-medium text-muted-foreground">
                                  Aksi
                                </TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {semesters.map((sem, idx) => {
                                const today = getLocalDateStr();
                                const sStart = sem.tanggal_mulai ? sem.tanggal_mulai.slice(0, 10) : "";
                                const sEnd = sem.tanggal_selesai ? sem.tanggal_selesai.slice(0, 10) : "";
                                const isCurrent = sStart && sEnd && today >= sStart && today <= sEnd;
                                const isPast = sEnd && today > sEnd;

                                return (
                                  <TableRow key={sem.id_semester} className="hover:bg-muted/10">
                                    <TableCell className="text-center font-medium text-xs text-muted-foreground tabular-nums">
                                      {idx + 1}
                                    </TableCell>
                                    <TableCell className="font-medium text-sm text-foreground">
                                      {sem.nama}
                                    </TableCell>
                                    <TableCell className="text-xs text-muted-foreground">
                                      {formatDate(sem.tanggal_mulai)}
                                    </TableCell>
                                    <TableCell className="text-xs text-muted-foreground">
                                      {formatDate(sem.tanggal_selesai)}
                                    </TableCell>
                                    <TableCell>
                                      {ta.is_aktif && isCurrent ? (
                                        <Badge variant="default" className="text-[11px] font-medium py-0.5">
                                          Sedang Berjalan
                                        </Badge>
                                      ) : isPast ? (
                                        <Badge variant="secondary" className="text-[11px]">
                                          Selesai
                                        </Badge>
                                      ) : (
                                        <Badge variant="outline" className="text-[11px]">
                                          Mendatang
                                        </Badge>
                                      )}
                                    </TableCell>
                                    <TableCell className="text-right">
                                      {canManageAkademik ? (
                                        <div className="flex items-center justify-end gap-1">
                                          <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-7 w-7 text-muted-foreground hover:text-foreground"
                                            aria-label={`Edit semester ${sem.nama}`}
                                            title="Edit Semester"
                                            onClick={() =>
                                              handleEditSemester(ta.id_tahun_ajaran, sem)
                                            }
                                          >
                                            <Edit className="h-3.5 w-3.5" aria-hidden="true" />
                                          </Button>
                                          <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-7 w-7 text-muted-foreground hover:text-destructive"
                                            aria-label={`Hapus semester ${sem.nama}`}
                                            title="Hapus Semester"
                                            onClick={() =>
                                              setSemesterToDelete({
                                                idTahunAjaran: ta.id_tahun_ajaran,
                                                semester: sem,
                                              })
                                            }
                                          >
                                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                          </Button>
                                        </div>
                                      ) : (
                                        <span className="text-xs text-muted-foreground">—</span>
                                      )}
                                    </TableCell>
                                  </TableRow>
                                );
                              })}
                            </TableBody>
                          </Table>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        {/* TAB 2: KALENDER VISUAL */}
        <TabsContent value="kalender-visual" className="space-y-4">
          <AkademikCalendarView
            tahunAjaranList={tahunAjaranList}
            activeTahunAjaran={activeTahunAjaran}
          />
        </TabsContent>
      </Tabs>

      {/* Delete Tahun Ajaran Confirmation */}
      <AlertDialog
        open={!!taToDelete}
        onOpenChange={(open) => !open && setTaToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Tahun Ajaran?</AlertDialogTitle>
            <AlertDialogDescription>
              Tahun ajaran <strong>&ldquo;{taToDelete?.nama}&rdquo;</strong> beserta daftar semesternya akan dinonaktifkan. Pastikan tahun ajaran ini tidak sedang aktif dan tidak memiliki data rapor.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteTahunAjaranMutation.isPending}>
              Batal
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteTahunAjaranMutation.isPending}
              onClick={handleConfirmDeleteTA}
            >
              {deleteTahunAjaranMutation.isPending ? "Menghapus..." : "Hapus"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Semester Confirmation */}
      <AlertDialog
        open={!!semesterToDelete}
        onOpenChange={(open) => !open && setSemesterToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Semester?</AlertDialogTitle>
            <AlertDialogDescription>
              Semester <strong>&ldquo;{semesterToDelete?.semester.nama}&rdquo;</strong> akan dihapus dari tahun ajaran terkait.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteSemesterMutation.isPending}>
              Batal
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteSemesterMutation.isPending}
              onClick={handleConfirmDeleteSemester}
            >
              {deleteSemesterMutation.isPending ? "Menghapus..." : "Hapus"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default KalenderAkademikPage;
