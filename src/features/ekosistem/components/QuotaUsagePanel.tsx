import {
  AlertTriangle,
  CheckCircle2,
  Infinity as InfinityIcon,
  Lock,
  Users,
  BookOpen,
  UserCheck,
  Mic,
  Building2,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import type { SubscriptionUsage } from "../api/platformService";
import { getQuotaStatusMeta } from "../utils/subscription";

interface QuotaUsagePanelProps {
  usage?: SubscriptionUsage;
  isLoading: boolean;
}

export function QuotaUsagePanel({ usage, isLoading }: QuotaUsagePanelProps) {
  if (isLoading) {
    return (
      <Card className="lg:col-span-7 shadow-sm">
        <CardHeader>
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-3.5 w-64" />
        </CardHeader>
        <CardContent className="space-y-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="space-y-2">
              <div className="flex justify-between">
                <Skeleton className="h-3.5 w-28" />
                <Skeleton className="h-3.5 w-20" />
              </div>
              <Skeleton className="h-2 w-full rounded-full" />
            </div>
          ))}
        </CardContent>
      </Card>
    );
  }

  if (!usage) {
    return (
      <Card className="lg:col-span-7 shadow-sm">
        <CardHeader>
          <CardTitle className="text-base">Pemakaian Kuota Lembaga</CardTitle>
          <CardDescription className="text-xs">
            Data pemakaian kuota belum tersedia saat ini.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const meters = [
    {
      key: "santri",
      label: "Santri Aktif",
      icon: Users,
      metric: usage.usage.santri,
    },
    {
      key: "halaqah",
      label: "Kelompok Halaqah",
      icon: BookOpen,
      metric: usage.usage.halaqah,
    },
    {
      key: "muhafiz",
      label: "Muhafiz Aktif",
      icon: UserCheck,
      metric: usage.usage.muhafiz ?? { current: 0, limit: null, is_exceeded: false, status: "unlimited" as const },
    },
  ];

  const ai = usage.usage.ai_verifikasi;

  return (
    <Card className="lg:col-span-7 shadow-sm">
      <CardHeader className="pb-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base">Pemakaian Kuota Lembaga</CardTitle>
            <CardDescription className="text-xs mt-0.5">
              Pantau kapasitas aktif secara real-time agar kegiatan halaqah berjalan lancar.
            </CardDescription>
          </div>
          <Badge variant="outline" className="text-[11px] gap-1 self-start sm:self-center font-normal">
            <Building2 className="h-3 w-3" aria-hidden="true" />
            {usage.usage.sekolah_count} Unit Sekolah
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {meters.map(({ key, label, icon: Icon, metric }) => {
          const meta = getQuotaStatusMeta(metric);
          const StatusIcon =
            meta.tone === "exceeded" || meta.tone === "warning"
              ? AlertTriangle
              : meta.tone === "unlimited"
                ? InfinityIcon
                : CheckCircle2;

          return (
            <div key={key} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <Icon className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                  <span>{label}</span>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`text-xs font-semibold tabular-nums ${
                      meta.tone === "exceeded" ? "text-destructive" : "text-foreground"
                    }`}
                  >
                    {metric.current.toLocaleString("id-ID")} /{" "}
                    {metric.limit === null ? "Tanpa Batas" : metric.limit.toLocaleString("id-ID")}
                    {metric.limit !== null && (
                      <span className="text-muted-foreground font-normal"> ({meta.percent}%)</span>
                    )}
                  </span>
                  <Badge
                    variant={
                      meta.tone === "exceeded"
                        ? "destructive"
                        : meta.tone === "warning"
                          ? "secondary"
                          : "outline"
                    }
                    className="text-[10px] gap-1 py-0 h-5 font-medium"
                  >
                    <StatusIcon className="h-3 w-3" aria-hidden="true" />
                    {meta.label}
                  </Badge>
                </div>
              </div>

              {metric.limit !== null && (
                <Progress
                  value={meta.percent}
                  className={`h-2 ${meta.tone === "exceeded" ? "[&>div]:bg-destructive" : ""}`}
                  aria-label={`Pemakaian ${label} ${meta.percent} persen`}
                />
              )}

              {(meta.tone === "warning" || meta.tone === "exceeded") && (
                <p
                  className={`text-[11px] ${
                    meta.tone === "exceeded" ? "text-destructive" : "text-muted-foreground"
                  }`}
                >
                  {meta.hint}
                </p>
              )}
            </div>
          );
        })}

        {/* AI Quota Row */}
        <div className="pt-3 border-t space-y-1.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Mic className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              <span>Kuota AI Verifikasi Setoran</span>
            </div>

            {ai?.enabled ? (
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold tabular-nums text-foreground">
                  {ai.current.toLocaleString("id-ID")} rekaman bulan ini
                </span>
                <Badge
                  variant="secondary"
                  className="text-[10px] gap-1 py-0 h-5 font-medium bg-sidebar-accent text-sidebar-accent-foreground border-0"
                >
                  <InfinityIcon className="h-3 w-3" aria-hidden="true" />
                  Aktif
                </Badge>
              </div>
            ) : (
              <Badge variant="outline" className="text-[10px] gap-1 py-0 h-5 font-medium text-muted-foreground">
                <Lock className="h-3 w-3" aria-hidden="true" />
                Terkunci
              </Badge>
            )}
          </div>
          <p className="text-[11px] text-muted-foreground">
            {ai?.enabled
              ? "Tersedia untuk seluruh setoran audio pada paket aktif Anda."
              : "Tersedia pada paket Pesantren Pro dan Enterprise Yayasan."}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
