import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { AlertCircle, CheckCheck, MessageSquare, RotateCcw } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { type AbsensiStatusType } from "../validation/absensi.schema";
import { useAbsensi } from "./absensi-provider";
import { Term } from "@/components/ui/Term";
import { useTerminology } from "@/hooks/useTerminology";

const STATUS_PILLS: Array<{
  value: AbsensiStatusType;
  short: string;
  label: string;
  activeClass: string;
}> = [
  {
    value: "HADIR",
    short: "H",
    label: "Hadir",
    activeClass: "bg-primary text-primary-foreground border-primary hover:bg-primary/90",
  },
  {
    value: "TERLAMBAT",
    short: "T",
    label: "Terlambat",
    activeClass: "bg-amber-600 text-white border-amber-600 hover:bg-amber-600/90",
  },
  {
    value: "IZIN",
    short: "I",
    label: "Izin",
    activeClass: "bg-blue-600 text-white border-blue-600 hover:bg-blue-600/90",
  },
  {
    value: "SAKIT",
    short: "S",
    label: "Sakit",
    activeClass: "bg-purple-600 text-white border-purple-600 hover:bg-purple-600/90",
  },
  {
    value: "ALFA",
    short: "A",
    label: "Alfa",
    activeClass: "bg-destructive text-destructive-foreground border-destructive hover:bg-destructive/90",
  },
];

