import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { GitBranch, Plus, Pencil, Trash2, ArrowDown, Loader2, ExternalLink, AlertCircle } from "lucide-react";
import { evaluasiService, type SanadItem } from "../api/evaluasiService";
import { santriService } from "@/features/santri/api/services/santriService";
import { getErrorMessage } from "@/utils/error";
import {
  SubscriptionPaywallBanner,
  extractSubscriptionError,
} from "@/components/custom/SubscriptionPaywallBanner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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

function parseSanadChain(raw: string): string[] {
  return raw
    .split(/\n|->|→|»/g)
    .map((s) => s.trim())
    .filter(Boolean);
}

function isSafeHttpsUrl(url?: string | null): url is string {
  if (!url) return false;
  try {
    return new URL(url).protocol === "https:";
  } catch {
    return false;
  }
}

export default function SanadPage() {
  const queryClient = useQueryClient();
  const [selectedSantriId, setSelectedSantriId] = useState<string>("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SanadItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SanadItem | null>(null);
  const [form, setForm] = useState({
    nama_sanad: "",
    qiraat: "Hafs 'an 'Ashim",
    jalur_riwayat: "Syathibiyyah",
    rantai_sanad: "",
    keterangan: "",
    file_sanad_url: "",
  });

  const { data: santriList = [] } = useQuery({
    queryKey: ["santri-list-all"],
    queryFn: () => santriService.getAll(),
  });

  const activeSantriId = selectedSantriId
    ? Number(selectedSantriId)
    : santriList[0]?.id_santri;

  const {
    data: sanadList = [],
    isLoading,
    error: sanadError,
    refetch,
  } = useQuery({
    queryKey: ["santri-sanad", activeSantriId],
    queryFn: () => evaluasiService.getSantriSanadList(activeSantriId!),
    enabled: Boolean(activeSantriId),
    retry: false,
  });

  const paywallInfo = extractSubscriptionError(sanadError);

  const saveMutation = useMutation({
    mutationFn: () => {
      const trimmedFileUrl = form.file_sanad_url.trim();
      if (trimmedFileUrl && !isSafeHttpsUrl(trimmedFileUrl)) {
        throw new Error("URL file sanad harus menggunakan protokol https:// yang valid");
      }
      if (editing) {
        return evaluasiService.updateSanad(editing.id_sanad, {
          nama_sanad: form.nama_sanad.trim(),
          qiraat: form.qiraat.trim() || null,
          jalur_riwayat: form.jalur_riwayat.trim() || null,
          rantai_sanad: form.rantai_sanad.trim(),
          keterangan: form.keterangan.trim() || null,
          file_sanad_url: trimmedFileUrl || null,
        } as Parameters<typeof evaluasiService.updateSanad>[1]);
      }
      return evaluasiService.createSanad({
        id_santri: activeSantriId!,
        nama_sanad: form.nama_sanad.trim(),
        qiraat: form.qiraat.trim() || undefined,
        jalur_riwayat: form.jalur_riwayat.trim() || undefined,
        rantai_sanad: form.rantai_sanad.trim(),
        keterangan: form.keterangan.trim() || undefined,
        file_sanad_url: trimmedFileUrl || undefined,
      });
    },
    onSuccess: () => {
      toast.success(editing ? "Data sanad diperbarui" : "Sanad hafalan ditambahkan");
      setModalOpen(false);
      void queryClient.invalidateQueries({ queryKey: ["santri-sanad", activeSantriId] });
    },
    onError: (err: unknown) => {
      const sub = extractSubscriptionError(err);
      toast.error(sub?.message || getErrorMessage(err, "Gagal menyimpan sanad"));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: evaluasiService.deleteSanad,
    onSuccess: () => {
      toast.success("Sanad dihapus");
      setDeleteTarget(null);
      void queryClient.invalidateQueries({ queryKey: ["santri-sanad", activeSantriId] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err, "Gagal menghapus sanad"));
    },
  });

  const openModal = (item?: SanadItem) => {
    setEditing(item || null);
    setForm({
      nama_sanad: item?.nama_sanad || "",
      qiraat: item?.qiraat || "Hafs 'an 'Ashim",
      jalur_riwayat: item?.jalur_riwayat || "Syathibiyyah",
      rantai_sanad: item?.rantai_sanad || "",
      keterangan: item?.keterangan || "",
      file_sanad_url: item?.file_sanad_url || "",
    });
    setModalOpen(true);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <GitBranch className="h-6 w-6 text-primary" />
            Silsilah &amp; Sanad Al-Qur&rsquo;an
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Dokumentasi mata rantai sanad qira&rsquo;at yang bersambung hingga santri.
          </p>
        </div>

        <Button size="sm" disabled={!activeSantriId} onClick={() => openModal()}>
          <Plus className="h-4 w-4 mr-1.5" /> Catat Sanad
        </Button>
      </div>

      {paywallInfo ? (
        <SubscriptionPaywallBanner title="Modul Sanad Memerlukan Paket Aktif" errorInfo={paywallInfo} />
      ) : (
        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle className="text-base">Daftar Sanad Santri</CardTitle>
              <CardDescription className="text-xs">
                Pilih santri untuk melihat dan memperbarui rantai silsilah sanad.
              </CardDescription>
            </div>
            <div className="w-full sm:w-72">
              <Select
                value={activeSantriId ? String(activeSantriId) : ""}
                onValueChange={setSelectedSantriId}
              >
                <SelectTrigger><SelectValue placeholder="Pilih santri..." /></SelectTrigger>
                <SelectContent>
                  {santriList.map((s) => (
                    <SelectItem key={s.id_santri} value={String(s.id_santri)}>
                      {s.nama_santri}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {sanadError && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription className="flex items-center justify-between gap-2 text-xs">
                  <span>{getErrorMessage(sanadError, "Gagal memuat data sanad")}</span>
                  <Button variant="outline" size="sm" onClick={() => refetch()}>
                    Coba Lagi
                  </Button>
                </AlertDescription>
              </Alert>
            )}
            {isLoading ? (
              <div className="py-10 flex items-center justify-center gap-2 text-muted-foreground text-sm">
                <Loader2 className="h-4 w-4 animate-spin" /> Memuat silsilah sanad...
              </div>
            ) : sanadError ? null : sanadList.length === 0 ? (
              <div className="py-10 text-center text-xs text-muted-foreground border rounded-md border-dashed">
                Belum ada catatan sanad untuk santri ini.
              </div>
            ) : (
              sanadList.map((item) => {
                const nodes = parseSanadChain(item.rantai_sanad);
                return (
                  <div key={item.id_sanad} className="rounded-lg border p-4 space-y-4">
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <div>
                        <h3 className="font-semibold text-base">{item.nama_sanad}</h3>
                        <div className="flex items-center gap-2 mt-1 flex-wrap">
                          {item.qiraat && <Badge variant="secondary">{item.qiraat}</Badge>}
                          {item.jalur_riwayat && <Badge variant="outline">{item.jalur_riwayat}</Badge>}
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        {isSafeHttpsUrl(item.file_sanad_url) && (
                          <Button asChild variant="ghost" size="icon" className="h-8 w-8" title="Lihat Dokumen Sanad">
                            <a href={item.file_sanad_url} target="_blank" rel="noopener noreferrer">
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          </Button>
                        )}
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openModal(item)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive"
                          onClick={() => setDeleteTarget(item)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>

                    <div className="rounded-md bg-muted/30 p-3 space-y-2">
                      {nodes.map((node, idx) => (
                        <div key={`${item.id_sanad}-node-${idx}`} className="flex flex-col items-start">
                          <div className="px-3 py-1.5 rounded-md border bg-card text-xs font-medium flex items-center gap-2">
                            <span className="text-[10px] font-mono text-muted-foreground">#{idx + 1}</span>
                            <span>{node}</span>
                          </div>
                          {idx < nodes.length - 1 && (
                            <ArrowDown className="h-3.5 w-3.5 text-muted-foreground ml-4 my-1" />
                          )}
                        </div>
                      ))}
                    </div>

                    {item.keterangan && (
                      <p className="text-xs text-muted-foreground">{item.keterangan}</p>
                    )}
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      )}

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Data Sanad" : "Catat Sanad Baru"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs">Nama / Judul Sanad</Label>
              <Input
                value={form.nama_sanad}
                onChange={(e) => setForm((p) => ({ ...p, nama_sanad: e.target.value }))}
                placeholder="Contoh: Sanad Matan Al-Jazariyyah / Al-Qur'an 30 Juz"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Qiraat</Label>
                <Input
                  value={form.qiraat}
                  onChange={(e) => setForm((p) => ({ ...p, qiraat: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Jalur Riwayat</Label>
                <Input
                  value={form.jalur_riwayat}
                  onChange={(e) => setForm((p) => ({ ...p, jalur_riwayat: e.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Rantai Sanad (pisahkan dengan baris baru atau &lsquo;-&gt;&rsquo;)</Label>
              <Textarea
                rows={4}
                value={form.rantai_sanad}
                onChange={(e) => setForm((p) => ({ ...p, rantai_sanad: e.target.value }))}
                placeholder="Rasulullah SAW -> Jibril AS -> ... -> Syaikh -> Santri"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">URL Dokumen Sanad HTTPS (opsional)</Label>
              <Input
                type="url"
                value={form.file_sanad_url}
                onChange={(e) => setForm((p) => ({ ...p, file_sanad_url: e.target.value }))}
                placeholder="https://..."
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Keterangan (opsional)</Label>
              <Input
                value={form.keterangan}
                onChange={(e) => setForm((p) => ({ ...p, keterangan: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setModalOpen(false)}>Batal</Button>
            <Button
              disabled={!form.nama_sanad.trim() || !form.rantai_sanad.trim() || saveMutation.isPending}
              onClick={() => saveMutation.mutate()}
            >
              Simpan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Data Sanad?</AlertDialogTitle>
            <AlertDialogDescription>
              Silsilah sanad <span className="font-semibold text-foreground">{deleteTarget?.nama_sanad}</span> akan dihapus dari catatan santri.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteMutation.isPending}
              onClick={() => deleteTarget && deleteMutation.mutate(deleteTarget.id_sanad)}
            >
              {deleteMutation.isPending ? "Menghapus..." : "Hapus"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
