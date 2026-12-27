import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { format } from "date-fns";
import { FolderArchive, Plus, Trash2, Loader2, Download, AlertCircle } from "lucide-react";
import { komunikasiService, type DokumenItem } from "../api/komunikasiService";
import { getErrorMessage } from "@/utils/error";
import { useAuth } from "@/features/auth/components/auth-provider";
import { isKepalaRole } from "@/types/domain/enums";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const MAX_DOKUMEN_BYTES = 20 * 1024 * 1024; // 20 MB
const ALLOWED_DOKUMEN_MIMES = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/csv",
  "text/plain",
]);

const EXT_TO_MIME: Record<string, string> = {
  pdf: "application/pdf",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  csv: "text/csv",
  txt: "text/plain",
};

function resolveDokumenMime(file: File): string {
  if (file.type) return file.type.toLowerCase().trim();
  const ext = file.name.split(".").pop()?.toLowerCase() || "";
  return EXT_TO_MIME[ext] || "";
}

export default function DokumenPage() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const canManage = user?.role ? isKepalaRole(user.role) : false;

  const [modalOpen, setModalOpen] = useState(false);
  const [judul, setJudul] = useState("");
  const [kategori, setKategori] = useState("ARSIP");
  const [file, setFile] = useState<File | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DokumenItem | null>(null);

  const { data: docs = [], isLoading, isError, error } = useQuery({
    queryKey: ["dokumen-list"],
    queryFn: komunikasiService.getDokumen,
  });

  const uploadMutation = useMutation({
    mutationFn: async () => {
      if (!file) {
        throw new Error("Pilih berkas dokumen terlebih dahulu");
      }
      if (file.size > MAX_DOKUMEN_BYTES) {
        throw new Error("Ukuran berkas melebihi batas maksimal 20 MB");
      }
      const contentType = resolveDokumenMime(file);
      if (!ALLOWED_DOKUMEN_MIMES.has(contentType)) {
        throw new Error("Tipe berkas tidak diizinkan (gunakan PDF, gambar, Office, CSV, atau TXT)");
      }

      const presigned = await komunikasiService.presignDokumen({
        judul_dokumen: judul.trim(),
        file_name: file.name,
        content_type: contentType,
        kategori,
      });

      const uploadTarget = presigned.uploadUrl || presigned.url;
      if (!uploadTarget) {
        throw new Error("Server tidak mengembalikan URL unggah yang valid");
      }

      const uploadRes = await fetch(uploadTarget, {
        method: "PUT",
        headers: { "Content-Type": contentType },
        body: file,
      });
      if (!uploadRes.ok) {
        throw new Error(`Gagal mengunggah berkas ke storage (HTTP ${uploadRes.status})`);
      }

      return komunikasiService.saveDokumen({
        judul_dokumen: judul.trim(),
        kategori,
        storage_key: presigned.storageKey,
        mime_type: contentType,
        ukuran_bytes: file.size,
      });
    },
    onSuccess: () => {
      toast.success("Dokumen berhasil diunggah dan diarsipkan");
      setModalOpen(false);
      setJudul("");
      setFile(null);
      void queryClient.invalidateQueries({ queryKey: ["dokumen-list"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err, "Gagal mengarsipkan dokumen"));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: komunikasiService.deleteDokumen,
    onSuccess: () => {
      toast.success("Dokumen dihapus");
      setDeleteTarget(null);
      void queryClient.invalidateQueries({ queryKey: ["dokumen-list"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err, "Gagal menghapus dokumen"));
    },
  });

  const handleDownload = async (doc: DokumenItem) => {
    try {
      const res = await komunikasiService.getDokumenDownloadUrl(doc.id_dokumen);
      window.open(res.url, "_blank", "noopener,noreferrer");
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Gagal membuat tautan unduhan"));
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <FolderArchive className="h-6 w-6 text-primary" />
            Arsip Dokumen Lembaga
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Kelola berkas SK, sertifikat, dan arsip digital terenkripsi.
          </p>
        </div>

        {canManage && (
          <Button size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4 mr-1.5" /> Tambah Dokumen
          </Button>
        )}
      </div>

      {isError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="text-xs">
            {getErrorMessage(error, "Gagal memuat arsip dokumen.")}
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Daftar Dokumen Arsip</CardTitle>
          <CardDescription className="text-xs">Total {docs.length} dokumen tersimpan.</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="py-10 flex justify-center text-muted-foreground gap-2 text-sm">
              <Loader2 className="h-4 w-4 animate-spin" /> Memuat arsip...
            </div>
          ) : docs.length === 0 ? (
            <div className="py-10 text-center text-xs text-muted-foreground border rounded-md border-dashed">
              Belum ada dokumen yang diarsipkan.
            </div>
          ) : (
            <div className="rounded-md border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Judul Dokumen</TableHead>
                    <TableHead>Kategori</TableHead>
                    <TableHead>Storage Key</TableHead>
                    <TableHead>Tanggal</TableHead>
                    <TableHead className="w-24 text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {docs.map((doc) => (
                    <TableRow key={doc.id_dokumen}>
                      <TableCell className="font-medium text-sm">{doc.judul_dokumen}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-[10px]">{doc.kategori}</Badge>
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground max-w-xs truncate">
                        {doc.storage_key}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {Number.isNaN(new Date(doc.created_at).getTime())
                          ? "-"
                          : format(new Date(doc.created_at), "dd/MM/yyyy")}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            title="Unduh Dokumen"
                            onClick={() => void handleDownload(doc)}
                          >
                            <Download className="h-3.5 w-3.5" />
                          </Button>
                          {canManage && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-destructive"
                              onClick={() => setDeleteTarget(doc)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Arsipkan Dokumen Baru</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs">Judul Dokumen</Label>
              <Input
                value={judul}
                onChange={(e) => setJudul(e.target.value)}
                placeholder="Contoh: SK Kelulusan Wisuda 2026"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Kategori</Label>
              <Select value={kategori} onValueChange={setKategori}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ARSIP">ARSIP</SelectItem>
                  <SelectItem value="SK">SK</SelectItem>
                  <SelectItem value="RAPOR">RAPOR</SelectItem>
                  <SelectItem value="IJAZAH">IJAZAH</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">File Dokumen (wajib, maks. 20 MB)</Label>
              <Input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.xls,.xlsx,.csv,.txt"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setModalOpen(false)}>Batal</Button>
            <Button disabled={!judul.trim() || !file || uploadMutation.isPending} onClick={() => uploadMutation.mutate()}>
              {uploadMutation.isPending && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />}
              Unggah &amp; Simpan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Dokumen Arsip?</AlertDialogTitle>
            <AlertDialogDescription>
              Dokumen <span className="font-semibold text-foreground">{deleteTarget?.judul_dokumen}</span> akan dihapus dari daftar arsip aktif.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteMutation.isPending}
              onClick={() => deleteTarget && deleteMutation.mutate(deleteTarget.id_dokumen)}
            >
              {deleteMutation.isPending ? "Menghapus..." : "Hapus"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
