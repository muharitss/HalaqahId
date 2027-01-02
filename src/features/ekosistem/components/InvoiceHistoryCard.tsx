import { Receipt, CheckCircle2, Clock, XCircle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDateOnlyId } from "@/features/akademik/utils/date";
import type { InvoiceItem } from "../api/platformService";
import { formatRupiah, getInvoiceStatusMeta } from "../utils/subscription";

interface InvoiceHistoryCardProps {
  invoices: InvoiceItem[];
  isLoading: boolean;
}

export function InvoiceHistoryCard({ invoices, isLoading }: InvoiceHistoryCardProps) {
  return (
    <Card className="shadow-sm">
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Receipt className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          Riwayat Tagihan &amp; Invoice
        </CardTitle>
        <CardDescription className="text-xs">
          Catatan seluruh transaksi langganan dan status konfirmasi pembayaran lembaga Anda.
        </CardDescription>
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <div className="space-y-2.5">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-10 w-full rounded-md" />
            ))}
          </div>
        ) : invoices.length === 0 ? (
          <div className="rounded-lg border border-dashed py-10 px-4 text-center space-y-1.5">
            <Receipt className="h-6 w-6 text-muted-foreground mx-auto" aria-hidden="true" />
            <p className="text-sm font-medium text-foreground">Belum Ada Tagihan</p>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              Invoice pembayaran akan otomatis muncul di sini saat Anda melakukan upgrade atau perpanjangan paket berbayar.
            </p>
          </div>
        ) : (
          <div className="rounded-lg border overflow-x-auto">
            <Table>
              <TableHeader className="bg-muted/40">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="text-xs font-medium">No. Invoice</TableHead>
                  <TableHead className="text-xs font-medium">Paket / Durasi</TableHead>
                  <TableHead className="text-xs font-medium">Metode</TableHead>
                  <TableHead className="text-xs font-medium">Tanggal</TableHead>
                  <TableHead className="text-xs font-medium text-right">Nominal</TableHead>
                  <TableHead className="text-xs font-medium">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoices.map((inv) => {
                  const statusMeta = getInvoiceStatusMeta(inv.status);
                  const StatusIcon =
                    inv.status === "PAID"
                      ? CheckCircle2
                      : inv.status === "PENDING"
                        ? Clock
                        : XCircle;
                  const method = inv.payment_method || inv.meta?.provider || "—";
                  const durationLabel = inv.meta?.duration_months
                    ? `${inv.meta.duration_months} bln`
                    : "";
                  const planLabel = inv.meta?.kode_plan || "Langganan";

                  return (
                    <TableRow key={inv.id_invoice}>
                      <TableCell className="text-xs font-medium text-foreground whitespace-nowrap">
                        {inv.nomor_invoice}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                        <span className="text-foreground font-medium">{planLabel}</span>
                        {durationLabel && ` · ${durationLabel}`}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                        {method}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                        {inv.paid_at
                          ? `Dibayar ${formatDateOnlyId(inv.paid_at)}`
                          : inv.due_date
                            ? `Jatuh tempo ${formatDateOnlyId(inv.due_date)}`
                            : formatDateOnlyId(inv.created_at)}
                      </TableCell>
                      <TableCell className="text-xs font-semibold text-foreground text-right tabular-nums whitespace-nowrap">
                        {formatRupiah(inv.jumlah)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <Badge
                          variant={statusMeta.variant}
                          className={`text-[11px] gap-1 font-medium ${
                            inv.status === "PAID"
                              ? "bg-sidebar-accent text-sidebar-accent-foreground border-0"
                              : ""
                          }`}
                        >
                          <StatusIcon className="h-3 w-3" aria-hidden="true" />
                          {statusMeta.label}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
