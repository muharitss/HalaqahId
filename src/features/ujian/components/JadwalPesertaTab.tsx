import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  format,
  startOfMonth,
  endOfMonth,
  addMonths,
  subMonths,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
} from "date-fns";
import { id as idLocale } from "date-fns/locale";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  List,
  Lock,
  Plus,
  Play,
  Loader2,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Checkbox } from "@/components/ui/checkbox";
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
import { halaqahManagementService } from "@/features/halaqah/api/halaqahManagementService";
import {
  ujianService,
  type ExamSchedule,
  type ExamTemplate,
} from "@/features/setoran/api/ujian-api";
import { cn } from "@/lib/utils";

interface JadwalPesertaTabProps {
  canManage: boolean;
  onOpenWorkspace: (idJadwal: number) => void;
}

const getAllowedStatuses = (
  current: ExamSchedule["status"],
): Array<ExamSchedule["status"]> => {
  if (current === "DRAFT") return ["DRAFT", "AKTIF", "DIBATALKAN"];
  if (current === "AKTIF") return ["AKTIF", "SELESAI", "DIBATALKAN"];
  return [current];
};

const statusLabel = (s: ExamSchedule["status"]) => {
  switch (s) {
    case "AKTIF":
      return "Aktif";
    case "SELESAI":
      return "Selesai";
    case "DIBATALKAN":
      return "Dibatalkan";
    default:
      return "Draft";
  }
};

