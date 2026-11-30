import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { BookOpenCheck, Edit2, Loader2, RefreshCw, Search } from "lucide-react";
import {
  progresService,
  type SurahProgressItem,
  type SurahProgressStatus,
} from "../api/services/progresService";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface SurahProgressSectionProps {
  santriId: number;
  enabled: boolean;
}

const STATUS_BADGE: Record<SurahProgressStatus, "default" | "secondary" | "outline"> = {
  LANCAR: "default",
  SELESAI: "default",
  PROSES: "secondary",
  BELUM: "outline",
};

export function SurahProgressSection({ santriId, enabled }: SurahProgressSectionProps) {
  const queryClient = useQueryClient();
  const [expanded, setExpanded] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  const [editingSurah, setEditingSurah] = useState<SurahProgressItem | null>(null);
  const [editForm, setEditForm] = useState<{
    status: SurahProgressStatus;
    persentase: string;
    ayat_terakhir: string;
    halaman_terakhir: string;
  }>({
    status: "PROSES",
    persentase: "0",
    ayat_terakhir: "",
    halaman_terakhir: "",
  });

  const { data: summaryRes, isLoading: loadingSummary } = useQuery({
    queryKey: ["santri-progress-summary", santriId],
    queryFn: () => progresService.getSantriProgressSummary(santriId),
    enabled,
  });

  const { data: surahList = [], isLoading: loadingSurahs } = useQuery({
    queryKey: ["santri-surah-progress", santriId, statusFilter, search],
    queryFn: () =>
      progresService.getSantriSurahProgress(santriId, {
        status: statusFilter === "ALL" ? undefined : statusFilter,
        search: search.trim() || undefined,
      }),
    enabled: enabled && expanded,
  });

  const backfillMutation = useMutation({
    mutationFn: () => progresService.backfillSantriProgress(santriId),
    onSuccess: (res) => {
      toast.success(`Backfill selesai (${res?.total_surat_updated ?? 0} surah diperbarui)`);
      void queryClient.invalidateQueries({ queryKey: ["santri-progress-summary", santriId] });
      void queryClient.invalidateQueries({ queryKey: ["santri-surah-progress", santriId] });
    },
    onError: () => toast.error("Gagal melakukan backfill progres surah"),
  });

  const updateMutation = useMutation({
    mutationFn: () => {
      if (!editingSurah) throw new Error("No surah selected");
      return progresService.updateSantriSurahProgress(santriId, editingSurah.id_surat, {
        status: editForm.status,
        persentase: Math.max(0, Math.min(100, Number(editForm.persentase) || 0)),
        ayat_terakhir: editForm.ayat_terakhir ? Number(editForm.ayat_terakhir) : null,
        halaman_terakhir: editForm.halaman_terakhir ? Number(editForm.halaman_terakhir) : null,
      });
    },
    onSuccess: () => {
      toast.success("Progres surah diperbarui");
      setEditingSurah(null);
      void queryClient.invalidateQueries({ queryKey: ["santri-progress-summary", santriId] });
      void queryClient.invalidateQueries({ queryKey: ["santri-surah-progress", santriId] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || "Gagal memperbarui progres surah");
    },
  });

  const openEdit = (item: SurahProgressItem) => {
    setEditingSurah(item);
    setEditForm({
      status: item.status,
      persentase: String(item.persentase ?? 0),
      ayat_terakhir: item.ayat_terakhir ? String(item.ayat_terakhir) : "",
      halaman_terakhir: item.halaman_terakhir ? String(item.halaman_terakhir) : "",
    });
  };

  const s = summaryRes?.summary;

  return (
    <div className="border-t bg-muted/10 px-6 py-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
          <BookOpenCheck className="h-4 w-4 text-primary" />
          <span>Ringkasan Al-Qur&apos;an &amp; Progres per Surah</span>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            className="h-7 text-xs gap-1.5"
            disabled={backfillMutation.isPending}
            onClick={() => backfillMutation.mutate()}
          >
            <RefreshCw className={`h-3 w-3 ${backfillMutation.isPending ? "animate-spin" : ""}`} />
            Hitung Ulang (Backfill)
          </Button>
          <Button
            size="sm"
            variant="secondary"
            className="h-7 text-xs"
            onClick={() => setExpanded((v) => !v)}
          >
            {expanded ? "Tutup 114 Surah" : "Kelola per Surah"}
          </Button>
        </div>
      </div>

      {loadingSummary ? (
        <div className="text-xs text-muted-foreground flex items-center gap-1.5">
          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Memuat ringkasan...
        </div>
      ) : s ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="rounded-md border bg-card px-3 py-2">
            <div className="text-[10px] text-muted-foreground">Juz Selesai</div>
            <div className="font-bold text-sm">{s.total_juz_selesai}</div>
          </div>
          <div className="rounded-md border bg-card px-3 py-2">
            <div className="text-[10px] text-muted-foreground">Halaman Unik</div>
            <div className="font-bold text-sm">{s.total_halaman_selesai}</div>
          </div>
          <div className="rounded-md border bg-card px-3 py-2">
            <div className="text-[10px] text-muted-foreground">Surah Selesai/Lancar</div>
            <div className="font-bold text-sm">{s.total_surat_selesai} / 114</div>
          </div>
          <div className="rounded-md border bg-card px-3 py-2 space-y-1">
            <div className="flex justify-between text-[10px] text-muted-foreground">
              <span>Capaian Total</span>
              <span className="font-bold text-primary">{s.persentase_keseluruhan}%</span>
            </div>
            <Progress value={s.persentase_keseluruhan} className="h-1.5" />
          </div>
        </div>
      ) : null}

      {expanded && (
        <div className="space-y-2.5 pt-2">
          <div className="flex flex-wrap gap-2">
            <div className="relative flex-1 min-w-[180px]">
              <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-2.5 top-2" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari surah (Al-Baqarah, 78, An-Naba)..."
                className="h-7 pl-8 text-xs"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-7 w-36 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua Status</SelectItem>
                <SelectItem value="LANCAR">LANCAR</SelectItem>
                <SelectItem value="SELESAI">SELESAI</SelectItem>
                <SelectItem value="PROSES">PROSES</SelectItem>
                <SelectItem value="BELUM">BELUM</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {loadingSurahs ? (
            <div className="py-6 flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Memuat daftar surah...
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-64 overflow-y-auto pr-1">
              {surahList.map((item) => (
                <div
                  key={item.id_surat}
                  className="rounded-md border bg-card p-2.5 text-xs flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-semibold truncate">
                      {item.id_surat}. {item.nama_latin}
                    </div>
                    <div className="text-[10px] text-muted-foreground">
                      {item.persentase}% • Ayat {item.ayat_terakhir ?? 0}/{item.jumlah_ayat}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Badge variant={STATUS_BADGE[item.status]} className="text-[10px]">
                      {item.status}
                    </Badge>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-6 w-6"
                      title="Edit Manual Progres Surah"
                      onClick={() => openEdit(item)}
                    >
                      <Edit2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <Dialog open={Boolean(editingSurah)} onOpenChange={(open) => !open && setEditingSurah(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base">
              Edit Progres: {editingSurah?.id_surat}. {editingSurah?.nama_latin}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2 text-xs">
            <div className="space-y-1">
              <Label className="text-xs">Status</Label>
              <Select
                value={editForm.status}
                onValueChange={(v) => setEditForm((p) => ({ ...p, status: v as SurahProgressStatus }))}
              >
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="BELUM">BELUM</SelectItem>
                  <SelectItem value="PROSES">PROSES</SelectItem>
                  <SelectItem value="SELESAI">SELESAI</SelectItem>
                  <SelectItem value="LANCAR">LANCAR</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <Label className="text-xs">Persentase (%)</Label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={editForm.persentase}
                  onChange={(e) => setEditForm((p) => ({ ...p, persentase: e.target.value }))}
                  className="h-8 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Ayat Terakhir</Label>
                <Input
                  type="number"
                  min={1}
                  max={editingSurah?.jumlah_ayat}
                  value={editForm.ayat_terakhir}
                  onChange={(e) => setEditForm((p) => ({ ...p, ayat_terakhir: e.target.value }))}
                  className="h-8 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Halaman</Label>
                <Input
                  type="number"
                  min={1}
                  max={604}
                  value={editForm.halaman_terakhir}
                  onChange={(e) => setEditForm((p) => ({ ...p, halaman_terakhir: e.target.value }))}
                  className="h-8 text-xs"
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setEditingSurah(null)}>
              Batal
            </Button>
            <Button size="sm" disabled={updateMutation.isPending} onClick={() => updateMutation.mutate()}>
              {updateMutation.isPending && <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />}
              Simpan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
