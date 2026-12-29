import { Edit2, Trash2, Layers, CheckCircle2, ClipboardCheck } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  getJenisKategoriLabel,
  getJenisKontenLabel,
  type KategoriSetoran,
} from "../types/kategori.types";

interface KategoriTableProps {
  kategoriList: KategoriSetoran[];
  isLoading: boolean;
  error: Error | null | unknown;
  handleOpenEdit: (kat: KategoriSetoran) => void;
  handleOpenDelete: (kat: KategoriSetoran) => void;
}

const KONTEN_BADGE_CLASS: Record<string, string> = {
  QURAN: "bg-primary/10 text-primary border-primary/20",
  HADITS: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20",
  DOA_DZIKIR: "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20",
  MATAN: "bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/20",
  CUSTOM: "bg-muted text-muted-foreground border-border",
};

export function KategoriTable({
  kategoriList,
  isLoading,
  error,
  handleOpenEdit,
  handleOpenDelete,
}: KategoriTableProps) {
  if (isLoading) {
    return (
      <div className="p-10 text-center text-sm text-muted-foreground">
        Memuat kategori...
      </div>
    );
  }

  if (error) {
    const errorMsg = error instanceof Error ? error.message : "Terjadi kesalahan";
    return (
      <div className="p-10 text-center text-sm text-destructive font-medium">
        Gagal memuat kategori setoran: {errorMsg}
      </div>
    );
  }

  if (kategoriList.length === 0) {
    return (
      <div className="p-12 text-center text-sm text-muted-foreground space-y-2">
        <Layers className="h-8 w-8 mx-auto opacity-30 text-muted-foreground" />
        <p className="font-medium">Belum ada kategori setoran kustom</p>
        <p className="text-xs">Klik tombol &quot;Tambah Kategori&quot; di atas untuk membuat.</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader className="bg-muted/30">
          <TableRow>
            <TableHead className="font-semibold text-xs min-w-[180px]">Nama Kategori</TableHead>
            <TableHead className="font-semibold text-xs">Jenis Konten</TableHead>
            <TableHead className="font-semibold text-xs">Tipe</TableHead>
            <TableHead className="font-semibold text-xs text-center">Validasi Urutan</TableHead>
            <TableHead className="font-semibold text-xs text-center">Rubrik</TableHead>
            <TableHead className="font-semibold text-xs text-center">Setoran Aktif</TableHead>
            <TableHead className="w-[100px] font-semibold text-xs text-right pr-6">Aksi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {kategoriList.map((kat) => {
            const konten = kat.jenis_konten || "QURAN";
            const activeCount = kat._count?.setoran ?? 0;
            return (
              <TableRow key={kat.id_kategori} className="transition-colors hover:bg-muted/20">
                <TableCell className="py-3.5">
                  <div className="font-semibold text-sm text-foreground">{kat.nama_kategori}</div>
                  {kat.deskripsi ? (
                    <div className="text-xs text-muted-foreground truncate max-w-[260px] mt-0.5">
                      {kat.deskripsi}
                    </div>
                  ) : null}
                </TableCell>
                <TableCell className="py-3.5">
                  <Badge
                    variant="outline"
                    className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${KONTEN_BADGE_CLASS[konten] ?? KONTEN_BADGE_CLASS.CUSTOM}`}
                  >
                    {getJenisKontenLabel(konten)}
                  </Badge>
                </TableCell>
                <TableCell className="text-xs text-muted-foreground py-3.5">
                  {getJenisKategoriLabel(kat.jenis_kategori)}
                </TableCell>
                <TableCell className="text-center py-3.5">
                  {kat.perlu_validasi_urutan ? (
                    <Badge
                      variant="outline"
                      className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20 text-[10px] px-2 py-0.5 rounded-full font-semibold"
                    >
                      <CheckCircle2 className="h-3 w-3 mr-1 inline" /> Aktif
                    </Badge>
                  ) : (
                    <Badge
                      variant="secondary"
                      className="text-muted-foreground border-transparent text-[10px] px-2 py-0.5 rounded-full font-medium"
                    >
                      Tidak
                    </Badge>
                  )}
                </TableCell>
                <TableCell className="text-center py-3.5">
                  {kat.rubrik ? (
                    <Badge variant="outline" className="text-[10px] px-2 py-0.5 gap-1">
                      <ClipboardCheck className="h-3 w-3" />
                      {kat.rubrik.nama}
                    </Badge>
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </TableCell>
                <TableCell className="text-center py-3.5 text-xs tabular-nums text-muted-foreground">
                  {activeCount}
                </TableCell>
                <TableCell className="text-right py-3.5 pr-6">
                  <div className="flex justify-end items-center gap-1.5">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleOpenEdit(kat)}
                      className="h-8 w-8 text-muted-foreground hover:text-foreground"
                      title="Ubah"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleOpenDelete(kat)}
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      title="Hapus"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
