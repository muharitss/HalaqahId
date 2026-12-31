import { useState } from "react";
import {
  AlertCircle,
  Loader2,
  PauseCircle,
  PlayCircle,
  RefreshCw,
  Settings2,
  Shield,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import type { UpdateWaGatewayPayload, WaCenterOverview, WaRuleKey } from "../types";
import { formatRelativeTime, formatRuleScheduleBadge, PROVIDER_LABELS } from "../utils/waCenterUtils";
import { GatewayStatusBadge } from "./GatewayStatusBadge";
import { GatewayConfigDialog } from "./GatewayConfigDialog";

interface OtomasiGatewayTabProps {
  overview: WaCenterOverview;
  onEditTemplate: (ruleKey: WaRuleKey) => void;
  onTestGateway: () => void;
  isTestingGateway: boolean;
  onPauseGateway: (isPaused: boolean) => void;
  isPausing: boolean;
  onToggleRule: (ruleKey: WaRuleKey, enabled: boolean) => void;
  onUpdateGateway: (payload: UpdateWaGatewayPayload) => Promise<unknown>;
  isUpdatingGateway: boolean;
}

export function OtomasiGatewayTab({
  overview,
  onEditTemplate,
  onTestGateway,
  isTestingGateway,
  onPauseGateway,
  isPausing,
  onToggleRule,
  onUpdateGateway,
  isUpdatingGateway,
}: OtomasiGatewayTabProps) {
  const [configOpen, setConfigOpen] = useState(false);
  const { gateway, metrics_today: metrics, rules } = overview;

  return (
    <div className="space-y-5">
      {/* Disconnected Edge Case Banner */}
      {gateway.connection_status === "DISCONNECTED" ? (
        <Alert className="bg-[#fef2f2] border-[#fecaca] text-[#b91c1c]">
          <AlertCircle className="h-4 w-4 text-[#b91c1c]" />
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 w-full">
            <div>
              <AlertTitle className="text-sm font-semibold text-[#b91c1c]">
                Koneksi {PROVIDER_LABELS[gateway.provider]} terputus · {metrics.in_queue} pesan otomatis dijeda aman
              </AlertTitle>
              <AlertDescription className="text-xs text-[#b91c1c]/90">
                {gateway.last_error || "Tidak ada pesan yang dibuang. Antrean akan dilanjutkan setelah koneksi pulih."}
              </AlertDescription>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button size="sm" variant="outline" onClick={onTestGateway} disabled={isTestingGateway}>
                {isTestingGateway ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5 mr-1.5" />}
                Uji Koneksi
              </Button>
              {gateway.can_manage_gateway ? (
                <Button size="sm" variant="destructive" onClick={() => setConfigOpen(true)}>
                  Sambungkan Ulang
                </Button>
              ) : null}
            </div>
          </div>
        </Alert>
      ) : null}

      {/* Gateway Health Card */}
      <Card className="border-border shadow-xs">
        <CardContent className="p-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-base font-semibold text-foreground">
                  Provider: {PROVIDER_LABELS[gateway.provider]}
                </h2>
                <GatewayStatusBadge status={gateway.connection_status} />
                {gateway.is_paused ? (
                  <Badge variant="outline" className="bg-[#fef3c7] text-[#92400e] border-[#fde68a] text-xs">
                    Otomasi Dijeda
                  </Badge>
                ) : null}
              </div>
              <p className="text-sm text-muted-foreground">
                {gateway.sender_masked || "Nomor pengirim belum diset"} · Cek terakhir{" "}
                {formatRelativeTime(gateway.last_checked_at)}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" variant="outline" onClick={onTestGateway} disabled={isTestingGateway}>
                {isTestingGateway ? (
                  <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
                )}
                Uji Koneksi
              </Button>
              {gateway.can_manage_gateway ? (
                <Button size="sm" variant="outline" onClick={() => setConfigOpen(true)}>
                  <Settings2 className="h-3.5 w-3.5 mr-1.5" />
                  Konfigurasi
                </Button>
              ) : null}
              <Button
                size="sm"
                variant={gateway.is_paused ? "default" : "outline"}
                className={
                  gateway.is_paused
                    ? ""
                    : "bg-[#fef2f2] border-[#fecaca] text-[#b91c1c] hover:bg-[#fee2e2]"
                }
                disabled={isPausing}
                onClick={() => onPauseGateway(!gateway.is_paused)}
              >
                {gateway.is_paused ? (
                  <PlayCircle className="h-3.5 w-3.5 mr-1.5" />
                ) : (
                  <PauseCircle className="h-3.5 w-3.5 mr-1.5" />
                )}
                {gateway.is_paused ? "Lanjutkan Otomasi" : "Jeda Semua Otomasi"}
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-lg border border-border bg-muted/30 p-3">
              <div className="text-xl font-semibold text-[#336400] dark:text-[#7ccf00] tabular-nums">
                {metrics.sent}
              </div>
              <div className="text-xs text-muted-foreground">Terkirim Hari Ini</div>
            </div>
            <div className="rounded-lg border border-border bg-muted/30 p-3">
              <div className="text-xl font-semibold text-foreground tabular-nums">
                {metrics.in_queue}
              </div>
              <div className="text-xs text-muted-foreground">Dalam Antrean</div>
            </div>
            <div className="rounded-lg border border-border bg-muted/30 p-3">
              <div className="text-xl font-semibold text-[#b91c1c] tabular-nums">
                {metrics.failed}
              </div>
              <div className="text-xs text-muted-foreground">Gagal · Perlu Tinjau</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Two-Column Body: 4 Rules Left + Anti-Ban Panel Right */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_360px] gap-6 items-start">
        <div className="space-y-3">
          <h3 className="text-base font-semibold text-foreground">
            Aturan Otomasi Pesan (4 Pemicu Inti)
          </h3>
          {rules.map((rule) => (
            <Card key={rule.rule_key} className="border-border shadow-xs">
              <CardContent className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1.5 min-w-0">
                    <div className="text-sm font-semibold text-foreground">{rule.nama}</div>
                    <Badge variant="secondary" className="text-xs font-medium rounded-full">
                      {formatRuleScheduleBadge(rule, overview.sekolah.timezone_label)}
                    </Badge>
                  </div>
                  <Switch
                    checked={rule.is_enabled}
                    aria-label={`Aktifkan ${rule.nama}`}
                    onCheckedChange={(checked) => onToggleRule(rule.rule_key, checked)}
                  />
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">{rule.deskripsi}</p>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span
                    className={
                      rule.is_enabled
                        ? "text-xs font-medium text-[#336400] dark:text-[#7ccf00]"
                        : "text-xs font-medium text-muted-foreground"
                    }
                  >
                    {rule.is_enabled ? "Aktif" : "Nonaktif"}
                  </span>
                  <Button size="sm" variant="outline" onClick={() => onEditTemplate(rule.rule_key)}>
                    Edit Template
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Anti-Blokir Guard Panel */}
        <Card className="border-border shadow-xs">
          <CardContent className="p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-[#336400] dark:text-[#7ccf00]" />
              <h3 className="text-base font-semibold text-foreground">Pengaman Anti-Blokir</h3>
            </div>

            <div className="rounded-lg border border-border bg-muted/30 p-3 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-foreground">Jam Tenang</span>
                <span className="text-xs font-semibold text-[#336400] dark:text-[#7ccf00] tabular-nums">
                  {gateway.quiet_start} – {gateway.quiet_end} {gateway.timezone_label}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Pesan otomatis ditahan hingga {gateway.quiet_end.slice(0, 2)}:05 {gateway.timezone_label}. Kode OTP Portal Wali tetap lolos segera.
              </p>
            </div>

            <div className="rounded-lg border border-border bg-muted/30 p-3 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-foreground">Jeda Antar Pesan</span>
                <span className="text-xs font-semibold text-foreground tabular-nums">
                  {gateway.throttle_min_sec} – {gateway.throttle_max_sec} detik
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Throttling acak untuk menjaga reputasi nomor WhatsApp sekolah.
              </p>
            </div>

            <div className="rounded-lg border border-border bg-muted/30 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-foreground">Batas Kuota Harian</span>
                <span className="text-xs font-semibold text-[#336400] dark:text-[#7ccf00] tabular-nums">
                  {metrics.sent} / {gateway.daily_limit} pesan
                </span>
              </div>
              <Progress value={metrics.quota_percent} className="h-2" />
              <p className="text-xs text-muted-foreground">
                Sisa {Math.max(0, gateway.daily_limit - metrics.sent)} pesan hari ini sebelum antrean lanjut besok.
              </p>
            </div>

            <div className="rounded-lg border border-border bg-muted/30 p-3 flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-medium text-foreground">Filter Opt-In Wali</div>
                <div className="text-xs text-muted-foreground">
                  Hanya kirim ke wali dengan izin WA aktif
                </div>
              </div>
              <Switch
                checked={gateway.require_opt_in}
                disabled={!gateway.can_manage_gateway || isUpdatingGateway}
                aria-label="Filter Opt-In Wali"
                onCheckedChange={(checked) => void onUpdateGateway({ require_opt_in: checked })}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {gateway.can_manage_gateway ? (
        <GatewayConfigDialog
          open={configOpen}
          onOpenChange={setConfigOpen}
          config={gateway}
          isSaving={isUpdatingGateway}
          onSave={onUpdateGateway}
        />
      ) : null}
    </div>
  );
}
