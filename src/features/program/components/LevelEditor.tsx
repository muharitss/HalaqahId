import React, { useState } from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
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
  Layers,
  Plus,
  Pencil,
  Trash2,
  ArrowUp,
  ArrowDown,
  BookOpen,
  Info,
} from "lucide-react";
import type {
  ProgramTahfidz,
  LevelHafalan,
  CreateLevelPayload,
  UpdateLevelPayload,
} from "../types";
import { LevelFormModal } from "./LevelFormModal";

interface LevelEditorProps {
  program: ProgramTahfidz;
  levels: LevelHafalan[];
  isLoading?: boolean;
  onAddClick: () => void;
  onEditClick: (level: LevelHafalan) => void;
  onDeleteClick: (level: LevelHafalan) => void;
  onReorder: (orderedIds: number[]) => Promise<void>;
  inlineFormOpen?: boolean;
  editingLevel?: LevelHafalan | null;
  onInlineFormClose?: () => void;
  onInlineFormSubmit?: (payload: CreateLevelPayload | UpdateLevelPayload) => Promise<void>;
  isSavingLevel?: boolean;
}

export const LevelEditor: React.FC<LevelEditorProps> = ({
  program,
  levels,
  isLoading = false,
  onAddClick,
  onEditClick,
  onDeleteClick,
  onReorder,
  inlineFormOpen = false,
  editingLevel = null,
  onInlineFormClose,
  onInlineFormSubmit,
  isSavingLevel = false,
}) => {
  const [levelToDelete, setLevelToDelete] = useState<LevelHafalan | null>(null);
  const [isReordering, setIsReordering] = useState(false);

  const sortedLevels = [...levels].sort((a, b) => a.urutan - b.urutan);
  const defaultUrutan =
    sortedLevels.length > 0 ? Math.max(...sortedLevels.map((l) => l.urutan)) + 1 : 1;

  const handleMove = async (index: number, direction: "up" | "down") => {
    if (isReordering) return;
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= sortedLevels.length) return;

    const newLevels = [...sortedLevels];
    const [moved] = newLevels.splice(index, 1);
    newLevels.splice(targetIndex, 0, moved);

    const orderedIds = newLevels.map((l) => l.id_level);
    setIsReordering(true);
    try {
      await onReorder(orderedIds);
    } finally {
      setIsReordering(false);
    }
  };

  const formatTargetJuz = (min: number | null, max: number | null) => {
    if (min === null && max === null) return null;
    if (min !== null && max !== null) {
      return min === max ? `Juz ${min}` : `Juz ${min}–${max}`;
    }
    if (min !== null) return `Min Juz ${min}`;
    return `Max Juz ${max}`;
  };

  return (
    <Card className="shadow-sm border">
      <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <Layers className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            <CardTitle className="text-base font-semibold">
              Jenjang Level: {program.nama_program}
            </CardTitle>
            <Badge variant="secondary" className="text-[11px] font-normal">
              {levels.length} Level
            </Badge>
          </div>
          <CardDescription className="text-xs mt-1">
            Atur urutan tingkatan dan target capaian juz untuk program ini.
          </CardDescription>
        </div>

        <Button size="sm" onClick={onAddClick} className="gap-1.5 self-start sm:self-center">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Tambah Level
        </Button>
      </CardHeader>

      <CardContent className="pt-5">
        {inlineFormOpen && onInlineFormSubmit && onInlineFormClose && (
          <LevelFormModal
            inline
            isOpen={inlineFormOpen}
            onClose={onInlineFormClose}
            onSubmit={onInlineFormSubmit}
            initialData={editingLevel}
            defaultUrutan={defaultUrutan}
            isLoading={isSavingLevel}
          />
        )}

        {isLoading ? (
          <div className="space-y-2.5">
            <Skeleton className="h-16 w-full rounded-lg" />
            <Skeleton className="h-16 w-full rounded-lg" />
            <Skeleton className="h-16 w-full rounded-lg" />
          </div>
        ) : sortedLevels.length === 0 ? (
          <div className="py-12 px-4 flex flex-col items-center justify-center text-center space-y-3 border border-dashed rounded-lg bg-muted/20">
            <div className="h-11 w-11 rounded-full bg-muted flex items-center justify-center text-muted-foreground">
              <Layers className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <p className="font-semibold text-sm text-foreground">Belum Ada Level Hafalan</p>
              <p className="text-xs text-muted-foreground max-w-sm">
                Program ini belum memiliki tingkatan level. Tambahkan level bertingkat seperti Level 1 (Juz 30), Level 2 (Juz 29), atau terapkan preset kurikulum dari atas.
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={onAddClick} className="gap-1.5">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Tambah Level Pertama
            </Button>
          </div>
        ) : (
          <div className="space-y-2">
            {sortedLevels.map((lvl, idx) => {
              const targetText = formatTargetJuz(lvl.target_juz_min, lvl.target_juz_max);
              const isFirst = idx === 0;
              const isLast = idx === sortedLevels.length - 1;

              return (
                <div
                  key={lvl.id_level}
                  className="flex items-center justify-between p-3.5 rounded-lg border bg-card hover:bg-muted/20 transition-colors gap-3"
                >
                  {/* Left: Reorder controls & Urutan */}
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex flex-col gap-0.5 shrink-0">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 text-muted-foreground hover:text-foreground"
                        disabled={isFirst || isReordering}
                        onClick={() => handleMove(idx, "up")}
                        aria-label={`Geser naik ${lvl.nama_level}`}
                        title="Geser Naik"
                      >
                        <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 text-muted-foreground hover:text-foreground"
                        disabled={isLast || isReordering}
                        onClick={() => handleMove(idx, "down")}
                        aria-label={`Geser turun ${lvl.nama_level}`}
                        title="Geser Turun"
                      >
                        <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </div>

                    <div className="h-7 w-7 rounded-md bg-muted text-foreground font-semibold text-xs flex items-center justify-center shrink-0 tabular-nums">
                      #{idx + 1}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-sm text-foreground">
                          {lvl.nama_level}
                        </span>
                        {targetText ? (
                          <Badge variant="outline" className="text-[11px] font-normal gap-1 py-0 h-5">
                            <BookOpen className="h-3 w-3" aria-hidden="true" />
                            {targetText}
                          </Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground italic">
                            Tanpa batasan target juz
                          </span>
                        )}
                      </div>

                      {lvl.keterangan && (
                        <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                          <Info className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span>{lvl.keterangan}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Right: Actions */}
                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-foreground"
                      onClick={() => onEditClick(lvl)}
                      aria-label={`Edit level ${lvl.nama_level}`}
                      title="Edit Level"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      onClick={() => setLevelToDelete(lvl)}
                      aria-label={`Hapus level ${lvl.nama_level}`}
                      title="Hapus Level"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>

      {/* Delete Confirmation */}
      <AlertDialog
        open={!!levelToDelete}
        onOpenChange={(open) => !open && setLevelToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Level Hafalan?</AlertDialogTitle>
            <AlertDialogDescription>
              Level <strong>&ldquo;{levelToDelete?.nama_level}&rdquo;</strong> akan dihapus dari program ini. Level yang masih digunakan oleh santri aktif tidak dapat dihapus.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (levelToDelete) {
                  onDeleteClick(levelToDelete);
                  setLevelToDelete(null);
                }
              }}
            >
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
};
