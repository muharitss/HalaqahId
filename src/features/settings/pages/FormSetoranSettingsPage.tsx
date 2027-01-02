import { ArrowLeft, Loader2 } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { UnsavedChangesBar } from "@/features/settings/components/UnsavedChangesBar";
import { useOnlineStatus } from "@/features/settings/hooks/useOnlineStatus";
import { useUnsavedChangesGuard } from "@/features/settings/hooks/useUnsavedChangesGuard";
import {
  useFormSetoranSettings,
  FormPreviewCard,
  AddFieldDialog,
  CustomFieldsList,
} from "../modules";

export default function FormSetoranSettingsPage() {
  const isOnline = useOnlineStatus();
  const {
    navigate,
    fields,
    isDirty,
    isAddOpen,
    setIsAddOpen,
    newFieldId,
    setNewFieldId,
    newFieldLabel,
    setNewFieldLabel,
    newFieldType,
    setNewFieldType,
    newFieldRequired,
    setNewFieldRequired,
    newFieldOptionsString,
    setNewFieldOptionsString,
    fieldErrors,
    clearFieldError,
    isLoading,
    isError,
    error,
    refetch,
    isSaving,
    handleAddField,
    handleRemoveField,
    handleMoveField,
    handleDiscardChanges,
    handleSaveConfig,
  } = useFormSetoranSettings();

  const guard = useUnsavedChangesGuard({
    isDirty,
    onDiscard: handleDiscardChanges,
    onSave: handleSaveConfig,
  });

  return (
    <div className="w-full space-y-6 text-left pb-20 md:pb-12">
      {/* Unified Settings Shell Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => navigate("/kepala-muhafidz/settings")}
            className="rounded-xl h-9 w-9 shrink-0 bg-card hover:bg-muted shadow-xs"
            title="Kembali ke Pengaturan"
            aria-label="Kembali ke Pengaturan"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Button>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground mb-0">
              Pengaturan Form Setoran
            </h1>
            <p className="text-sm text-muted-foreground mt-1 mb-0 max-w-[65ch]">
              Konfigurasi kolom input kustom tambahan yang tampil di bagian bawah form setoran muhafiz.
            </p>
          </div>
        </div>

        <Badge
          variant="outline"
          className="rounded-full h-9 px-3.5 text-xs font-medium bg-card tabular-nums self-start sm:self-center shrink-0"
        >
          {fields.length} Field Aktif
        </Badge>
      </div>

      {/* Natural LTR 2-Column Layout (Artboard 14): 2/3 Left Field List, 1/3 Right Live Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* LEFT PANEL (2/3): Daftar Field Kustom */}
        <div className="lg:col-span-2 min-w-0">
          <Card className="shadow-sm border-border overflow-hidden">
            <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 space-y-0 border-b border-border py-4 px-6">
              <div className="space-y-0.5 min-w-0">
                <CardTitle className="text-base font-semibold">
                  Daftar Field Kustom
                </CardTitle>
                <CardDescription className="text-xs max-w-[65ch]">
                  Atur urutan, tipe input, dan kewajiban pengisian tiap field tambahan.
                </CardDescription>
              </div>
              <AddFieldDialog
                isAddOpen={isAddOpen}
                setIsAddOpen={setIsAddOpen}
                newFieldLabel={newFieldLabel}
                setNewFieldLabel={setNewFieldLabel}
                newFieldId={newFieldId}
                setNewFieldId={setNewFieldId}
                newFieldType={newFieldType}
                setNewFieldType={setNewFieldType}
                newFieldOptionsString={newFieldOptionsString}
                setNewFieldOptionsString={setNewFieldOptionsString}
                newFieldRequired={newFieldRequired}
                setNewFieldRequired={setNewFieldRequired}
                fieldErrors={fieldErrors}
                clearFieldError={clearFieldError}
                handleAddField={handleAddField}
              />
            </CardHeader>
            <CardContent className="p-6">
              {isLoading ? (
                <div
                  className="space-y-3"
                  aria-busy="true"
                  aria-label="Memuat konfigurasi form setoran"
                >
                  {Array.from({ length: 4 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-4 p-4 rounded-xl border border-border"
                    >
                      <div className="space-y-2 flex-1">
                        <Skeleton className="h-4 w-44 rounded" />
                        <Skeleton className="h-3 w-64 rounded" />
                      </div>
                      <div className="flex items-center gap-2">
                        <Skeleton className="h-5 w-16 rounded-full" />
                        <Skeleton className="h-5 w-16 rounded-full" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : isError ? (
                <div className="p-8 text-center text-sm text-destructive bg-destructive/5 border border-destructive/20 rounded-xl space-y-3">
                  <p>
                    Gagal memuat konfigurasi form setoran:{" "}
                    {error instanceof Error ? error.message : "Terjadi kesalahan"}.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void refetch()}
                  >
                    Muat Ulang
                  </Button>
                </div>
              ) : (
                <CustomFieldsList
                  fields={fields}
                  handleRemoveField={handleRemoveField}
                  onMoveField={handleMoveField}
                />
              )}
            </CardContent>
            {!isLoading && !isError && (
              <div className="px-6 py-3 border-t border-border bg-muted/25 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-muted-foreground">
                <span>
                  Seret ikon atau gunakan tombol panah untuk mengubah urutan tampilan kolom di form setoran muhafiz.
                </span>
                <span className="font-medium text-foreground tabular-nums shrink-0">
                  {fields.length} field
                </span>
              </div>
            )}
          </Card>

          <UnsavedChangesBar
            visible={isDirty}
            isSaving={isSaving}
            isOnline={isOnline}
            message="Ada perubahan konfigurasi field yang belum disimpan."
            onDiscard={handleDiscardChanges}
            onSave={() => void handleSaveConfig()}
          />
        </div>

        {/* RIGHT PANEL (1/3): Pratinjau Form Muhafiz */}
        <div className="lg:col-span-1 lg:sticky lg:top-20 min-w-0">
          <FormPreviewCard fields={fields} />
        </div>
      </div>

      {/* 3-Layer Navigation Guard Dialog (Artboard 25 Modal 3) */}
      <AlertDialog
        open={guard.isDialogOpen}
        onOpenChange={(open) => {
          if (!open) guard.cancelLeave();
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <div className="flex items-center gap-2 flex-wrap">
              <AlertDialogTitle>Perubahan Belum Disimpan</AlertDialogTitle>
              <Badge
                variant="outline"
                className="rounded-full text-[11px] font-medium bg-muted/60 text-muted-foreground"
              >
                3-Layer Guard
              </Badge>
            </div>
            <AlertDialogDescription>
              Anda memiliki perubahan konfigurasi field form setoran yang belum disimpan. Jika berpindah halaman sekarang, perubahan tersebut akan hilang.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:gap-2">
            <AlertDialogCancel onClick={guard.cancelLeave} disabled={isSaving}>
              Tetap di Sini
            </AlertDialogCancel>
            <Button
              type="button"
              variant="outline"
              onClick={() => guard.confirmDiscard()}
              disabled={isSaving}
            >
              Abaikan
            </Button>
            <Button
              type="button"
              onClick={() => void guard.confirmSaveAndProceed()}
              disabled={isSaving || !isOnline}
            >
              {isSaving && (
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              )}
              Simpan &amp; Lanjutkan
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
