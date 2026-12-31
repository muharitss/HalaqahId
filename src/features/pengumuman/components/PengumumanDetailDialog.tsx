import { useEffect, useRef } from "react";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { Pin, CheckCircle2, Clock } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { usePengumumanReadReceipts } from "../api/queries/usePengumumanQueries";
import { formatAudienceSummary } from "../utils/notificationHelpers";
import type { PengumumanItem } from "../types";

interface PengumumanDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: PengumumanItem | null;
  onMarkAsRead?: (id: number) => void;
  canManage?: boolean;
}

export function PengumumanDetailDialog({
  open,
  onOpenChange,
  item,
  onMarkAsRead,
  canManage = false,
}: PengumumanDetailDialogProps) {
  const markedIdRef = useRef<number | null>(null);
  const { data: receipts, isLoading: isLoadingReceipts } =
    usePengumumanReadReceipts(item?.id_pengumuman, Boolean(open && canManage && item));

  useEffect(() => {
    if (!open) {
      markedIdRef.current = null;
      return;
    }
    if (
      item &&
      !canManage &&
      item.is_read === false &&
      onMarkAsRead &&
      markedIdRef.current !== item.id_pengumuman
    ) {
      markedIdRef.current = item.id_pengumuman;
      onMarkAsRead(item.id_pengumuman);
    }
  }, [open, item, canManage, onMarkAsRead]);

  if (!item) return null;

  const formatDate = (dateString?: string | null, includeDay = false) => {
    if (!dateString) return "-";
    try {
      const pattern = includeDay
        ? "EEEE, dd MMMM yyyy 'pukul' HH:mm"
        : "dd MMMM yyyy, HH:mm";
      return format(new Date(dateString), pattern, { locale: localeId });
    } catch {
      return dateString;
    }
  };

  const getInitials = (name?: string) => {
    if (!name) return "AD";
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const audienceSummary = formatAudienceSummary(item.targets);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl max-h-[88vh] flex flex-col p-0 overflow-hidden">
        {/* Header with Author identity */}
        <DialogHeader className="p-5 pb-3 border-b space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <Avatar className="h-10 w-10 border border-border shrink-0">
                <AvatarFallback className="bg-primary/10 text-primary font-semibold text-xs">
                  {getInitials(item.creator?.name)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">
                  {item.creator?.name || "Admin Sekolah"}
                </p>
                <p className="text-xs text-muted-foreground truncate">
                  {item.creator?.role || "Pimpinan / Admin"} ·{" "}
                  <span className="tabular-nums">
                    {formatDate(item.created_at)}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
              {item.is_pinned && (
                <Badge
                  variant="secondary"
                  className="bg-primary/10 text-primary border-primary/20 text-xs font-medium inline-flex items-center gap-1"
                >
                  <Pin className="h-3 w-3 -rotate-45 fill-current" />
                  Disematkan
                </Badge>
              )}
              {(item.prioritas === "URGENT" || (item.prioritas as string) === "MENDESAK") && (
                <Badge
                  variant="outline"
                  className="bg-destructive/10 text-destructive border-destructive/25 text-xs font-medium"
                >
                  Mendesak
                </Badge>
              )}
              {item.prioritas === "PENTING" && (
                <Badge
                  variant="outline"
                  className="bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25 text-xs font-medium"
                >
                  Penting
                </Badge>
              )}
            </div>
          </div>
        </DialogHeader>

        {/* Content Body */}
        <ScrollArea className="flex-1 p-6">
          <div className="space-y-4">
            <div>
              <div className="text-xs font-medium text-muted-foreground mb-1.5">
                Target:{" "}
                <span className="text-foreground font-semibold">
                  {audienceSummary}
                </span>
              </div>
              <DialogTitle className="text-lg sm:text-xl font-bold tracking-tight text-foreground leading-snug">
                {item.judul}
              </DialogTitle>
            </div>

            {(item.tanggal_mulai || item.tanggal_selesai) && (
              <div className="rounded-md bg-muted/50 border px-3 py-2 text-xs text-muted-foreground">
                <span className="font-medium text-foreground">
                  Periode Aktif:{" "}
                </span>
                {item.tanggal_mulai ? formatDate(item.tanggal_mulai) : "Sekarang"}{" "}
                s/d{" "}
                {item.tanggal_selesai
                  ? formatDate(item.tanggal_selesai)
                  : "Seterusnya"}
              </div>
            )}

            <Separator />

            <div className="text-sm sm:text-base leading-relaxed text-foreground/90 whitespace-pre-wrap font-normal">
              {item.isi}
            </div>

            {canManage && (
              <>
                <Separator />
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-semibold text-foreground">
                      Pelacakan Pembaca
                    </h4>
                    {receipts && (
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {receipts.total_read} / {receipts.total_target} sudah membaca ({receipts.read_percentage}%)
                      </span>
                    )}
                  </div>

                  {isLoadingReceipts ? (
                    <div className="space-y-2">
                      <Skeleton className="h-2 w-full rounded-full" />
                      <Skeleton className="h-16 w-full rounded-md" />
                    </div>
                  ) : receipts ? (
                    <div className="space-y-3">
                      <div className="space-y-1.5">
                        <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                          <div
                            className="h-full bg-primary transition-all"
                            style={{ width: `${Math.min(100, receipts.read_percentage)}%` }}
                          />
                        </div>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground tabular-nums">
                          <span>
                            Staf: {receipts.staff_summary.total_read}/{receipts.staff_summary.total_target}
                          </span>
                          <span>
                            Wali Santri: {receipts.wali_summary.total_read}/{receipts.wali_summary.total_target}
                          </span>
                        </div>
                      </div>

                      <Tabs defaultValue="readers" className="w-full">
                        <TabsList className="grid grid-cols-2 h-8 w-full">
                          <TabsTrigger value="readers" className="text-xs tabular-nums">
                            Sudah Membaca ({receipts.total_read})
                          </TabsTrigger>
                          <TabsTrigger value="unread" className="text-xs tabular-nums">
                            Belum Membaca ({receipts.total_unread})
                          </TabsTrigger>
                        </TabsList>

                        <TabsContent value="readers" className="mt-2">
                          {receipts.readers.length === 0 ? (
                            <p className="text-xs text-muted-foreground py-3 text-center">
                              Belum ada penerima yang membaca pengumuman ini.
                            </p>
                          ) : (
                            <div className="max-h-44 overflow-y-auto divide-y divide-border rounded-md border">
                              {receipts.readers.map((r) => (
                                <div
                                  key={`${r.type}-${r.id}`}
                                  className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                                >
                                  <div className="min-w-0">
                                    <p className="font-medium text-foreground truncate flex items-center gap-1.5">
                                      <CheckCircle2 className="h-3 w-3 text-primary shrink-0" />
                                      <span>{r.name}</span>
                                    </p>
                                    <p className="text-[11px] text-muted-foreground truncate">
                                      {r.type === "WALI" ? r.subtitle : `Staf · ${r.subtitle}`}
                                    </p>
                                  </div>
                                  <span className="text-[10px] text-muted-foreground whitespace-nowrap tabular-nums">
                                    {r.read_at ? formatDate(r.read_at) : "-"}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </TabsContent>

                        <TabsContent value="unread" className="mt-2">
                          {receipts.unread_recipients.length === 0 ? (
                            <p className="text-xs text-muted-foreground py-3 text-center">
                              Semua target penerima sudah membaca pengumuman ini.
                            </p>
                          ) : (
                            <div className="max-h-44 overflow-y-auto divide-y divide-border rounded-md border">
                              {receipts.unread_recipients.map((r) => (
                                <div
                                  key={`${r.type}-${r.id}`}
                                  className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                                >
                                  <div className="min-w-0">
                                    <p className="font-medium text-foreground truncate flex items-center gap-1.5">
                                      <Clock className="h-3 w-3 text-muted-foreground shrink-0" />
                                      <span>{r.name}</span>
                                    </p>
                                    <p className="text-[11px] text-muted-foreground truncate">
                                      {r.type === "WALI" ? r.subtitle : `Staf · ${r.subtitle}`}
                                    </p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </TabsContent>
                      </Tabs>
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      Data status baca belum tersedia.
                    </p>
                  )}
                </div>
              </>
            )}
          </div>
        </ScrollArea>

        {/* Footer */}
        <DialogFooter className="p-4 border-t bg-muted/20 flex flex-row items-center justify-between gap-3">
          <div className="text-xs text-muted-foreground">
            {canManage && item.read_count !== undefined ? (
              <span>Telah dibaca {item.read_count} kali</span>
            ) : item.is_read ? (
              <span className="text-muted-foreground">Sudah dibaca</span>
            ) : (
              <span className="text-primary font-medium">Baru</span>
            )}
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
          >
            Tutup
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