export function AbsensiInputTable() {
  const labelSantri = useTerminology("SANTRI");
  const labelHalaqah = useTerminology("HALAQAH");
  const [openNoteIds, setOpenNoteIds] = useState<Set<number>>(() => new Set());

  const {
    sesiSantriList: santriList,
    loadingSantri,
    isLoadingSync,
    isErrorSync,
    attendanceMap,
    submittedAttendance,
    keteranganMap,
    submittedKeterangan,
    statusSummary,
    dirtyCount,
    offlineQueuedIds,
    handleStatusChange,
    handleKeteranganChange,
    handleBulkHadir,
    handleBulkReset,
    isBulkAllHadir,
    handleSave,
    isSubmitting,
    selectedSesi,
    isDateValidForSesi,
    canWriteAbsensi,
    currentSesiObj,
  } = useAbsensi();

  const toggleNoteRow = (id: number) => {
    setOpenNoteIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  if (isLoadingSync || loadingSantri) {
    return (
      <div className="bg-card rounded-xl border shadow-sm overflow-hidden p-6 space-y-4">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    );
  }

  if (isErrorSync) {
    return (
      <div className="bg-card rounded-xl border border-destructive/30 shadow-sm p-12 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-destructive mb-4" />
        <p className="text-destructive font-medium">
          Gagal memuat data absensi untuk sesi ini.
        </p>
        <p className="text-xs text-muted-foreground mt-1">
          Silakan muat ulang halaman atau coba beberapa saat lagi.
        </p>
      </div>
    );
  }

  if (santriList.length === 0) {
    return (
      <div className="bg-card rounded-xl border shadow-sm p-12 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-muted-foreground opacity-20 mb-4" />
        <p className="text-muted-foreground font-medium">
          Tidak ada {labelSantri.toLowerCase()} di {labelHalaqah.toLowerCase()} ini.
        </p>
      </div>
    );
  }

  if (!isDateValidForSesi) {
    const hariNames = ["", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];
    const jadwalHari = currentSesiObj?.hari && currentSesiObj.hari.length > 0
      ? currentSesiObj.hari.map(h => hariNames[h]).join(", ")
      : "Tidak ada jadwal hari";

    return (
      <div className="bg-card rounded-xl border shadow-sm p-12 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-amber-500 mb-4" />
        <p className="text-amber-600 font-medium text-lg">
          Sesi {currentSesiObj?.nama_sesi} tidak dijadwalkan pada hari ini.
        </p>
        <p className="text-sm text-amber-600 mt-1">
          Jadwal sesi ini: <span className="font-bold">{jadwalHari}</span>
        </p>
        <p className="text-xs text-amber-500 mt-3">
          Silakan pilih sesi yang sesuai atau ubah tanggal.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Live summary strip */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-xs">
        <span className="font-medium text-muted-foreground mr-1">
          Ringkasan ({statusSummary.total}):
        </span>
        <Badge variant="outline" className="tabular-nums bg-primary/10 text-primary border-primary/20">
          Hadir {statusSummary.hadir}
        </Badge>
        <Badge variant="outline" className="tabular-nums bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20">
          Telat {statusSummary.terlambat}
        </Badge>
        <Badge variant="outline" className="tabular-nums bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20">
          Izin {statusSummary.izin}
        </Badge>
        <Badge variant="outline" className="tabular-nums bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/20">
          Sakit {statusSummary.sakit}
        </Badge>
        <Badge variant="outline" className="tabular-nums bg-destructive/10 text-destructive border-destructive/20">
          Alfa {statusSummary.alfa}
        </Badge>
        {statusSummary.belum > 0 && (
          <Badge variant="secondary" className="tabular-nums">
            Belum {statusSummary.belum}
          </Badge>
        )}
        <span className="ml-auto hidden sm:inline text-[11px] text-muted-foreground">
          Ketuk H/T/I/S/A untuk mencatat cepat
        </span>
      </div>

      <div className="bg-card rounded-xl border shadow-sm overflow-hidden">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead className="font-bold">Nama <Term code="SANTRI" /></TableHead>
              <TableHead className="text-right pr-3 font-bold">
                <div className="flex items-center justify-end gap-2" data-tour="absensi-bulk-action">
                  {canWriteAbsensi && (
                    isBulkAllHadir || dirtyCount > 0 ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleBulkReset}
                        className="h-7 px-2 text-xs text-muted-foreground hover:text-destructive gap-1.5"
                        title="Batalkan semua perubahan draft"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Reset Draft
                      </Button>
                    ) : null
                  )}
                  {canWriteAbsensi && statusSummary.belum > 0 && !isBulkAllHadir && (
                    <Button
                      variant="default"
                      size="sm"
                      onClick={handleBulkHadir}
                      disabled={santriList.length === 0 || !isDateValidForSesi || !selectedSesi}
                      className="h-7 px-3 text-xs font-semibold gap-1.5"
                      title={`Tandai semua ${labelSantri.toLowerCase()} yang belum tercatat sebagai HADIR`}
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      Hadir Semua
                    </Button>
                  )}
                </div>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {santriList.map((s) => {
              const dbStatus = submittedAttendance[s.id_santri];
              const isSubmitted = !!dbStatus;

              const draftStatus = attendanceMap[s.id_santri];
              const hasDraftNote = Object.prototype.hasOwnProperty.call(keteranganMap, s.id_santri);
              const isEditing = !!draftStatus || hasDraftNote;
              const isOfflineQueued = offlineQueuedIds.has(s.id_santri);
              const activeStatus = draftStatus || dbStatus || null;
              const noteValue = hasDraftNote
                ? keteranganMap[s.id_santri]
                : submittedKeterangan[s.id_santri] ?? "";
              const isNoteOpen = openNoteIds.has(s.id_santri) || Boolean(noteValue);

              return (
                <TableRow
                  key={s.id_santri}
                  className={cn(isSubmitted && !isEditing ? "bg-muted/[0.15]" : "")}
                >
                  <TableCell className="py-3 align-top">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-sm md:text-base">
                          {s.nama_santri}
                        </span>

                        {isEditing && (
                          <Badge
                            variant="outline"
                            className="h-5 text-[9px] bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-900/30 font-bold uppercase"
                          >
                            Draft
                          </Badge>
                        )}
                        {isSubmitted && !isEditing && !isOfflineQueued && (
                          <Badge
                            variant="outline"
                            className="h-5 text-[9px] bg-primary/10 text-primary border-primary/20 font-bold uppercase"
                          >
                            Tercatat
                          </Badge>
                        )}
                        {isSubmitted && !isEditing && isOfflineQueued && (
                          <Badge
                            variant="outline"
                            className="h-5 text-[9px] bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/20 dark:text-sky-400 dark:border-sky-900/30 font-bold uppercase"
                          >
                            Menunggu Sync
                          </Badge>
                        )}
                      </div>

                      {isNoteOpen && (
                        <Input
                          value={noteValue}
                          onChange={(e) => handleKeteranganChange(s.id_santri, e.target.value)}
                          placeholder="Catatan singkat (mis. terlambat 10 mnt, ke klinik)..."
                          maxLength={200}
                          disabled={!canWriteAbsensi}
                          className="h-8 max-w-sm text-xs"
                          aria-label={`Catatan absensi ${s.nama_santri}`}
                        />
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-right py-3 align-top">
                    <div className="flex items-center justify-end gap-1.5">
                      <div
                        className="inline-flex items-center rounded-md border border-border bg-background p-0.5 gap-0.5"
                        role="group"
                        aria-label={`Status kehadiran ${s.nama_santri}`}
                      >
                        {STATUS_PILLS.map((pill) => {
                          const isActive = activeStatus === pill.value;
                          return (
                            <button
                              key={pill.value}
                              type="button"
                              disabled={!canWriteAbsensi}
                              title={pill.label}
                              aria-label={`${pill.label} untuk ${s.nama_santri}`}
                              aria-pressed={isActive}
                              onClick={() => handleStatusChange(s.id_santri, pill.value)}
                              className={cn(
                                "h-7 min-w-7 px-2 rounded-sm text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 disabled:cursor-not-allowed",
                                isActive
                                  ? pill.activeClass
                                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
                              )}
                            >
                              {pill.short}
                            </button>
                          );
                        })}
                      </div>

                      {canWriteAbsensi && (
                        <Button
                          type="button"
                          variant={noteValue ? "secondary" : "ghost"}
                          size="icon"
                          className={cn(
                            "h-8 w-8 shrink-0",
                            noteValue ? "text-foreground" : "text-muted-foreground"
                          )}
                          onClick={() => toggleNoteRow(s.id_santri)}
                          title={isNoteOpen ? "Sembunyikan catatan" : "Tambah catatan singkat"}
                          aria-label={`Catatan untuk ${s.nama_santri}`}
                        >
                          <MessageSquare className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <div className="flex flex-col md:flex-row items-center justify-between gap-4 border-t pt-5">
        <div className="flex items-start gap-2 text-muted-foreground text-xs max-w-md">
          <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
          <p>
            {canWriteAbsensi
              ? 'Pilih H (Hadir), T (Terlambat), I (Izin), S (Sakit), atau A (Alfa). Klik "Simpan Absensi" untuk menyimpan perubahan draft.'
              : "Mode lihat saja: Anda tidak memiliki izin mencatat absensi."}
          </p>
        </div>
        {canWriteAbsensi && (
          <Button
            data-tour="absensi-save-btn"
            onClick={handleSave}
            disabled={
              isSubmitting ||
              isLoadingSync ||
              loadingSantri ||
              santriList.length === 0 ||
              !selectedSesi ||
              !isDateValidForSesi ||
              dirtyCount === 0
            }
            className="w-full md:w-auto px-10 h-10 font-semibold"
          >
            {isSubmitting
              ? "Menyimpan..."
              : dirtyCount > 0
                ? `Simpan Absensi (${dirtyCount})`
                : "Simpan Absensi"}
          </Button>
        )}
      </div>
    </div>
  );
}
