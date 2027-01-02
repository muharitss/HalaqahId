import { ArrowLeft, Info, Plus } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  useKategoriSettings,
  KategoriTable,
  KategoriDialogs,
  getKategoriSummary,
} from "../modules";
import { MAX_ACTIVE_KATEGORI } from "../modules/kategori/types/kategori.types";

export default function KategoriSettingsPage() {
  const {
    navigate,
    isCreateOpen,
    setIsCreateOpen,
    isEditOpen,
    setIsEditOpen,
    isDeleteOpen,
    setIsDeleteOpen,
    selectedKategori,
    namaKategori,
    setNamaKategori,
    jenisKonten,
    setJenisKonten,
    jenisKategori,
    setJenisKategori,
    deskripsi,
    setDeskripsi,
    perluValidasiUrutan,
    setPerluValidasiUrutan,
    kategoriList,
    isLoading,
    error,
    isCreating,
    isUpdating,
    isDeleting,
    resetForm,
    handleOpenEdit,
    handleOpenDelete,
    handleCreate,
    handleUpdate,
    handleDelete,
  } = useKategoriSettings();

  const summary = getKategoriSummary(kategoriList, MAX_ACTIVE_KATEGORI);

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
              Kelola Kategori Setoran
            </h1>
            <p className="text-sm text-muted-foreground mt-1 mb-0 max-w-[65ch]">
              Atur kategori setoran Al-Quran maupun materi non-Al-Quran (Hadits, Doa/Dzikir, Matan, Kustom).
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <Badge
            variant="outline"
            className="rounded-full h-9 px-3.5 text-xs font-medium bg-card tabular-nums"
          >
            {summary.total}/{MAX_ACTIVE_KATEGORI} Kategori
          </Badge>
          <Button
            type="button"
            size="sm"
            onClick={() => {
              resetForm();
              setIsCreateOpen(true);
            }}
            disabled={summary.isLimitReached}
            title={
              summary.isLimitReached
                ? `Maksimal ${MAX_ACTIVE_KATEGORI} kategori aktif diperbolehkan per sekolah`
                : undefined
            }
            className="font-semibold text-xs h-9 gap-1.5"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {summary.isLimitReached
              ? `Batas ${MAX_ACTIVE_KATEGORI} Tercapai`
              : "Tambah Kategori"}
          </Button>
        </div>
      </div>

      {/* Info Box Multi-Konten */}
      <div className="bg-muted/40 border border-border rounded-xl p-4 flex items-start gap-3">
        <div className="h-7 w-7 rounded-full bg-sidebar-accent text-sidebar-accent-foreground flex items-center justify-center shrink-0 mt-0.5">
          <Info className="h-4 w-4" aria-hidden="true" />
        </div>
        <div className="text-xs space-y-1 min-w-0">
          <p className="font-semibold text-foreground">Informasi Multi-Konten</p>
          <p className="leading-relaxed text-muted-foreground max-w-[65ch]">
            Sekolah dapat membuat hingga <strong>{MAX_ACTIVE_KATEGORI} kategori aktif</strong>{" "}
            lintas konten. Form Input Setoran, Panel Mushaf, dan Laporan akan
            menyesuaikan otomatis berdasarkan jenis konten. Opsi{" "}
            <strong>Validasi Urutan Ayat</strong> tersedia untuk maksimal 1
            kategori Al-Quran.
          </p>
        </div>
      </div>

      {/* Content Table Card */}
      <Card className="shadow-sm border-border overflow-hidden">
        <CardHeader className="py-4 px-6 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-2 space-y-0">
          <div className="space-y-0.5">
            <CardTitle className="text-sm font-semibold">
              Daftar Kategori Aktif
            </CardTitle>
            <CardDescription className="text-xs max-w-[65ch]">
              Urutan kategori menentukan tab pilihan pada form pencatatan setoran muhafiz.
            </CardDescription>
          </div>
          {!isLoading && !error && summary.total > 0 && (
            <Badge
              variant="secondary"
              className="rounded-full text-[11px] font-medium px-2.5 py-0.5 tabular-nums self-start sm:self-center shrink-0"
            >
              {summary.quranCount} Al-Quran · {summary.nonQuranCount} Non-Quran
            </Badge>
          )}
        </CardHeader>
        <CardContent className="p-0">
          <KategoriTable
            kategoriList={kategoriList}
            isLoading={isLoading}
            error={error}
            handleOpenEdit={handleOpenEdit}
            handleOpenDelete={handleOpenDelete}
          />
          {!isLoading && !error && summary.total > 0 && (
            <div className="px-6 py-3 border-t border-border bg-muted/25 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-muted-foreground">
              <span>
                Kategori yang sudah memiliki riwayat setoran mengunci jenis
                kontennya demi menjaga integritas data.
              </span>
              <span className="font-medium text-foreground tabular-nums shrink-0">
                Tersisa {summary.remainingSlots} slot kategori aktif
              </span>
            </div>
          )}
        </CardContent>
      </Card>

      <KategoriDialogs
        isCreateOpen={isCreateOpen}
        setIsCreateOpen={setIsCreateOpen}
        isEditOpen={isEditOpen}
        setIsEditOpen={setIsEditOpen}
        isDeleteOpen={isDeleteOpen}
        setIsDeleteOpen={setIsDeleteOpen}
        selectedKategori={selectedKategori}
        namaKategori={namaKategori}
        setNamaKategori={setNamaKategori}
        jenisKonten={jenisKonten}
        setJenisKonten={setJenisKonten}
        jenisKategori={jenisKategori}
        setJenisKategori={setJenisKategori}
        deskripsi={deskripsi}
        setDeskripsi={setDeskripsi}
        perluValidasiUrutan={perluValidasiUrutan}
        setPerluValidasiUrutan={setPerluValidasiUrutan}
        isCreating={isCreating}
        isUpdating={isUpdating}
        isDeleting={isDeleting}
        handleCreate={handleCreate}
        handleUpdate={handleUpdate}
        handleDelete={handleDelete}
      />
    </div>
  );
}
