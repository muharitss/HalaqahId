import { useState } from "react";
import { AlertTriangle, ExternalLink, Loader2, RefreshCw, Search } from "lucide-react";
import { Link } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { WaDispatchLogsResponse } from "../types";
import { DISPATCH_STATUS_META } from "../utils/waCenterUtils";

interface DeliveryLogTabProps {
  logsData: WaDispatchLogsResponse | undefined;
  isLoading: boolean;
  statusFilter: string;
  onStatusFilterChange: (status: string) => void;
  search: string;
  onSearchChange: (q: string) => void;
  onRetrySingle: (idDispatch: number) => void;
  onRetryBatch: () => void;
  isRetryingBatch: boolean;
  santriEditBasePath: string;
}

export function DeliveryLogTab({
  logsData,
  isLoading,
  statusFilter,
  onStatusFilterChange,
  search,
  onSearchChange,
  onRetrySingle,
  onRetryBatch,
  isRetryingBatch,
  santriEditBasePath,
}: DeliveryLogTabProps) {
  const [retryingId, setRetryingId] = useState<number | null>(null);
  const summary = logsData?.summary;
  const rows = logsData?.data || [];

  const filters = [
    { key: "ALL", label: `Semua (${summary?.all ?? 0})` },
    { key: "SENT", label: `Terkirim (${summary?.sent ?? 0})` },
    { key: "DEFERRED_QUIET_HOURS", label: `Tertunda Jam Tenang (${summary?.deferred_quiet_hours ?? 0})` },
    { key: "FAILED", label: `Gagal (${summary?.failed ?? 0})`, isError: true },
    { key: "SKIPPED_NO_OPT_IN", label: `Dilewati (${summary?.skipped_no_opt_in ?? 0})` },
  ];

  const handleRetry = (id: number) => {
    setRetryingId(id);
    onRetrySingle(id);
    setTimeout(() => setRetryingId(null), 600);
  };

  return (
    <div className="space-y-4">
      {(summary?.failed ?? 0) > 0 ? (
        <Alert className="bg-[#fef3c7] border-[#fde68a] text-[#92400e]">
          <AlertTriangle className="h-4 w-4 text-[#92400e]" />
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 w-full">
            <div>
              <AlertTitle className="text-sm font-semibold text-[#92400e]">
                {summary?.failed} pesan gagal terkirim · {summary?.retryable_failed ?? 0} layak retry
              </AlertTitle>
              <AlertDescription className="text-xs text-[#92400e]/90">
                Penerima yang sudah berhasil tidak akan dikirim ulang saat Anda menekan tombol retry.
              </AlertDescription>
            </div>
            {(summary?.retryable_failed ?? 0) > 0 ? (
              <Button
                size="sm"
                onClick={onRetryBatch}
                disabled={isRetryingBatch}
                className="shrink-0"
              >
                {isRetryingBatch ? (
                  <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
                )}
                Kirim Ulang {summary?.retryable_failed} Pesan Layak Retry
              </Button>
            ) : null}
          </div>
        </Alert>
      ) : null}

      <Card className="border-border shadow-xs">
        <CardContent className="p-5 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <h3 className="text-base font-semibold text-foreground">Log Pengiriman &amp; Retry</h3>
            <div className="relative w-full md:w-64">
              <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Cari wali, santri, halaqah..."
                className="pl-9 h-9 text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {filters.map((f) => {
              const active = statusFilter === f.key;
              return (
                <Button
                  key={f.key}
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => onStatusFilterChange(f.key)}
                  className={cn(
                    "h-7 rounded-full px-3 text-xs font-medium",
                    active
                      ? f.isError
                        ? "bg-[#fef2f2] text-[#b91c1c] border-[#fecaca]"
                        : "bg-[#e2f6d4] text-[#336400] border-[#cceab8]"
                      : "bg-muted/40 text-muted-foreground border-border"
                  )}
                >
                  {f.label}
                </Button>
              );
            })}
          </div>

          <div className="rounded-lg border border-border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40">
                  <TableHead className="w-[120px] text-xs">Waktu</TableHead>
                  <TableHead className="text-xs">Wali &amp; Santri</TableHead>
                  <TableHead className="text-xs">Jenis</TableHead>
                  <TableHead className="text-xs">Status &amp; Keterangan</TableHead>
                  <TableHead className="w-[70px] text-xs">Coba</TableHead>
                  <TableHead className="w-[170px] text-xs text-right">Tindakan</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-sm text-muted-foreground">
                      Memuat log pengiriman...
                    </TableCell>
                  </TableRow>
                ) : rows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-sm text-muted-foreground">
                      Belum ada riwayat pengiriman untuk filter ini.
                    </TableCell>
                  </TableRow>
                ) : (
                  rows.map((row) => {
                    const meta = DISPATCH_STATUS_META[row.status];
                    const canRetry =
                      row.status === "FAILED" &&
                      row.is_retryable &&
                      row.retry_count < row.max_retries;
                    const needsPhoneFix =
                      row.status === "FAILED" && !row.is_retryable;

                    return (
                      <TableRow key={row.id_dispatch}>
                        <TableCell className="text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                          {new Intl.DateTimeFormat("id-ID", {
                            day: "2-digit",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          }).format(new Date(row.sent_at || row.created_at))}
                        </TableCell>
                        <TableCell>
                          <div className="text-sm font-medium text-foreground">
                            {row.nama_wali || "Wali"}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {row.nama_santri || "-"}
                            {row.nama_halaqah ? ` · ${row.nama_halaqah}` : ""}
                          </div>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {row.id_broadcast ? "Broadcast" : row.rule_key || "Otomatis"}
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            <Badge
                              variant="outline"
                              className={cn("rounded-full text-xs font-medium", meta.className)}
                            >
                              {meta.label}
                            </Badge>
                            {row.error_message ? (
                              <div
                                className={cn(
                                  "text-xs",
                                  row.status === "FAILED"
                                    ? "text-[#b91c1c]"
                                    : "text-muted-foreground"
                                )}
                              >
                                {row.error_message}
                              </div>
                            ) : null}
                          </div>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground tabular-nums">
                          {row.retry_count}/{row.max_retries}
                        </TableCell>
                        <TableCell className="text-right">
                          {canRetry ? (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={retryingId === row.id_dispatch}
                              onClick={() => handleRetry(row.id_dispatch)}
                            >
                              {retryingId === row.id_dispatch ? (
                                <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />
                              ) : (
                                <RefreshCw className="h-3.5 w-3.5 mr-1" />
                              )}
                              Retry
                            </Button>
                          ) : needsPhoneFix ? (
                            <Button asChild size="sm" variant="outline">
                              <Link to={santriEditBasePath}>
                                <ExternalLink className="h-3.5 w-3.5 mr-1" />
                                Perbaiki Nomor Wali
                              </Link>
                            </Button>
                          ) : row.status === "SKIPPED_NO_OPT_IN" ? (
                            <span className="text-xs text-muted-foreground">WA Manual</span>
                          ) : (
                            <span className="text-xs text-muted-foreground">Selesai</span>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
