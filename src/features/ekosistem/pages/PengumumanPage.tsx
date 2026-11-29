import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { format } from "date-fns";
import { Megaphone, Plus, Pin, Pencil, Trash2, CheckCircle2, Loader2 } from "lucide-react";
import { komunikasiService, type PengumumanItem, type PengumumanTargetItem } from "../api/komunikasiService";
import { halaqahManagementService } from "@/features/halaqah/api/halaqahManagementService";
import { santriService } from "@/features/santri/api/services/santriService";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/features/auth/components/auth-provider";
import { isKepalaRole } from "@/types/domain/enums";

export default function PengumumanPage() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const canManage = user?.role ? isKepalaRole(user.role) : false;

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PengumumanItem | null>(null);
  const [form, setForm] = useState({
    judul: "",
    isi: "",
    prioritas: "NORMAL" as "NORMAL" | "PENTING" | "URGENT",
    is_pinned: false,
    target_type: "ALL" as "ALL" | "HALAQAH" | "SANTRI",
    target_id: "",
  });

  const { data: list = [], isLoading } = useQuery({
    queryKey: ["pengumuman-list"],
    queryFn: komunikasiService.getPengumuman,
  });

  const { data: unreadCount = 0 } = useQuery({
    queryKey: ["pengumuman-unread"],
    queryFn: komunikasiService.getUnreadPengumumanCount,
  });

  const { data: halaqahList = [] } = useQuery({
    queryKey: ["halaqah-all"],
    queryFn: () => halaqahManagementService.getAllHalaqah(),
    enabled: canManage && form.target_type === "HALAQAH",
  });

  const { data: santriList = [] } = useQuery({
    queryKey: ["santri-list-all"],
    queryFn: () => santriService.getAll(),
    enabled: canManage && form.target_type === "SANTRI",
  });

  const saveMutation = useMutation({
    mutationFn: () => {
      const targets: PengumumanTargetItem[] =
        form.target_type === "ALL"
          ? [{ target_type: "ALL", target_id: null }]
          : [{ target_type: form.target_type, target_id: form.target_id ? Number(form.target_id) : null }];

      const payload = {
        judul: form.judul.trim(),
        isi: form.isi.trim(),
        prioritas: form.prioritas,
        is_pinned: form.is_pinned,
        targets,
      };
      return editing
        ? komunikasiService.updatePengumuman(editing.id_pengumuman, payload)
        : komunikasiService.createPengumuman(payload);
    },
    onSuccess: () => {
      toast.success(editing ? "Pengumuman diperbarui" : "Pengumuman diterbitkan");
      setModalOpen(false);
      void queryClient.invalidateQueries({ queryKey: ["pengumuman-list"] });
      void queryClient.invalidateQueries({ queryKey: ["pengumuman-unread"] });
    },
    onError: (err: unknown) => {
      toast.error(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          "Gagal menyimpan pengumuman"
      );
    },
  });

  const deleteMutation = useMutation({
    mutationFn: komunikasiService.deletePengumuman,
    onSuccess: () => {
      toast.success("Pengumuman dihapus");
      void queryClient.invalidateQueries({ queryKey: ["pengumuman-list"] });
      void queryClient.invalidateQueries({ queryKey: ["pengumuman-unread"] });
    },
  });

  const readMutation = useMutation({
    mutationFn: komunikasiService.markPengumumanRead,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["pengumuman-list"] });
      void queryClient.invalidateQueries({ queryKey: ["pengumuman-unread"] });
    },
  });

  const openModal = (item?: PengumumanItem) => {
    setEditing(item || null);
    const firstTarget = item?.targets?.[0];
    setForm({
      judul: item?.judul || "",
      isi: item?.isi || "",
      prioritas: item?.prioritas || "NORMAL",
      is_pinned: item?.is_pinned ?? false,
      target_type:
        firstTarget?.target_type === "HALAQAH" || firstTarget?.target_type === "SANTRI"
          ? firstTarget.target_type
          : "ALL",
      target_id: firstTarget?.target_id ? String(firstTarget.target_id) : "",
    });
    setModalOpen(true);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Megaphone className="h-6 w-6 text-primary" />
            Papan Pengumuman
            {unreadCount > 0 && <Badge variant="destructive">{unreadCount} Baru</Badge>}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Informasi resmi lembaga kepada muhafiz, halaqah, maupun wali santri.
          </p>
        </div>

        {canManage && (
          <Button size="sm" onClick={() => openModal()}>
            <Plus className="h-4 w-4 mr-1.5" /> Buat Pengumuman
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="py-12 flex items-center justify-center gap-2 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin text-primary" /> Memuat pengumuman...
        </div>
      ) : list.length === 0 ? (
        <div className="py-12 text-center text-sm text-muted-foreground border rounded-lg border-dashed">
          Belum ada pengumuman aktif.
        </div>
      ) : (
        <div className="space-y-4">
          {list.map((item) => (
            <Card key={item.id_pengumuman} className={!item.is_read ? "border-primary/40" : undefined}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      {item.is_pinned && <Pin className="h-3.5 w-3.5 text-primary" />}
                      <CardTitle className="text-base">{item.judul}</CardTitle>
                      <Badge
                        variant={
                          item.prioritas === "URGENT"
                            ? "destructive"
                            : item.prioritas === "PENTING"
                              ? "secondary"
                              : "outline"
                        }
                        className="text-[10px]"
                      >
                        {item.prioritas}
                      </Badge>
                    </div>
                    <CardDescription className="text-xs">
                      {format(new Date(item.created_at), "dd MMM yyyy, HH:mm")}
                    </CardDescription>
                  </div>

                  <div className="flex items-center gap-1">
                    {!item.is_read && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs"
                        onClick={() => readMutation.mutate(item.id_pengumuman)}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Tandai Dibaca
                      </Button>
                    )}
                    {canManage && (
                      <>
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openModal(item)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-destructive"
                          onClick={() => deleteMutation.mutate(item.id_pengumuman)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-foreground/90 whitespace-pre-line">{item.isi}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Pengumuman" : "Buat Pengumuman Baru"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs">Judul</Label>
              <Input
                value={form.judul}
                onChange={(e) => setForm((p) => ({ ...p, judul: e.target.value }))}
                placeholder="Contoh: Jadwal Ujian Tasmi Akhir Semester"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Isi Pengumuman</Label>
              <Textarea
                rows={4}
                value={form.isi}
                onChange={(e) => setForm((p) => ({ ...p, isi: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Prioritas</Label>
                <Select
                  value={form.prioritas}
                  onValueChange={(v) =>
                    setForm((p) => ({ ...p, prioritas: v as "NORMAL" | "PENTING" | "URGENT" }))
                  }
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NORMAL">NORMAL</SelectItem>
                    <SelectItem value="PENTING">PENTING</SelectItem>
                    <SelectItem value="URGENT">URGENT</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Target Penerima</Label>
                <Select
                  value={form.target_type}
                  onValueChange={(v) =>
                    setForm((p) => ({
                      ...p,
                      target_type: v as "ALL" | "HALAQAH" | "SANTRI",
                      target_id: "",
                    }))
                  }
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">Semua Warga Sekolah</SelectItem>
                    <SelectItem value="HALAQAH">Halaqah Tertentu</SelectItem>
                    <SelectItem value="SANTRI">Santri Tertentu</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {form.target_type === "HALAQAH" && (
              <div className="space-y-1.5">
                <Label className="text-xs">Pilih Halaqah Target</Label>
                <Select value={form.target_id} onValueChange={(v) => setForm((p) => ({ ...p, target_id: v }))}>
                  <SelectTrigger><SelectValue placeholder="Pilih halaqah..." /></SelectTrigger>
                  <SelectContent>
                    {halaqahList.map((h) => (
                      <SelectItem key={h.id_halaqah} value={String(h.id_halaqah)}>
                        {h.name_halaqah}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {form.target_type === "SANTRI" && (
              <div className="space-y-1.5">
                <Label className="text-xs">Pilih Santri Target</Label>
                <Select value={form.target_id} onValueChange={(v) => setForm((p) => ({ ...p, target_id: v }))}>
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
            )}

            <div className="flex items-center gap-2 pt-1">
              <Checkbox
                id="pin-pengumuman"
                checked={form.is_pinned}
                onCheckedChange={(v) => setForm((p) => ({ ...p, is_pinned: Boolean(v) }))}
              />
              <Label htmlFor="pin-pengumuman" className="text-xs cursor-pointer">
                Sematkan pengumuman di atas (Pinned)
              </Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setModalOpen(false)}>Batal</Button>
            <Button
              disabled={!form.judul.trim() || !form.isi.trim() || saveMutation.isPending}
              onClick={() => saveMutation.mutate()}
            >
              Simpan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
