import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faDatabase, faClock, faMicrochip } from "@fortawesome/free-solid-svg-icons";
import type { SuperadminHealthData } from "@/features/sekolah/api/services/sekolahService";
import {
  formatUptime,
  calculateHeapPercent,
  getHealthStatusMeta,
} from "../utils/superadmin.utils";

interface SystemHealthPanelProps {
  health?: SuperadminHealthData;
  isLoading: boolean;
  isError?: boolean;
  onRetry?: () => void;
}

export function SystemHealthPanel({
  health,
  isLoading,
  isError = false,
  onRetry,
}: SystemHealthPanelProps) {
  const getLatencyColor = (ms: number): string => {
    if (ms < 50) return "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20";
    if (ms < 150) return "text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20";
    return "text-red-600 dark:text-red-400 bg-red-500/10 border-red-500/20";
  };

  const getLatencyStatus = (ms: number): string => {
    if (ms < 50) return "Lancar (Sangat Cepat)";
    if (ms < 150) return "Normal";
    return "Mengalami Latensi Tinggi";
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Status Kesehatan Server</CardTitle>
          <CardDescription>Menghubungkan ke server...</CardDescription>
        </CardHeader>
        <CardContent className="h-[210px] flex items-center justify-center text-muted-foreground text-sm">
          Memuat data performa server...
        </CardContent>
      </Card>
    );
  }

  if (isError || !health) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Status Kesehatan Server</CardTitle>
          <CardDescription>Metrik server tidak dapat dimuat saat ini.</CardDescription>
        </CardHeader>
        <CardContent className="h-[210px] flex flex-col items-center justify-center gap-3 text-center">
          <p className="text-xs text-destructive">
            {isError ? "Gagal mengambil status kesehatan server." : "Data kesehatan server belum tersedia."}
          </p>
          {onRetry && (
            <Button variant="outline" size="sm" onClick={onRetry} className="h-7 text-xs">
              <RefreshCw className="h-3 w-3 mr-1.5" />
              Coba Lagi
            </Button>
          )}
        </CardContent>
      </Card>
    );
  }

  const memoryPercent = calculateHeapPercent(health.memoryUsage.heapUsed, health.memoryUsage.heapTotal);
  const statusMeta = getHealthStatusMeta(health.status);

  return (
    <Card className="h-full">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-base font-bold">Status Kesehatan Server</CardTitle>
            <CardDescription>
              Metrik infrastruktur real-time &middot; Status: {statusMeta.label}
            </CardDescription>
          </div>
          <span className="flex h-2.5 w-2.5 relative" title={statusMeta.label}>
            {statusMeta.animate && (
              <span
                className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${statusMeta.pingClass}`}
              />
            )}
            <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${statusMeta.dotClass}`} />
          </span>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 pt-2">
        {/* DATABASE LATENCY */}
        <div className="flex items-center justify-between border-b pb-3">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <FontAwesomeIcon icon={faDatabase} className="text-sm" />
            </div>
            <div>
              <div className="text-xs font-semibold text-muted-foreground">Koneksi Database</div>
              <div className="text-[10px] text-muted-foreground">{getLatencyStatus(health.dbLatencyMs)}</div>
            </div>
          </div>
          <span className={`inline-flex px-2 py-0.5 rounded text-xs font-bold border ${getLatencyColor(health.dbLatencyMs)}`}>
            {health.dbLatencyMs} ms
          </span>
        </div>

        {/* PROCESS MEMORY */}
        <div className="border-b pb-3 space-y-1.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
                <FontAwesomeIcon icon={faMicrochip} className="text-sm" />
              </div>
              <div>
                <div className="text-xs font-semibold text-muted-foreground">Penggunaan Memori (Heap)</div>
                <div className="text-[10px] text-muted-foreground">RSS: {health.memoryUsage.rss} MB</div>
              </div>
            </div>
            <span className="text-xs font-bold text-foreground">
              {health.memoryUsage.heapUsed} MB / {health.memoryUsage.heapTotal} MB
            </span>
          </div>
          <div className="space-y-1">
            <Progress value={memoryPercent} className="h-1.5 bg-muted" />
            <div className="flex justify-between text-[9px] text-muted-foreground">
              <span>Heap Used ({memoryPercent}%)</span>
              <span>Heap Allocation</span>
            </div>
          </div>
        </div>

        {/* PROCESS UPTIME */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <FontAwesomeIcon icon={faClock} className="text-sm" />
            </div>
            <div>
              <div className="text-xs font-semibold text-muted-foreground">Uptime Server</div>
              <div className="text-[10px] text-muted-foreground">Aktif Sejak Server Dijalankan</div>
            </div>
          </div>
          <span
            className="text-xs font-bold text-foreground max-w-[150px] text-right truncate"
            title={formatUptime(health.uptime)}
          >
            {formatUptime(health.uptime)}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
