import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CheckCircle2, ExternalLink, ImageOff } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useAntreanVerifikasi } from "../api/queries/useKeuanganQueries";
import { useTolakPembayaran, useVerifikasiPembayaran } from "../api/mutations/useKeuanganMutations";
import { KeuanganSubNav } from "../components/KeuanganSubNav";
import { CatatTunaiForm } from "../components/CatatTunaiForm";
import { formatRupiah, formatTanggalId } from "../utils/format";

export default function VerifikasiTransferPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get("tab") === "tunai" ? "tunai" : "antrean";
  const [tab, setTab] = useState(initialTab);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [kirimWa, setKirimWa] = useState(true);
  const [alasanTolak, setAlasanTolak] = useState("");

  const { data: antrean = [], isLoading } = useAntreanVerifikasi();
  const verifikasiMutation = useVerifikasiPembayaran();
  const tolakMutation = useTolakPembayaran();

  const activeItem = useMemo(() => {
    if (antrean.length === 0) return null;
    return antrean.find((item) => item.id_pembayaran === selectedId) || antrean[0];
  }, [antrean, selectedId]);

  const handleVerify = async () => {
    if (!activeItem) return;
    await verifikasiMutation.mutateAsync({
      idPembayaran: activeItem.id_pembayaran,
      kirimWa,
    });
    setSelectedId(null);
  };

  const handleReject = async () => {
    if (!activeItem || alasanTolak.trim().length < 5) return;
    await tolakMutation.mutateAsync({
      idPembayaran: activeItem.id_pembayaran,
      alasan: alasanTolak.trim(),
      kirimWa,
    });
    setAlasanTolak("");
    setSelectedId(null);
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Verifikasi Bukti Transfer &amp; Input Tunai
        </h1>
        <p className="text-sm text-muted-foreground">
          Periksa struk transfer privat dalam satu klik atau catat pembayaran tunai/cicilan langsung.
        </p>
      </div>

      <KeuanganSubNav antreanCount={antrean.length} />

      <Tabs
        value={tab}
        onValueChange={(v) => {
          setTab(v);
          setSearchParams(v === "tunai" ? { tab: "tunai" } : {});
        }}
        className="space-y-4"
      >
        <TabsList>
          <TabsTrigger value="antrean" className="gap-2">
            <span>Antrean Verifikasi</span>
            {antrean.length > 0 && (
              <Badge className="h-5 min-w-5 px-1.5 rounded-full text-[11px] tabular-nums">
                {antrean.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="tunai">Catat Tunai &amp; Cicilan</TabsTrigger>
        </TabsList>

        <TabsContent value="antrean">
          {isLoading ? (
            <Skeleton className="h-80 w-full rounded-xl" />
          ) : antrean.length === 0 ? (
            <Card className="border-border shadow-sm">
              <CardContent className="py-14 flex flex-col items-center text-center gap-2">
                <CheckCircle2 className="h-10 w-10 text-primary" />
                <p className="text-base font-semibold text-foreground">
                  Alhamdulillah, tidak ada bukti transfer yang menunggu
                </p>
                <p className="text-sm text-muted-foreground">
                  Semua transfer wali santri sudah diperiksa dan diterbitkan kuitansinya.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-6 lg:grid-cols-12 items-start">
              {/* Left Queue */}
              <div className="lg:col-span-4 space-y-2.5">
                <p className="text-xs font-semibold text-muted-foreground">
                  ANTREAN MASUK ({antrean.length})
                </p>
                {antrean.map((item) => {
                  const isActive = activeItem?.id_pembayaran === item.id_pembayaran;
                  return (
                    <Button
                      key={item.id_pembayaran}
                      type="button"
                      variant="outline"
                      onClick={() => setSelectedId(item.id_pembayaran)}
                      className={cn(
                        "h-auto w-full flex-col items-start gap-1 p-3.5 text-left font-normal",
                        isActive
                          ? "bg-[#e2f6d4]/70 border-primary text-[#336400] dark:bg-emerald-950/40 dark:text-emerald-200"
                          : "bg-card hover:bg-muted/50"
                      )}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="font-semibold text-sm truncate">
                          {item.tagihan.santri.nama_santri}
                        </span>
                        <span className="font-bold text-sm tabular-nums shrink-0">
                          {formatRupiah(item.nominal_bayar)}
                        </span>
                      </div>
                      <span className="text-xs opacity-80 truncate w-full">
                        {item.tagihan.judul_tagihan}
                      </span>
                      <span className="text-[11px] opacity-70">
                        {item.bank_pengirim || "Transfer Bank"} · {formatTanggalId(item.created_at)}
                      </span>
                    </Button>
                  );
                })}
              </div>

              {/* Right Detail Panel */}
              {activeItem && (
                <Card className="lg:col-span-8 border-border shadow-sm">
                  <CardContent className="p-6 space-y-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h2 className="text-lg font-bold text-foreground">
                          {activeItem.tagihan.santri.nama_santri}
                        </h2>
                        <p className="text-xs text-muted-foreground">
                          {activeItem.tagihan.santri.nomor_induk_santri
                            ? `NIS ${activeItem.tagihan.santri.nomor_induk_santri} · `
                            : ""}
                          {activeItem.tagihan.santri.halaqah.name_halaqah}
                        </p>
                      </div>
                      <Badge
                        variant="outline"
                        className={cn(
                          "rounded-full text-xs font-semibold tabular-nums",
                          activeItem.is_nominal_cocok
                            ? "bg-[#e2f6d4] text-[#336400] border-[#cdeab9]"
                            : "bg-amber-100 text-amber-900 border-amber-200"
                        )}
                      >
                        {activeItem.is_nominal_cocok
                          ? `Nominal Cocok · ${formatRupiah(activeItem.nominal_bayar)}`
                          : `Pembayaran Sebagian · ${formatRupiah(activeItem.nominal_bayar)}`}
                      </Badge>
                    </div>

                    <Separator />

                    <div className="grid gap-6 md:grid-cols-2">
                      {/* Private Pre-Signed Proof Preview */}
                      <div className="space-y-2">
                        <p className="text-[11px] font-semibold text-muted-foreground">
                          PRATINJAU BUKTI TRANSFER (PRIVAT)
                        </p>
                        <div className="rounded-lg border border-border bg-muted/30 overflow-hidden min-h-[220px] flex flex-col items-center justify-center p-3 text-center">
                          {activeItem.bukti_preview_url ? (
                            <>
                              <img
                                src={activeItem.bukti_preview_url}
                                alt={`Bukti transfer ${activeItem.tagihan.santri.nama_santri}`}
                                className="max-h-72 w-auto rounded object-contain"
                              />
                              <a
                                href={activeItem.bukti_preview_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#336400] hover:underline"
                              >
                                Buka ukuran penuh <ExternalLink className="h-3 w-3" />
                              </a>
                            </>
                          ) : (
                            <div className="space-y-1 text-muted-foreground">
                              <ImageOff className="h-8 w-8 mx-auto opacity-60" />
                              <p className="text-xs">Pratinjau gambar tidak tersedia</p>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Verification Controls */}
                      <div className="space-y-4">
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between gap-2">
                            <span className="text-xs text-muted-foreground">Tagihan</span>
                            <span className="text-xs font-semibold text-right">
                              {activeItem.tagihan.judul_tagihan}
                            </span>
                          </div>
                          <div className="flex justify-between gap-2">
                            <span className="text-xs text-muted-foreground">Sisa Tagihan</span>
                            <span className="text-xs font-semibold tabular-nums">
                              {formatRupiah(activeItem.tagihan.sisa_tagihan)}
                            </span>
                          </div>
                          <div className="flex justify-between gap-2">
                            <span className="text-xs text-muted-foreground">Bank Pengirim</span>
                            <span className="text-xs">{activeItem.bank_pengirim || "-"}</span>
                          </div>
                          {activeItem.catatan && (
                            <div className="rounded-lg border border-border bg-muted/40 p-3 text-xs italic text-foreground">
                              &ldquo;{activeItem.catatan}&rdquo;
                            </div>
                          )}
                        </div>

                        <div className="flex items-center space-x-2">
                          <Checkbox
                            id="kirim-wa-verify"
                            checked={kirimWa}
                            onCheckedChange={(v) => setKirimWa(Boolean(v))}
                          />
                          <Label
                            htmlFor="kirim-wa-verify"
                            className="text-xs font-normal cursor-pointer"
                          >
                            Kirim kuitansi digital otomatis via WA wali
                          </Label>
                        </div>

                        <Button
                          className="w-full"
                          onClick={handleVerify}
                          disabled={verifikasiMutation.isPending}
                        >
                          {verifikasiMutation.isPending
                            ? "Memverifikasi..."
                            : "Verifikasi & Terbitkan Kuitansi"}
                        </Button>

                        <Separator />

                        <div className="space-y-2">
                          <Label htmlFor="alasan-tolak" className="text-xs text-muted-foreground">
                            Atau Tolak Bukti Transfer
                          </Label>
                          <Input
                            id="alasan-tolak"
                            value={alasanTolak}
                            onChange={(e) => setAlasanTolak(e.target.value)}
                            placeholder="Alasan (mis: foto buram / nominal kurang)..."
                          />
                          <Button
                            variant="destructive"
                            size="sm"
                            disabled={tolakMutation.isPending || alasanTolak.trim().length < 5}
                            onClick={handleReject}
                          >
                            {tolakMutation.isPending ? "Memproses..." : "Tolak dengan Alasan"}
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </TabsContent>

        <TabsContent value="tunai">
          <CatatTunaiForm />
        </TabsContent>
      </Tabs>
    </div>
  );
}
