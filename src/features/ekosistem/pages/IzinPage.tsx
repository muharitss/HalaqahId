import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { format } from "date-fns";
import { CalendarOff, Plus, Check, X, Loader2 } from "lucide-react";
import { komunikasiService, type IzinSantriItem } from "../api/komunikasiService";
import { santriService } from "@/features/santri/api/services/santriService";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAuth } from "@/features/auth/components/auth-provider";
import { isKepalaRole } from "@/types/domain/enums";

export default function IzinPage() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const canApprove = user?.role ? isKepalaRole(user.role) : false;

  const [statusFilter, setStatusFilter] = useState("ALL");
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    id_santri: "",
    jenis: "SAKIT" as "SAKIT" | "IZIN" | "KELUARGA" | "LAINNYA",
    alasan: "",
    tanggal_mulai: format(new Date(), "yyyy-MM-dd"),
    tanggal_selesai: format(new Date(), "yyyy-MM-dd"),
  });

  const [decisionTarget, setDecisionTarget] = useState<{ item: IzinSantriItem; mode: "APPROVE" | "REJECT" } | null>(null);
  const [catatanDecision, setCatatanDecision] = useState("");

  const { data: izinList = [], isLoading } = useQuery({
    queryKey: ["izin-list", statusFilter],
    queryFn: () => komunikasiService.getIzinList(statusFilter),
  });

  const { data: santriList = [] } = useQuery({
    queryKey: ["santri-list-all"],
    queryFn: () => santriService.getAll(),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      komunikasiService.ajukanIzin({
        id_santri: Number(form.id_santri),
        jenis: form.jenis,
        alasan: form.alasan.trim(),
        tanggal_mulai: form.tanggal_mulai,
        tanggal_selesai: form.tanggal_selesai,
      }),
    onSuccess: () => {
      toast.success("Pengajuan izin santri dikirim");
      setModalOpen(false);
      void queryClient.invalidateQueries({ queryKey: ["izin-list"] });
    },
    onError: (err: unknown) => {
      toast.error(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          "Gagal mengajukan izin"
      );
    },
  });

  const decisionMutation = useMutation({
    mutationFn: () =>
      decisionTarget!.mode === "APPROVE"
        ? komunikasiService.approveIzin(decisionTarget!.item.id_izin, catatanDecision.trim() || undefined)
        : komunikasiService.rejectIzin(decisionTarget!.item.id_izin, catatanDecision.trim() || undefined),
    onSuccess: () => {
      toast.success(decisionTarget?.mode === "APPROVE" ? "Izin disetujui & absensi tercatat" : "Izin ditolak");
      setDecisionTarget(null);
      setCatatanDecision("");
      void queryClient.invalidateQueries({ queryKey: ["izin-list"] });
    },
    onError: (err: unknown) => {
      toast.error(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          "Gagal memproses izin"
      );
    },
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <CalendarOff className="h-6 w-6 text-primary" />
            Perizinan Santri
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Ajukan izin sakit atau keperluan keluarga serta proses persetujuan yang otomatis tercatat di absensi.
          </p>
        </div>

        <Button size="sm" onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4 mr-1.5" /> Ajukan Izin Santri
        </Button>
      </div>

      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base">Daftar Pengajuan Izin</CardTitle>
            <CardDescription className="text-xs">Filter status persetujuan izin.</CardDescription>
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua Status</SelectItem>
              <SelectItem value="PENDING">PENDING</SelectItem>
              <SelectItem value="DISETUJUI">DISETUJUI</SelectItem>
              <SelectItem value="DITOLAK">DITOLAK</SelectItem>
            </SelectContent>
          </Select>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="py-10 flex justify-center text-muted-foreground gap-2 text-sm">
              <Loader2 className="h-4 w-4 animate-spin" /> Memuat daftar izin...
            </div>
          ) : izinList.length === 0 ? (
            <div className="py-10 text-center text-xs text-muted-foreground border rounded-md border-dashed">
              Belum ada data pengajuan izin.
            </div>
          ) : (
            <div className="rounded-md border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Santri</TableHead>
                    <TableHead>Jenis</TableHead>
                    <TableHead>Tanggal</TableHead>
                    <TableHead>Alasan</TableHead>
                    <TableHead>Status</TableHead>
                    {canApprove && <TableHead className="text-right">Aksi</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {izinList.map((item) => (
                    <TableRow key={item.id_izin}>
                      <TableCell className="font-medium text-sm">
                        {item.santri?.nama_santri || `Santri #${item.id_santri}`}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-[10px]">{item.jenis}</Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {format(new Date(item.tanggal_mulai), "dd/MM/yyyy")} –{" "}
                        {format(new Date(item.tanggal_selesai), "dd/MM/yyyy")}
                      </TableCell>
                      <TableCell className="text-xs max-w-xs truncate">{item.alasan}</TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            item.status === "DISETUJUI"
                              ? "default"
                              : item.status === "DITOLAK"
                                ? "destructive"
                                : "secondary"
                          }
                        >
                          {item.status}
                        </Badge>
                      </TableCell>
                      {canApprove && (
                        <TableCell className="text-right">
                          {item.status === "PENDING" ? (
                            <div className="flex justify-end gap-1">
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 text-xs text-emerald-600"
                                onClick={() => setDecisionTarget({ item, mode: "APPROVE" })}
                              >
                                <Check className="h-3.5 w-3.5 mr-1" /> Setujui
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 text-xs text-destructive"
                                onClick={() => setDecisionTarget({ item, mode: "REJECT" })}
                              >
                                <X className="h-3.5 w-3.5 mr-1" /> Tolak
                              </Button>
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </TableCell>
                      )}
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
            <DialogTitle>Ajukan Izin Santri</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs">Santri</Label>
              <Select value={form.id_santri} onValueChange={(v) => setForm((p) => ({ ...p, id_santri: v }))}>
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
            <div className="space-y-1.5">
              <Label className="text-xs">Jenis Izin</Label>
              <Select
                value={form.jenis}
                onValueChange={(v) =>
                  setForm((p) => ({ ...p, jenis: v as "SAKIT" | "IZIN" | "KELUARGA" | "LAINNYA" }))
                }
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="SAKIT">SAKIT</SelectItem>
                  <SelectItem value="IZIN">IZIN</SelectItem>
                  <SelectItem value="KELUARGA">KELUARGA</SelectItem>
                  <SelectItem value="LAINNYA">LAINNYA</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Tanggal Mulai</Label>
                <Input
                  type="date"
                  value={form.tanggal_mulai}
                  onChange={(e) => setForm((p) => ({ ...p, tanggal_mulai: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Tanggal Selesai</Label>
                <Input
                  type="date"
                  value={form.tanggal_selesai}
                  onChange={(e) => setForm((p) => ({ ...p, tanggal_selesai: e.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Alasan</Label>
              <Textarea
                value={form.alasan}
                onChange={(e) => setForm((p) => ({ ...p, alasan: e.target.value }))}
                placeholder="Keterangan singkat..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setModalOpen(false)}>Batal</Button>
            <Button
              disabled={!form.id_santri || !form.alasan.trim() || createMutation.isPending}
              onClick={() => createMutation.mutate()}
            >
              Kirim Pengajuan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(decisionTarget)} onOpenChange={(o) => !o && setDecisionTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {decisionTarget?.mode === "APPROVE" ? "Setujui Pengajuan Izin" : "Tolak Pengajuan Izin"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs">Catatan Keputusan (opsional)</Label>
              <Textarea
                value={catatanDecision}
                onChange={(e) => setCatatanDecision(e.target.value)}
                placeholder="Catatan untuk wali/muhafiz..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDecisionTarget(null)}>Batal</Button>
            <Button
              variant={decisionTarget?.mode === "REJECT" ? "destructive" : "default"}
              disabled={decisionMutation.isPending}
              onClick={() => decisionMutation.mutate()}
            >
              Konfirmasi
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
