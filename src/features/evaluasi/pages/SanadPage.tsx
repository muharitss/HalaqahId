import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import {
  GitBranch,
  Plus,
  Pencil,
  Trash2,
  Loader2,
  ExternalLink,
  AlertCircle,
  Search,
  Printer,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { evaluasiService, type SanadItem } from "../api/evaluasiService";
import { santriService } from "@/features/santri/api/services/santriService";
import { getErrorMessage } from "@/utils/error";
import {
  filterSanadItems,
  parseSanadChain,
  type SanadNodeRole,
} from "../utils/sanadChain";
import {
  SubscriptionPaywallBanner,
  extractSubscriptionError,
} from "@/components/custom/SubscriptionPaywallBanner";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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

const COLLAPSE_THRESHOLD = 8;

function isSafeHttpsUrl(url?: string | null): url is string {
  if (!url) return false;
  try {
    return new URL(url).protocol === "https:";
  } catch {
    return false;
  }
}

const ROLE_META: Record<SanadNodeRole, { label: string; className: string }> = {
  SUMBER: {
    label: "Sumber Sanad",
    className: "bg-[#e2f6d4] text-[#336400] border-transparent",
  },
  PERIWAYAT: {
    label: "Periwayat",
    className: "bg-muted text-muted-foreground border-border",
  },
  GURU: {
    label: "Guru / Mujiz",
    className: "bg-secondary text-secondary-foreground border-border",
  },
  SANTRI: {
    label: "Penerima Sanad",
    className: "bg-primary text-primary-foreground border-transparent",
  },
};

export default function SanadPage() {
  const queryClient = useQueryClient();
  const [selectedSantriId, setSelectedSantriId] = useState<string>("");
  const [search, setSearch] = useState("");
  const [qiraatFilter, setQiraatFilter] = useState("ALL");
  const [expandedIds, setExpandedIds] = useState<Record<number, boolean>>({});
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

  const qiraatOptions = useMemo(() => {
    return Array.from(
      new Set(sanadList.map((s) => s.qiraat).filter((v): v is string => Boolean(v)))
    ).sort();
  }, [sanadList]);

  const filteredSanad = useMemo(
    () => filterSanadItems(sanadList, { search, qiraat: qiraatFilter }),
    [sanadList, search, qiraatFilter]
  );

  const formParsedNodes = useMemo(
    () => parseSanadChain(form.rantai_sanad),
    [form.rantai_sanad]
  );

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

  const toggleExpand = (id: number) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const qLower = search.trim().toLowerCase();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-5 print:hidden">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2 text-foreground">
            <GitBranch className="h-6 w-6 text-primary" aria-hidden="true" />
            Silsilah &amp; Sanad Al-Qur&rsquo;an
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Dokumentasi visual mata rantai sanad qira&rsquo;at yang bersambung hingga santri.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {sanadList.length > 0 && (
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-4 w-4 mr-1.5" /> Cetak Silsilah
            </Button>
          )}
          <Button size="sm" disabled={!activeSantriId} onClick={() => openModal()}>
            <Plus className="h-4 w-4 mr-1.5" /> Catat Sanad
          </Button>
        </div>
      </div>

      {paywallInfo ? (
        <SubscriptionPaywallBanner
          title="Modul Sanad Memerlukan Paket Aktif"
          errorInfo={paywallInfo}
        />
      ) : (
        <Card className="border-border shadow-sm">
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle className="text-base">Daftar Sanad Santri</CardTitle>
              <CardDescription className="text-xs">
                Telusuri mata rantai guru dan riwayat bacaan Al-Qur&rsquo;an setiap santri.
              </CardDescription>
            </div>
            <div className="w-full sm:w-72 print:hidden">
              <Select
                value={activeSantriId ? String(activeSantriId) : ""}
                onValueChange={setSelectedSantriId}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Pilih santri..." />
                </SelectTrigger>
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
            {sanadList.length > 0 && (
              <div className="flex flex-col sm:flex-row gap-2 print:hidden">
                <div className="relative flex-1 max-w-sm">
                  <Search
                    className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Cari nama ulama, judul, atau jalur..."
                    aria-label="Cari silsilah sanad"
                    className="pl-8 h-9 text-xs"
                  />
                </div>
                {qiraatOptions.length > 1 && (
                  <Select value={qiraatFilter} onValueChange={setQiraatFilter}>
                    <SelectTrigger className="w-full sm:w-52 h-9 text-xs">
                      <SelectValue placeholder="Semua Qiraat" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">Semua Qiraat</SelectItem>
                      {qiraatOptions.map((q) => (
                        <SelectItem key={q} value={q}>
                          {q}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
            )}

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
              <div className="py-10 text-center text-xs text-muted-foreground border border-dashed border-border rounded-md">
                Belum ada catatan sanad untuk santri ini.
              </div>
            ) : filteredSanad.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground border border-dashed border-border rounded-md">
                Tidak ada silsilah sanad yang cocok dengan pencarian atau filter.
              </div>
            ) : (
              filteredSanad.map((item) => {
                const nodes = parseSanadChain(item.rantai_sanad, item.guru?.name);
                const shouldCollapse =
                  nodes.length > COLLAPSE_THRESHOLD && !expandedIds[item.id_sanad] && !qLower;
                const hiddenCount = shouldCollapse ? nodes.length - 5 : 0;
                const visibleNodes = shouldCollapse
                  ? [...nodes.slice(0, 2), ...nodes.slice(-3)]
                  : nodes;

                return (
                  <div
                    key={item.id_sanad}
                    className="rounded-lg border border-border bg-card p-4 sm:p-5 space-y-4"
                  >
                    <div className="flex items-start justify-between gap-3 flex-wrap">
                      <div className="space-y-1.5">
                        <h3 className="font-semibold text-base text-foreground">
                          {item.nama_sanad}
                        </h3>
                        <div className="flex items-center gap-2 flex-wrap">
                          {item.qiraat && <Badge variant="secondary">{item.qiraat}</Badge>}
                          {item.jalur_riwayat && (
                            <Badge variant="outline">{item.jalur_riwayat}</Badge>
                          )}
                          <Badge variant="outline" className="tabular-nums">
                            {nodes.length} Mata Rantai
                          </Badge>
                        </div>
                        {(item.guru?.name || item.tanggal_diberikan) && (
                          <p className="text-xs text-muted-foreground">
                            {item.guru?.name ? `Mujiz: ${item.guru.name}` : ""}
                            {item.guru?.name && item.tanggal_diberikan ? " · " : ""}
                            {item.tanggal_diberikan
                              ? format(new Date(item.tanggal_diberikan), "dd MMMM yyyy", {
                                  locale: idLocale,
                                })
                              : ""}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-1 print:hidden">
                        {isSafeHttpsUrl(item.file_sanad_url) && (
                          <Button
                            asChild
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            title="Lihat Dokumen Sanad"
                          >
                            <a
                              href={item.file_sanad_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label="Buka dokumen sanad"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          aria-label="Edit sanad"
                          onClick={() => openModal(item)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive"
                          aria-label="Hapus sanad"
                          onClick={() => setDeleteTarget(item)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>

                    {/* Connected Vertical Lineage Tree */}
                    <div className="relative pl-6 border-l border-border ml-3 space-y-3 py-1">
                      {visibleNodes.map((node, visibleIdx) => {
                        const isMatch =
                          Boolean(qLower) && node.nama.toLowerCase().includes(qLower);
                        const roleMeta = ROLE_META[node.role];
                        const showCollapseGap = shouldCollapse && visibleIdx === 2;

                        return (
                          <div key={`${item.id_sanad}-gen-${node.generasi}`}>
                            {showCollapseGap && (
                              <div className="mb-3">
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  className="h-7 text-xs print:hidden"
                                  onClick={() => toggleExpand(item.id_sanad)}
                                >
                                  <ChevronDown className="h-3.5 w-3.5 mr-1" />
                                  Tampilkan {hiddenCount} mata rantai lainnya
                                </Button>
                              </div>
                            )}

                            <div className="relative flex items-center gap-3">
                              <span
                                aria-hidden="true"
                                className={`absolute -left-[34px] h-5 w-5 rounded-full border text-[10px] font-semibold flex items-center justify-center tabular-nums ${
                                  node.role === "SUMBER" || node.role === "SANTRI"
                                    ? "bg-primary text-primary-foreground border-primary"
                                    : "bg-background text-foreground border-border"
                                }`}
                              >
                                {node.generasi}
                              </span>

                              <div
                                className={`flex-1 rounded-md border px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 ${
                                  isMatch
                                    ? "border-primary bg-[#e2f6d4]/40 dark:bg-primary/10"
                                    : "border-border bg-muted/30"
                                }`}
                              >
                                <span
                                  className={`text-sm ${
                                    isMatch || node.role === "SUMBER" || node.role === "SANTRI"
                                      ? "font-semibold text-foreground"
                                      : "font-medium text-foreground"
                                  }`}
                                >
                                  {node.nama}
                                </span>
                                {node.role !== "PERIWAYAT" && (
                                  <Badge
                                    variant="outline"
                                    className={`text-[10px] w-fit ${roleMeta.className}`}
                                  >
                                    {roleMeta.label}
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {nodes.length > COLLAPSE_THRESHOLD && expandedIds[item.id_sanad] && !qLower && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 text-xs print:hidden"
                        onClick={() => toggleExpand(item.id_sanad)}
                      >
                        <ChevronUp className="h-3.5 w-3.5 mr-1" /> Ringkas tampilan
                      </Button>
                    )}

                    {item.keterangan && (
                      <p className="text-xs text-muted-foreground border-t border-border pt-3">
                        {item.keterangan}
                      </p>
                    )}
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      )}

      {/* Add / Edit Dialog */}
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
              <div className="flex items-center justify-between gap-2">
                <Label className="text-xs">
                  Rantai Sanad (pisahkan dengan baris baru atau &lsquo;-&gt;&rsquo;)
                </Label>
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  {formParsedNodes.length} mata rantai terdeteksi
                </span>
              </div>
              <Textarea
                rows={4}
                value={form.rantai_sanad}
                onChange={(e) => setForm((p) => ({ ...p, rantai_sanad: e.target.value }))}
                placeholder="Allah SWT -> Jibril AS -> Rasulullah SAW -> ... -> Syaikh -> Santri"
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
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button
              disabled={
                !form.nama_sanad.trim() ||
                !form.rantai_sanad.trim() ||
                saveMutation.isPending
              }
              onClick={() => saveMutation.mutate()}
            >
              Simpan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Data Sanad?</AlertDialogTitle>
            <AlertDialogDescription>
              Silsilah sanad{" "}
              <span className="font-semibold text-foreground">
                {deleteTarget?.nama_sanad}
              </span>{" "}
              akan dihapus dari catatan santri.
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
