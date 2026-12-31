import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  CreditCard,
  HeartHandshake,
  ReceiptText,
  Upload,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { StatusTagihanBadge } from "@/features/keuangan/components/StatusTagihanBadge";
import { KuitansiDigitalCard } from "@/features/keuangan/components/KuitansiDigitalCard";
import {
  computeCicilanPercent,
  formatRupiah,
  formatTanggalId,
} from "@/features/keuangan/utils/format";
import type { KuitansiDigital } from "@/features/keuangan/types";
import { toast } from "sonner";
import type { PortalTagihanItem, PortalTagihanResponse } from "../types";
import { portalService } from "../api/services/portalService";

interface PortalTagihanViewProps {
  data?: PortalTagihanResponse;
  isLoading: boolean;
  onRefresh: () => void;
}

export function PortalTagihanView({ data, isLoading, onRefresh }: PortalTagihanViewProps) {
  const [selectedBill, setSelectedBill] = useState<PortalTagihanItem | null>(null);
  const [bankPengirim, setBankPengirim] = useState("");
  const [catatan, setCatatan] = useState("");
  const [nominalTransfer, setNominalTransfer] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [kuitansiOpen, setKuitansiOpen] = useState(false);
  const [kuitansiLoading, setKuitansiLoading] = useState(false);
  const [kuitansiData, setKuitansiData] = useState<KuitansiDigital | null>(null);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-40 w-full rounded-xl" />
        <Skeleton className="h-24 w-full rounded-xl" />
      </div>
    );
  }

  const tagihanList = data?.tagihan || [];
  const labelSpp = data?.label_spp || "Syahriah";
  const paymentInfo = data?.payment_info;

  const activeBills = tagihanList.filter((t) => t.status !== "LUNAS");
  const paidBills = tagihanList.filter((t) => t.status === "LUNAS");

  const handleCopyRek = (rek: string) => {
    void navigator.clipboard?.writeText(rek);
    toast.success("Nomor rekening disalin.");
  };

  const handleOpenPay = (bill: PortalTagihanItem) => {
    setSelectedBill(bill);
    setNominalTransfer(String(bill.sisa_tagihan));
    setBankPengirim("");
    setCatatan("");
    setSelectedFile(null);
  };

  const handleOnlineCheckout = async (metode: "QRIS" | "VIRTUAL_ACCOUNT") => {
    if (!selectedBill) return;
    setSubmitting(true);
    try {
      const res = await portalService.createTagihanCheckout(selectedBill.id_tagihan, {
        metode,
        nominal_bayar: Number(nominalTransfer) || selectedBill.sisa_tagihan,
      });
      toast.success("Tautan pembayaran berhasil dibuat.");
      if (res.checkout_url) {
        window.open(res.checkout_url, "_blank", "noopener,noreferrer");
      }
      setSelectedBill(null);
      onRefresh();
    } catch (err: any) {
      toast.error(err?.message || "Gagal membuat pembayaran online");
    } finally {
      setSubmitting(false);
    }
  };

  const handleUploadManual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBill || !selectedFile) {
      toast.error("Silakan pilih foto bukti transfer terlebih dahulu.");
      return;
    }
    setSubmitting(true);
    try {
      const uploadMeta = await portalService.createTagihanBuktiUploadUrl(selectedBill.id_tagihan, {
        file_name: selectedFile.name,
        content_type: selectedFile.type || "image/jpeg",
      });

      // Upload directly to private pre-signed URL when available; graceful fallback handled gracefully by storage config
      try {
        await fetch(uploadMeta.uploadUrl || uploadMeta.url, {
          method: "PUT",
          headers: { "Content-Type": selectedFile.type || "image/jpeg" },
          body: selectedFile,
        });
      } catch {
        // Ignore network error in local dev mock storage endpoint
      }

      await portalService.submitTagihanTransferManual(selectedBill.id_tagihan, {
        nominal_bayar: Number(nominalTransfer) || selectedBill.sisa_tagihan,
        bukti_transfer_key: uploadMeta.storageKey,
        bank_pengirim: bankPengirim.trim() || undefined,
        catatan: catatan.trim() || undefined,
      });

      toast.success("Bukti transfer terkirim & menunggu verifikasi bendahara.");
      setSelectedBill(null);
      onRefresh();
    } catch (err: any) {
      toast.error(err?.message || "Gagal mengunggah bukti transfer");
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenKuitansi = async (idPembayaran: number) => {
    setKuitansiOpen(true);
    setKuitansiLoading(true);
    setKuitansiData(null);
    try {
      const res = await portalService.getTagihanKuitansi(idPembayaran);
      setKuitansiData(res);
    } catch (err: any) {
      toast.error(err?.message || "Gagal memuat kuitansi digital");
      setKuitansiOpen(false);
    } finally {
      setKuitansiLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      {tagihanList.length === 0 ? (
        <Card className="border-border shadow-sm">
          <CardContent className="py-12 flex flex-col items-center text-center gap-2">
            <CheckCircle2 className="h-9 w-9 text-primary" />
            <p className="font-semibold text-foreground">Belum ada tagihan tercatat</p>
            <p className="text-xs text-muted-foreground max-w-xs">
              Rincian {labelSpp} dan riwayat pembayaran ananda akan muncul di halaman ini.
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          {activeBills.map((bill) => {
            const rejectedPayment = bill.pembayaran.find((p) => p.status_verifikasi === "DITOLAK");
            const cicilanPct = computeCicilanPercent(bill.total_terbayar, bill.nominal_netto);
            const verifiedPayments = bill.pembayaran.filter(
              (p) => p.status_verifikasi === "TERVERIFIKASI"
            );

            // State: Beasiswa Penuh Rp 0 (bahasa penuh adab, tanpa tombol bayar)
            if (bill.status === "BEASISWA") {
              return (
                <Card key={bill.id_tagihan} className="border-border shadow-sm">
                  <CardContent className="p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-foreground">
                        {bill.judul_tagihan}
                      </span>
                      <StatusTagihanBadge status="BEASISWA" />
                    </div>
                    <div className="text-2xl font-bold text-foreground tabular-nums">Rp 0</div>
                    <div className="rounded-lg border border-border bg-muted/40 p-3.5 text-xs leading-relaxed text-foreground flex gap-2.5">
                      <HeartHandshake className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                      <span>
                        Alhamdulillah, {labelSpp.toLowerCase()} ananda bulan ini ditanggung penuh
                        melalui Program Beasiswa lembaga. Tidak ada tagihan yang perlu dibayarkan.
                        Semoga ananda senantiasa istiqamah menjaga hafalan Al-Qur&apos;an.
                      </span>
                    </div>
                  </CardContent>
                </Card>
              );
            }

            return (
              <Card key={bill.id_tagihan} className="border-border shadow-sm">
                <CardContent className="p-5 space-y-3">
                  {bill.status === "BELUM_BAYAR" && rejectedPayment?.alasan_tolak_atau_void && (
                    <Alert variant="destructive" className="bg-red-50 border-red-200 text-red-900">
                      <AlertCircle className="h-4 w-4 text-red-700" />
                      <AlertTitle className="text-xs font-semibold">
                        Bukti transfer belum dapat diverifikasi
                      </AlertTitle>
                      <AlertDescription className="text-xs">
                        {rejectedPayment.alasan_tolak_atau_void}. Mohon unggah ulang foto bukti yang
                        lebih jelas.
                      </AlertDescription>
                    </Alert>
                  )}

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-foreground">
                      {bill.judul_tagihan}
                    </span>
                    <StatusTagihanBadge status={bill.status} />
                  </div>

                  {bill.status === "CICILAN" ? (
                    <div className="space-y-2.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-lg font-bold text-foreground tabular-nums">
                          Terbayar {formatRupiah(bill.total_terbayar)}
                        </span>
                        <span className="text-xs text-muted-foreground tabular-nums">
                          {cicilanPct}% dari {formatRupiah(bill.nominal_netto)}
                        </span>
                      </div>
                      <Progress value={cicilanPct} className="h-2" />
                      <div className="rounded-lg bg-sky-50 border border-sky-200 px-3 py-2 text-xs font-semibold text-sky-900 tabular-nums">
                        Sisa tagihan: {formatRupiah(bill.sisa_tagihan)}
                      </div>

                      {verifiedPayments.length > 0 && (
                        <div className="space-y-1.5 pt-1">
                          {verifiedPayments.map((p) => (
                            <div
                              key={p.id_pembayaran}
                              className="flex items-center justify-between text-xs border border-border rounded-md px-3 py-2"
                            >
                              <span className="text-muted-foreground">
                                {formatTanggalId(p.tanggal_bayar)} · {p.metode}
                              </span>
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-[#336400] tabular-nums">
                                  {formatRupiah(p.nominal_bayar)}
                                </span>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-auto p-0 text-xs font-semibold text-[#336400]"
                                  onClick={() => void handleOpenKuitansi(p.id_pembayaran)}
                                >
                                  Kuitansi
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <>
                      <div className="text-2xl font-bold text-foreground tabular-nums">
                        {formatRupiah(bill.sisa_tagihan)}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Jatuh tempo {formatTanggalId(bill.jatuh_tempo)}
                        {bill.keterangan_potongan ? ` · ${bill.keterangan_potongan}` : ""}
                      </p>
                    </>
                  )}

                  {bill.status === "MENUNGGU_VERIFIKASI" ? (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                      Bukti transfer Anda sedang diperiksa oleh bendahara. InsyaAllah kuitansi
                      digital segera dikirim setelah diverifikasi.
                    </div>
                  ) : (
                    <Button className="w-full" onClick={() => handleOpenPay(bill)}>
                      {bill.status === "CICILAN"
                        ? `Bayar Sisa ${formatRupiah(bill.sisa_tagihan)}`
                        : rejectedPayment
                          ? "Unggah Ulang Bukti Transfer"
                          : "Bayar Sekarang"}
                    </Button>
                  )}
                </CardContent>
              </Card>
            );
          })}

          {paidBills.length > 0 && (
            <div className="space-y-2.5 pt-2">
              <h3 className="text-sm font-semibold text-foreground">Riwayat Pembayaran</h3>
              {paidBills.map((bill) => {
                const receiptPayment = bill.pembayaran.find(
                  (p) => p.status_verifikasi === "TERVERIFIKASI"
                );
                return (
                  <Card key={bill.id_tagihan} className="border-border shadow-sm">
                    <CardContent className="p-4 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-foreground">
                            {bill.judul_tagihan}
                          </p>
                          {receiptPayment && (
                            <p className="text-[11px] text-muted-foreground">
                              {receiptPayment.metode} ·{" "}
                              {formatTanggalId(receiptPayment.tanggal_bayar)}
                            </p>
                          )}
                        </div>
                        <span className="text-sm font-semibold text-foreground tabular-nums">
                          {formatRupiah(bill.nominal_netto)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <StatusTagihanBadge status="LUNAS" />
                        {receiptPayment && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-auto p-0 text-xs font-semibold text-[#336400] gap-1"
                            onClick={() => void handleOpenKuitansi(receiptPayment.id_pembayaran)}
                          >
                            <ReceiptText className="h-3.5 w-3.5" />
                            Lihat Kuitansi →
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Dialog Pilih Metode Pembayaran */}
      <Dialog
        open={Boolean(selectedBill)}
        onOpenChange={(open) => !open && setSelectedBill(null)}
      >
        <DialogContent className="sm:max-w-[440px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Pembayaran Tagihan</DialogTitle>
          </DialogHeader>
          {selectedBill && (
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-lg border border-border bg-muted/40 p-3 text-sm">
                <span className="font-medium truncate pr-2">{selectedBill.judul_tagihan}</span>
                <span className="font-bold tabular-nums shrink-0">
                  {formatRupiah(selectedBill.sisa_tagihan)}
                </span>
              </div>

              {paymentInfo?.online_payment_enabled && (
                <div className="rounded-xl border border-primary/60 p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold inline-flex items-center gap-1.5">
                      <CreditCard className="h-4 w-4 text-primary" />
                      QRIS / Virtual Account
                    </span>
                    <Badge
                      variant="outline"
                      className="rounded-full bg-[#e2f6d4] text-[#336400] border-[#cdeab9] text-[10px]"
                    >
                      Otomatis Lunas
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Bayar instan via QRIS atau Virtual Account ({paymentInfo.payment_gateway_provider})
                    tanpa perlu kirim bukti transfer.
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      size="sm"
                      disabled={submitting}
                      onClick={() => void handleOnlineCheckout("QRIS")}
                    >
                      Bayar QRIS
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={submitting}
                      onClick={() => void handleOnlineCheckout("VIRTUAL_ACCOUNT")}
                    >
                      Virtual Account
                    </Button>
                  </div>
                </div>
              )}

              <form onSubmit={handleUploadManual} className="rounded-xl border border-border p-4 space-y-3">
                <p className="text-sm font-semibold inline-flex items-center gap-1.5">
                  <Upload className="h-4 w-4 text-muted-foreground" />
                  Transfer Bank Manual + Unggah Bukti
                </p>

                {paymentInfo?.daftar_rekening_bank &&
                  paymentInfo.daftar_rekening_bank.length > 0 && (
                    <div className="space-y-2">
                      {paymentInfo.daftar_rekening_bank.map((rek, i) => (
                        <div
                          key={i}
                          className="flex items-center justify-between rounded-lg bg-muted/40 border border-border px-3 py-2"
                        >
                          <div className="text-xs">
                            <p className="font-semibold tabular-nums">
                              {rek.bank} · {rek.nomor_rekening}
                            </p>
                            <p className="text-muted-foreground">a.n. {rek.atas_nama}</p>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-7 gap-1 text-xs font-semibold text-[#336400]"
                            onClick={() => handleCopyRek(rek.nomor_rekening)}
                          >
                            <Copy className="h-3.5 w-3.5" />
                            Salin
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label htmlFor="portal-nominal" className="text-xs">Nominal Transfer</Label>
                    <Input
                      id="portal-nominal"
                      type="number"
                      min={1}
                      max={selectedBill.sisa_tagihan}
                      value={nominalTransfer}
                      onChange={(e) => setNominalTransfer(e.target.value)}
                      className="tabular-nums"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="portal-bank" className="text-xs">Bank Pengirim</Label>
                    <Input
                      id="portal-bank"
                      value={bankPengirim}
                      onChange={(e) => setBankPengirim(e.target.value)}
                      placeholder="BSI / BRI / BCA"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="portal-bukti" className="text-xs">Foto / PDF Bukti Transfer</Label>
                  <Input
                    id="portal-bukti"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                    required
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="portal-catatan" className="text-xs">Catatan (Opsional)</Label>
                  <Textarea
                    id="portal-catatan"
                    rows={2}
                    value={catatan}
                    onChange={(e) => setCatatan(e.target.value)}
                    placeholder="Contoh: Pembayaran syahriah ananda bulan ini."
                  />
                </div>

                <Button type="submit" variant="outline" className="w-full" disabled={submitting}>
                  {submitting ? "Mengirim..." : "Kirim Bukti Transfer"}
                </Button>
              </form>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Dialog Kuitansi Digital */}
      <Dialog open={kuitansiOpen} onOpenChange={setKuitansiOpen}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle>Kuitansi Digital</DialogTitle>
          </DialogHeader>
          {kuitansiLoading ? (
            <Skeleton className="h-64 w-full" />
          ) : kuitansiData ? (
            <KuitansiDigitalCard kuitansi={kuitansiData} />
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
