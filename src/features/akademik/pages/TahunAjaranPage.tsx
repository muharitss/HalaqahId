import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { format } from "date-fns";
import { CalendarDays, CheckCircle2, Plus, Pencil, Trash2, ArrowUpRight, Loader2 } from "lucide-react";
import {
  kurikulumService,
  type TahunAjaran,
  type Semester,
  type HariLibur,
  type BatchNaikTahunResult,
} from "../api/kurikulumService";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

function toInputDate(value?: string) {
  if (!value) return "";
  return String(value).slice(0, 10);
}

export default function TahunAjaranPage() {
  const queryClient = useQueryClient();

  const [selectedTahunId, setSelectedTahunId] = useState<number | null>(null);
  const [taDialog, setTaDialog] = useState(false);
  const [editingTa, setEditingTa] = useState<TahunAjaran | null>(null);
  const [taForm, setTaForm] = useState({ nama: "", tanggal_mulai: "", tanggal_selesai: "", is_aktif: true });

  const [semDialog, setSemDialog] = useState(false);
  const [editingSem, setEditingSem] = useState<Semester | null>(null);
  const [semForm, setSemForm] = useState({ nama: "", tanggal_mulai: "", tanggal_selesai: "" });

  const [liburDialog, setLiburDialog] = useState(false);
  const [editingLibur, setEditingLibur] = useState<HariLibur | null>(null);
  const [liburForm, setLiburForm] = useState({ tanggal: "", keterangan: "" });

  const [batchTargetTaId, setBatchTargetTaId] = useState<string>("");
  const [batchResult, setBatchResult] = useState<BatchNaikTahunResult | null>(null);

  const { data: tahunList = [], isLoading: loadingTa } = useQuery({
    queryKey: ["kurikulum-tahun-ajaran"],
    queryFn: kurikulumService.getTahunAjaran,
  });

  const { data: hariLiburList = [], isLoading: loadingLibur } = useQuery({
    queryKey: ["kurikulum-hari-libur"],
    queryFn: () => kurikulumService.getHariLibur(),
  });

  const activeTa =
    tahunList.find((t) => t.id_tahun_ajaran === selectedTahunId) ||
    tahunList.find((t) => t.is_aktif) ||
    tahunList[0] ||
    null;

  const { data: semesters = [] } = useQuery({
    queryKey: ["kurikulum-semesters", activeTa?.id_tahun_ajaran],
    queryFn: () => kurikulumService.getSemesters(activeTa!.id_tahun_ajaran),
    enabled: !!activeTa?.id_tahun_ajaran,
  });

  const saveTaMutation = useMutation({
    mutationFn: () =>
      editingTa
        ? kurikulumService.updateTahunAjaran(editingTa.id_tahun_ajaran, taForm)
        : kurikulumService.createTahunAjaran(taForm),
    onSuccess: (saved) => {
      toast.success(editingTa ? "Tahun ajaran diperbarui" : "Tahun ajaran dibuat");
      setTaDialog(false);
      setSelectedTahunId(saved.id_tahun_ajaran);
      void queryClient.invalidateQueries({ queryKey: ["kurikulum-tahun-ajaran"] });
    },
    onError: (err: unknown) => {
      toast.error(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          "Gagal menyimpan tahun ajaran"
      );
    },
  });

  const activateTaMutation = useMutation({
    mutationFn: (id: number) => kurikulumService.updateTahunAjaran(id, { is_aktif: true }),
    onSuccess: () => {
      toast.success("Tahun ajaran aktif diperbarui");
      void queryClient.invalidateQueries({ queryKey: ["kurikulum-tahun-ajaran"] });
    },
  });

  const deleteTaMutation = useMutation({
    mutationFn: kurikulumService.deleteTahunAjaran,
    onSuccess: () => {
      toast.success("Tahun ajaran dihapus");
      setSelectedTahunId(null);
      void queryClient.invalidateQueries({ queryKey: ["kurikulum-tahun-ajaran"] });
    },
  });

  const saveSemMutation = useMutation({
    mutationFn: () => {
      if (!activeTa) throw new Error("Pilih tahun ajaran");
      return editingSem
        ? kurikulumService.updateSemester(activeTa.id_tahun_ajaran, editingSem.id_semester, semForm)
        : kurikulumService.createSemester(activeTa.id_tahun_ajaran, semForm);
    },
    onSuccess: () => {
      toast.success(editingSem ? "Semester diperbarui" : "Semester ditambahkan");
      setSemDialog(false);
      void queryClient.invalidateQueries({ queryKey: ["kurikulum-semesters", activeTa?.id_tahun_ajaran] });
    },
    onError: (err: unknown) => {
      toast.error(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          "Gagal menyimpan semester"
      );
    },
  });

  const deleteSemMutation = useMutation({
    mutationFn: ({ taId, semId }: { taId: number; semId: number }) =>
      kurikulumService.deleteSemester(taId, semId),
    onSuccess: () => {
      toast.success("Semester dihapus");
      void queryClient.invalidateQueries({ queryKey: ["kurikulum-semesters", activeTa?.id_tahun_ajaran] });
    },
  });

  const saveLiburMutation = useMutation({
    mutationFn: () =>
      editingLibur
        ? kurikulumService.updateHariLibur(editingLibur.id_hari_libur, liburForm)
        : kurikulumService.createHariLibur(liburForm),
    onSuccess: () => {
      toast.success(editingLibur ? "Hari libur diperbarui" : "Hari libur ditambahkan");
      setLiburDialog(false);
      void queryClient.invalidateQueries({ queryKey: ["kurikulum-hari-libur"] });
    },
    onError: (err: unknown) => {
      toast.error(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          "Gagal menyimpan hari libur"
      );
    },
  });

  const deleteLiburMutation = useMutation({
    mutationFn: kurikulumService.deleteHariLibur,
    onSuccess: () => {
      toast.success("Hari libur dihapus");
      void queryClient.invalidateQueries({ queryKey: ["kurikulum-hari-libur"] });
    },
  });

  const batchMutation = useMutation({
    mutationFn: () =>
      kurikulumService.batchNaikTahun({
        id_tahun_ajaran_baru: Number(batchTargetTaId),
      }),
    onSuccess: (res) => {
      setBatchResult(res);
      toast.success(`Kenaikan tahun ajaran selesai (${res.total_processed} santri diproses)`);
      void queryClient.invalidateQueries({ queryKey: ["santri-list"] });
    },
    onError: (err: unknown) => {
      toast.error(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          "Gagal menjalankan batch kenaikan tahun"
      );
    },
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="border-b pb-5">
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <CalendarDays className="h-6 w-6 text-primary" />
          Kalender Akademik &amp; Tahun Ajaran
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Kelola tahun ajaran, semester, hari libur lembaga, dan kenaikan tingkat massal santri.
        </p>
      </div>

      <Tabs defaultValue="tahun-ajaran" className="space-y-4">
        <TabsList>
          <TabsTrigger value="tahun-ajaran">Tahun Ajaran &amp; Semester</TabsTrigger>
          <TabsTrigger value="hari-libur">Hari Libur</TabsTrigger>
          <TabsTrigger value="batch-naik">Kenaikan Tahun Ajaran</TabsTrigger>
        </TabsList>

        <TabsContent value="tahun-ajaran" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <Card className="lg:col-span-6">
              <CardHeader className="flex flex-row items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base">Tahun Ajaran</CardTitle>
                  <CardDescription className="text-xs">Klik item untuk mengelola semester di dalamnya.</CardDescription>
                </div>
                <Button
                  size="sm"
                  onClick={() => {
                    setEditingTa(null);
                    setTaForm({ nama: "", tanggal_mulai: "", tanggal_selesai: "", is_aktif: true });
                    setTaDialog(true);
                  }}
                >
                  <Plus className="h-4 w-4 mr-1.5" /> Tambah
                </Button>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {loadingTa ? (
                  <div className="py-8 flex justify-center text-muted-foreground text-sm">
                    <Loader2 className="h-4 w-4 animate-spin mr-2" /> Memuat...
                  </div>
                ) : tahunList.length === 0 ? (
                  <div className="py-8 text-center text-xs text-muted-foreground border rounded-md border-dashed">
                    Belum ada tahun ajaran.
                  </div>
                ) : (
                  tahunList.map((ta) => {
                    const isSelected = activeTa?.id_tahun_ajaran === ta.id_tahun_ajaran;
                    return (
                      <div
                        key={ta.id_tahun_ajaran}
                        onClick={() => setSelectedTahunId(ta.id_tahun_ajaran)}
                        className={`p-3 rounded-lg border cursor-pointer flex items-center justify-between gap-3 ${
                          isSelected ? "border-primary bg-primary/5" : "hover:bg-muted/40"
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-sm">{ta.nama}</span>
                            {ta.is_aktif && (
                              <Badge className="text-[10px]">Aktif</Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {format(new Date(ta.tanggal_mulai), "dd MMM yyyy")} —{" "}
                            {format(new Date(ta.tanggal_selesai), "dd MMM yyyy")}
                          </p>
                        </div>
                        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                          {!ta.is_aktif && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 text-xs"
                              onClick={() => activateTaMutation.mutate(ta.id_tahun_ajaran)}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Aktifkan
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => {
                              setEditingTa(ta);
                              setTaForm({
                                nama: ta.nama,
                                tanggal_mulai: toInputDate(ta.tanggal_mulai),
                                tanggal_selesai: toInputDate(ta.tanggal_selesai),
                                is_aktif: ta.is_aktif,
                              });
                              setTaDialog(true);
                            }}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-destructive"
                            onClick={() => deleteTaMutation.mutate(ta.id_tahun_ajaran)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    );
                  })
                )}
              </CardContent>
            </Card>

            <Card className="lg:col-span-6">
              <CardHeader className="flex flex-row items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base">
                    Semester {activeTa ? `— ${activeTa.nama}` : ""}
                  </CardTitle>
                  <CardDescription className="text-xs">Daftar semester dalam tahun ajaran terpilih.</CardDescription>
                </div>
                {activeTa && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setEditingSem(null);
                      setSemForm({ nama: "", tanggal_mulai: "", tanggal_selesai: "" });
                      setSemDialog(true);
                    }}
                  >
                    <Plus className="h-4 w-4 mr-1.5" /> Tambah Semester
                  </Button>
                )}
              </CardHeader>
              <CardContent>
                {!activeTa ? (
                  <div className="py-8 text-center text-xs text-muted-foreground">Pilih tahun ajaran terlebih dahulu.</div>
                ) : semesters.length === 0 ? (
                  <div className="py-8 text-center text-xs text-muted-foreground border rounded-md border-dashed">
                    Belum ada semester terdaftar.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {semesters.map((s) => (
                      <div key={s.id_semester} className="p-3 rounded-lg border flex items-center justify-between">
                        <div>
                          <div className="font-medium text-sm">{s.nama}</div>
                          <div className="text-xs text-muted-foreground">
                            {format(new Date(s.tanggal_mulai), "dd MMM yyyy")} —{" "}
                            {format(new Date(s.tanggal_selesai), "dd MMM yyyy")}
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => {
                              setEditingSem(s);
                              setSemForm({
                                nama: s.nama,
                                tanggal_mulai: toInputDate(s.tanggal_mulai),
                                tanggal_selesai: toInputDate(s.tanggal_selesai),
                              });
                              setSemDialog(true);
                            }}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-destructive"
                            onClick={() =>
                              deleteSemMutation.mutate({
                                taId: activeTa.id_tahun_ajaran,
                                semId: s.id_semester,
                              })
                            }
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="hari-libur">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base">Daftar Hari Libur Lembaga</CardTitle>
                <CardDescription className="text-xs">
                  Hari libur dikecualikan dari hitungan hari efektif absensi &amp; target setoran.
                </CardDescription>
              </div>
              <Button
                size="sm"
                onClick={() => {
                  setEditingLibur(null);
                  setLiburForm({ tanggal: "", keterangan: "" });
                  setLiburDialog(true);
                }}
              >
                <Plus className="h-4 w-4 mr-1.5" /> Tambah Libur
              </Button>
            </CardHeader>
            <CardContent>
              {loadingLibur ? (
                <div className="py-8 text-center text-sm text-muted-foreground">Memuat hari libur...</div>
              ) : hariLiburList.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted-foreground border rounded-md border-dashed">
                  Belum ada hari libur dicatat.
                </div>
              ) : (
                <div className="rounded-md border overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Tanggal</TableHead>
                        <TableHead>Keterangan</TableHead>
                        <TableHead className="w-24 text-right">Aksi</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {hariLiburList.map((hl) => (
                        <TableRow key={hl.id_hari_libur}>
                          <TableCell className="font-mono text-xs">
                            {format(new Date(hl.tanggal), "dd MMM yyyy")}
                          </TableCell>
                          <TableCell className="text-sm">{hl.keterangan}</TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7"
                                onClick={() => {
                                  setEditingLibur(hl);
                                  setLiburForm({
                                    tanggal: toInputDate(hl.tanggal),
                                    keterangan: hl.keterangan,
                                  });
                                  setLiburDialog(true);
                                }}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-destructive"
                                onClick={() => deleteLiburMutation.mutate(hl.id_hari_libur)}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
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
        </TabsContent>

        <TabsContent value="batch-naik" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Kenaikan Tahun Ajaran Massal</CardTitle>
              <CardDescription className="text-xs">
                Menaikkan seluruh santri aktif ke level hafalan berikutnya sesuai urutan program ke tahun ajaran baru.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-3 items-end">
                <div className="w-full sm:w-80 space-y-1.5">
                  <Label className="text-xs">Tahun Ajaran Tujuan</Label>
                  <Select value={batchTargetTaId} onValueChange={setBatchTargetTaId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Pilih tahun ajaran baru..." />
                    </SelectTrigger>
                    <SelectContent>
                      {tahunList.map((ta) => (
                        <SelectItem key={ta.id_tahun_ajaran} value={String(ta.id_tahun_ajaran)}>
                          {ta.nama} {ta.is_aktif ? "(Aktif)" : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button
                  disabled={!batchTargetTaId || batchMutation.isPending}
                  onClick={() => batchMutation.mutate()}
                >
                  {batchMutation.isPending ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <ArrowUpRight className="h-4 w-4 mr-2" />
                  )}
                  Proses Kenaikan Tahun Ajaran
                </Button>
              </div>

              {batchResult && (
                <div className="rounded-lg border p-4 space-y-3 bg-muted/20">
                  <div className="flex items-center justify-between text-sm font-medium">
                    <span>Hasil Kenaikan: {batchResult.nama_tahun_ajaran}</span>
                    <Badge>{batchResult.total_processed} Santri Diproses</Badge>
                  </div>
                  <div className="max-h-64 overflow-y-auto rounded-md border bg-card">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>ID Santri</TableHead>
                          <TableHead>Status Aksi</TableHead>
                          <TableHead>ID Level Baru</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {batchResult.santri.map((s) => (
                          <TableRow key={s.id_santri}>
                            <TableCell className="text-xs">
                              {s.nama_santri || `Santri #${s.id_santri}`}
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className="text-[10px]">
                                {s.action}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-xs">{s.id_level ?? "-"}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Dialog Tahun Ajaran */}
      <Dialog open={taDialog} onOpenChange={setTaDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingTa ? "Edit Tahun Ajaran" : "Tambah Tahun Ajaran"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label>Nama Tahun Ajaran</Label>
              <Input
                value={taForm.nama}
                onChange={(e) => setTaForm((p) => ({ ...p, nama: e.target.value }))}
                placeholder="Contoh: 2026/2027"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Tanggal Mulai</Label>
                <Input
                  type="date"
                  value={taForm.tanggal_mulai}
                  onChange={(e) => setTaForm((p) => ({ ...p, tanggal_mulai: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Tanggal Selesai</Label>
                <Input
                  type="date"
                  value={taForm.tanggal_selesai}
                  onChange={(e) => setTaForm((p) => ({ ...p, tanggal_selesai: e.target.value }))}
                />
              </div>
            </div>
            <div className="flex items-center gap-2 pt-1">
              <Checkbox
                id="ta-aktif"
                checked={taForm.is_aktif}
                onCheckedChange={(v) => setTaForm((p) => ({ ...p, is_aktif: Boolean(v) }))}
              />
              <Label htmlFor="ta-aktif" className="text-xs cursor-pointer">
                Jadikan tahun ajaran aktif
              </Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTaDialog(false)}>Batal</Button>
            <Button
              disabled={!taForm.nama || !taForm.tanggal_mulai || !taForm.tanggal_selesai || saveTaMutation.isPending}
              onClick={() => saveTaMutation.mutate()}
            >
              Simpan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog Semester */}
      <Dialog open={semDialog} onOpenChange={setSemDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingSem ? "Edit Semester" : "Tambah Semester"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label>Nama Semester</Label>
              <Input
                value={semForm.nama}
                onChange={(e) => setSemForm((p) => ({ ...p, nama: e.target.value }))}
                placeholder="Contoh: Semester Ganjil"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Tanggal Mulai</Label>
                <Input
                  type="date"
                  value={semForm.tanggal_mulai}
                  onChange={(e) => setSemForm((p) => ({ ...p, tanggal_mulai: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Tanggal Selesai</Label>
                <Input
                  type="date"
                  value={semForm.tanggal_selesai}
                  onChange={(e) => setSemForm((p) => ({ ...p, tanggal_selesai: e.target.value }))}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSemDialog(false)}>Batal</Button>
            <Button
              disabled={!semForm.nama || !semForm.tanggal_mulai || !semForm.tanggal_selesai || saveSemMutation.isPending}
              onClick={() => saveSemMutation.mutate()}
            >
              Simpan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog Hari Libur */}
      <Dialog open={liburDialog} onOpenChange={setLiburDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingLibur ? "Edit Hari Libur" : "Tambah Hari Libur"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label>Tanggal</Label>
              <Input
                type="date"
                value={liburForm.tanggal}
                onChange={(e) => setLiburForm((p) => ({ ...p, tanggal: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Keterangan</Label>
              <Input
                value={liburForm.keterangan}
                onChange={(e) => setLiburForm((p) => ({ ...p, keterangan: e.target.value }))}
                placeholder="Contoh: Libur Awal Ramadhan"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setLiburDialog(false)}>Batal</Button>
            <Button
              disabled={!liburForm.tanggal || !liburForm.keterangan.trim() || saveLiburMutation.isPending}
              onClick={() => saveLiburMutation.mutate()}
            >
              Simpan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
