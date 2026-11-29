import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { BookMarked, Layers, Plus, Pencil, Trash2, Loader2 } from "lucide-react";
import { kurikulumService, type ProgramTahfidz, type LevelHafalan } from "../api/kurikulumService";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAuth } from "@/features/auth/components/auth-provider";
import { isKepalaRole } from "@/types/domain/enums";

export default function ProgramPage() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const canEdit = user?.role ? isKepalaRole(user.role) : false;

  const [selectedProgramId, setSelectedProgramId] = useState<number | null>(null);
  const [programModalOpen, setProgramModalOpen] = useState(false);
  const [editingProgram, setEditingProgram] = useState<ProgramTahfidz | null>(null);
  const [programForm, setProgramForm] = useState({ nama_program: "", deskripsi: "" });

  const [levelModalOpen, setLevelModalOpen] = useState(false);
  const [editingLevel, setEditingLevel] = useState<LevelHafalan | null>(null);
  const [levelForm, setLevelForm] = useState({
    nama_level: "",
    urutan: "1",
    target_juz_min: "",
    target_juz_max: "",
    keterangan: "",
  });

  const { data: programs = [], isLoading } = useQuery({
    queryKey: ["kurikulum-programs"],
    queryFn: kurikulumService.getPrograms,
  });

  const activeProgram = programs.find((p) => p.id_program === selectedProgramId) || programs[0] || null;
  const levels = activeProgram?.levels || [];

  const saveProgramMutation = useMutation({
    mutationFn: () =>
      editingProgram
        ? kurikulumService.updateProgram(editingProgram.id_program, {
            nama_program: programForm.nama_program.trim(),
            deskripsi: programForm.deskripsi.trim() || null,
          })
        : kurikulumService.createProgram({
            nama_program: programForm.nama_program.trim(),
            deskripsi: programForm.deskripsi.trim() || undefined,
          }),
    onSuccess: (saved) => {
      toast.success(editingProgram ? "Program tahfidz diperbarui" : "Program tahfidz ditambahkan");
      setProgramModalOpen(false);
      setSelectedProgramId(saved.id_program);
      void queryClient.invalidateQueries({ queryKey: ["kurikulum-programs"] });
    },
    onError: (err: unknown) => {
      toast.error(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          "Gagal menyimpan program"
      );
    },
  });

  const deleteProgramMutation = useMutation({
    mutationFn: kurikulumService.deleteProgram,
    onSuccess: () => {
      toast.success("Program tahfidz dihapus");
      setSelectedProgramId(null);
      void queryClient.invalidateQueries({ queryKey: ["kurikulum-programs"] });
    },
    onError: (err: unknown) => {
      toast.error(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          "Gagal menghapus program"
      );
    },
  });

  const saveLevelMutation = useMutation({
    mutationFn: () => {
      if (!activeProgram) throw new Error("Program belum dipilih");
      const payload = {
        nama_level: levelForm.nama_level.trim(),
        urutan: Number(levelForm.urutan) || 1,
        target_juz_min: levelForm.target_juz_min ? Number(levelForm.target_juz_min) : null,
        target_juz_max: levelForm.target_juz_max ? Number(levelForm.target_juz_max) : null,
        keterangan: levelForm.keterangan.trim() || null,
      };
      return editingLevel
        ? kurikulumService.updateLevel(activeProgram.id_program, editingLevel.id_level, payload)
        : kurikulumService.createLevel(activeProgram.id_program, payload);
    },
    onSuccess: () => {
      toast.success(editingLevel ? "Level hafalan diperbarui" : "Level hafalan ditambahkan");
      setLevelModalOpen(false);
      void queryClient.invalidateQueries({ queryKey: ["kurikulum-programs"] });
    },
    onError: (err: unknown) => {
      toast.error(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          "Gagal menyimpan level hafalan"
      );
    },
  });

  const deleteLevelMutation = useMutation({
    mutationFn: ({ programId, levelId }: { programId: number; levelId: number }) =>
      kurikulumService.deleteLevel(programId, levelId),
    onSuccess: () => {
      toast.success("Level hafalan dihapus");
      void queryClient.invalidateQueries({ queryKey: ["kurikulum-programs"] });
    },
    onError: (err: unknown) => {
      toast.error(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          "Gagal menghapus level hafalan"
      );
    },
  });

  const openProgramModal = (program?: ProgramTahfidz) => {
    setEditingProgram(program || null);
    setProgramForm({
      nama_program: program?.nama_program || "",
      deskripsi: program?.deskripsi || "",
    });
    setProgramModalOpen(true);
  };

  const openLevelModal = (level?: LevelHafalan) => {
    setEditingLevel(level || null);
    setLevelForm({
      nama_level: level?.nama_level || "",
      urutan: String(level?.urutan ?? levels.length + 1),
      target_juz_min: level?.target_juz_min != null ? String(level.target_juz_min) : "",
      target_juz_max: level?.target_juz_max != null ? String(level.target_juz_max) : "",
      keterangan: level?.keterangan || "",
    });
    setLevelModalOpen(true);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <BookMarked className="h-6 w-6 text-primary" />
            Program &amp; Level Hafalan
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Kelola jenjang program tahfidz serta tingkatan target juz santri.
          </p>
        </div>
        {canEdit && (
          <Button onClick={() => openProgramModal()} size="sm">
            <Plus className="h-4 w-4 mr-2" />
            Tambah Program
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="py-12 flex items-center justify-center text-muted-foreground gap-2">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
          <span>Memuat daftar program...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle className="text-base">Daftar Program Tahfidz</CardTitle>
              <CardDescription className="text-xs">
                Pilih program untuk melihat dan mengelola level hafalannya.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {programs.length === 0 ? (
                <div className="py-8 text-center text-sm text-muted-foreground border rounded-lg border-dashed">
                  Belum ada program tahfidz terdaftar.
                </div>
              ) : (
                programs.map((program) => {
                  const selected = activeProgram?.id_program === program.id_program;
                  return (
                    <div
                      key={program.id_program}
                      onClick={() => setSelectedProgramId(program.id_program)}
                      className={`p-3.5 rounded-lg border cursor-pointer transition-colors ${
                        selected
                          ? "border-primary bg-primary/5"
                          : "hover:bg-muted/40 border-border"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-semibold text-sm truncate">{program.nama_program}</div>
                          {program.deskripsi && (
                            <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                              {program.deskripsi}
                            </p>
                          )}
                          <Badge variant="secondary" className="mt-2 text-[10px]">
                            {program.levels?.length || 0} Level
                          </Badge>
                        </div>
                        {canEdit && (
                          <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              onClick={() => openProgramModal(program)}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-destructive"
                              onClick={() => deleteProgramMutation.mutate(program.id_program)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>

          <Card className="lg:col-span-7">
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <Layers className="h-4 w-4 text-primary" />
                  Level Hafalan {activeProgram ? `— ${activeProgram.nama_program}` : ""}
                </CardTitle>
                <CardDescription className="text-xs mt-0.5">
                  Urutan jenjang digunakan otomatis saat proses kenaikan level/tahun ajaran.
                </CardDescription>
              </div>
              {canEdit && activeProgram && (
                <Button size="sm" variant="outline" onClick={() => openLevelModal()}>
                  <Plus className="h-3.5 w-3.5 mr-1.5" />
                  Tambah Level
                </Button>
              )}
            </CardHeader>
            <CardContent>
              {!activeProgram ? (
                <div className="py-10 text-center text-sm text-muted-foreground">
                  Buat atau pilih program terlebih dahulu.
                </div>
              ) : levels.length === 0 ? (
                <div className="py-10 text-center text-sm text-muted-foreground border rounded-lg border-dashed">
                  Belum ada level untuk program ini.
                </div>
              ) : (
                <div className="rounded-md border overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-16">Urutan</TableHead>
                        <TableHead>Nama Level</TableHead>
                        <TableHead>Target Juz</TableHead>
                        <TableHead>Keterangan</TableHead>
                        {canEdit && <TableHead className="w-24 text-right">Aksi</TableHead>}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {[...levels]
                        .sort((a, b) => a.urutan - b.urutan)
                        .map((lvl) => (
                          <TableRow key={lvl.id_level}>
                            <TableCell className="font-mono text-xs">{lvl.urutan}</TableCell>
                            <TableCell className="font-medium text-sm">{lvl.nama_level}</TableCell>
                            <TableCell className="text-xs">
                              {lvl.target_juz_min != null || lvl.target_juz_max != null
                                ? `${lvl.target_juz_min ?? "-"} s/d ${lvl.target_juz_max ?? "-"} Juz`
                                : "—"}
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {lvl.keterangan || "—"}
                            </TableCell>
                            {canEdit && (
                              <TableCell className="text-right">
                                <div className="flex justify-end gap-1">
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-7 w-7"
                                    onClick={() => openLevelModal(lvl)}
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-7 w-7 text-destructive"
                                    onClick={() =>
                                      deleteLevelMutation.mutate({
                                        programId: activeProgram.id_program,
                                        levelId: lvl.id_level,
                                      })
                                    }
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </Button>
                                </div>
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
        </div>
      )}

      {/* Dialog Program */}
      <Dialog open={programModalOpen} onOpenChange={setProgramModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingProgram ? "Edit Program Tahfidz" : "Tambah Program Tahfidz"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Nama Program</Label>
              <Input
                value={programForm.nama_program}
                onChange={(e) => setProgramForm((p) => ({ ...p, nama_program: e.target.value }))}
                placeholder="Contoh: Reguler 30 Juz / Takhassus"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Deskripsi (opsional)</Label>
              <Textarea
                value={programForm.deskripsi}
                onChange={(e) => setProgramForm((p) => ({ ...p, deskripsi: e.target.value }))}
                placeholder="Keterangan singkat program..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setProgramModalOpen(false)}>
              Batal
            </Button>
            <Button
              disabled={!programForm.nama_program.trim() || saveProgramMutation.isPending}
              onClick={() => saveProgramMutation.mutate()}
            >
              Simpan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog Level */}
      <Dialog open={levelModalOpen} onOpenChange={setLevelModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingLevel ? "Edit Level Hafalan" : "Tambah Level Hafalan"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2 space-y-1.5">
                <Label>Nama Level</Label>
                <Input
                  value={levelForm.nama_level}
                  onChange={(e) => setLevelForm((p) => ({ ...p, nama_level: e.target.value }))}
                  placeholder="Contoh: Juz 30 (Marhalah 1)"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Urutan</Label>
                <Input
                  type="number"
                  min={1}
                  value={levelForm.urutan}
                  onChange={(e) => setLevelForm((p) => ({ ...p, urutan: e.target.value }))}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Target Juz Min</Label>
                <Input
                  type="number"
                  min={1}
                  max={30}
                  value={levelForm.target_juz_min}
                  onChange={(e) => setLevelForm((p) => ({ ...p, target_juz_min: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Target Juz Max</Label>
                <Input
                  type="number"
                  min={1}
                  max={30}
                  value={levelForm.target_juz_max}
                  onChange={(e) => setLevelForm((p) => ({ ...p, target_juz_max: e.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Keterangan</Label>
              <Input
                value={levelForm.keterangan}
                onChange={(e) => setLevelForm((p) => ({ ...p, keterangan: e.target.value }))}
                placeholder="Catatan kelulusan level..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setLevelModalOpen(false)}>
              Batal
            </Button>
            <Button
              disabled={!levelForm.nama_level.trim() || saveLevelMutation.isPending}
              onClick={() => saveLevelMutation.mutate()}
            >
              Simpan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
