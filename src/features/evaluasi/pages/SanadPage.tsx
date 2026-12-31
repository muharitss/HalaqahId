import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import {
  Plus,
  Pencil,
  Trash2,
  Loader2,
  ExternalLink,
  AlertCircle,
  Search,
  ChevronUp,
} from "lucide-react";
import { evaluasiService, type SanadItem } from "../api/evaluasiService";
import { santriService } from "@/features/santri/api/services/santriService";
import { getErrorMessage } from "@/utils/error";
import {
  buildVisibleSanadRows,
  filterSanadItems,
  parseSanadChain,
  type SanadNodeRole,
} from "../utils/sanadChain";
import {
  SubscriptionPaywallBanner,
  extractSubscriptionError,
} from "@/components/custom/SubscriptionPaywallBanner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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

const ROLE_BADGE_META: Record<
  Exclude<SanadNodeRole, "PERIWAYAT">,
  { label: string; className: string }
> = {
  SUMBER: {
    label: "Sumber Sanad",
    className: "bg-[#336400] text-white",
  },
  GURU: {
    label: "Mujiz Lembaga",
    className: "bg-[#F4F4F5] border border-[#E4E4E7] text-[#09090B]",
  },
  SANTRI: {
    label: "Penerima Sanad",
    className: "bg-[#336400] text-white",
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

  const activeSummaryPill = useMemo(() => {
    const first = filteredSanad[0] || sanadList[0];
    if (!first) return null;
    const parts = [
      first.qiraat ? `Riwayat ${first.qiraat}` : null,
      first.jalur_riwayat ? `Thariq ${first.jalur_riwayat}` : null,
    ].filter(Boolean);
    return parts.length > 0 ? parts.join(" · ") : null;
  }, [filteredSanad, sanadList]);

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

  const hasSearch = Boolean(search.trim());

  return (
    <div className="space-y-5">
      {/* Header matching FigCraft Page 06 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#09090B] dark:text-foreground">
            Silsilah &amp; Sanad Al-Qur&rsquo;an
          </h1>
          <p className="text-sm text-[#52525B] dark:text-muted-foreground mt-1">
            Penelusuran mata rantai periwayatan bacaan Al-Qur&rsquo;an yang bersambung hingga Rasulullah ﷺ.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {sanadList.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.print()}
              className="h-9 rounded-lg bg-white dark:bg-card border-[#E4E4E7] dark:border-border text-xs font-medium"
            >
              Cetak Silsilah
            </Button>
          )}
          <Button
            size="sm"
            disabled={!activeSantriId}
            onClick={() => openModal()}
            className="h-9 rounded-lg bg-[#336400] hover:bg-[#285000] text-white text-xs font-semibold"
          >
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
        <div className="space-y-5">
          {/* Toolbar Row: Santri, Riwayat Pill, Qiraat Filter & Search */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 print:hidden">
            <div className="flex flex-wrap items-center gap-2.5">
              <Select
                value={activeSantriId ? String(activeSantriId) : ""}
                onValueChange={setSelectedSantriId}
              >
                <SelectTrigger
                  aria-label="Pilih santri"
                  className="h-9 w-auto min-w-[180px] rounded-lg bg-white dark:bg-card border-[#E4E4E7] dark:border-border text-xs font-semibold"
                >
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

              {activeSummaryPill && (
                <span className="inline-flex items-center rounded-full bg-[#E2F6D4] px-3.5 py-1.5 text-xs font-semibold text-[#336400]">
                  {activeSummaryPill}
                </span>
              )}

              {qiraatOptions.length > 1 && (
                <Select value={qiraatFilter} onValueChange={setQiraatFilter}>
                  <SelectTrigger
                    aria-label="Filter qiraat"
                    className="h-9 w-auto min-w-[160px] rounded-lg bg-white dark:bg-card border-[#E4E4E7] dark:border-border text-xs font-medium"
                  >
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

            {sanadList.length > 0 && (
              <div className="relative w-full md:w-72">
                <Search
                  className={`absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 ${
                    hasSearch ? "text-[#92400E]" : "text-[#52525B]"
                  }`}
                  aria-hidden="true"
                />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari nama ulama atau periwayat..."
                  aria-label="Cari silsilah sanad"
                  className={`pl-9 h-9 rounded-lg text-xs bg-white dark:bg-card transition-colors ${
                    hasSearch
                      ? "border-[#D97706] ring-1 ring-[#D97706]/30 text-[#92400E] font-semibold focus-visible:ring-[#D97706]/40"
                      : "border-[#E4E4E7] dark:border-border"
                  }`}
                />
              </div>
            )}
          </div>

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
            <div className="rounded-xl border border-[#E4E4E7] bg-white py-12 flex items-center justify-center gap-2 text-[#52525B] text-sm">
              <Loader2 className="h-4 w-4 animate-spin text-[#336400]" />
              Memuat silsilah sanad...
            </div>
          ) : sanadError ? null : sanadList.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#E4E4E7] bg-white dark:bg-card py-12 text-center text-xs text-[#52525B]">
              Belum ada catatan sanad untuk santri ini.
            </div>
          ) : filteredSanad.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#E4E4E7] bg-white dark:bg-card py-10 text-center text-xs text-[#52525B]">
              Tidak ada silsilah sanad yang cocok dengan pencarian atau filter.
            </div>
          ) : (
            filteredSanad.map((item) => {
              const nodes = parseSanadChain(item.rantai_sanad, item.guru?.name);
              const isExpanded = Boolean(expandedIds[item.id_sanad]);
              const rows = buildVisibleSanadRows(nodes, {
                expanded: isExpanded,
                search,
                collapseThreshold: COLLAPSE_THRESHOLD,
              });

              const formattedDate = item.tanggal_diberikan
                ? format(new Date(item.tanggal_diberikan), "dd MMMM yyyy", {
                    locale: idLocale,
                  })
                : null;

              return (
                <section
                  key={item.id_sanad}
                  className="rounded-xl border border-[#E4E4E7] dark:border-border bg-white dark:bg-card p-5 sm:p-6 space-y-5"
                >
                  {/* Lineage Card Header */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-base sm:text-lg font-bold text-[#09090B] dark:text-foreground tabular-nums">
                      {item.nama_sanad} · {nodes.length} Generasi Bersambung
                    </h2>

                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#E2F6D4] px-3 py-1 text-xs font-semibold text-[#336400]">
                        <span aria-hidden="true">✓</span> Terverifikasi Lembaga
                      </span>

                      <div className="flex items-center gap-0.5 print:hidden">
                        {isSafeHttpsUrl(item.file_sanad_url) && (
                          <Button
                            asChild
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-[#52525B] hover:text-[#09090B]"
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
                          className="h-8 w-8 text-[#52525B] hover:text-[#09090B]"
                          aria-label="Edit sanad"
                          onClick={() => openModal(item)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-[#991B1B] hover:bg-[#FEF2F2]"
                          aria-label="Hapus sanad"
                          onClick={() => setDeleteTarget(item)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* Vertical Connected Spine */}
                  <div className="relative space-y-3">
                    <div
                      aria-hidden="true"
                      className="absolute left-[17px] top-4 bottom-4 w-px bg-[#E4E4E7] dark:bg-border"
                    />

                    {rows.map((row, rowIdx) => {
                      if (row.kind === "collapsed") {
                        return (
                          <div
                            key={`${item.id_sanad}-collapsed-${rowIdx}`}
                            className="relative pl-13 py-1 print:hidden"
                          >
                            <button
                              type="button"
                              onClick={() => toggleExpand(item.id_sanad)}
                              className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F4F5] dark:bg-muted border border-[#E4E4E7] dark:border-border px-4 py-1.5 text-xs font-medium text-[#52525B] dark:text-muted-foreground hover:text-[#09090B] hover:border-[#52525B] transition-colors cursor-pointer tabular-nums"
                            >
                              <span aria-hidden="true">···</span>
                              <span>
                                {row.count} generasi periwayat bersambung · Tampilkan semua ({row.count})
                              </span>
                              <span aria-hidden="true">···</span>
                            </button>
                          </div>
                        );
                      }

                      const { node, isMatch } = row;
                      const isEndpoint =
                        node.role === "SUMBER" || node.role === "SANTRI";

                      const circleClass = isMatch
                        ? "bg-[#FEF3C7] border-2 border-[#D97706] text-[#92400E]"
                        : isEndpoint
                        ? "bg-[#336400] text-white"
                        : node.role === "GURU"
                        ? "bg-white dark:bg-card border-2 border-[#5EA500] text-[#336400]"
                        : "bg-white dark:bg-card border border-[#E4E4E7] dark:border-border text-[#09090B] dark:text-foreground";

                      const cardClass = isMatch
                        ? "bg-[#FEF3C7] border-[#D97706]"
                        : isEndpoint
                        ? "bg-[#E2F6D4] border-[#5EA500]"
                        : "bg-white dark:bg-card border-[#E4E4E7] dark:border-border";

                      const nameClass = isMatch
                        ? "text-[#92400E] font-bold"
                        : "text-[#09090B] dark:text-foreground font-bold";

                      const subline =
                        node.role === "SANTRI"
                          ? [
                              formattedDate ? `Tercatat ${formattedDate}` : null,
                              item.jalur_riwayat ? `Jalur ${item.jalur_riwayat}` : null,
                            ]
                              .filter(Boolean)
                              .join(" · ")
                          : node.role === "GURU"
                          ? [
                              item.qiraat ? `Pemegang Sanad Qiraat ${item.qiraat}` : null,
                              item.sekolah?.nama_sekolah || null,
                            ]
                              .filter(Boolean)
                              .join(" · ")
                          : null;

                      const roleBadge =
                        node.role !== "PERIWAYAT"
                          ? ROLE_BADGE_META[node.role]
                          : null;

                      return (
                        <div
                          key={`${item.id_sanad}-gen-${node.generasi}`}
                          className="relative flex items-center gap-4"
                        >
                          <span
                            aria-hidden="true"
                            className={`h-9 w-9 rounded-full flex items-center justify-center text-xs font-bold tabular-nums shrink-0 z-10 ${circleClass}`}
                          >
                            {node.generasi}
                          </span>

                          <div
                            className={`flex-1 rounded-xl border px-4 py-3 ${cardClass}`}
                          >
                            <div className="flex flex-wrap items-center gap-2">
                              <span className={`text-sm ${nameClass}`}>
                                {node.nama}
                              </span>
                              {roleBadge && (
                                <span
                                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${roleBadge.className}`}
                                >
                                  {roleBadge.label}
                                </span>
                              )}
                              {isMatch && (
                                <span className="inline-flex items-center rounded-full bg-[#92400E] text-white px-2.5 py-0.5 text-[11px] font-semibold">
                                  Cocok pencarian
                                </span>
                              )}
                            </div>

                            {subline && (
                              <p
                                className={`text-xs mt-1 tabular-nums ${
                                  isMatch
                                    ? "text-[#92400E]"
                                    : isEndpoint
                                    ? "text-[#336400]"
                                    : "text-[#52525B] dark:text-muted-foreground"
                                }`}
                              >
                                {subline}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {nodes.length > COLLAPSE_THRESHOLD && isExpanded && !hasSearch && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-8 text-xs text-[#52525B] hover:text-[#09090B] print:hidden"
                      onClick={() => toggleExpand(item.id_sanad)}
                    >
                      <ChevronUp className="h-3.5 w-3.5 mr-1" /> Ringkas tampilan
                    </Button>
                  )}

                  {item.keterangan && (
                    <p className="text-xs text-[#52525B] dark:text-muted-foreground border-t border-[#E4E4E7] dark:border-border pt-3">
                      {item.keterangan}
                    </p>
                  )}
                </section>
              );
            })
          )}
        </div>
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
                <span className="text-[11px] text-[#52525B] tabular-nums">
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
              className="bg-[#336400] hover:bg-[#285000] text-white"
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
