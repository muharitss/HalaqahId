import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Edit2, Trash2, Clock } from "lucide-react";
import { PermissionGate } from "@/components/ui/PermissionGate";
import type { SesiHalaqah } from "@/types/domain/sesi-halaqah";

const DAY_LABELS: Record<number, string> = {
  1: "Sen",
  2: "Sel",
  3: "Rab",
  4: "Kam",
  5: "Jum",
  6: "Sab",
  7: "Min",
  0: "Min",
};

interface SesiTableProps {
  sesiList: SesiHalaqah[];
  isLoading: boolean;
  onEdit: (sesi: SesiHalaqah) => void;
  onDelete: (sesi: SesiHalaqah) => void;
}

export function SesiTable({ sesiList, isLoading, onEdit, onDelete }: SesiTableProps) {
  if (isLoading) {
    return (
      <div className="flex justify-center p-8 rounded-lg border bg-card">
        <span className="text-sm text-muted-foreground">Memuat data sesi...</span>
      </div>
    );
  }

  if (sesiList.length === 0) {
    return (
      <div className="flex justify-center p-10 border border-dashed rounded-lg bg-card">
        <span className="text-sm text-muted-foreground">Belum ada sesi halaqah yang tersedia.</span>
      </div>
    );
  }

  return (
    <div className="rounded-lg border bg-card overflow-hidden">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40 hover:bg-muted/40">
              <TableHead className="font-semibold">Nama Sesi</TableHead>
              <TableHead className="font-semibold">Waktu</TableHead>
              <TableHead className="font-semibold">Hari Aktif</TableHead>
              <TableHead className="font-semibold">Halaqah</TableHead>
              <TableHead className="text-right font-semibold w-24">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sesiList.map((sesi) => {
              const days = Array.isArray(sesi.hari) ? sesi.hari : [];
              return (
                <TableRow key={sesi.id_sesi} className="hover:bg-muted/30">
                  <TableCell className="font-medium text-foreground">{sesi.nama_sesi}</TableCell>
                  <TableCell>
                    <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                      <Clock className="h-3.5 w-3.5" />
                      {sesi.jam_mulai} &ndash; {sesi.jam_selesai}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {days.length === 0 || days.length === 7 ? (
                        <Badge variant="secondary" className="text-[11px] font-normal">
                          Setiap Hari
                        </Badge>
                      ) : (
                        days.map((d) => (
                          <Badge key={d} variant="outline" className="text-[11px] px-1.5 py-0 font-normal">
                            {DAY_LABELS[d] ?? d}
                          </Badge>
                        ))
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm">
                    {sesi.halaqahs && sesi.halaqahs.length > 0 ? (
                      sesi.halaqahs.map((h) => h.name_halaqah).join(", ")
                    ) : (
                      <span className="text-muted-foreground italic text-xs">Sesi Umum</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <PermissionGate permission="halaqah.update">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => onEdit(sesi)}
                          className="h-8 w-8 text-muted-foreground hover:text-foreground"
                          title="Edit Sesi"
                        >
                          <Edit2 className="h-4 w-4" />
                        </Button>
                      </PermissionGate>
                      <PermissionGate permission="halaqah.delete">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => onDelete(sesi)}
                          className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                          title="Hapus Sesi"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </PermissionGate>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
