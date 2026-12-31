import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Plus,
  Download,
  Trash2,
  Edit,
  ArrowLeft,
  Calendar,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
import { useHariLiburList } from "../api/queries/useAkademikQueries";
import { useAkademikMutations } from "../api/mutations/useAkademikMutations";
import { HariLiburForm } from "../components/HariLiburForm";
import { NationalHolidaysImportModal } from "../components/NationalHolidaysImportModal";
import { formatDateOnlyId } from "../utils/date";
import { usePermission } from "@/lib/hooks/usePermission";
import type {
  HariLibur,
  CreateHariLiburPayload,
  UpdateHariLiburPayload,
  NationalHolidayItem,
} from "../types";

export function HariLiburPage() {
  const canManageAkademik = usePermission("akademik:manage");
  const currentYear = new Date().getFullYear();
  const yearOptions = useMemo(
    () => [currentYear - 1, currentYear, currentYear + 1, currentYear + 2],
    [currentYear]
  );
  const [selectedYear, setSelectedYear] = useState<string>(currentYear.toString());

  const yearParam = selectedYear === "all" ? undefined : parseInt(selectedYear, 10);
  const {
    data: hariLiburList = [],
    isLoading,
    isError,
    refetch,
  } = useHariLiburList(yearParam);

  const {
    createHariLiburMutation,
    updateHariLiburMutation,
    deleteHariLiburMutation,
    importHariLiburMutation,
  } = useAkademikMutations();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingLibur, setEditingLibur] = useState<HariLibur | null>(null);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [liburToDelete, setLiburToDelete] = useState<HariLibur | null>(null);

  const handleCreate = () => {
    setIsImportOpen(false);
    setEditingLibur(null);
    setIsFormOpen(true);
  };

  const handleEdit = (item: HariLibur) => {
    setIsImportOpen(false);
    setEditingLibur(item);
    setIsFormOpen(true);
  };

  const handleOpenImport = () => {
    setIsFormOpen(false);
    setEditingLibur(null);
    setIsImportOpen((prev) => !prev);
  };

  const handleSubmit = async (
    payload: CreateHariLiburPayload | UpdateHariLiburPayload
  ) => {
    if (editingLibur) {
      await updateHariLiburMutation.mutateAsync({
        id: editingLibur.id_libur,
        payload,
      });
    } else {
      await createHariLiburMutation.mutateAsync(payload as CreateHariLiburPayload);
    }
  };

  const handleConfirmDelete = async () => {
    if (!liburToDelete) return;
    try {
      await deleteHariLiburMutation.mutateAsync(liburToDelete.id_libur);
    } catch {
      // Error toast handled by mutation onError
    } finally {
      setLiburToDelete(null);
    }
  };

  const handleImport = async (items: NationalHolidayItem[]) => {
    await importHariLiburMutation.mutateAsync(items);
  };

  // Sort by date ascending
  const sortedList = useMemo(() => {
    return [...hariLiburList].sort((a, b) => a.tanggal.localeCompare(b.tanggal));
  }, [hariLiburList]);

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            to="/kepala-muhafidz/akademik"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground mb-1"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Kembali ke Kalender Akademik
          </Link>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Kelola Hari Libur
          </h1>
          <p className="text-sm text-muted-foreground mt-1 max-w-[65ch]">
            Daftar hari libur lembaga, cuti bersama, dan hari libur nasional yang otomatis tampil pada kalender akademik.
          </p>
        </div>

        {canManageAkademik && (
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="outline"
              size="sm"
              onClick={handleOpenImport}
              className="gap-2"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Import Libur Nasional
            </Button>

            <Button size="sm" onClick={handleCreate} className="gap-2">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Tambah Hari Libur
            </Button>
          </div>
        )}
      </div>

      {/* Inline Forms */}
      {canManageAkademik && (
        <>
          <HariLiburForm
            inline
            open={isFormOpen}
            onOpenChange={setIsFormOpen}
            initialData={editingLibur}
            onSubmit={handleSubmit}
            isSubmitting={
              createHariLiburMutation.isPending || updateHariLiburMutation.isPending
            }
          />

          <NationalHolidaysImportModal
            inline
            open={isImportOpen}
            onOpenChange={setIsImportOpen}
            onImport={handleImport}
            isImporting={importHariLiburMutation.isPending}
            existingHolidays={hariLiburList}
          />
        </>
      )}

      {/* Table Card */}
      <Card className="shadow-sm">
        <CardHeader className="pb-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <CardTitle className="text-base font-semibold">
              Daftar Hari Libur {selectedYear !== "all" ? `Tahun ${selectedYear}` : ""}
            </CardTitle>
            <CardDescription className="text-xs">
              Hari libur yang dicatat di sini otomatis ditandai pada kalender visual akademik.
            </CardDescription>
          </div>
          <Select value={selectedYear} onValueChange={setSelectedYear}>
            <SelectTrigger className="w-36 h-9" aria-label="Filter tahun hari libur">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Tahun</SelectItem>
              {yearOptions.map((yr) => (
                <SelectItem key={yr} value={yr.toString()}>
                  {yr}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardHeader>

        <CardContent>
          {isLoading ? (
            <div className="space-y-2.5 py-2">
              <Skeleton className="h-10 w-full rounded-md" />
              <Skeleton className="h-10 w-full rounded-md" />
              <Skeleton className="h-10 w-full rounded-md" />
            </div>
          ) : isError ? (
            <div className="text-center py-12 space-y-3">
              <p className="text-sm text-destructive font-medium">
                Gagal memuat daftar hari libur.
              </p>
              <Button variant="outline" size="sm" onClick={() => refetch()}>
                Coba Lagi
              </Button>
            </div>
          ) : sortedList.length === 0 ? (
            <div className="text-center py-12 px-4 space-y-3 border border-dashed rounded-lg bg-muted/20">
              <Calendar className="h-10 w-10 text-muted-foreground/50 mx-auto" aria-hidden="true" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-foreground">
                  Belum Ada Hari Libur Tercatat
                </p>
                <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                  Impor daftar hari libur nasional Indonesia sekaligus agar jadwal halaqah dan absensi menyesuaikan otomatis.
                </p>
              </div>
              {canManageAkademik && (
                <div className="flex flex-wrap justify-center gap-2 pt-1">
                  <Button size="sm" onClick={handleOpenImport} className="gap-2">
                    <Download className="h-4 w-4" aria-hidden="true" />
                    Import Libur Nasional
                  </Button>
                  <Button variant="outline" size="sm" onClick={handleCreate} className="gap-2">
                    <Plus className="h-4 w-4" aria-hidden="true" />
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
                    <TableHead className="w-12 text-center text-xs font-medium">#</TableHead>
                    <TableHead className="text-xs font-medium">Hari &amp; Tanggal</TableHead>
                    <TableHead className="text-xs font-medium">Keterangan</TableHead>
                    <TableHead className="w-24 text-right text-xs font-medium">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedList.map((item, idx) => {
                    const formattedDate = formatDateOnlyId(item.tanggal, {
                      weekday: "long",
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    });

                    return (
                      <TableRow key={item.id_libur}>
                        <TableCell className="text-center font-medium text-xs text-muted-foreground tabular-nums">
                          {idx + 1}
                        </TableCell>
                        <TableCell className="font-medium text-sm text-foreground">
                          {formattedDate}
                        </TableCell>
                        <TableCell className="text-sm text-foreground">
                          {item.keterangan}
                        </TableCell>
                        <TableCell className="text-right">
                          {canManageAkademik ? (
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-muted-foreground hover:text-foreground"
                                aria-label={`Edit hari libur ${item.keterangan}`}
                                onClick={() => handleEdit(item)}
                              >
                                <Edit className="h-3.5 w-3.5" aria-hidden="true" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                aria-label={`Hapus hari libur ${item.keterangan}`}
                                onClick={() => setLiburToDelete(item)}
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

      {/* Delete Confirmation */}
      <AlertDialog
        open={!!liburToDelete}
        onOpenChange={(open) => !open && setLiburToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Hari Libur?</AlertDialogTitle>
            <AlertDialogDescription>
              Hari libur <strong>&ldquo;{liburToDelete?.keterangan}&rdquo;</strong> akan dihapus dari kalender akademik.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteHariLiburMutation.isPending}>
              Batal
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteHariLiburMutation.isPending}
              onClick={handleConfirmDelete}
            >
              {deleteHariLiburMutation.isPending ? "Menghapus..." : "Hapus"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default HariLiburPage;