export function JadwalPesertaTab({ canManage, onOpenWorkspace }: JadwalPesertaTabProps) {
  const queryClient = useQueryClient();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [viewMode, setViewMode] = useState<"calendar" | "list">("calendar");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [lockConfirmOpen, setLockConfirmOpen] = useState(false);

  const [createForm, setCreateForm] = useState({
    judul_jadwal: "",
    id_template: "",
    tanggal_ujian: format(new Date(), "yyyy-MM-dd"),
    periode_start: format(startOfMonth(new Date()), "yyyy-MM-dd"),
    periode_end: format(new Date(), "yyyy-MM-dd"),
    status: "DRAFT" as ExamSchedule["status"],
    target_halaqah_ids: [] as number[],
    catatan: "",
  });

  const schedulesQuery = useQuery({
    queryKey: ["ujian-schedules-workspace"],
    queryFn: async () => {
      const res = await ujianService.getExamSchedules({ include_summary: true });
      return res.data || [];
    },
  });

  const templatesQuery = useQuery({
    queryKey: ["ujian-templates-active"],
    queryFn: async () => {
      const res = await ujianService.getExamTemplates();
      return res.data || [];
    },
    enabled: canManage,
  });

  const halaqahQuery = useQuery({
    queryKey: ["halaqah-list-ujian"],
    queryFn: async () => {
      return (await halaqahManagementService.getAllHalaqah()) || [];
    },
    enabled: canManage,
  });

  const schedules = useMemo(() => schedulesQuery.data || [], [schedulesQuery.data]);
  const templates: ExamTemplate[] = templatesQuery.data || [];
  const halaqahs = halaqahQuery.data || [];

  const monthSchedules = useMemo(
    () =>
      schedules.filter((s) => isSameMonth(new Date(s.tanggal_ujian), currentMonth)),
    [schedules, currentMonth],
  );

  const selectedSchedule = useMemo(() => {
    if (selectedId) {
      const found = schedules.find((s) => s.id_jadwal === selectedId);
      if (found) return found;
    }
    return monthSchedules[0] || schedules[0] || null;
  }, [schedules, monthSchedules, selectedId]);

  const calendarDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(currentMonth), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(currentMonth), { weekStartsOn: 1 });
    return eachDayOfInterval({ start, end });
  }, [currentMonth]);

  const createMutation = useMutation({
    mutationFn: () =>
      ujianService.createExamSchedule({
        id_template: Number(createForm.id_template),
        judul_jadwal: createForm.judul_jadwal.trim(),
        tanggal_ujian: createForm.tanggal_ujian,
        periode_start: createForm.periode_start,
        periode_end: createForm.periode_end,
        status: createForm.status,
        target_halaqah_ids:
          createForm.target_halaqah_ids.length > 0 ? createForm.target_halaqah_ids : null,
        catatan: createForm.catatan.trim() || undefined,
      }),
    onSuccess: (res) => {
      toast.success("Jadwal ujian berhasil dibuat");
      setCreateOpen(false);
      if (res.data?.id_jadwal) setSelectedId(res.data.id_jadwal);
      void queryClient.invalidateQueries({ queryKey: ["ujian-schedules-workspace"] });
    },
    onError: (err: any) => toast.error(err?.message || "Gagal membuat jadwal"),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: ExamSchedule["status"] }) =>
      ujianService.updateExamSchedule(id, {
        status,
        tanggal_ujian: selectedSchedule?.tanggal_ujian.slice(0, 10),
        periode_start: selectedSchedule?.periode_start.slice(0, 10),
        periode_end: selectedSchedule?.periode_end.slice(0, 10),
      }),
    onSuccess: () => {
      toast.success("Status jadwal diperbarui");
      void queryClient.invalidateQueries({ queryKey: ["ujian-schedules-workspace"] });
    },
    onError: (err: any) => toast.error(err?.message || "Gagal memperbarui status jadwal"),
  });

  const lockMutation = useMutation({
    mutationFn: (id: number) => ujianService.lockSnapshot(id),
    onSuccess: (res) => {
      toast.success(
        `Snapshot terkunci untuk ${res.data?.santri_count ?? 0} santri (${res.data?.empty_setoran_count ?? 0} tanpa setoran)`,
      );
      setLockConfirmOpen(false);
      void queryClient.invalidateQueries({ queryKey: ["ujian-schedules-workspace"] });
      void queryClient.invalidateQueries({ queryKey: ["ujian-peserta"] });
    },
    onError: (err: any) => toast.error(err?.message || "Gagal mengunci snapshot"),
  });

  const toggleTargetHalaqah = (idHalaqah: number) => {
    setCreateForm((prev) => ({
      ...prev,
      target_halaqah_ids: prev.target_halaqah_ids.includes(idHalaqah)
        ? prev.target_halaqah_ids.filter((id) => id !== idHalaqah)
        : [...prev.target_halaqah_ids, idHalaqah],
    }));
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-lg border border-border bg-card">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => setCurrentMonth((m) => subMonths(m, 1))}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="px-3 text-xs font-semibold text-foreground min-w-[120px] text-center">
              {format(currentMonth, "MMMM yyyy", { locale: idLocale })}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => setCurrentMonth((m) => addMonths(m, 1))}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
          <div className="flex items-center rounded-lg border border-border bg-muted/40 p-0.5">
            <Button
              type="button"
              variant={viewMode === "calendar" ? "default" : "ghost"}
              size="sm"
              className="h-7 text-xs gap-1"
              onClick={() => setViewMode("calendar")}
            >
              <CalendarIcon className="h-3.5 w-3.5" /> Kalender
            </Button>
            <Button
              type="button"
              variant={viewMode === "list" ? "default" : "ghost"}
              size="sm"
              className="h-7 text-xs gap-1"
              onClick={() => setViewMode("list")}
            >
              <List className="h-3.5 w-3.5" /> Daftar
            </Button>
          </div>
        </div>

        {canManage && (
          <Button
            type="button"
            size="sm"
            className="h-8.5 text-xs gap-1.5"
            onClick={() => setCreateOpen(true)}
          >
            <Plus className="h-3.5 w-3.5" /> Buat jadwal ujian
          </Button>
        )}
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-8 rounded-xl border border-border bg-card overflow-hidden">
          {viewMode === "calendar" ? (
            <div className="p-3">
              <div className="grid grid-cols-7 gap-1 mb-1">
                {["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((d) => (
                  <div key={d} className="text-[11px] font-medium text-muted-foreground text-center py-1">
                    {d}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {calendarDays.map((day) => {
                  const inMonth = isSameMonth(day, currentMonth);
                  const daySchedules = schedules.filter((s) =>
                    isSameDay(new Date(s.tanggal_ujian), day),
                  );
                  return (
                    <div
                      key={day.toISOString()}
                      className={cn(
                        "min-h-[76px] p-1.5 rounded-lg border border-border/70 flex flex-col gap-1",
                        !inMonth && "bg-muted/20 opacity-50",
                      )}
                    >
                      <span className="text-[11px] font-medium text-muted-foreground tabular-nums">
                        {format(day, "d")}
                      </span>
                      {daySchedules.map((s) => (
                        <button
                          key={s.id_jadwal}
                          type="button"
                          onClick={() => setSelectedId(s.id_jadwal)}
                          className={cn(
                            "text-left text-[10px] font-medium px-1.5 py-0.5 rounded truncate border transition-colors",
                            selectedSchedule?.id_jadwal === s.id_jadwal
                              ? "bg-primary text-primary-foreground border-primary"
                              : s.status === "AKTIF"
                                ? "bg-primary/10 text-primary border-primary/20"
                                : "bg-muted text-foreground border-border",
                          )}
                        >
                          {s.judul_jadwal}
                        </button>
                      ))}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {schedules.length === 0 ? (
                <div className="p-10 text-center text-xs text-muted-foreground">
                  Belum ada jadwal ujian.
                </div>
              ) : (
                schedules.map((s) => {
                  const isSel = selectedSchedule?.id_jadwal === s.id_jadwal;
                  return (
                    <button
                      key={s.id_jadwal}
                      type="button"
                      onClick={() => setSelectedId(s.id_jadwal)}
                      className={cn(
                        "w-full text-left p-3.5 flex items-center justify-between gap-3 hover:bg-muted/40 transition-colors",
                        isSel && "bg-primary/10 hover:bg-primary/10",
                      )}
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-foreground truncate">
                          {s.judul_jadwal}
                        </div>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          {format(new Date(s.tanggal_ujian), "dd MMM yyyy", { locale: idLocale })} ·{" "}
                          {s.template?.nama_template || "Templat"}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {s.is_snapshot_locked && (
                          <Lock className="h-3.5 w-3.5 text-muted-foreground" />
                        )}
                        <Badge
                          variant={s.status === "AKTIF" ? "default" : "outline"}
                          className="text-[11px]"
                        >
                          {statusLabel(s.status)}
                        </Badge>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>

        {/* Right Detail Panel */}
        <div className="lg:col-span-4 rounded-xl border border-border bg-card p-4 space-y-4">
          {!selectedSchedule ? (
            <div className="py-10 text-center text-xs text-muted-foreground">
              Pilih jadwal ujian untuk melihat rincian dan progres peserta.
            </div>
          ) : (
            <>
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <Badge
                    variant={selectedSchedule.status === "AKTIF" ? "default" : "outline"}
                    className="text-[11px]"
                  >
                    {statusLabel(selectedSchedule.status)}
                  </Badge>
                  {selectedSchedule.is_snapshot_locked && (
                    <Badge variant="outline" className="text-[11px] gap-1 text-muted-foreground">
                      <Lock className="h-3 w-3" /> Terkunci
                    </Badge>
                  )}
                </div>
                <h4 className="text-base font-semibold text-foreground pt-1">
                  {selectedSchedule.judul_jadwal}
                </h4>
                <p className="text-xs text-muted-foreground">
                  {selectedSchedule.template?.nama_template} ·{" "}
                  {selectedSchedule.template?.metode_penilaian === "RUBRIK" ? "Rubrik" : "Formula"}
                </p>
              </div>

              <div className="rounded-lg bg-muted/40 border border-border p-3 text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Tanggal ujian</span>
                  <span className="font-medium tabular-nums">
                    {format(new Date(selectedSchedule.tanggal_ujian), "dd MMM yyyy", { locale: idLocale })}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Periode materi</span>
                  <span className="font-medium tabular-nums">
                    {selectedSchedule.periode_start.slice(0, 10)} → {selectedSchedule.periode_end.slice(0, 10)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Target halaqah</span>
                  <span className="font-medium">
                    {selectedSchedule.target_halaqah_ids && selectedSchedule.target_halaqah_ids.length > 0
                      ? `${selectedSchedule.target_halaqah_ids.length} halaqah terpilih`
                      : "Semua halaqah"}
                  </span>
                </div>
              </div>

              {/* Status transition */}
              {canManage && selectedSchedule.status !== "SELESAI" && selectedSchedule.status !== "DIBATALKAN" && (
                <div className="space-y-1.5">
                  <Label className="text-xs">Ubah status jadwal</Label>
                  <Select
                    value={selectedSchedule.status}
                    disabled={statusMutation.isPending}
                    onValueChange={(v) =>
                      statusMutation.mutate({
                        id: selectedSchedule.id_jadwal,
                        status: v as ExamSchedule["status"],
                      })
                    }
                  >
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {getAllowedStatuses(selectedSchedule.status).map((st) => (
                        <SelectItem key={st} value={st}>
                          {statusLabel(st)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* Snapshot lock card */}
              <div className="rounded-lg border border-border p-3 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-foreground">Snapshot materi hafalan</span>
                  <span className="text-muted-foreground">
                    {selectedSchedule.is_snapshot_locked ? "Terkunci" : "Dinamis"}
                  </span>
                </div>
                {canManage && !selectedSchedule.is_snapshot_locked && selectedSchedule.status !== "DIBATALKAN" && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="w-full h-8 text-xs gap-1.5"
                    disabled={lockMutation.isPending}
                    onClick={() => setLockConfirmOpen(true)}
                  >
                    <Lock className="h-3.5 w-3.5" /> Kunci snapshot materi
                  </Button>
                )}
              </div>

              {/* Progress summary */}
              {selectedSchedule.peserta_summary && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" /> Progres peserta
                    </span>
                    <span className="font-medium tabular-nums">
                      {selectedSchedule.peserta_summary.sudah_dinilai}/
                      {selectedSchedule.peserta_summary.total_target}
                    </span>
                  </div>
                  <Progress value={selectedSchedule.peserta_summary.persentase_selesai} className="h-1.5" />
                  <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
                    <div className="rounded-md bg-muted/40 p-1.5">
                      <div className="font-semibold text-primary tabular-nums">
                        {selectedSchedule.peserta_summary.lulus}
                      </div>
                      <div className="text-muted-foreground">Lulus</div>
                    </div>
                    <div className="rounded-md bg-muted/40 p-1.5">
                      <div className="font-semibold text-amber-700 tabular-nums">
                        {selectedSchedule.peserta_summary.perlu_remedial}
                      </div>
                      <div className="text-muted-foreground">Remedial</div>
                    </div>
                    <div className="rounded-md bg-muted/40 p-1.5">
                      <div className="font-semibold text-foreground tabular-nums">
                        {selectedSchedule.peserta_summary.belum_diuji}
                      </div>
                      <div className="text-muted-foreground">Belum</div>
                    </div>
                  </div>
                </div>
              )}

              {(selectedSchedule.status === "AKTIF" || selectedSchedule.status === "SELESAI") && (
                <Button
                  type="button"
                  size="sm"
                  className="w-full h-9 text-xs gap-1.5"
                  onClick={() => onOpenWorkspace(selectedSchedule.id_jadwal)}
                >
                  <Play className="h-3.5 w-3.5" /> Buka Ruang Uji
                </Button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Create Schedule Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Buat jadwal ujian baru</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-1">
            <div className="space-y-1">
              <Label className="text-xs">Judul jadwal</Label>
              <Input
                value={createForm.judul_jadwal}
                onChange={(e) => setCreateForm((p) => ({ ...p, judul_jadwal: e.target.value }))}
                placeholder="Contoh: Ujian Pekanan Juz 30"
                className="h-9 text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Templat ujian</Label>
              <Select
                value={createForm.id_template}
                onValueChange={(v) => setCreateForm((p) => ({ ...p, id_template: v }))}
              >
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue placeholder="Pilih templat aktif..." />
                </SelectTrigger>
                <SelectContent>
                  {templates.map((t) => (
                    <SelectItem key={t.id_template} value={String(t.id_template)}>
                      {t.nama_template} ({t.metode_penilaian || "FORMULA"})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <Label className="text-xs">Tanggal ujian</Label>
                <Input
                  type="date"
                  value={createForm.tanggal_ujian}
                  onChange={(e) => setCreateForm((p) => ({ ...p, tanggal_ujian: e.target.value }))}
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Periode mulai</Label>
                <Input
                  type="date"
                  value={createForm.periode_start}
                  onChange={(e) => setCreateForm((p) => ({ ...p, periode_start: e.target.value }))}
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Periode akhir</Label>
                <Input
                  type="date"
                  value={createForm.periode_end}
                  onChange={(e) => setCreateForm((p) => ({ ...p, periode_end: e.target.value }))}
                  className="h-9 text-xs"
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Target halaqah (kosongkan untuk semua halaqah)</Label>
              <div className="max-h-28 overflow-y-auto rounded-md border border-border p-2 space-y-1.5">
                {halaqahs.map((h) => (
                  <label key={h.id_halaqah} className="flex items-center gap-2 text-xs cursor-pointer">
                    <Checkbox
                      checked={createForm.target_halaqah_ids.includes(h.id_halaqah)}
                      onCheckedChange={() => toggleTargetHalaqah(h.id_halaqah)}
                    />
                    <span>{h.name_halaqah}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Status awal</Label>
              <Select
                value={createForm.status}
                onValueChange={(v) =>
                  setCreateForm((p) => ({ ...p, status: v as ExamSchedule["status"] }))
                }
              >
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="DRAFT">Draft</SelectItem>
                  <SelectItem value="AKTIF">Aktif (langsung siap diuji)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Catatan (opsional)</Label>
              <Textarea
                value={createForm.catatan}
                onChange={(e) => setCreateForm((p) => ({ ...p, catatan: e.target.value }))}
                rows={2}
                className="text-xs"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setCreateOpen(false)}>
              Batal
            </Button>
            <Button
              size="sm"
              disabled={!createForm.judul_jadwal.trim() || !createForm.id_template || createMutation.isPending}
              onClick={() => createMutation.mutate()}
            >
              {createMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />}
              Simpan jadwal
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirm Lock Snapshot */}
      <AlertDialog open={lockConfirmOpen} onOpenChange={setLockConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Kunci snapshot materi hafalan?</AlertDialogTitle>
            <AlertDialogDescription>
              Sistem akan membekukan rentang materi seluruh santri target saat ini (termasuk santri
              dengan 0 setoran). Setoran susulan/backdated tidak akan mengubah cakupan materi ujian ini.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => selectedSchedule && lockMutation.mutate(selectedSchedule.id_jadwal)}
            >
              Ya, kunci snapshot
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
