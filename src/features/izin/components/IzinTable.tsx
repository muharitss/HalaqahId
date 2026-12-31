import { useState } from "react";
import { format, differenceInCalendarDays, parseISO } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Check,
  X,
  ClipboardList,
  Calendar,
  UserCheck,
  MessageSquarePlus,
  CalendarCheck2,
} from "lucide-react";
import { Term } from "@/components/ui/Term";
import { IzinStatusBadge, IzinJenisBadge } from "./IzinStatusBadge";
import {
  getIzinAbsensiSyncLabel,
  QUICK_APPROVE_NOTES,
  QUICK_REJECT_NOTES,
} from "../utils/izinHelpers";
import { StatusIzin, type IzinSantri } from "../types";

interface IzinTableProps {
  data: IzinSantri[];
  isLoading: boolean;
  canApprove: boolean;
  processingIzinId?: number | null;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
  onQuickApprove: (item: IzinSantri, catatan?: string) => void;
  onQuickReject: (item: IzinSantri, catatan?: string) => void;
}

function QuickNoteActionPopover({
  type,
  santriName,
  disabled,
  onSubmit,
  trigger,
}: {
  type: "approve" | "reject";
  santriName: string;
  disabled?: boolean;
  onSubmit: (catatan?: string) => void;
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const isApprove = type === "approve";
  const presets = isApprove ? QUICK_APPROVE_NOTES : QUICK_REJECT_NOTES;

  const handleConfirm = () => {
    onSubmit(note.trim() || undefined);
    setNote("");
    setOpen(false);
  };

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setNote("");
      }}
    >
      <PopoverTrigger asChild disabled={disabled}>
        {trigger}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-3 space-y-3">
        <div className="space-y-0.5">
          <p className="text-xs font-semibold text-foreground">
            {isApprove ? "Setujui dengan Catatan" : "Tolak Izin Santri"}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {isApprove
              ? `Izin ${santriName} akan otomatis dicatat di absensi.`
              : `Berikan alasan singkat untuk wali/ustadz ${santriName}.`}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {presets.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setNote(preset)}
              className="text-[11px] px-2 py-1 rounded-md border border-border bg-muted/50 hover:bg-muted text-foreground text-left transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              {preset}
            </button>
          ))}
        </div>

        <div className="space-y-1">
          <Textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={500}
            rows={2}
            placeholder={
              isApprove
                ? "Catatan singkat (opsional)..."
                : "Alasan penolakan (opsional)..."
            }
            className="text-xs resize-none"
            aria-label={`Catatan ${isApprove ? "persetujuan" : "penolakan"} untuk ${santriName}`}
          />
          <p className="text-[10px] text-muted-foreground text-right tabular-nums">
            {note.length}/500
          </p>
        </div>

        <div className="flex items-center justify-end gap-1.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 text-xs"
            onClick={() => setOpen(false)}
          >
            Batal
          </Button>
          <Button
            type="button"
            variant={isApprove ? "default" : "destructive"}
            size="sm"
            className="h-8 text-xs"
            disabled={disabled}
            onClick={handleConfirm}
          >
            {isApprove ? "Setujui & Sinkron" : "Tolak Izin"}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function IzinTable({
  data,
  isLoading,
  canApprove,
  processingIzinId = null,
  emptyActionLabel,
  onEmptyAction,
  onQuickApprove,
  onQuickReject,
}: IzinTableProps) {
  const parseDateOnly = (dateStr: string) => parseISO(dateStr.slice(0, 10));

  const formatDateSafe = (dateStr: string) => {
    try {
      return format(parseDateOnly(dateStr), "dd MMM yyyy", { locale: idLocale });
    } catch {
      return dateStr;
    }
  };

  const getDurationDays = (startDate: string, endDate: string) => {
    try {
      const days =
        differenceInCalendarDays(parseDateOnly(endDate), parseDateOnly(startDate)) + 1;
      return days > 0 ? days : 1;
    } catch {
      return 1;
    }
  };

  if (isLoading) {
    return (
      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <div className="p-4 space-y-3" aria-busy="true" aria-label="Memuat daftar izin">
          {[1, 2, 3, 4].map((row) => (
            <div key={row} className="grid grid-cols-12 gap-3 items-center py-2">
              <div className="col-span-3 space-y-1.5">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </div>
              <Skeleton className="col-span-1 h-6 w-14 rounded-full" />
              <Skeleton className="col-span-2 h-4 w-5/6" />
              <Skeleton className="col-span-3 h-4 w-full" />
              <Skeleton className="col-span-2 h-6 w-24 rounded-full" />
              <Skeleton className="col-span-1 h-8 w-full rounded-md" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border bg-card p-10 text-center space-y-3">
        <ClipboardList className="mx-auto h-9 w-9 text-muted-foreground/60" />
        <div className="space-y-1">
          <h3 className="font-semibold text-base text-foreground">
            Tidak ada pengajuan izin pada tampilan ini
          </h3>
          <p className="text-sm text-muted-foreground max-w-sm mx-auto">
            Belum ada pengajuan izin yang sesuai dengan tab atau filter yang dipilih.
          </p>
        </div>
        {emptyActionLabel && onEmptyAction && (
          <Button variant="outline" size="sm" onClick={onEmptyAction}>
            {emptyActionLabel}
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-border bg-card overflow-hidden shadow-xs">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>
                <Term code="SANTRI" />
              </TableHead>
              <TableHead>Jenis</TableHead>
              <TableHead>Periode</TableHead>
              <TableHead className="max-w-[280px]">Alasan &amp; Catatan</TableHead>
              <TableHead>Status &amp; Absensi</TableHead>
              {canApprove && <TableHead className="text-right">Aksi Cepat</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((item) => {
              const duration = getDurationDays(item.tanggal_mulai, item.tanggal_selesai);
              const isPending = item.status === StatusIzin.PENDING;
              const isBusy = processingIzinId === item.id_izin;
              const santriName = item.santri?.nama_santri || `Santri #${item.id_santri}`;
              const syncLabel = getIzinAbsensiSyncLabel(item.status, item.jenis);

              return (
                <TableRow
                  key={item.id_izin}
                  className="hover:bg-muted/40 transition-colors"
                >
                  <TableCell>
                    <div className="font-medium text-foreground">{santriName}</div>
                    <div className="text-xs text-muted-foreground flex flex-wrap items-center gap-x-1.5">
                      {item.santri?.nomor_induk_santri && (
                        <span className="tabular-nums">
                          NIS {item.santri.nomor_induk_santri}
                        </span>
                      )}
                      {item.santri?.halaqah?.name_halaqah && (
                        <span>· {item.santri.halaqah.name_halaqah}</span>
                      )}
                    </div>
                  </TableCell>

                  <TableCell>
                    <IzinJenisBadge jenis={item.jenis} />
                  </TableCell>

                  <TableCell>
                    <div className="flex items-center gap-1.5 text-sm font-medium whitespace-nowrap">
                      <Calendar className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                      <span>
                        {formatDateSafe(item.tanggal_mulai)}
                        {item.tanggal_mulai !== item.tanggal_selesai &&
                          ` – ${formatDateSafe(item.tanggal_selesai)}`}
                      </span>
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5 tabular-nums">
                      Durasi: {duration} hari
                    </div>
                  </TableCell>

                  <TableCell className="max-w-[280px]">
                    <p className="text-sm text-foreground line-clamp-2" title={item.alasan}>
                      {item.alasan}
                    </p>
                    {item.catatan_approval && (
                      <p className="text-xs text-muted-foreground mt-1">
                        <span className="font-medium text-foreground/80">Catatan:</span>{" "}
                        {item.catatan_approval}
                      </p>
                    )}
                  </TableCell>

                  <TableCell>
                    <div className="space-y-1.5">
                      <IzinStatusBadge status={item.status} />
                      {syncLabel && (
                        <Badge
                          variant="secondary"
                          className="flex w-fit items-center gap-1 text-[11px] font-medium px-2 py-0.5"
                        >
                          <CalendarCheck2 className="w-3 h-3 shrink-0" />
                          {syncLabel}
                        </Badge>
                      )}
                      {item.approver && (
                        <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                          <UserCheck className="w-3 h-3 shrink-0" />
                          <span>{item.approver.name}</span>
                        </div>
                      )}
                    </div>
                  </TableCell>

                  {canApprove && (
                    <TableCell className="text-right">
                      {isPending ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            type="button"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => onQuickApprove(item)}
                            className="h-8 px-2.5 text-xs gap-1"
                            aria-label={`Setujui izin ${santriName}`}
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>{isBusy ? "..." : "Setujui"}</span>
                          </Button>

                          <QuickNoteActionPopover
                            type="approve"
                            santriName={santriName}
                            disabled={isBusy}
                            onSubmit={(catatan) => onQuickApprove(item, catatan)}
                            trigger={
                              <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                disabled={isBusy}
                                className="h-8 w-8"
                                title="Setujui dengan catatan"
                                aria-label={`Setujui izin ${santriName} dengan catatan`}
                              >
                                <MessageSquarePlus className="w-3.5 h-3.5" />
                              </Button>
                            }
                          />

                          <QuickNoteActionPopover
                            type="reject"
                            santriName={santriName}
                            disabled={isBusy}
                            onSubmit={(catatan) => onQuickReject(item, catatan)}
                            trigger={
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={isBusy}
                                className="h-8 px-2.5 text-xs text-destructive hover:text-destructive hover:bg-destructive/10 border-destructive/30 gap-1"
                                aria-label={`Tolak izin ${santriName}`}
                              >
                                <X className="w-3.5 h-3.5" />
                                <span>Tolak</span>
                              </Button>
                            }
                          />
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">Selesai</span>
                      )}
                    </TableCell>
                  )}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
