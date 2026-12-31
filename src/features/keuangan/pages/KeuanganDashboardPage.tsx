import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarPlus,
  Download,
  MessageSquareHeart,
  Search,
  Wallet,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Term } from "@/components/ui/Term";
import { PermissionGate } from "@/components/ui/PermissionGate";
import { useKeuanganSummary, useKuitansiDigital, useTagihanList } from "../api/queries/useKeuanganQueries";
import { keuanganService } from "../api/services/keuanganService";
import { KeuanganSubNav } from "../components/KeuanganSubNav";
import { StatusTagihanBadge } from "../components/StatusTagihanBadge";
import { GenerateTagihanDialog } from "../components/GenerateTagihanDialog";
import { KirimPengingatWaDialog } from "../components/KirimPengingatWaDialog";
import { KuitansiDigitalCard } from "../components/KuitansiDigitalCard";
import { VoidPembayaranDialog } from "../components/VoidPembayaranDialog";
import {
  formatPeriodeBulan,
  formatRupiah,
  formatTanggalId,
  getCurrentPeriode,
  getRecentPeriodes,
} from "../utils/format";
import type { StatusTagihan, TagihanSantri } from "../types";
import { toast } from "sonner";

export default function KeuanganDashboardPage() {
  const [periode, setPeriode] = useState(getCurrentPeriode());
  const [statusFilter, setStatusFilter] = useState<StatusTagihan | "ALL">("ALL");
  const [search, setSearch] = useState("");
  const [openGenerate, setOpenGenerate] = useState(false);
  const [waDialog, setWaDialog] = useState<{
    open: boolean;
    idTagihanList?: number[];
    targetLabel?: string;
  }>({ open: false });
  const [activeKuitansiId, setActiveKuitansiId] = useState<number | null>(null);
  const [voidTarget, setVoidTarget] = useState<{
    id: number | null;
    nomor?: string | null;
    nominal?: number;
  }>({ id: null });

  const periodes = useMemo(() => getRecentPeriodes(12), []);

  const { data: summary, isLoading: isLoadingSummary } = useKeuanganSummary(periode);
  const { data: tagihanRes, isLoading: isLoadingTagihan } = useTagihanList({
    periode_bulan: periode,
    status: statusFilter,
    search: search.trim() || undefined,
    limit: 50,
  });
  const { data: kuitansiData, isLoading: isLoadingKuitansi } = useKuitansiDigital(activeKuitansiId);

  const rows: TagihanSantri[] = tagihanRes?.data || [];

  const handleExport = async () => {
    try {
      await keuanganService.exportCsv({
        periode_bulan: periode,
        status: statusFilter,
        search: search.trim() || undefined,
      });
      toast.success("Rekap CSV berhasil diunduh.");
    } catch (err: any) {
      toast.error(err?.message || "Gagal mengunduh CSV.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Keuangan &amp; {summary?.label_spp || "Syahriah"}
          </h1>
          <p className="text-sm text-muted-foreground">
            Pantau kas masuk, verifikasi bukti transfer, dan kelola tagihan{" "}
            <Term code="SANTRI" /> bulan berjalan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select value={periode} onValueChange={setPeriode}>
            <SelectTrigger className="w-[172px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {periodes.map((p) => (
                <SelectItem key={p.value} value={p.value}>
                  {p.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <PermissionGate permission="keuangan:manage-billing">
            <Button
              variant="outline"
              className="gap-2"
              onClick={() => setWaDialog({ open: true })}
            >
              <MessageSquareHeart className="h-4 w-4" />
              Kirim Pengingat WA
              {(summary?.counts.belum_bayar || 0) > 0 && (
                <span className="tabular-nums">({summary?.counts.belum_bayar})</span>
              )}
            </Button>
            <Button className="gap-2" onClick={() => setOpenGenerate(true)}>
              <CalendarPlus className="h-4 w-4" />
              Generate Tagihan
            </Button>
          </PermissionGate>
        </div>
      </div>

      <KeuanganSubNav antreanCount={summary?.antrean_verifikasi_count || 0} />

      {/* Asymmetric Quiet KPI Strip */}
      {isLoadingSummary ? (
        <div className="grid gap-4 lg:grid-cols-12">
          <Skeleton className="h-36 lg:col-span-7 rounded-xl" />
          <Skeleton className="h-36 lg:col-span-5 rounded-xl" />
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-12">
          <Card className="lg:col-span-7 border-border shadow-sm">
            <CardContent className="p-5 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-medium text-muted-foreground">
                  Pemasukan {formatPeriodeBulan(periode)}
                </p>
                <Badge
                  variant="outline"
                  className="rounded-full bg-[#e2f6d4] text-[#336400] border-[#cdeab9] text-xs font-semibold tabular-nums"
                >
                  {summary?.persen_pelunasan ?? 0}% Terkumpul
                </Badge>
              </div>
              <div className="flex flex-wrap items-baseline gap-2.5">
                <span className="text-3xl font-bold tracking-tight text-foreground tabular-nums">
                  {formatRupiah(summary?.total_pemasukan || 0)}
                </span>
                <span className="text-sm text-muted-foreground tabular-nums">
                  dari target {formatRupiah(summary?.total_target || 0)}
                </span>
              </div>
              <Progress value={Math.min(100, summary?.persen_pelunasan || 0)} className="h-2" />
              <p className="text-xs text-muted-foreground tabular-nums">
                {summary?.counts.lunas || 0} Lunas · {summary?.counts.belum_bayar || 0} Belum Bayar ·{" "}
                {summary?.counts.menunggu_verifikasi || 0} Menunggu Verifikasi ·{" "}
                {summary?.counts.cicilan || 0} Cicilan · {summary?.counts.beasiswa || 0} Beasiswa (Rp 0)
              </p>
            </CardContent>
          </Card>

          <Card className="lg:col-span-5 border-border shadow-sm">
            <CardContent className="p-5 space-y-3">
              <p className="text-sm font-semibold text-foreground">Perlu Tindakan Hari Ini</p>
              <div className="space-y-2">
                <Link
                  to="/kepala-muhafidz/keuangan/verifikasi"
                  className="flex items-center justify-between rounded-lg border border-border bg-muted/40 px-3.5 py-2.5 text-sm hover:bg-muted/70 transition-colors"
                >
                  <span className="text-foreground tabular-nums">
                    <strong>{summary?.antrean_verifikasi_count || 0}</strong> Bukti Transfer menunggu
                    verifikasi
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#336400] dark:text-emerald-400">
                    Buka Antrean <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </Link>

                <div className="flex items-center justify-between rounded-lg border border-border bg-muted/40 px-3.5 py-2.5 text-sm">
                  <span className="text-foreground tabular-nums">
                    <strong>{formatRupiah(summary?.total_tunggakan || 0)}</strong> tunggakan aktif
                  </span>
                  <PermissionGate permission="keuangan:manage-billing">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-auto p-0 text-xs font-semibold text-[#336400] dark:text-emerald-400 hover:bg-transparent"
                      onClick={() => setWaDialog({ open: true })}
                    >
                      Kirim WA →
                    </Button>
                  </PermissionGate>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama santri atau NIS..."
              className="pl-9"
            />
          </div>

          <Select
            value={statusFilter}
            onValueChange={(v) => setStatusFilter(v as StatusTagihan | "ALL")}
          >
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Semua Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua Status</SelectItem>
              <SelectItem value="BELUM_BAYAR">Belum Bayar</SelectItem>
              <SelectItem value="MENUNGGU_VERIFIKASI">Menunggu Verifikasi</SelectItem>
              <SelectItem value="CICILAN">Cicilan</SelectItem>
              <SelectItem value="LUNAS">Lunas</SelectItem>
              <SelectItem value="BEASISWA">Beasiswa · Rp 0</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <PermissionGate permission="keuangan:verify-payment">
            <Button variant="outline" size="sm" asChild>
              <Link to="/kepala-muhafidz/keuangan/verifikasi?tab=tunai">Catat Tunai</Link>
            </Button>
          </PermissionGate>
          <PermissionGate permission="keuangan:export">
            <Button variant="outline" size="sm" className="gap-1.5" onClick={handleExport}>
              <Download className="h-4 w-4" />
              Ekspor Rekap
            </Button>
          </PermissionGate>
        </div>
      </div>

      {/* Billing Table or Empty State */}
      {isLoadingTagihan ? (
        <Skeleton className="h-64 w-full rounded-xl" />
      ) : rows.length === 0 ? (
        <Card className="border-border shadow-sm">
          <CardContent className="py-14 px-6 flex flex-col items-center text-center gap-3">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted border border-border">
              <Wallet className="h-6 w-6 text-muted-foreground" />
            </div>
            <h2 className="text-lg font-semibold text-foreground">
              Belum ada tagihan untuk {formatPeriodeBulan(periode)}
            </h2>
            <p className="max-w-md text-sm text-muted-foreground">
              Terbitkan tagihan bulanan secara otomatis untuk seluruh <Term code="SANTRI" /> aktif.
              Penerima beasiswa penuh (Rp 0) akan tercatat tertib tanpa dikirim pengingat tagihan.
            </p>
            <PermissionGate permission="keuangan:manage-billing">
              <Button className="mt-2 gap-2" onClick={() => setOpenGenerate(true)}>
                <CalendarPlus className="h-4 w-4" />
                Generate Tagihan {formatPeriodeBulan(periode)}
              </Button>
            </PermissionGate>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-border shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40">
                  <TableHead>
                    <Term code="SANTRI" /> &amp; <Term code="HALAQAH" />
                  </TableHead>
                  <TableHead>Jenis Tagihan</TableHead>
                  <TableHead className="text-right">Nominal Netto</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Pembayaran</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => {
                  const latestVerified = row.pembayaran.find(
                    (p) => p.status_verifikasi === "TERVERIFIKASI"
                  );
                  return (
                    <TableRow
                      key={row.id_tagihan}
                      className={row.status === "BEASISWA" ? "bg-muted/20" : undefined}
                    >
                      <TableCell>
                        <div className="font-semibold text-foreground text-sm">
                          {row.santri.nama_santri}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {row.santri.halaqah.name_halaqah}
                          {row.santri.nomor_induk_santri
                            ? ` · NIS ${row.santri.nomor_induk_santri}`
                            : ""}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm text-foreground">{row.jenis_tagihan.nama_tagihan}</div>
                        {row.keterangan_potongan && (
                          <div className="text-xs text-[#336400] dark:text-emerald-400">
                            {row.keterangan_potongan}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        <div className="font-semibold text-sm text-foreground">
                          {formatRupiah(row.nominal_netto)}
                        </div>
                        {row.nominal_potongan > 0 && row.status !== "BEASISWA" && (
                          <div className="text-xs text-[#336400] dark:text-emerald-400">
                            -{formatRupiah(row.nominal_potongan)}
                          </div>
                        )}
                        {row.status === "CICILAN" && (
                          <div className="text-xs text-sky-800 dark:text-sky-300">
                            Sisa {formatRupiah(row.sisa_tagihan)}
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <StatusTagihanBadge status={row.status} />
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {latestVerified ? (
                          <span>
                            {latestVerified.metode} · {formatTanggalId(latestVerified.tanggal_bayar)}
                          </span>
                        ) : row.status === "BEASISWA" ? (
                          <span>Ditanggung lembaga</span>
                        ) : row.status === "MENUNGGU_VERIFIKASI" ? (
                          <span>Bukti terunggah</span>
                        ) : (
                          <span>Jatuh tempo {formatTanggalId(row.jatuh_tempo)}</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          {latestVerified && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 text-xs font-semibold text-[#336400] dark:text-emerald-400"
                              onClick={() => setActiveKuitansiId(latestVerified.id_pembayaran)}
                            >
                              Kuitansi
                            </Button>
                          )}
                          {row.status === "MENUNGGU_VERIFIKASI" && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 text-xs font-semibold text-[#336400] dark:text-emerald-400"
                              asChild
                            >
                              <Link to="/kepala-muhafidz/keuangan/verifikasi">Verifikasi</Link>
                            </Button>
                          )}
                          {(row.status === "BELUM_BAYAR" || row.status === "CICILAN") && (
                            <PermissionGate permission="keuangan:manage-billing">
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 text-xs font-semibold text-[#336400] dark:text-emerald-400"
                                onClick={() =>
                                  setWaDialog({
                                    open: true,
                                    idTagihanList: [row.id_tagihan],
                                    targetLabel: row.santri.nama_santri,
                                  })
                                }
                              >
                                Kirim WA
                              </Button>
                            </PermissionGate>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </Card>
      )}

      {/* Rekap Pelunasan per Halaqah */}
      {summary && summary.rekap_halaqah.length > 0 && (
        <Card className="border-border shadow-sm">
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <CardTitle className="text-base">
              Rekap Pelunasan &amp; Tunggakan per <Term code="HALAQAH" />
            </CardTitle>
            <span className="text-xs text-muted-foreground">
              Penerima Beasiswa Rp 0 tidak dihitung sebagai tunggakan
            </span>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {summary.rekap_halaqah.map((h) => (
              <div
                key={h.id_halaqah}
                className="rounded-lg border border-border bg-muted/30 p-3.5 space-y-2"
              >
                <p className="text-sm font-semibold text-foreground truncate">{h.nama_halaqah}</p>
                <Progress value={h.persen_lunas} className="h-1.5" />
                <p className="text-xs text-muted-foreground tabular-nums">
                  {h.persen_lunas}% lunas · {h.jumlah_tunggakan} tunggakan (
                  {formatRupiah(h.nominal_tunggakan)})
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <GenerateTagihanDialog
        open={openGenerate}
        onOpenChange={setOpenGenerate}
        defaultPeriode={periode}
      />

      <KirimPengingatWaDialog
        open={waDialog.open}
        onOpenChange={(open) => setWaDialog((prev) => ({ ...prev, open }))}
        periodeBulan={periode}
        idTagihanList={waDialog.idTagihanList}
        targetLabel={waDialog.targetLabel}
      />

      <Dialog
        open={Boolean(activeKuitansiId)}
        onOpenChange={(open) => !open && setActiveKuitansiId(null)}
      >
        <DialogContent className="sm:max-w-[460px]">
          <DialogHeader>
            <DialogTitle>Kuitansi Digital Resmi</DialogTitle>
          </DialogHeader>
          {isLoadingKuitansi ? (
            <Skeleton className="h-64 w-full" />
          ) : kuitansiData ? (
            <div className="space-y-3">
              <KuitansiDigitalCard kuitansi={kuitansiData} />
              {kuitansiData.status_verifikasi !== "DIBATALKAN" && (
                <PermissionGate permission="keuangan:void-payment">
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full text-destructive border-destructive/30 hover:bg-destructive/10"
                    onClick={() => {
                      setVoidTarget({
                        id: kuitansiData.id_pembayaran,
                        nomor: kuitansiData.nomor_kuitansi,
                        nominal: kuitansiData.nominal_bayar,
                      });
                      setActiveKuitansiId(null);
                    }}
                  >
                    Batalkan (Void) Kuitansi Ini
                  </Button>
                </PermissionGate>
              )}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      <VoidPembayaranDialog
        open={Boolean(voidTarget.id)}
        onOpenChange={(open) => !open && setVoidTarget({ id: null })}
        idPembayaran={voidTarget.id}
        nomorKuitansi={voidTarget.nomor}
        nominal={voidTarget.nominal}
      />
    </div>
  );
}
