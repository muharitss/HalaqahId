import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Pencil, Eye, AlertCircle, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Accordion } from "@/components/ui/accordion";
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
import { useAuth } from "@/features/auth/components/auth-provider";
import { isKepalaRole, Role } from "@/types/domain/enums";
import { UnsavedChangesBar } from "../components/UnsavedChangesBar";
import { useOnlineStatus } from "../hooks/useOnlineStatus";
import { useUnsavedChangesGuard } from "../hooks/useUnsavedChangesGuard";

import { useSOPConfig, SOPEmptyState, SOPSectionCard, SOPBuilderPanel } from "../modules";

export default function InfoPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isOnline = useOnlineStatus();

  const isSuperadmin = user?.role === Role.SUPERADMIN;
  const canEdit = isSuperadmin || (user ? isKepalaRole(user.role) : false);
  const basePath = isSuperadmin
    ? "/superadmin/settings"
    : user && isKepalaRole(user.role)
      ? "/kepala-muhafidz/settings"
      : "/muhafidz/settings";

  const [isEditing, setIsEditing] = useState(false);
  const [savedSnapshot, setSavedSnapshot] = useState<string | null>(null);
  const prevLoadingRef = useRef(true);
  const saveResolverRef = useRef<((ok: boolean) => void) | null>(null);

  const {
    config,
    isLoading,
    saveStatus,
    error,
    refetch,
    save,
    addSection,
    updateSection,
    deleteSection,
    moveSectionUp,
    moveSectionDown,
    addItem,
    updateItem,
    deleteItem,
    addContentLine,
    updateContentLine,
    removeContentLine,
    changeItemType,
  } = useSOPConfig();

  const sections = useMemo(
    () => (Array.isArray(config?.sections) ? config.sections : []),
    [config]
  );
  const sortedSections = useMemo(
    () => [...sections].sort((a, b) => a.order - b.order),
    [sections]
  );
  const currentSnapshot = useMemo(() => JSON.stringify(sections), [sections]);
  const hasContent = sections.length > 0;

  // Capture clean baseline whenever initial fetch/refetch finishes without error.
  useEffect(() => {
    if (prevLoadingRef.current && !isLoading && !error) {
      setSavedSnapshot(currentSnapshot);
    }
    prevLoadingRef.current = isLoading;
  }, [isLoading, error, currentSnapshot]);

  // Sync baseline & resolve pending guard save promise when save completes.
  useEffect(() => {
    if (saveStatus === "saved") {
      setSavedSnapshot(currentSnapshot);
      if (saveResolverRef.current) {
        saveResolverRef.current(true);
        saveResolverRef.current = null;
      }
    } else if (saveStatus === "error") {
      if (saveResolverRef.current) {
        saveResolverRef.current(false);
        saveResolverRef.current = null;
      }
    }
  }, [saveStatus, currentSnapshot]);

  const isDirty =
    canEdit && isEditing && savedSnapshot !== null && currentSnapshot !== savedSnapshot;

  const handleSave = useCallback(() => {
    if (!config || !isOnline) return;
    void save({ sections });
  }, [config, isOnline, save, sections]);

  const handleSaveAsync = useCallback((): Promise<boolean> => {
    if (!config || !isOnline) return Promise.resolve(false);
    return new Promise<boolean>((resolve) => {
      saveResolverRef.current = resolve;
      void save({ sections });
    });
  }, [config, isOnline, save, sections]);

  const handleDiscard = useCallback(() => {
    void refetch();
  }, [refetch]);

  const {
    isDialogOpen,
    requestTabChange,
    cancelLeave,
    confirmDiscard,
    confirmSaveAndProceed,
  } = useUnsavedChangesGuard({
    isDirty,
    onDiscard: handleDiscard,
    onSave: handleSaveAsync,
  });

  const applyModeChange = useCallback((mode: string) => {
    setIsEditing(mode === "edit");
  }, []);

  function handleModeToggle(nextMode: "preview" | "edit") {
    if (nextMode === "edit") {
      setIsEditing(true);
      return;
    }
    if (isEditing) {
      requestTabChange("preview", applyModeChange);
    }
  }

  function handleCreateFirst() {
    setIsEditing(true);
    addSection();
  }

  return (
    <div className="w-full space-y-6 pb-20 md:pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-5">
        <div className="flex items-start gap-3 min-w-0">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => navigate(basePath)}
            className="rounded-xl h-9 w-9 shrink-0 bg-card hover:bg-muted shadow-xs mt-0.5"
            title="Kembali ke Pengaturan"
            aria-label="Kembali ke Pengaturan"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Button>
          <div className="min-w-0 space-y-1">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              Informasi &amp; SOP Lembaga
            </h1>
            <p className="text-sm text-muted-foreground max-w-[65ch]">
              Panduan operasional halaqah yang dibagikan kepada seluruh pengajar dan staf pesantren.
            </p>
          </div>
        </div>

        {canEdit && (hasContent || isEditing) && !isLoading && (
          <div
            role="group"
            aria-label="Mode tampilan SOP"
            className="inline-flex items-center rounded-lg border border-border bg-muted/50 p-1 self-start sm:self-center shrink-0"
          >
            <button
              type="button"
              onClick={() => handleModeToggle("preview")}
              aria-pressed={!isEditing}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                !isEditing
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              Lihat Preview
            </button>
            <button
              type="button"
              onClick={() => handleModeToggle("edit")}
              aria-pressed={isEditing}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                isEditing
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              Edit SOP
            </button>
          </div>
        )}
      </div>

      {/* Offline Banner */}
      {!isOnline && (
        <div
          role="status"
          className="rounded-xl border border-amber-500/40 bg-amber-500/5 px-4 py-3 flex items-start gap-2.5 text-xs"
        >
          <WifiOff
            className="h-4 w-4 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="space-y-0.5">
            <p className="font-medium text-amber-900 dark:text-amber-200">
              Koneksi Internet Terputus
            </p>
            <p className="text-amber-800/90 dark:text-amber-300/90 max-w-[65ch]">
              Mode baca aktif. Perubahan SOP baru dapat disimpan setelah koneksi kembali tersambung.
            </p>
          </div>
        </div>
      )}

      {/* Body */}
      {isLoading ? (
        <Card className="rounded-xl border border-border shadow-sm">
          <CardHeader className="space-y-2">
            <Skeleton className="h-5 w-52" />
            <Skeleton className="h-3.5 w-80 max-w-full" />
          </CardHeader>
          <CardContent className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-12 w-full rounded-lg" />
            ))}
          </CardContent>
        </Card>
      ) : error ? (
        <Card className="rounded-xl border border-destructive/30 bg-destructive/5 shadow-sm">
          <CardContent className="py-12 flex flex-col items-center text-center gap-3">
            <AlertCircle className="h-5 w-5 text-destructive" aria-hidden="true" />
            <p className="text-sm text-destructive font-medium">{error}</p>
            <Button variant="outline" size="sm" onClick={() => void refetch()}>
              Coba Lagi
            </Button>
          </CardContent>
        </Card>
      ) : isEditing && canEdit ? (
        /* ── EDIT MODE ──────────────────────────────────────────────────── */
        <>
          <Card className="rounded-xl border border-border shadow-sm">
            <CardHeader>
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div className="space-y-1">
                  <CardTitle className="text-base">SOP Builder</CardTitle>
                  <CardDescription className="text-xs max-w-[65ch]">
                    Atur urutan seksi, pilih format isi, dan simpan perubahan untuk seluruh pengajar dan staf.
                  </CardDescription>
                </div>
                <Badge
                  variant="secondary"
                  className="bg-sidebar-accent text-sidebar-accent-foreground border-0 text-[11px] shrink-0"
                >
                  Mode Edit
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <SOPBuilderPanel
                config={{ sections }}
                saveStatus={saveStatus}
                onSave={handleSave}
                onAddSection={addSection}
                onUpdateSection={updateSection}
                onDeleteSection={deleteSection}
                onMoveSectionUp={moveSectionUp}
                onMoveSectionDown={moveSectionDown}
                onAddItem={addItem}
                onUpdateItem={updateItem}
                onDeleteItem={deleteItem}
                onAddContentLine={addContentLine}
                onUpdateContentLine={updateContentLine}
                onRemoveContentLine={removeContentLine}
                onChangeItemType={changeItemType}
              />
            </CardContent>
          </Card>

          <UnsavedChangesBar
            visible={isDirty}
            isSaving={saveStatus === "saving"}
            isOnline={isOnline}
            message="Perubahan SOP belum disimpan"
            onDiscard={handleDiscard}
            onSave={handleSave}
          />
        </>
      ) : hasContent ? (
        /* ── VIEW MODE ──────────────────────────────────────────────────── */
        <Card className="rounded-xl border border-border shadow-sm">
          <CardHeader>
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div className="space-y-1">
                <CardTitle className="text-base">Tampilan Pembaca (Accordion SOP)</CardTitle>
                <CardDescription className="text-xs max-w-[65ch]">
                  Pratinjau langsung panduan operasional sebagaimana dilihat Muhafiz dan staf lembaga.
                </CardDescription>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Badge variant="outline" className="text-[11px] tabular-nums">
                  {sortedSections.length} Seksi
                </Badge>
                {!canEdit && (
                  <Badge variant="secondary" className="text-[11px]">
                    Lihat Saja
                  </Badge>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Accordion
              type="single"
              collapsible
              defaultValue={sortedSections[0]?.id}
              className="w-full"
            >
              {sortedSections.map((section) => (
                <SOPSectionCard key={section.id} section={section} />
              ))}
            </Accordion>
          </CardContent>
        </Card>
      ) : (
        /* ── EMPTY STATE ────────────────────────────────────────────────── */
        <Card className="rounded-xl border border-border shadow-sm">
          <CardContent className="p-2">
            <SOPEmptyState canEdit={canEdit} onCreateFirst={handleCreateFirst} />
          </CardContent>
        </Card>
      )}

      {/* Role Scope Note */}
      {canEdit && !isLoading && (
        <div className="rounded-xl border border-border bg-muted/40 px-4 py-3 flex flex-wrap items-center gap-2.5 text-xs text-muted-foreground">
          <Badge variant="secondary" className="shrink-0">
            Akses Role
          </Badge>
          <p className="max-w-[65ch]">
            Role Muhafiz hanya melihat Tampilan Pembaca (read-only); tombol Edit SOP dan panel SOP Builder disembunyikan secara otomatis.
          </p>
        </div>
      )}

      {/* 3-Layer Unsaved Changes Guard Dialog */}
      <AlertDialog open={isDialogOpen} onOpenChange={(open) => !open && cancelLeave()}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Perubahan Belum Disimpan</AlertDialogTitle>
            <AlertDialogDescription>
              Anda memiliki perubahan pada SOP lembaga yang belum disimpan. Simpan perubahan sebelum meninggalkan mode edit?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={cancelLeave} disabled={saveStatus === "saving"}>
              Tetap di Sini
            </AlertDialogCancel>
            <Button
              type="button"
              variant="outline"
              disabled={saveStatus === "saving"}
              onClick={() => confirmDiscard(applyModeChange)}
            >
              Abaikan Perubahan
            </Button>
            <AlertDialogAction
              disabled={!isOnline || saveStatus === "saving"}
              onClick={() => {
                void confirmSaveAndProceed(applyModeChange);
              }}
            >
              {saveStatus === "saving" ? "Menyimpan..." : "Simpan & Lanjutkan"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
