import React, { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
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
import {
  Plus,
  Pencil,
  Trash2,
  CalendarDays,
  Layers,
  ChevronRight,
  LayoutGrid,
  ArrowRight,
} from "lucide-react";
import { Term } from "@/components/ui/Term";
import { SetupReadinessChecklist } from "@/features/onboarding";
import {
  useProgramList,
  useProgramMutations,
} from "../api";
import type {
  ProgramTahfidz,
  LevelHafalan,
  CreateProgramPayload,
  UpdateProgramPayload,
  CreateLevelPayload,
  UpdateLevelPayload,
} from "../types";
import { ProgramFormModal } from "../components/ProgramFormModal";
import { LevelEditor } from "../components/LevelEditor";
import { CurriculumPresetPicker } from "../components/CurriculumPresetPicker";

export const KelolaProgramPage: React.FC = () => {
  const { data: programs = [], isLoading: isLoadingPrograms } = useProgramList();
  const {
    createProgramMutation,
    updateProgramMutation,
    deleteProgramMutation,
    createLevelMutation,
    updateLevelMutation,
    deleteLevelMutation,
    reorderLevelsMutation,
  } = useProgramMutations();

  const [selectedProgramId, setSelectedProgramId] = useState<number | null>(null);
  const [showPresetsPanel, setShowPresetsPanel] = useState(false);

  // Inline program form state
  const [isProgramFormOpen, setIsProgramFormOpen] = useState(false);
  const [editingProgram, setEditingProgram] = useState<ProgramTahfidz | null>(null);
  const [programToDelete, setProgramToDelete] = useState<ProgramTahfidz | null>(null);

  // Inline level form state
  const [isLevelFormOpen, setIsLevelFormOpen] = useState(false);
  const [editingLevel, setEditingLevel] = useState<LevelHafalan | null>(null);

  const activeProgram = useMemo(() => {
    if (!programs.length) return null;
    if (selectedProgramId) {
      const found = programs.find((p) => p.id_program === selectedProgramId);
      if (found) return found;
    }
    return programs[0];
  }, [programs, selectedProgramId]);

  const levels = useMemo(() => activeProgram?.levels ?? [], [activeProgram]);
  const existingProgramNames = useMemo(
    () => programs.map((p) => p.nama_program),
    [programs]
  );

  // Program handlers
  const handleOpenCreateProgram = () => {
    setShowPresetsPanel(false);
    setEditingProgram(null);
    setIsProgramFormOpen(true);
  };

  const handleOpenEditProgram = (program: ProgramTahfidz) => {
    setShowPresetsPanel(false);
    setEditingProgram(program);
    setIsProgramFormOpen(true);
  };

  const handleProgramSubmit = async (
    payload: CreateProgramPayload | UpdateProgramPayload
  ) => {
    if (editingProgram) {
      await updateProgramMutation.mutateAsync({
        id: editingProgram.id_program,
        payload,
      });
    } else {
      const res = await createProgramMutation.mutateAsync(
        payload as CreateProgramPayload
      );
      if (res.data?.id_program) {
        setSelectedProgramId(res.data.id_program);
      }
    }
  };

  const handleDeleteProgram = async () => {
    if (!programToDelete) return;
    try {
      await deleteProgramMutation.mutateAsync(programToDelete.id_program);
      if (selectedProgramId === programToDelete.id_program) {
        setSelectedProgramId(null);
      }
      setProgramToDelete(null);
    } catch {
      // Error toast handled by mutation onError
    }
  };

  // Level handlers
  const handleOpenCreateLevel = () => {
    setEditingLevel(null);
    setIsLevelFormOpen(true);
  };

  const handleOpenEditLevel = (level: LevelHafalan) => {
    setEditingLevel(level);
    setIsLevelFormOpen(true);
  };

  const handleLevelSubmit = async (
    payload: CreateLevelPayload | UpdateLevelPayload
  ) => {
    if (!activeProgram) return;
    if (editingLevel) {
      await updateLevelMutation.mutateAsync({
        idProgram: activeProgram.id_program,
        idLevel: editingLevel.id_level,
        payload,
      });
    } else {
      await createLevelMutation.mutateAsync({
        idProgram: activeProgram.id_program,
        payload: payload as CreateLevelPayload,
      });
    }
  };

  const handleDeleteLevel = async (level: LevelHafalan) => {
    if (!activeProgram) return;
    try {
      await deleteLevelMutation.mutateAsync({
        idProgram: activeProgram.id_program,
        idLevel: level.id_level,
      });
    } catch {
      // Error toast handled by mutation onError
    }
  };

  const handleReorderLevels = async (orderedIds: number[]) => {
    if (!activeProgram) return;
    try {
      await reorderLevelsMutation.mutateAsync({
        idProgram: activeProgram.id_program,
        orderedIds,
      });
    } catch {
      // Error toast handled by mutation onError
    }
  };

  return (
    <div className="w-full space-y-6">
      <SetupReadinessChecklist hideWhenReady defaultCollapsed />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Program &amp; Level Tahfidz
          </h1>
          <p className="text-sm text-muted-foreground mt-1 max-w-[65ch]">
            Kelola kurikulum program hafalan dan jenjang capaian <Term code="SANTRI" />.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button asChild variant="outline" size="sm" className="gap-2">
            <Link to="/kepala-muhafidz/akademik">
              <CalendarDays className="h-4 w-4" aria-hidden="true" />
              Kalender Akademik
            </Link>
          </Button>

          {programs.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              className="gap-2"
              onClick={() => {
                setIsProgramFormOpen(false);
                setShowPresetsPanel((prev) => !prev);
              }}
            >
              <LayoutGrid className="h-4 w-4" aria-hidden="true" />
              Preset Kurikulum
            </Button>
          )}

          <Button size="sm" onClick={handleOpenCreateProgram} className="gap-2">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Tambah Program
          </Button>
        </div>
      </div>

      {/* Inline Program Form */}
      <ProgramFormModal
        inline
        isOpen={isProgramFormOpen}
        onClose={() => setIsProgramFormOpen(false)}
        onSubmit={handleProgramSubmit}
        initialData={editingProgram}
        isLoading={
          createProgramMutation.isPending || updateProgramMutation.isPending
        }
      />

      {/* Toggleable Preset Panel when programs already exist */}
      {programs.length > 0 && showPresetsPanel && (
        <Card className="shadow-sm border bg-card">
          <CardHeader className="pb-3 flex flex-row items-start justify-between gap-4">
            <div>
              <CardTitle className="text-base">Preset Kurikulum Cepat</CardTitle>
              <CardDescription className="text-xs">
                Tambahkan struktur program &amp; level standar dalam 1 klik tanpa mengisi form berulang.
              </CardDescription>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 text-xs"
              onClick={() => setShowPresetsPanel(false)}
            >
              Tutup
            </Button>
          </CardHeader>
          <CardContent>
            <CurriculumPresetPicker
              compact
              existingProgramNames={existingProgramNames}
              onApplied={(id) => {
                setSelectedProgramId(id);
                setShowPresetsPanel(false);
              }}
            />
          </CardContent>
        </Card>
      )}

      {/* Main Content */}
      {isLoadingPrograms ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-3">
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
          </div>
          <div className="lg:col-span-7">
            <Skeleton className="h-64 w-full rounded-xl" />
          </div>
        </div>
      ) : programs.length === 0 ? (
        <Card className="shadow-sm border">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">
              Mulai Cepat dengan Preset Kurikulum
            </CardTitle>
            <CardDescription className="text-xs max-w-[65ch]">
              Belum ada program tahfidz terdaftar. Pilih salah satu preset siap pakai di bawah atau klik <strong>Tambah Program</strong> untuk menyusun kurikulum sendiri.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <CurriculumPresetPicker
              existingProgramNames={existingProgramNames}
              onApplied={(id) => setSelectedProgramId(id)}
            />
            <div className="pt-4 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-muted-foreground">
              <span>
                Langkah selanjutnya setelah program &amp; level siap: buat kelompok halaqah dan tetapkan santri.
              </span>
              <Button variant="outline" size="sm" onClick={handleOpenCreateProgram} className="gap-1.5 self-start sm:self-center">
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Buat Program Manual
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Column: Programs List */}
            <div className="lg:col-span-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Daftar Program ({programs.length})
                </h2>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleOpenCreateProgram}
                  className="h-7 px-2 text-xs gap-1"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Tambah
                </Button>
              </div>

              <div className="space-y-3">
                {programs.map((prog) => {
                  const isSelected = activeProgram?.id_program === prog.id_program;
                  const levelCount = prog.levels ? prog.levels.length : 0;

                  return (
                    <Card
                      key={prog.id_program}
                      onClick={() => {
                        setSelectedProgramId(prog.id_program);
                        setIsLevelFormOpen(false);
                        setEditingLevel(null);
                      }}
                      className={`cursor-pointer transition-colors border shadow-sm ${
                        isSelected
                          ? "border-foreground/40 bg-muted/40"
                          : "hover:border-foreground/20 hover:bg-muted/20"
                      }`}
                    >
                      <CardHeader className="p-4 pb-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-1 min-w-0">
                            <CardTitle className="text-sm font-semibold text-foreground">
                              {prog.nama_program}
                            </CardTitle>
                            {prog.deskripsi && (
                              <CardDescription className="text-xs line-clamp-2">
                                {prog.deskripsi}
                              </CardDescription>
                            )}
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-muted-foreground hover:text-foreground"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleOpenEditProgram(prog);
                              }}
                              aria-label={`Edit program ${prog.nama_program}`}
                              title="Edit Program"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-muted-foreground hover:text-destructive"
                              onClick={(e) => {
                                e.stopPropagation();
                                setProgramToDelete(prog);
                              }}
                              aria-label={`Hapus program ${prog.nama_program}`}
                              title="Hapus Program"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </Button>
                          </div>
                        </div>
                      </CardHeader>

                      <CardContent className="p-4 flex items-center justify-between text-xs text-muted-foreground border-t mt-2 pt-2.5">
                        <div className="flex items-center gap-1.5">
                          <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{levelCount} Level Hafalan</span>
                        </div>
                        {isSelected ? (
                          <Badge variant="default" className="text-[10px] py-0 px-2 h-5">
                            Dipilih
                          </Badge>
                        ) : (
                          <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                            Kelola Level
                            <ChevronRight className="h-3 w-3" aria-hidden="true" />
                          </span>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>

            {/* Right Column: Level Editor */}
            <div className="lg:col-span-7">
              {activeProgram && (
                <LevelEditor
                  program={activeProgram}
                  levels={levels}
                  isLoading={isLoadingPrograms}
                  onAddClick={handleOpenCreateLevel}
                  onEditClick={handleOpenEditLevel}
                  onDeleteClick={handleDeleteLevel}
                  onReorder={handleReorderLevels}
                  inlineFormOpen={isLevelFormOpen}
                  editingLevel={editingLevel}
                  onInlineFormClose={() => {
                    setIsLevelFormOpen(false);
                    setEditingLevel(null);
                  }}
                  onInlineFormSubmit={handleLevelSubmit}
                  isSavingLevel={
                    createLevelMutation.isPending || updateLevelMutation.isPending
                  }
                />
              )}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border bg-muted/30 px-4 py-3 text-xs text-muted-foreground">
            <span>
              Program dan jenjang level siap digunakan. Lanjutkan dengan membentuk halaqah atau menambahkan <Term code="SANTRI" />.
            </span>
            <Link
              to="/kepala-muhafidz/halaqah"
              className="inline-flex items-center gap-1 font-medium text-foreground hover:underline shrink-0"
            >
              Ke Manajemen Halaqah
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}

      {/* Program Delete Confirmation */}
      <AlertDialog
        open={!!programToDelete}
        onOpenChange={(open) => !open && setProgramToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Program Tahfidz?</AlertDialogTitle>
            <AlertDialogDescription>
              Program <strong>&ldquo;{programToDelete?.nama_program}&rdquo;</strong> beserta seluruh tingkatan level di dalamnya akan dinonaktifkan. Program yang masih memiliki santri aktif tidak dapat dihapus.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteProgramMutation.isPending}>
              Batal
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteProgramMutation.isPending}
              onClick={handleDeleteProgram}
            >
              {deleteProgramMutation.isPending ? "Menghapus..." : "Hapus Program"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
