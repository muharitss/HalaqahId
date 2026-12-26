import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { format } from "date-fns";
import { CalendarHeart, Plus, Users, Trash2, Pencil, UserPlus, Loader2, AlertCircle } from "lucide-react";
import { komunikasiService, type EventItem } from "../api/komunikasiService";
import { santriService } from "@/features/santri/api/services/santriService";
import { getErrorMessage } from "@/utils/error";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import { useAuth } from "@/features/auth/components/auth-provider";
import { isKepalaRole } from "@/types/domain/enums";

function safeFormatDate(raw?: string | null): string {
  if (!raw) return "-";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  return format(d, "dd MMM yyyy");
}

export default function EventPage() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const canManage = user?.role ? isKepalaRole(user.role) : false;

  const [selectedEventId, setSelectedEventId] = useState<number | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<EventItem | null>(null);
  const [deleteEventTarget, setDeleteEventTarget] = useState<EventItem | null>(null);
  const [removeParticipantTarget, setRemoveParticipantTarget] = useState<{
    eventId: number;
    santriId: number;
    nama: string;
  } | null>(null);
  const [form, setForm] = useState({
    judul_event: "",
    jenis_event: "WISUDA_TAHFIDZ",
    tanggal_mulai: "",
    lokasi: "",
    kuota: "",
    deskripsi: "",
  });

  const [addSantriId, setAddSantriId] = useState("");
  const [kategoriLomba, setKategoriLomba] = useState("5_JUZ");

  const { data: events = [], isLoading, isError, error } = useQuery({
    queryKey: ["events-list"],
    queryFn: komunikasiService.getEvents,
  });

  const { data: santriList = [] } = useQuery({
    queryKey: ["santri-list-all"],
    queryFn: () => santriService.getAll(),
    enabled: canManage,
  });

  const activeEvent = events.find((e) => e.id_event === selectedEventId) || events[0] || null;
  const santriNameMap = new Map(santriList.map((s) => [s.id_santri, s.nama_santri]));

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload = {
        judul_event: form.judul_event.trim(),
        jenis_event: form.jenis_event,
        tanggal_mulai: form.tanggal_mulai,
        lokasi: form.lokasi.trim() || undefined,
        kuota: form.kuota.trim() ? Number(form.kuota) : editing ? null : undefined,
        deskripsi: form.deskripsi.trim() || undefined,
      };
      return editing
        ? komunikasiService.updateEvent(editing.id_event, payload)
        : komunikasiService.createEvent({
            ...payload,
            kuota: form.kuota.trim() ? Number(form.kuota) : undefined,
          });
    },
    onSuccess: (saved) => {
      toast.success(editing ? "Event diperbarui" : "Event dibuat");
      setModalOpen(false);
      setSelectedEventId(saved.id_event);
      void queryClient.invalidateQueries({ queryKey: ["events-list"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err, "Gagal menyimpan event"));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: komunikasiService.deleteEvent,
    onSuccess: () => {
      toast.success("Event dihapus");
      setDeleteEventTarget(null);
      setSelectedEventId(null);
      void queryClient.invalidateQueries({ queryKey: ["events-list"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err, "Gagal menghapus event"));
    },
  });

  const addParticipantMutation = useMutation({
    mutationFn: () =>
      komunikasiService.registerParticipant(activeEvent!.id_event, {
        id_santri: Number(addSantriId),
        kategori_lomba: kategoriLomba.trim() || undefined,
      }),
    onSuccess: () => {
      toast.success("Peserta event ditambahkan");
      setAddSantriId("");
      void queryClient.invalidateQueries({ queryKey: ["events-list"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err, "Gagal mendaftarkan peserta"));
    },
  });

  const updateParticipantMutation = useMutation({
    mutationFn: ({
      eventId,
      santriId,
      status_hadir,
    }: {
      eventId: number;
      santriId: number;
      status_hadir: string;
    }) => komunikasiService.updateParticipant(eventId, santriId, { status_hadir }),
    onSuccess: () => {
      toast.success("Status peserta diperbarui");
      void queryClient.invalidateQueries({ queryKey: ["events-list"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err, "Gagal memperbarui status peserta"));
    },
  });

  const removeParticipantMutation = useMutation({
    mutationFn: ({ eventId, santriId }: { eventId: number; santriId: number }) =>
      komunikasiService.removeParticipant(eventId, santriId),
    onSuccess: () => {
      toast.success("Peserta dihapus");
      setRemoveParticipantTarget(null);
      void queryClient.invalidateQueries({ queryKey: ["events-list"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err, "Gagal menghapus peserta"));
    },
  });

  const openModal = (item?: EventItem) => {
    setEditing(item || null);
    setForm({
      judul_event: item?.judul_event || "",
      jenis_event: item?.jenis_event || "WISUDA_TAHFIDZ",
      tanggal_mulai: item?.tanggal_mulai ? String(item.tanggal_mulai).slice(0, 10) : "",
      lokasi: item?.lokasi || "",
      kuota: item?.kuota ? String(item.kuota) : "",
      deskripsi: item?.deskripsi || "",
    });
    setModalOpen(true);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <CalendarHeart className="h-6 w-6 text-primary" />
            Event Wisuda &amp; Musabaqah
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Kelola agenda wisuda tahfidz, musabaqah, serta daftar peserta santri dan kuota.
          </p>
        </div>

        {canManage && (
          <Button size="sm" onClick={() => openModal()}>
            <Plus className="h-4 w-4 mr-1.5" /> Buat Event
          </Button>
        )}
      </div>

      {isError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="text-xs">
            {getErrorMessage(error, "Gagal memuat daftar event.")}
          </AlertDescription>
        </Alert>
      )}

      {isLoading ? (
        <div className="py-12 flex justify-center text-muted-foreground gap-2">
          <Loader2 className="h-5 w-5 animate-spin text-primary" /> Memuat event...
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle className="text-base">Daftar Agenda Event</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {events.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted-foreground border rounded-md border-dashed">
                  Belum ada event terdaftar.
                </div>
              ) : (
                events.map((ev) => (
                  <div
                    key={ev.id_event}
                    onClick={() => setSelectedEventId(ev.id_event)}
                    className={`p-3 rounded-lg border cursor-pointer flex items-start justify-between gap-2 ${
                      activeEvent?.id_event === ev.id_event
                        ? "border-primary bg-primary/5"
                        : "hover:bg-muted/40"
                    }`}
                  >
                    <div>
                      <div className="font-semibold text-sm">{ev.judul_event}</div>
                      <div className="text-xs text-muted-foreground mt-0.5">
                        {safeFormatDate(ev.tanggal_mulai)}
                        {ev.lokasi ? ` · ${ev.lokasi}` : ""}
                      </div>
                      <div className="flex gap-1.5 mt-2">
                        <Badge variant="outline" className="text-[10px]">{ev.jenis_event}</Badge>
                        <Badge variant="secondary" className="text-[10px]">
                          {ev.participants?.length || 0}
                          {ev.kuota ? ` / ${ev.kuota}` : ""} Peserta
                        </Badge>
                      </div>
                    </div>
                    {canManage && (
                      <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openModal(ev)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-destructive"
                          onClick={() => setDeleteEventTarget(ev)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Users className="h-4 w-4 text-primary" />
                Peserta Event {activeEvent ? `— ${activeEvent.judul_event}` : ""}
              </CardTitle>
              <CardDescription className="text-xs">
                {activeEvent?.deskripsi || "Daftar santri peserta pada event terpilih."}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {!activeEvent ? (
                <div className="py-10 text-center text-sm text-muted-foreground">Pilih event terlebih dahulu.</div>
              ) : (
                <>
                  {canManage && (
                    <div className="flex flex-col sm:flex-row gap-2">
                      <Select value={addSantriId} onValueChange={setAddSantriId}>
                        <SelectTrigger className="flex-1"><SelectValue placeholder="Pilih santri peserta..." /></SelectTrigger>
                        <SelectContent>
                          {santriList.map((s) => (
                            <SelectItem key={s.id_santri} value={String(s.id_santri)}>
                              {s.nama_santri}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Input
                        value={kategoriLomba}
                        onChange={(e) => setKategoriLomba(e.target.value)}
                        placeholder="Kategori (cth: 30_JUZ)"
                        className="sm:w-40"
                      />
                      <Button
                        size="sm"
                        disabled={!addSantriId || addParticipantMutation.isPending}
                        onClick={() => addParticipantMutation.mutate()}
                      >
                        <UserPlus className="h-4 w-4 mr-1.5" /> Daftar
                      </Button>
                    </div>
                  )}

                  {(activeEvent.participants || []).length === 0 ? (
                    <div className="py-8 text-center text-xs text-muted-foreground border rounded-md border-dashed">
                      Belum ada peserta terdaftar.
                    </div>
                  ) : (
                    <div className="rounded-md border overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Nama Santri</TableHead>
                            <TableHead>Kategori</TableHead>
                            <TableHead>Status</TableHead>
                            {canManage && <TableHead className="w-16 text-right">Hapus</TableHead>}
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {(activeEvent.participants || []).map((p) => {
                            const namaSantri = santriNameMap.get(p.id_santri) || `Santri #${p.id_santri}`;
                            return (
                              <TableRow key={p.id_participant}>
                                <TableCell className="text-sm font-medium">{namaSantri}</TableCell>
                                <TableCell className="text-xs">{p.kategori_lomba || "-"}</TableCell>
                                <TableCell>
                                  {canManage ? (
                                    <Select
                                      value={p.status_hadir}
                                      onValueChange={(val) =>
                                        updateParticipantMutation.mutate({
                                          eventId: activeEvent.id_event,
                                          santriId: p.id_santri,
                                          status_hadir: val,
                                        })
                                      }
                                    >
                                      <SelectTrigger className="h-7 w-32 text-[11px]">
                                        <SelectValue />
                                      </SelectTrigger>
                                      <SelectContent>
                                        <SelectItem value="REGISTERED">REGISTERED</SelectItem>
                                        <SelectItem value="HADIR">HADIR</SelectItem>
                                        <SelectItem value="TIDAK_HADIR">TIDAK_HADIR</SelectItem>
                                        <SelectItem value="IZIN">IZIN</SelectItem>
                                      </SelectContent>
                                    </Select>
                                  ) : (
                                    <Badge variant="outline" className="text-[10px]">{p.status_hadir}</Badge>
                                  )}
                                </TableCell>
                                {canManage && (
                                  <TableCell className="text-right">
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="h-7 w-7 text-destructive"
                                      onClick={() =>
                                        setRemoveParticipantTarget({
                                          eventId: activeEvent.id_event,
                                          santriId: p.id_santri,
                                          nama: namaSantri,
                                        })
                                      }
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </Button>
                                  </TableCell>
                                )}
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Event" : "Buat Event Baru"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs">Judul Event</Label>
              <Input
                value={form.judul_event}
                onChange={(e) => setForm((p) => ({ ...p, judul_event: e.target.value }))}
                placeholder="Contoh: Wisuda Akbar Tahfidz"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Jenis</Label>
                <Select
                  value={form.jenis_event}
                  onValueChange={(v) => setForm((p) => ({ ...p, jenis_event: v }))}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="WISUDA_TAHFIDZ">WISUDA_TAHFIDZ</SelectItem>
                    <SelectItem value="MUSABAQAH">MUSABAQAH</SelectItem>
                    <SelectItem value="DAURAH">DAURAH</SelectItem>
                    <SelectItem value="TASMI_AKBAR">TASMI_AKBAR</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Tanggal Mulai</Label>
                <Input
                  type="date"
                  value={form.tanggal_mulai}
                  onChange={(e) => setForm((p) => ({ ...p, tanggal_mulai: e.target.value }))}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Lokasi</Label>
                <Input
                  value={form.lokasi}
                  onChange={(e) => setForm((p) => ({ ...p, lokasi: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Kuota Peserta</Label>
                <Input
                  type="number"
                  min={1}
                  value={form.kuota}
                  onChange={(e) => setForm((p) => ({ ...p, kuota: e.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Deskripsi</Label>
              <Textarea
                value={form.deskripsi}
                onChange={(e) => setForm((p) => ({ ...p, deskripsi: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setModalOpen(false)}>Batal</Button>
            <Button
              disabled={!form.judul_event.trim() || !form.tanggal_mulai || saveMutation.isPending}
              onClick={() => saveMutation.mutate()}
            >
              Simpan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={Boolean(deleteEventTarget)} onOpenChange={(open) => !open && setDeleteEventTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Event?</AlertDialogTitle>
            <AlertDialogDescription>
              Event <span className="font-semibold text-foreground">{deleteEventTarget?.judul_event}</span> akan dihapus dari daftar agenda.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteMutation.isPending}
              onClick={() => deleteEventTarget && deleteMutation.mutate(deleteEventTarget.id_event)}
            >
              {deleteMutation.isPending ? "Menghapus..." : "Hapus"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={Boolean(removeParticipantTarget)}
        onOpenChange={(open) => !open && setRemoveParticipantTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Peserta Event?</AlertDialogTitle>
            <AlertDialogDescription>
              Keluarkan <span className="font-semibold text-foreground">{removeParticipantTarget?.nama}</span> dari daftar peserta event ini?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={removeParticipantMutation.isPending}
              onClick={() =>
                removeParticipantTarget &&
                removeParticipantMutation.mutate({
                  eventId: removeParticipantTarget.eventId,
                  santriId: removeParticipantTarget.santriId,
                })
              }
            >
              {removeParticipantMutation.isPending ? "Menghapus..." : "Hapus"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
