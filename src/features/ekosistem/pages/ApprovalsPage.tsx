import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { format } from "date-fns";
import { CheckSquare, Plus, Check, X, Loader2, AlertCircle } from "lucide-react";
import { komunikasiService, type ApprovalItem } from "../api/komunikasiService";
import { getErrorMessage } from "@/utils/error";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAuth } from "@/features/auth/components/auth-provider";
import { isKepalaRole } from "@/types/domain/enums";

export default function ApprovalsPage() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const canDecide = user?.role ? isKepalaRole(user.role) : false;

  const [statusFilter, setStatusFilter] = useState("ALL");
  const [modalOpen, setModalOpen] = useState(false);
  const [decisionTarget, setDecisionTarget] = useState<{
    item: ApprovalItem;
    status: "APPROVED" | "REJECTED";
  } | null>(null);
  const [decisionNote, setDecisionNote] = useState("");
  const [form, setForm] = useState({
    entity_type: "IJAZAH",
    entity_id: "1",
    action_type: "PUBLISH",
    catatan: "",
  });

  const { data: approvals = [], isLoading, isError, error } = useQuery({
    queryKey: ["approvals-list", statusFilter],
    queryFn: () => komunikasiService.getApprovals(statusFilter),
  });

  const createMutation = useMutation({
    mutationFn: () => {
      const entityId = Number(form.entity_id);
      if (!Number.isInteger(entityId) || entityId <= 0) {
        throw new Error("ID entitas harus berupa bilangan bulat positif");
      }
      return komunikasiService.createApproval({
        entity_type: form.entity_type,
        entity_id: entityId,
        action_type: form.action_type,
        catatan: form.catatan.trim() || undefined,
      });
    },
    onSuccess: () => {
      toast.success("Permintaan persetujuan diajukan");
      setModalOpen(false);
      setForm({ entity_type: "IJAZAH", entity_id: "1", action_type: "PUBLISH", catatan: "" });
      void queryClient.invalidateQueries({ queryKey: ["approvals-list"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err, "Gagal mengajukan approval"));
    },
  });

  const decideMutation = useMutation({
    mutationFn: ({
      id,
      status,
      catatan,
    }: {
      id: number;
      status: "APPROVED" | "REJECTED";
      catatan?: string;
    }) => komunikasiService.decideApproval(id, { status, catatan }),
    onSuccess: (_, vars) => {
      toast.success(vars.status === "APPROVED" ? "Permintaan disetujui" : "Permintaan ditolak");
      setDecisionTarget(null);
      setDecisionNote("");
      void queryClient.invalidateQueries({ queryKey: ["approvals-list"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err, "Gagal menyimpan keputusan"));
    },
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <CheckSquare className="h-6 w-6 text-primary" />
            Pusat Persetujuan (Approvals)
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Alur persetujuan penerbitan rapor, ijazah, atau perubahan data sensitif lembaga.
          </p>
        </div>

        <Button size="sm" onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4 mr-1.5" /> Ajukan Approval
        </Button>
      </div>

      {isError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="text-xs">
            {getErrorMessage(error, "Gagal memuat daftar persetujuan.")}
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base">Antrean Persetujuan</CardTitle>
            <CardDescription className="text-xs">Daftar pengajuan yang memerlukan keputusan.</CardDescription>
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua Status</SelectItem>
              <SelectItem value="PENDING">PENDING</SelectItem>
              <SelectItem value="APPROVED">APPROVED</SelectItem>
              <SelectItem value="REJECTED">REJECTED</SelectItem>
            </SelectContent>
          </Select>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="py-10 flex justify-center text-muted-foreground gap-2 text-sm">
              <Loader2 className="h-4 w-4 animate-spin" /> Memuat daftar approval...
            </div>
          ) : approvals.length === 0 ? (
            <div className="py-10 text-center text-xs text-muted-foreground border rounded-md border-dashed">
              Belum ada permintaan persetujuan.
            </div>
          ) : (
            <div className="rounded-md border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Entitas</TableHead>
                    <TableHead>Aksi</TableHead>
                    <TableHead>Catatan</TableHead>
                    <TableHead>Tanggal</TableHead>
                    <TableHead>Status</TableHead>
                    {canDecide && <TableHead className="text-right">Keputusan</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {approvals.map((item) => (
                    <TableRow key={item.id_approval}>
                      <TableCell className="font-medium text-sm">
                        {item.entity_type} #{item.entity_id}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-[10px]">{item.action_type}</Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground max-w-xs truncate">
                        {item.catatan || "—"}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {Number.isNaN(new Date(item.created_at).getTime())
                          ? "-"
                          : format(new Date(item.created_at), "dd/MM/yyyy")}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            item.status === "APPROVED"
                              ? "default"
                              : item.status === "REJECTED"
                                ? "destructive"
                                : "secondary"
                          }
                        >
                          {item.status}
                        </Badge>
                      </TableCell>
                      {canDecide && (
                        <TableCell className="text-right">
                          {item.status === "PENDING" ? (
                            <div className="flex justify-end gap-1">
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 text-xs text-emerald-600"
                                disabled={decideMutation.isPending}
                                onClick={() => {
                                  setDecisionNote(item.catatan || "");
                                  setDecisionTarget({ item, status: "APPROVED" });
                                }}
                              >
                                <Check className="h-3.5 w-3.5 mr-1" /> Setujui
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 text-xs text-destructive"
                                disabled={decideMutation.isPending}
                                onClick={() => {
                                  setDecisionNote(item.catatan || "");
                                  setDecisionTarget({ item, status: "REJECTED" });
                                }}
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
            <DialogTitle>Ajukan Permintaan Persetujuan</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Tipe Entitas</Label>
                <Select
                  value={form.entity_type}
                  onValueChange={(v) => setForm((p) => ({ ...p, entity_type: v }))}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="IJAZAH">IJAZAH</SelectItem>
                    <SelectItem value="RAPOR">RAPOR</SelectItem>
                    <SelectItem value="SANTRI">SANTRI</SelectItem>
                    <SelectItem value="SANAD">SANAD</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">ID Entitas</Label>
                <Input
                  type="number"
                  min={1}
                  value={form.entity_id}
                  onChange={(e) => setForm((p) => ({ ...p, entity_id: e.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Tipe Aksi</Label>
              <Select
                value={form.action_type}
                onValueChange={(v) => setForm((p) => ({ ...p, action_type: v }))}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="PUBLISH">PUBLISH</SelectItem>
                  <SelectItem value="DELETE">DELETE</SelectItem>
                  <SelectItem value="CORRECTION">CORRECTION</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Catatan</Label>
              <Textarea
                value={form.catatan}
                onChange={(e) => setForm((p) => ({ ...p, catatan: e.target.value }))}
                placeholder="Alasan permintaan persetujuan..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setModalOpen(false)}>Batal</Button>
            <Button disabled={!form.entity_id || createMutation.isPending} onClick={() => createMutation.mutate()}>
              Ajukan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(decisionTarget)} onOpenChange={(open) => !open && setDecisionTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {decisionTarget?.status === "APPROVED"
                ? "Konfirmasi Persetujuan"
                : "Konfirmasi Penolakan"}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {decisionTarget?.item.entity_type} #{decisionTarget?.item.entity_id} —{" "}
              {decisionTarget?.item.action_type}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5 py-2">
            <Label className="text-xs">Catatan Keputusan (opsional)</Label>
            <Textarea
              value={decisionNote}
              onChange={(e) => setDecisionNote(e.target.value)}
              placeholder="Tambahkan catatan atau alasan keputusan..."
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDecisionTarget(null)}>
              Batal
            </Button>
            <Button
              variant={decisionTarget?.status === "REJECTED" ? "destructive" : "default"}
              disabled={decideMutation.isPending}
              onClick={() =>
                decisionTarget &&
                decideMutation.mutate({
                  id: decisionTarget.item.id_approval,
                  status: decisionTarget.status,
                  catatan: decisionNote.trim() || undefined,
                })
              }
            >
              {decideMutation.isPending
                ? "Menyimpan..."
                : decisionTarget?.status === "APPROVED"
                  ? "Ya, Setujui"
                  : "Ya, Tolak"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
