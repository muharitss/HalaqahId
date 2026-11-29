import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ClipboardList, Plus, Pencil, Trash2, Link2, Unlink, AlertTriangle, CheckCircle2 } from "lucide-react";
import { kurikulumService, type RubrikTemplate, type RubrikKriteria } from "../api/kurikulumService";
import { sekolahService } from "@/features/sekolah";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export default function RubrikPage() {
  const queryClient = useQueryClient();
  const [selectedRubrikId, setSelectedRubrikId] = useState<number | null>(null);
  const [rubrikDialog, setRubrikDialog] = useState(false);
  const [editingRubrik, setEditingRubrik] = useState<RubrikTemplate | null>(null);
  const [rubrikForm, setRubrikForm] = useState({
    nama: "",
    tipe: "SETORAN" as "SETORAN" | "UJIAN",
    is_default: false,
  });

  const [kriteriaDialog, setKriteriaDialog] = useState(false);
  const [editingKriteria, setEditingKriteria] = useState<RubrikKriteria | null>(null);
  const [kriteriaForm, setKriteriaForm] = useState({
    nama: "",
    bobot: "25",
    urutan: "1",
    skala_min: "0",
    skala_max: "100",
  });
  const [linkKategoriId, setLinkKategoriId] = useState<string>("");

  const { data: rubrikList = [] } = useQuery({
    queryKey: ["kurikulum-rubrik"],
    queryFn: () => kurikulumService.getRubrikList(),
  });

  const { data: kategoriList = [] } = useQuery({
    queryKey: ["sekolah-kategori"],
    queryFn: async () => (await sekolahService.getKategori()).data || [],
  });

  const activeRubrik =
    rubrikList.find((r) => r.id_rubrik === selectedRubrikId) || rubrikList[0] || null;
  const kriteriaList = [...(activeRubrik?.kriteria || [])].sort((a, b) => a.urutan - b.urutan);
  const totalBobot = kriteriaList.reduce((acc, k) => acc + Number(k.bobot || 0), 0);
  const isBobotValid = totalBobot === 100;

  const saveRubrikMutation = useMutation({
    mutationFn: () =>
      editingRubrik
        ? kurikulumService.updateRubrik(editingRubrik.id_rubrik, rubrikForm)
        : kurikulumService.createRubrik(rubrikForm),
    onSuccess: (saved) => {
      toast.success(editingRubrik ? "Rubrik diperbarui" : "Rubrik dibuat");
      setRubrikDialog(false);
      setSelectedRubrikId(saved.id_rubrik);
      void queryClient.invalidateQueries({ queryKey: ["kurikulum-rubrik"] });
    },
    onError: (err: unknown) => {
      toast.error(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          "Gagal menyimpan rubrik"
      );
    },
  });

  const deleteRubrikMutation = useMutation({
    mutationFn: kurikulumService.deleteRubrik,
    onSuccess: () => {
      toast.success("Rubrik dihapus");
      setSelectedRubrikId(null);
      void queryClient.invalidateQueries({ queryKey: ["kurikulum-rubrik"] });
    },
  });

  const saveKriteriaMutation = useMutation({
    mutationFn: () => {
      if (!activeRubrik) throw new Error("Pilih rubrik");
      const payload = {
        nama: kriteriaForm.nama.trim(),
        bobot: Number(kriteriaForm.bobot),
        urutan: Number(kriteriaForm.urutan) || 1,
        skala_min: Number(kriteriaForm.skala_min) || 0,
        skala_max: Number(kriteriaForm.skala_max) || 100,
      };
      return editingKriteria
        ? kurikulumService.updateKriteria(activeRubrik.id_rubrik, editingKriteria.id_kriteria, payload)
        : kurikulumService.addKriteria(activeRubrik.id_rubrik, payload);
    },
    onSuccess: () => {
      toast.success(editingKriteria ? "Kriteria diperbarui" : "Kriteria ditambahkan");
      setKriteriaDialog(false);
      void queryClient.invalidateQueries({ queryKey: ["kurikulum-rubrik"] });
    },
    onError: (err: unknown) => {
      toast.error(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          "Gagal menyimpan kriteria"
      );
    },
  });

  const deleteKriteriaMutation = useMutation({
    mutationFn: ({ rubrikId, kriteriaId }: { rubrikId: number; kriteriaId: number }) =>
      kurikulumService.deleteKriteria(rubrikId, kriteriaId),
    onSuccess: () => {
      toast.success("Kriteria dihapus");
      void queryClient.invalidateQueries({ queryKey: ["kurikulum-rubrik"] });
    },
  });

  const linkKategoriMutation = useMutation({
    mutationFn: () => kurikulumService.linkKategoriRubrik(activeRubrik!.id_rubrik, Number(linkKategoriId)),
    onSuccess: () => {
      toast.success("Rubrik ditautkan ke kategori setoran");
      setLinkKategoriId("");
      void queryClient.invalidateQueries({ queryKey: ["kurikulum-rubrik"] });
    },
    onError: (err: unknown) => {
      toast.error(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          "Gagal menautkan kategori (pastikan total bobot 100%)"
      );
    },
  });

  const unlinkKategoriMutation = useMutation({
    mutationFn: ({ rubrikId, kategoriId }: { rubrikId: number; kategoriId: number }) =>
      kurikulumService.unlinkKategoriRubrik(rubrikId, kategoriId),
    onSuccess: () => {
      toast.success("Tautan kategori dilepas");
      void queryClient.invalidateQueries({ queryKey: ["kurikulum-rubrik"] });
    },
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <ClipboardList className="h-6 w-6 text-primary" />
            Rubrik Penilaian
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Atur template rubrik berbobot (total 100%) dan tautkan ke kategori setoran atau ujian.
          </p>
        </div>
        <Button
          size="sm"
          onClick={() => {
            setEditingRubrik(null);
            setRubrikForm({ nama: "", tipe: "SETORAN", is_default: false });
            setRubrikDialog(true);
          }}
        >
          <Plus className="h-4 w-4 mr-1.5" /> Buat Rubrik
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle className="text-base">Template Rubrik</CardTitle>
            <CardDescription className="text-xs">Pilih rubrik untuk mengelola kriteria dan kategori.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {rubrikList.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground border rounded-md border-dashed">
                Belum ada rubrik penilaian.
              </div>
            ) : (
              rubrikList.map((r) => (
                <div
                  key={r.id_rubrik}
                  onClick={() => setSelectedRubrikId(r.id_rubrik)}
                  className={`p-3 rounded-lg border cursor-pointer flex items-start justify-between gap-2 ${
                    activeRubrik?.id_rubrik === r.id_rubrik
                      ? "border-primary bg-primary/5"
                      : "hover:bg-muted/40"
                  }`}
                >
                  <div>
                    <div className="font-semibold text-sm">{r.nama}</div>
                    <div className="flex items-center gap-1.5 mt-1">
                      <Badge variant="outline" className="text-[10px]">
                        {r.tipe}
                      </Badge>
                      {r.is_default && <Badge className="text-[10px]">Default</Badge>}
                    </div>
                  </div>
                  <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      onClick={() => {
                        setEditingRubrik(r);
                        setRubrikForm({ nama: r.nama, tipe: r.tipe, is_default: r.is_default });
                        setRubrikDialog(true);
                      }}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-destructive"
                      onClick={() => deleteRubrikMutation.mutate(r.id_rubrik)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-8">
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base">
                Kriteria Penilaian {activeRubrik ? `— ${activeRubrik.nama}` : ""}
              </CardTitle>
              <CardDescription className="text-xs">
                Total bobot seluruh kriteria wajib tepat 100% sebelum dipakai.
              </CardDescription>
            </div>
            {activeRubrik && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setEditingKriteria(null);
                  setKriteriaForm({
                    nama: "",
                    bobot: String(Math.max(0, 100 - totalBobot) || 25),
                    urutan: String(kriteriaList.length + 1),
                    skala_min: "0",
                    skala_max: "100",
                  });
                  setKriteriaDialog(true);
                }}
              >
                <Plus className="h-4 w-4 mr-1.5" /> Tambah Kriteria
              </Button>
            )}
          </CardHeader>
          <CardContent className="space-y-5">
            {!activeRubrik ? (
              <div className="py-10 text-center text-sm text-muted-foreground">Pilih atau buat rubrik terlebih dahulu.</div>
            ) : (
              <>
                <div className="rounded-lg border p-3.5 bg-muted/20 space-y-2">
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span className="flex items-center gap-1.5">
                      {isBobotValid ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      ) : (
                        <AlertTriangle className="h-4 w-4 text-amber-600" />
                      )}
                      Total Bobot Kriteria: {totalBobot}% / 100%
                    </span>
                    <Badge variant={isBobotValid ? "default" : "outline"}>
                      {isBobotValid ? "Valid (Siap Digunakan)" : "Perlu Penyesuaian Bobot"}
                    </Badge>
                  </div>
                  <Progress value={Math.min(100, totalBobot)} className="h-2" />
                </div>

                {kriteriaList.length === 0 ? (
                  <div className="py-8 text-center text-xs text-muted-foreground border rounded-md border-dashed">
                    Belum ada kriteria penilaian.
                  </div>
                ) : (
                  <div className="rounded-md border overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-16">Urutan</TableHead>
                          <TableHead>Kriteria</TableHead>
                          <TableHead>Bobot</TableHead>
                          <TableHead>Skala</TableHead>
                          <TableHead className="w-24 text-right">Aksi</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {kriteriaList.map((k) => (
                          <TableRow key={k.id_kriteria}>
                            <TableCell className="text-xs font-mono">{k.urutan}</TableCell>
                            <TableCell className="font-medium text-sm">{k.nama}</TableCell>
                            <TableCell className="text-xs font-semibold">{k.bobot}%</TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {k.skala_min} – {k.skala_max}
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-1">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7"
                                  onClick={() => {
                                    setEditingKriteria(k);
                                    setKriteriaForm({
                                      nama: k.nama,
                                      bobot: String(k.bobot),
                                      urutan: String(k.urutan),
                                      skala_min: String(k.skala_min),
                                      skala_max: String(k.skala_max),
                                    });
                                    setKriteriaDialog(true);
                                  }}
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 text-destructive"
                                  onClick={() =>
                                    deleteKriteriaMutation.mutate({
                                      rubrikId: activeRubrik.id_rubrik,
                                      kriteriaId: k.id_kriteria,
                                    })
                                  }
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

                {activeRubrik.tipe === "SETORAN" && (
                  <div className="border-t pt-4 space-y-3">
                    <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Tautan Kategori Setoran
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {(activeRubrik.kategori_setoran || []).map((kat) => (
                        <Badge key={kat.id_kategori} variant="secondary" className="gap-1.5 py-1">
                          {kat.nama_kategori}
                          <button
                            type="button"
                            onClick={() =>
                              unlinkKategoriMutation.mutate({
                                rubrikId: activeRubrik.id_rubrik,
                                kategoriId: kat.id_kategori,
                              })
                            }
                            className="hover:text-destructive"
                            title="Lepas tautan"
                          >
                            <Unlink className="h-3 w-3" />
                          </button>
                        </Badge>
                      ))}
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <Select value={linkKategoriId} onValueChange={setLinkKategoriId}>
                        <SelectTrigger className="sm:w-64">
                          <SelectValue placeholder="Pilih kategori setoran..." />
                        </SelectTrigger>
                        <SelectContent>
                          {kategoriList.map((k) => (
                            <SelectItem key={k.id_kategori} value={String(k.id_kategori)}>
                              {k.nama_kategori}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={!linkKategoriId || !isBobotValid || linkKategoriMutation.isPending}
                        onClick={() => linkKategoriMutation.mutate()}
                      >
                        <Link2 className="h-3.5 w-3.5 mr-1.5" /> Tautkan Kategori
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Dialog Rubrik */}
      <Dialog open={rubrikDialog} onOpenChange={setRubrikDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingRubrik ? "Edit Template Rubrik" : "Buat Template Rubrik"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label>Nama Rubrik</Label>
              <Input
                value={rubrikForm.nama}
                onChange={(e) => setRubrikForm((p) => ({ ...p, nama: e.target.value }))}
                placeholder="Contoh: Rubrik Standar Tasmi"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Tipe</Label>
              <Select
                value={rubrikForm.tipe}
                onValueChange={(v) => setRubrikForm((p) => ({ ...p, tipe: v as "SETORAN" | "UJIAN" }))}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="SETORAN">SETORAN</SelectItem>
                  <SelectItem value="UJIAN">UJIAN</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2 pt-1">
              <Checkbox
                id="rubrik-def"
                checked={rubrikForm.is_default}
                onCheckedChange={(v) => setRubrikForm((p) => ({ ...p, is_default: Boolean(v) }))}
              />
              <Label htmlFor="rubrik-def" className="text-xs cursor-pointer">
                Jadikan rubrik default sekolah
              </Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRubrikDialog(false)}>Batal</Button>
            <Button disabled={!rubrikForm.nama.trim() || saveRubrikMutation.isPending} onClick={() => saveRubrikMutation.mutate()}>
              Simpan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog Kriteria */}
      <Dialog open={kriteriaDialog} onOpenChange={setKriteriaDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingKriteria ? "Edit Kriteria" : "Tambah Kriteria"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label>Nama Kriteria</Label>
              <Input
                value={kriteriaForm.nama}
                onChange={(e) => setKriteriaForm((p) => ({ ...p, nama: e.target.value }))}
                placeholder="Contoh: Tajwid & Makhorijul Huruf"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Bobot (%)</Label>
                <Input
                  type="number"
                  min={1}
                  max={100}
                  value={kriteriaForm.bobot}
                  onChange={(e) => setKriteriaForm((p) => ({ ...p, bobot: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Urutan</Label>
                <Input
                  type="number"
                  min={1}
                  value={kriteriaForm.urutan}
                  onChange={(e) => setKriteriaForm((p) => ({ ...p, urutan: e.target.value }))}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Skala Min</Label>
                <Input
                  type="number"
                  value={kriteriaForm.skala_min}
                  onChange={(e) => setKriteriaForm((p) => ({ ...p, skala_min: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Skala Max</Label>
                <Input
                  type="number"
                  value={kriteriaForm.skala_max}
                  onChange={(e) => setKriteriaForm((p) => ({ ...p, skala_max: e.target.value }))}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setKriteriaDialog(false)}>Batal</Button>
            <Button
              disabled={!kriteriaForm.nama.trim() || !kriteriaForm.bobot || saveKriteriaMutation.isPending}
              onClick={() => saveKriteriaMutation.mutate()}
            >
              Simpan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
