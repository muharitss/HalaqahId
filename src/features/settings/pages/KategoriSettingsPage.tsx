import { ChevronLeft, Plus, Layers, AlertCircle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useKategoriSettings, KategoriTable, KategoriDialogs } from "../modules";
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

  const isLimitReached = kategoriList.length >= MAX_ACTIVE_KATEGORI;

  return (
    <div className="w-full space-y-6">
      {/* ── HEADER ──────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="icon"
            onClick={() => navigate("/kepala-muhafidz/settings")}
            className="rounded-full h-9 w-9 shrink-0"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div>
            <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground mb-0 flex items-center gap-2">
              <Layers className="h-5 w-5 text-primary" />
              Kelola Kategori Setoran
            </h3>
            <p className="text-sm text-muted-foreground mt-1 mb-0">
              Atur kategori setoran Al-Quran maupun materi non-Al-Quran (Hadits, Doa/Dzikir, Matan, Kustom).
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="outline" className="h-9 px-3 text-xs font-medium tabular-nums">
            {kategoriList.length}/{MAX_ACTIVE_KATEGORI} Kategori
          </Badge>
          <Button
            size="sm"
            onClick={() => {
              resetForm();
              setIsCreateOpen(true);
            }}
            disabled={isLimitReached}
            title={
              isLimitReached
                ? `Maksimal ${MAX_ACTIVE_KATEGORI} kategori aktif diperbolehkan per sekolah`
                : undefined
            }
            className="font-semibold text-xs h-9 gap-1.5 shadow-sm"
          >
            <Plus className="h-4 w-4" />
            {isLimitReached ? `Batas ${MAX_ACTIVE_KATEGORI} Tercapai` : "Tambah Kategori"}
          </Button>
        </div>
      </div>

      {/* ── ALERTS / INFO ── */}
      <div className="bg-muted/40 border border-border rounded-xl p-4 flex gap-3 text-foreground">
        <AlertCircle className="h-5 w-5 shrink-0 mt-0.5 text-primary" />
        <div className="text-xs space-y-1">
          <p className="font-semibold">Informasi Multi-Konten</p>
          <p className="leading-relaxed text-muted-foreground">
            Sekolah dapat membuat hingga <strong>{MAX_ACTIVE_KATEGORI} kategori aktif</strong> lintas jenis konten.
            Form Input Setoran, Panel Mushaf, dan Laporan akan menyesuaikan otomatis berdasarkan jenis konten.
            Opsi <strong>Validasi Urutan Ayat</strong> hanya tersedia untuk maksimal 1 kategori Al-Quran.
          </p>
        </div>
      </div>

      {/* ── CONTENT TABLE ────────────────────────────────────────────────── */}
      <Card className="shadow-sm border-border">
        <CardHeader className="py-4 px-6 border-b border-border">
          <CardTitle className="text-sm font-bold">Daftar Kategori Aktif</CardTitle>
          <CardDescription className="text-xs">
            Kategori yang sudah memiliki data setoran aktif akan mengunci jenis kontennya agar riwayat tetap konsisten.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <KategoriTable
            kategoriList={kategoriList}
            isLoading={isLoading}
            error={error}
            handleOpenEdit={handleOpenEdit}
            handleOpenDelete={handleOpenDelete}
          />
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
