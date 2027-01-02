import { useState } from "react";
import { Check, Copy, ExternalLink, CreditCard, X, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatDateOnlyId } from "@/features/akademik/utils/date";
import type { PlanItem, SubscribeResponse } from "../api/platformService";
import { calculatePlanTotal, formatRupiah } from "../utils/subscription";

interface CheckoutPanelProps {
  selectedPlan: PlanItem | null;
  durationMonths: number;
  provider: "midtrans" | "xendit";
  onProviderChange: (provider: "midtrans" | "xendit") => void;
  onConfirm: () => void;
  onCancel: () => void;
  isSubmitting: boolean;
  isOnline?: boolean;
  pendingResult: SubscribeResponse | null;
  onDismissResult: () => void;
}

const GATEWAYS: Array<{
  id: "midtrans" | "xendit";
  name: string;
  desc: string;
}> = [
  {
    id: "midtrans",
    name: "Midtrans",
    desc: "QRIS, Virtual Account (BCA, Mandiri, BRI, BNI), GoPay, dan kartu.",
  },
  {
    id: "xendit",
    name: "Xendit",
    desc: "Transfer Virtual Account multi-bank, e-Wallet, dan retail modern.",
  },
];

export function CheckoutPanel({
  selectedPlan,
  durationMonths,
  provider,
  onProviderChange,
  onConfirm,
  onCancel,
  isSubmitting,
  isOnline = true,
  pendingResult,
  onDismissResult,
}: CheckoutPanelProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyInvoice = async (invoiceNo: string) => {
    try {
      await navigator.clipboard.writeText(invoiceNo);
      setCopied(true);
      toast.success("Nomor invoice disalin");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Gagal menyalin nomor invoice");
    }
  };

  if (pendingResult && pendingResult.invoice) {
    const inv = pendingResult.invoice;
    const providerLabel = pendingResult.payment_provider || inv.meta?.provider || "MIDTRANS";
    return (
      <Card className="shadow-sm border bg-card">
        <CardHeader className="pb-3 flex flex-row items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <CardTitle className="text-base">Invoice Pembayaran Siap</CardTitle>
              <Badge variant="outline" className="text-[11px]">
                Menunggu Pembayaran
              </Badge>
            </div>
            <CardDescription className="text-xs max-w-[65ch]">
              {pendingResult.message}
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8 shrink-0"
            onClick={onDismissResult}
            aria-label="Tutup ringkasan invoice"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </Button>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 rounded-lg border bg-muted/40 p-4 text-xs">
            <div className="space-y-1 sm:col-span-2">
              <p className="text-muted-foreground">Nomor Invoice</p>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-foreground break-all">
                  {inv.nomor_invoice}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 shrink-0"
                  onClick={() => handleCopyInvoice(inv.nomor_invoice)}
                  aria-label="Salin nomor invoice"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </Button>
              </div>
            </div>

            <div className="space-y-1">
              <p className="text-muted-foreground">Total Tagihan</p>
              <p className="font-semibold text-foreground tabular-nums">
                {formatRupiah(inv.jumlah)}
              </p>
            </div>

            <div className="space-y-1">
              <p className="text-muted-foreground">Jatuh Tempo</p>
              <p className="font-medium text-foreground">
                {inv.due_date ? formatDateOnlyId(inv.due_date) : "-"}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              Metode pembayaran melalui <strong className="text-foreground">{providerLabel}</strong>. Paket akan otomatis aktif setelah pembayaran terkonfirmasi.
            </p>
            <div className="flex items-center gap-2 shrink-0">
              {pendingResult.checkout_url && (
                <Button asChild size="sm" className="gap-1.5">
                  <a
                    href={pendingResult.checkout_url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Bayar via {providerLabel}
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!selectedPlan) return null;

  const total = calculatePlanTotal(selectedPlan.harga_bulanan, durationMonths);

  return (
    <Card className="shadow-sm border bg-card">
      <CardHeader className="pb-3 flex flex-row items-start justify-between gap-4">
        <div className="space-y-1">
          <CardTitle className="text-base flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            Konfirmasi Upgrade: {selectedPlan.nama_plan}
          </CardTitle>
          <CardDescription className="text-xs">
            Pilih metode pembayaran untuk menerbitkan invoice {durationMonths} bulan.
          </CardDescription>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-8 w-8 shrink-0"
          onClick={onCancel}
          aria-label="Batalkan pilihan paket"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </Button>
      </CardHeader>

      <CardContent className="space-y-4">
        <div
          role="radiogroup"
          aria-label="Pilih penyedia pembayaran"
          className="grid grid-cols-1 sm:grid-cols-2 gap-3"
        >
          {GATEWAYS.map((gw) => {
            const active = provider === gw.id;
            return (
              <button
                key={gw.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onProviderChange(gw.id)}
                className={`text-left rounded-lg border p-3.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  active
                    ? "border-primary bg-muted/60"
                    : "border-border bg-background hover:bg-muted/30"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-foreground">{gw.name}</span>
                  {active && (
                    <Badge variant="default" className="text-[10px] py-0 h-5">
                      Dipilih
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-1">{gw.desc}</p>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t">
          <div className="space-y-0.5">
            <p className="text-xs text-muted-foreground">
              {formatRupiah(selectedPlan.harga_bulanan)} × {durationMonths} bulan
            </p>
            <p className="text-lg font-bold text-foreground tabular-nums">
              {formatRupiah(total)}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onCancel} disabled={isSubmitting}>
              Batal
            </Button>
            <Button type="button" size="sm" onClick={onConfirm} disabled={isSubmitting || !isOnline} className="gap-1.5">
              {isSubmitting ? "Membuat Invoice..." : "Buat Invoice & Lanjut Bayar"}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
