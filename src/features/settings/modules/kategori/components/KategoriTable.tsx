import {
  Edit2,
  Trash2,
  Layers,
  Check,
  Lock,
  ClipboardCheck,
} from "lucide-react";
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
import {
  getJenisKategoriLabel,
  getJenisKontenLabel,
  type KategoriSetoran,
} from "../types/kategori.types";
import { isKategoriLocked } from "../utils/kategoriUtils";

interface KategoriTableProps {
  kategoriList: KategoriSetoran[];
  isLoading: boolean;
  error: Error | null | unknown;
  handleOpenEdit: (kat: KategoriSetoran) => void;
  handleOpenDelete: (kat: KategoriSetoran) => void;
}

const KONTEN_BADGE_CLASS: Record<string, string> = {
  QURAN: "bg-sidebar-accent text-sidebar-accent-foreground border-transparent",
  HADITS: "bg-amber-500/10 text-amber-800 dark:text-amber-300 border-amber-500/25",
  DOA_DZIKIR: "bg-blue-500/10 text-blue-800 dark:text-blue-300 border-blue-500/25",
  MATAN: "bg-violet-500/10 text-violet-800 dark:text-violet-300 border-violet-500/25",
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
      <div
        className="divide-y divide-border"
        aria-busy="true"
        aria-label="Memuat daftar kategori setoran"
      >
        {Array.from({ length: 5 }).map((_, idx) => (
          <div
            key={idx}
            className="px-6 py-4 grid grid-cols-1 sm:grid-cols-6 gap-3 items-center"
          >
            <div className="sm:col-span-2 space-y-1.5">
              <Skeleton className="h-4 w-40 rounded" />
              <Skeleton className="h-3 w-52 rounded" />
            </div>
            <Skeleton className="h-5 w-20 rounded-full" />
            <Skeleton className="h-4 w-24 rounded" />
            <Skeleton className="h-5 w-24 rounded-full" />
            <div className="flex justify-end gap-2">
              <Skeleton className="h-8 w-14 rounded-md" />
              <Skeleton className="h-8 w-14 rounded-md" />
            </div>
          </div>
        ))}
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
        <Layers
          className="h-8 w-8 mx-auto opacity-30 text-muted-foreground"
          aria-hidden="true"
        />
        <p className="font-medium text-foreground">Belum ada kategori setoran kustom</p>
        <p className="text-xs max-w-sm mx-auto">
          Klik tombol &quot;Tambah Kategori&quot; di atas untuk menambahkan kategori setoran pertama sekolah Anda.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader className="bg-muted/35">
          <TableRow className="hover:bg-transparent">
            <TableHead className="font-semibold text-xs pl-6 min-w-[210px]">
              Nama Kategori
            </TableHead>
            <TableHead className="font-semibold text-xs whitespace-nowrap">
              Jenis Konten
            </TableHead>
            <TableHead className="font-semibold text-xs whitespace-nowrap">
              Tipe Setoran
            </TableHead>
            <TableHead className="font-semibold text-xs whitespace-nowrap">
              Validasi Urutan
            </TableHead>
            <TableHead className="font-semibold text-xs whitespace-nowrap">
              Penggunaan &amp; Status
            </TableHead>
            <TableHead className="font-semibold text-xs text-right pr-6 whitespace-nowrap">
              Aksi
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {kategoriList.map((kat) => {
            const konten = kat.jenis_konten || "QURAN";
            const isQuran = konten === "QURAN";
            const activeCount = kat._count?.setoran ?? 0;
            const locked = isKategoriLocked(kat);

            return (
              <TableRow
                key={kat.id_kategori}
                className="transition-colors hover:bg-muted/20"
              >
                <TableCell className="py-3.5 pl-6">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-sm text-foreground">
                        {kat.nama_kategori}
                      </span>
                      {kat.rubrik && (
                        <Badge
                          variant="outline"
                          className="rounded-full text-[11px] font-medium px-2 py-0 gap-1 text-muted-foreground"
                        >
                          <ClipboardCheck className="h-3 w-3" aria-hidden="true" />
                          {kat.rubrik.nama}
                        </Badge>
                      )}
                    </div>
                    {kat.deskripsi ? (
                      <div className="text-xs text-muted-foreground truncate max-w-[280px]">
                        {kat.deskripsi}
                      </div>
                    ) : null}
                  </div>
                </TableCell>
                <TableCell className="py-3.5 whitespace-nowrap">
                  <Badge
                    variant="outline"
                    className={`rounded-full text-[11px] px-2.5 py-0.5 font-medium ${KONTEN_BADGE_CLASS[konten] ?? KONTEN_BADGE_CLASS.CUSTOM}`}
                  >
                    {getJenisKontenLabel(konten)}
                  </Badge>
                </TableCell>
                <TableCell className="text-xs text-foreground py-3.5 whitespace-nowrap">
                  {getJenisKategoriLabel(kat.jenis_kategori)}
                </TableCell>
                <TableCell className="py-3.5 whitespace-nowrap">
                  {isQuran && kat.perlu_validasi_urutan ? (
                    <Badge
                      variant="outline"
                      className="rounded-full bg-sidebar-accent text-sidebar-accent-foreground border-transparent text-[11px] px-2.5 py-0.5 font-medium gap-1"
                    >
                      Validasi Urutan
                      <Check className="h-3 w-3" aria-hidden="true" />
                    </Badge>
                  ) : isQuran ? (
                    <Badge
                      variant="secondary"
                      className="rounded-full text-muted-foreground border-transparent text-[11px] px-2.5 py-0.5 font-medium"
                    >
                      Standar
                    </Badge>
                  ) : (
                    <Badge
                      variant="secondary"
                      className="rounded-full text-muted-foreground border-transparent text-[11px] px-2.5 py-0.5 font-medium"
                    >
                      Non-Quran
                    </Badge>
                  )}
                </TableCell>
                <TableCell className="py-3.5 whitespace-nowrap">
                  <div className="inline-flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
                    <span>{activeCount.toLocaleString("id-ID")} setoran</span>
                    {locked && (
                      <span
                        title="Jenis konten terkunci karena kategori sudah memiliki setoran aktif"
                        className="inline-flex items-center gap-1 text-foreground font-medium"
                      >
                        <span aria-hidden="true">·</span>
                        <Lock className="h-3 w-3 text-muted-foreground" aria-hidden="true" />
                        <span>Terkunci</span>
                      </span>
                    )}
                  </div>
                </TableCell>
                <TableCell className="text-right py-3.5 pr-6 whitespace-nowrap">
                  <div className="inline-flex justify-end items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenEdit(kat)}
                      aria-label={`Ubah kategori ${kat.nama_kategori}`}
                      className="h-8 px-2.5 text-xs gap-1"
                    >
                      <Edit2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Ubah
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleOpenDelete(kat)}
                      aria-label={`Hapus kategori ${kat.nama_kategori}`}
                      className="h-8 px-2.5 text-xs gap-1 text-destructive hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Hapus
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
