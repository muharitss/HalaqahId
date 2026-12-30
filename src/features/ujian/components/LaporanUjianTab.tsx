import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import {
  Download,
  FileDown,
  Search,
  Eye,
  RotateCcw,
  AlertTriangle,
  Award,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useAuth } from "@/features/auth/components/auth-provider";
import { halaqahManagementService } from "@/features/halaqah/api/halaqahManagementService";
import {
  ujianService,
  type TipePercobaan,
} from "@/features/setoran/api/ujian-api";
import { downloadBlob } from "@/utils/download";
import { surahNumberToName } from "@/utils/mushafUtils";
import { cn } from "@/lib/utils";

interface LaporanUjianTabProps {
  canViewAllHalaqah: boolean;
  canManage: boolean;
  onActionOpenWorkspace: (params: {
    idJadwal: number;
    idSantri: number;
    mode: "remedial" | "revisi";
  }) => void;
}

const attemptLabel = (t?: string) => {
  if (t === "REMEDIAL") return "Remedial";
  if (t === "SUSULAN") return "Susulan";
  return "Utama";
};

export function LaporanUjianTab({
  canViewAllHalaqah,
  canManage,
  onActionOpenWorkspace,
}: LaporanUjianTabProps) {
  const { activeSekolah } = useAuth();
  const [idJadwal, setIdJadwal] = useState("ALL");
  const [idTemplate, setIdTemplate] = useState("ALL");
  const [idHalaqah, setIdHalaqah] = useState("ALL");
  const [tipePercobaan, setTipePercobaan] = useState("ALL");
  const [isLulus, setIsLulus] = useState("ALL");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [detailRow, setDetailRow] = useState<any | null>(null);
  const [exportingPdf, setExportingPdf] = useState(false);

  const schedulesQuery = useQuery({
    queryKey: ["ujian-schedules-workspace"],
    queryFn: async () => (await ujianService.getExamSchedules()).data || [],
  });
  const templatesQuery = useQuery({
    queryKey: ["ujian-templates-active"],
    queryFn: async () => (await ujianService.getExamTemplates({ include_inactive: true })).data || [],
    enabled: canViewAllHalaqah,
  });
  const halaqahQuery = useQuery({
    queryKey: ["halaqah-list-ujian"],
    queryFn: async () => (await halaqahManagementService.getAllHalaqah()) || [],
    enabled: canViewAllHalaqah,
  });

  const filterParams = {
    id_jadwal: idJadwal !== "ALL" ? Number(idJadwal) : undefined,
    id_template: idTemplate !== "ALL" ? Number(idTemplate) : undefined,
    id_halaqah: canViewAllHalaqah && idHalaqah !== "ALL" ? Number(idHalaqah) : undefined,
    tipe_percobaan: tipePercobaan !== "ALL" ? (tipePercobaan as TipePercobaan) : undefined,
    is_lulus: isLulus === "ALL" ? undefined : isLulus === "true",
    search: search.trim() || undefined,
    page,
    limit: 25,
  };

  const reportQuery = useQuery({
    queryKey: ["ujian-laporan", filterParams],
    queryFn: async () => (await ujianService.getExamReport(filterParams)).data,
  });

  const summary = reportQuery.data?.summary || {
    total_percobaan: 0,
    total_peserta_jadwal: 0,
    total_santri_unik: 0,
    total_peserta: 0,
    lulus: 0,
    tidak_lulus: 0,
    persentase_kelulusan: 0,
    rata_rata_nilai: 0,
  };
  const rubrikComparison = reportQuery.data?.rubrik_comparison || [];
  const rows = reportQuery.data?.results || [];
  const pagination = reportQuery.data?.pagination || {
    total: 0,
    page: 1,
    limit: 25,
    total_pages: 1,
  };

  const handleExportCsv = async () => {
    try {
      const res = await ujianService.getExamReport({ ...filterParams, export: true, page: 1 });
      const exportRows = res.data?.results || [];
      const header = ["Tanggal", "Santri", "NIS", "Halaqah", "Jadwal", "Percobaan", "Nilai", "Predikat", "Status", "Revisi"];
      const lines = [header.join(",")];
      for (const r of exportRows) {
        const vals = [
          format(new Date(r.created_at), "yyyy-MM-dd"),
          `"${String(r.santri?.nama_santri || "").replace(/"/g, '""')}"`,
          `"${String(r.santri?.nomor_induk_santri || "")}"`,
          `"${String(r.santri?.halaqah?.name_halaqah || "").replace(/"/g, '""')}"`,
          `"${String(r.jadwal?.judul_jadwal || "").replace(/"/g, '""')}"`,
          r.tipe_percobaan || "UTAMA",
          r.nilai_akhir,
          `"${String(r.predikat || "")}"`,
          r.is_lulus ? "Lulus" : "Remedial",
          r.revisi_ke || 0,
        ];
        lines.push(vals.join(","));
      }
      const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8;" });
      downloadBlob(blob, `laporan-ujian-${format(new Date(), "yyyyMMdd")}.csv`);
      toast.success("CSV laporan ujian diunduh");
    } catch (err: any) {
      toast.error(err?.message || "Gagal mengekspor CSV");
    }
  };

  const handleExportPdf = async () => {
    setExportingPdf(true);
    try {
      const [res, { pdf }, { LaporanUjianPdfTemplate }] = await Promise.all([
        ujianService.getExamReport({ ...filterParams, export: true, page: 1 }),
        import("@react-pdf/renderer"),
        import("./LaporanUjianPdfTemplate"),
      ]);
      const data = res.data;
      if (!data) throw new Error("Data laporan kosong");
      const doc = (
        <LaporanUjianPdfTemplate
          schoolName={activeSekolah?.nama_sekolah || "Halaqah.id"}
          generatedAt={format(new Date(), "dd MMM yyyy HH:mm", { locale: idLocale })}
          summary={data.summary}
          rubrikComparison={data.rubrik_comparison}
          rows={data.results}
        />
      );
      const blob = await pdf(doc).toBlob();
      downloadBlob(blob, `laporan-ujian-${format(new Date(), "yyyyMMdd")}.pdf`);
      toast.success("PDF laporan ujian diunduh");
    } catch (err: any) {
      toast.error(err?.message || "Gagal membuat PDF laporan");
    } finally {
      setExportingPdf(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Filter Bar */}
      <div className="rounded-xl border border-border bg-card p-3 flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Cari santri atau NIS..."
            className="h-8 pl-8 text-xs"
          />
        </div>
        <Select
          value={idJadwal}
          onValueChange={(v) => {
            setIdJadwal(v);
            setPage(1);
          }}
        >
          <SelectTrigger className="h-8 w-44 text-xs">
            <SelectValue placeholder="Semua jadwal" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Semua jadwal</SelectItem>
            {(schedulesQuery.data || []).map((s) => (
              <SelectItem key={s.id_jadwal} value={String(s.id_jadwal)}>
                {s.judul_jadwal}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {canViewAllHalaqah && (
          <>
            <Select
              value={idTemplate}
              onValueChange={(v) => {
                setIdTemplate(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-8 w-40 text-xs">
                <SelectValue placeholder="Semua templat" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua templat</SelectItem>
                {(templatesQuery.data || []).map((t) => (
                  <SelectItem key={t.id_template} value={String(t.id_template)}>
                    {t.nama_template}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={idHalaqah}
              onValueChange={(v) => {
                setIdHalaqah(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-8 w-40 text-xs">
                <SelectValue placeholder="Semua halaqah" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua halaqah</SelectItem>
                {(halaqahQuery.data || []).map((h) => (
                  <SelectItem key={h.id_halaqah} value={String(h.id_halaqah)}>
                    {h.name_halaqah}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </>
        )}
        <Select
          value={tipePercobaan}
          onValueChange={(v) => {
            setTipePercobaan(v);
            setPage(1);
          }}
        >
          <SelectTrigger className="h-8 w-32 text-xs">
            <SelectValue placeholder="Percobaan" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Semua</SelectItem>
            <SelectItem value="UTAMA">Utama</SelectItem>
            <SelectItem value="REMEDIAL">Remedial</SelectItem>
            <SelectItem value="SUSULAN">Susulan</SelectItem>
          </SelectContent>
        </Select>
        <Select
          value={isLulus}
          onValueChange={(v) => {
            setIsLulus(v);
            setPage(1);
          }}
        >
          <SelectTrigger className="h-8 w-32 text-xs">
            <SelectValue placeholder="Kelulusan" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Semua status</SelectItem>
            <SelectItem value="true">Lulus</SelectItem>
            <SelectItem value="false">Tidak lulus</SelectItem>
          </SelectContent>
        </Select>
        <div className="flex items-center gap-1.5 ml-auto">
          <Button type="button" variant="outline" size="sm" className="h-8 text-xs gap-1" onClick={handleExportCsv}>
            <Download className="h-3.5 w-3.5" /> CSV
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 text-xs gap-1"
            disabled={exportingPdf}
            onClick={handleExportPdf}
          >
            {exportingPdf ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileDown className="h-3.5 w-3.5" />}
            PDF
          </Button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="text-xs text-muted-foreground">Santri unik teruji</div>
          <div className="text-2xl font-bold text-foreground mt-1 tabular-nums">
            {summary.total_santri_unik}
          </div>
          <div className="text-[11px] text-muted-foreground mt-0.5 tabular-nums">
            {summary.total_percobaan} total percobaan
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="text-xs text-muted-foreground">Tingkat kelulusan</div>
          <div className="text-2xl font-bold text-primary mt-1 tabular-nums">
            {summary.persentase_kelulusan}%
          </div>
          <div className="text-[11px] text-muted-foreground mt-0.5 tabular-nums">
            {summary.lulus}/{summary.total_peserta_jadwal} peserta-jadwal
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="text-xs text-muted-foreground">Perlu remedial</div>
          <div className="text-2xl font-bold text-amber-700 mt-1 tabular-nums">
            {summary.tidak_lulus}
          </div>
          <div className="text-[11px] text-muted-foreground mt-0.5">Terdeduplikasi per jadwal</div>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="text-xs text-muted-foreground">Rata-rata nilai</div>
          <div className="text-2xl font-bold text-foreground mt-1 tabular-nums">
            {summary.rata_rata_nilai}
          </div>
          <div className="text-[11px] text-muted-foreground mt-0.5">Dari hasil terakhir santri</div>
        </div>
      </div>

      {/* Rubrik Comparison */}
      {rubrikComparison.length > 0 && (
        <div className="rounded-xl border border-border bg-card p-4 space-y-3">
          <div>
            <h4 className="text-sm font-semibold text-foreground">
              Perbandingan capaian kriteria rubrik
            </h4>
            <p className="text-xs text-muted-foreground">
              Agregasi lintas seluruh halaman filter berdasarkan nilai terakhir tiap peserta.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {rubrikComparison.map((k) => (
              <div key={k.id_kriteria} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-foreground truncate">
                    {k.nama} <span className="text-muted-foreground font-normal">({k.bobot}%)</span>
                  </span>
                  <span className="font-semibold tabular-nums text-foreground">
                    {k.rata_rata}/{k.skala_max} ({k.persentase}%)
                  </span>
                </div>
                <Progress value={k.persentase} className="h-2" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Results Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        {reportQuery.isLoading ? (
          <div className="p-4 space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-11 w-full rounded-lg" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="p-10 text-center text-xs text-muted-foreground">
            Tidak ada hasil ujian yang sesuai dengan filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-muted/30">
                <TableRow>
                  <TableHead className="text-xs">Santri</TableHead>
                  <TableHead className="text-xs">Jadwal</TableHead>
                  <TableHead className="text-xs">Percobaan</TableHead>
                  <TableHead className="text-xs text-right">Nilai</TableHead>
                  <TableHead className="text-xs">Predikat</TableHead>
                  <TableHead className="text-xs text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r: any) => {
                  const canRemedial =
                    !r.is_lulus &&
                    !r.has_remedial_child &&
                    r.jadwal?.status === "AKTIF";
                  const canRevise =
                    !r.sudah_ijazah &&
                    !r.has_remedial_child &&
                    r.jadwal?.status !== "DIBATALKAN" &&
                    (r.jadwal?.status === "AKTIF" || (r.jadwal?.status === "SELESAI" && canManage));

                  return (
                    <TableRow key={r.id_hasil}>
                      <TableCell className="text-xs">
                        <div className="font-medium text-foreground">{r.santri?.nama_santri}</div>
                        <div className="text-[11px] text-muted-foreground">
                          {r.santri?.halaqah?.name_halaqah || "-"}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs">
                        <div className="font-medium text-foreground">{r.jadwal?.judul_jadwal}</div>
                        <div className="text-[11px] text-muted-foreground">
                          {format(new Date(r.created_at), "dd MMM yyyy", { locale: idLocale })}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs">
                        <div className="flex flex-wrap items-center gap-1">
                          <Badge variant="outline" className="text-[10px]">
                            {attemptLabel(r.tipe_percobaan)}
                          </Badge>
                          {r.revisi_ke > 0 && (
                            <Badge variant="secondary" className="text-[10px]">
                              Rev {r.revisi_ke}
                            </Badge>
                          )}
                          {r.sudah_ijazah && (
                            <Badge variant="outline" className="text-[10px] gap-0.5 text-primary border-primary/30">
                              <Award className="h-2.5 w-2.5" /> Ijazah
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-right font-bold tabular-nums">
                        {r.nilai_akhir}
                      </TableCell>
                      <TableCell className="text-xs">
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-[10px]",
                            r.is_lulus
                              ? "border-primary/30 bg-primary/10 text-primary"
                              : "border-amber-300 bg-amber-50 text-amber-700",
                          )}
                        >
                          {r.predikat}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-xs gap-1"
                            onClick={() => setDetailRow(r)}
                          >
                            <Eye className="h-3 w-3" /> Detail
                          </Button>
                          {canRemedial && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-7 px-2 text-xs gap-1 border-amber-300 text-amber-700 hover:bg-amber-50"
                              onClick={() =>
                                onActionOpenWorkspace({
                                  idJadwal: r.id_jadwal,
                                  idSantri: r.id_santri,
                                  mode: "remedial",
                                })
                              }
                            >
                              <AlertTriangle className="h-3 w-3" /> Remedial
                            </Button>
                          )}
                          {canRevise && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-7 px-2 text-xs gap-1"
                              onClick={() =>
                                onActionOpenWorkspace({
                                  idJadwal: r.id_jadwal,
                                  idSantri: r.id_santri,
                                  mode: "revisi",
                                })
                              }
                            >
                              <RotateCcw className="h-3 w-3" /> Revisi
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}

        {/* Pagination */}
        {pagination.total_pages > 1 && (
          <div className="px-4 py-2.5 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
            <span>
              Halaman {pagination.page} dari {pagination.total_pages} ({pagination.total} data)
            </span>
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 text-xs"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Sebelumnya
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 text-xs"
                disabled={page >= pagination.total_pages}
                onClick={() => setPage((p) => p + 1)}
              >
                Berikutnya
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Detail Drawer */}
      <Sheet open={Boolean(detailRow)} onOpenChange={(o) => !o && setDetailRow(null)}>
        <SheetContent className="w-full sm:max-w-md overflow-y-auto">
          <SheetHeader>
            <SheetTitle className="text-base">Rincian hasil ujian</SheetTitle>
          </SheetHeader>
          {detailRow && (
            <div className="space-y-4 mt-4 text-xs">
              <div className="rounded-lg border border-border bg-muted/30 p-3 space-y-1">
                <div className="font-semibold text-sm text-foreground">
                  {detailRow.santri?.nama_santri}
                </div>
                <div className="text-muted-foreground">
                  {detailRow.jadwal?.judul_jadwal} · {attemptLabel(detailRow.tipe_percobaan)}
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <span className="text-lg font-bold text-foreground tabular-nums">
                    {detailRow.nilai_akhir}
                  </span>
                  <Badge variant="outline">{detailRow.predikat}</Badge>
                </div>
              </div>

              {detailRow.revisi_ke > 0 && (
                <div className="rounded-lg border border-border p-3 space-y-1">
                  <div className="font-medium text-foreground">
                    Riwayat revisi (ke-{detailRow.revisi_ke})
                  </div>
                  <p className="text-muted-foreground">{detailRow.alasan_revisi || "-"}</p>
                </div>
              )}

              {detailRow.nilai_rubrik && detailRow.nilai_rubrik.length > 0 && (
                <div className="space-y-2">
                  <div className="font-medium text-foreground">Nilai kriteria rubrik</div>
                  <div className="space-y-1.5">
                    {detailRow.nilai_rubrik.map((nr: any) => (
                      <div
                        key={nr.id_nilai ?? nr.id_kriteria}
                        className="rounded-md border border-border p-2 flex items-center justify-between"
                      >
                        <span className="text-muted-foreground">{nr.kriteria?.nama}</span>
                        <span className="font-semibold tabular-nums">{nr.nilai}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {detailRow.detail_jawaban && detailRow.detail_jawaban.length > 0 && (
                <div className="space-y-2">
                  <div className="font-medium text-foreground">Cakupan materi / butir soal</div>
                  <div className="space-y-1.5">
                    {detailRow.detail_jawaban.map((d: any) => {
                      const sd = d.soal_detail || {};
                      const range =
                        sd.start_surat_id && sd.end_surat_id
                          ? `${surahNumberToName(sd.start_surat_id)} ${sd.start_ayat ?? ""} → ${surahNumberToName(sd.end_surat_id)} ${sd.end_ayat ?? ""}`
                          : sd.start_juz
                            ? `Juz ${sd.start_juz}${sd.total_halaman ? ` · ${sd.total_halaman} hlm` : ""}`
                            : "Materi snapshot";
                      return (
                        <div key={d.id_detail} className="rounded-md border border-border p-2 space-y-1">
                          <div className="font-medium text-foreground">
                            Soal #{d.nomor_soal}: {range}
                          </div>
                          {d.input_data && Object.keys(d.input_data).length > 0 && (
                            <div className="text-muted-foreground flex flex-wrap gap-2">
                              {Object.entries(d.input_data).map(([k, v]) => (
                                <span key={k}>
                                  {k}: <strong className="text-foreground">{String(v)}</strong>
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {detailRow.catatan && (
                <div className="rounded-lg border border-border bg-muted/20 p-3">
                  <div className="font-medium text-foreground mb-1">Catatan penguji</div>
                  <p className="text-muted-foreground">{detailRow.catatan}</p>
                </div>
              )}
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
