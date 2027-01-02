import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { sekolahService, type KategoriSetoranResponse } from "@/features/sekolah";
import { useRubrikMutations } from "../../../api/mutations/useRubrikMutations";
import type { RubrikTemplate, LinkedKategori } from "../../../types";
import { toast } from "sonner";
import { getErrorMessage } from "@/utils/error";
import { Layers } from "lucide-react";

interface LinkKategoriDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  rubrik: RubrikTemplate | null;
  inline?: boolean;
}

export function LinkKategoriDialog({
  open,
  onOpenChange,
  rubrik,
  inline = false,
}: LinkKategoriDialogProps) {
  const { linkKategoriMutation, unlinkKategoriMutation } = useRubrikMutations();
  const [processingId, setProcessingId] = useState<number | null>(null);

  const { data: kategoriList = [], isLoading } = useQuery<KategoriSetoranResponse[]>({
    queryKey: ["kategori-setoran"],
    queryFn: async () => {
      const res = await sekolahService.getKategori();
      return res.data || [];
    },
    enabled: open && !!rubrik,
  });

  if (!rubrik) return null;

  const linkedCategoryIds = new Set(
    rubrik.kategori?.map((k: LinkedKategori) => k.id_kategori) || []
  );

  const handleToggle = async (kategori: KategoriSetoranResponse) => {
    const isCurrentlyLinked = linkedCategoryIds.has(kategori.id_kategori);
    setProcessingId(kategori.id_kategori);
    try {
      if (isCurrentlyLinked) {
        await unlinkKategoriMutation.mutateAsync({
          rubrikId: rubrik.id_rubrik,
          id_kategori: kategori.id_kategori,
        });
        toast.success(`Kategori "${kategori.nama_kategori}" berhasil dilepas`);
      } else {
        await linkKategoriMutation.mutateAsync({
          rubrikId: rubrik.id_rubrik,
          id_kategori: kategori.id_kategori,
        });
        toast.success(`Kategori "${kategori.nama_kategori}" berhasil ditautkan`);
      }
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Gagal mengubah tautan kategori"));
    } finally {
      setProcessingId(null);
    }
  };

  const listContent = (
    <div className="space-y-2">
      {isLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-12 w-full rounded-md" />
          <Skeleton className="h-12 w-full rounded-md" />
        </div>
      ) : kategoriList.length === 0 ? (
        <div className="p-4 border border-dashed rounded-lg text-center text-xs text-muted-foreground">
          Belum ada kategori setoran yang dibuat. Buat kategori terlebih dahulu di menu Pengaturan Kategori.
        </div>
      ) : (
        <div className={`grid grid-cols-1 ${inline ? "sm:grid-cols-2 lg:grid-cols-3" : ""} gap-2.5`}>
          {kategoriList.map((kat) => {
            const isLinked = linkedCategoryIds.has(kat.id_kategori);
            const isBusy = processingId === kat.id_kategori;

            return (
              <label
                key={kat.id_kategori}
                className={`flex items-center justify-between p-3 border rounded-lg transition-colors gap-3 ${
                  isLinked
                    ? "bg-sidebar-accent/45 border-primary/40"
                    : "bg-background border-border hover:bg-muted/30"
                } ${isBusy ? "opacity-70 cursor-wait" : "cursor-pointer"}`}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <Checkbox
                    checked={isLinked}
                    disabled={isBusy}
                    onCheckedChange={() => !isBusy && handleToggle(kat)}
                    className="mt-0.5"
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-foreground">{kat.nama_kategori}</div>
                    {kat.deskripsi && (
                      <div className="text-xs text-muted-foreground truncate">{kat.deskripsi}</div>
                    )}
                  </div>
                </div>

                <Badge
                  variant={isLinked ? "outline" : "secondary"}
                  className={`rounded-full text-[11px] font-medium shrink-0 ${
                    isLinked
                      ? "bg-sidebar-accent text-sidebar-accent-foreground border-transparent"
                      : "text-muted-foreground"
                  }`}
                >
                  {isLinked ? "Tertaut" : "Belum"}
                </Badge>
              </label>
            );
          })}
        </div>
      )}
    </div>
  );

  if (inline) {
    if (!open) return null;
    return (
      <Card className="shadow-sm border bg-card">
        <CardHeader className="pb-3 flex flex-row items-start justify-between gap-4">
          <div className="space-y-1">
            <CardTitle className="text-base flex items-center gap-2">
              <Layers className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              Tautkan Kategori: {rubrik.nama}
            </CardTitle>
            <CardDescription className="text-xs">
              Pilih kategori setoran yang otomatis memakai rubrik penilaian ini saat input setoran.
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            Selesai
          </Button>
        </CardHeader>
        <CardContent>{listContent}</CardContent>
      </Card>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-muted text-foreground">
              <Layers className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <DialogTitle className="text-base">Tautkan ke Kategori Setoran</DialogTitle>
              <DialogDescription className="text-xs">
                Pilih kategori setoran yang menggunakan rubrik &ldquo;{rubrik.nama}&rdquo;
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="py-2 max-h-[320px] overflow-y-auto">{listContent}</div>

        <DialogFooter>
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            Tutup
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
