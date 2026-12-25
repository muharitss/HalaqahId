import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Activity,
  LogIn,
  LogOut,
  Building2,
  UserPlus,
  School,
  ShieldAlert,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import type { AuditLog } from "@/features/auth/types";
import { formatDistanceToNow } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import { getAuditActionMeta, type AuditActionIconKey } from "../utils/superadmin.utils";

interface RecentActivityCardProps {
  logs?: AuditLog[];
  isLoading: boolean;
  isError?: boolean;
  onRetry?: () => void;
}

const renderActionIcon = (iconKey: AuditActionIconKey) => {
  switch (iconKey) {
    case "login":
      return <LogIn className="h-3.5 w-3.5 text-blue-500" />;
    case "logout":
      return <LogOut className="h-3.5 w-3.5 text-muted-foreground" />;
    case "tenant":
      return <Building2 className="h-3.5 w-3.5 text-emerald-500" />;
    case "tenant_danger":
      return <AlertTriangle className="h-3.5 w-3.5 text-destructive" />;
    case "school":
      return <School className="h-3.5 w-3.5 text-indigo-500" />;
    case "user":
      return <UserPlus className="h-3.5 w-3.5 text-amber-500" />;
    case "impersonate":
      return <ShieldAlert className="h-3.5 w-3.5 text-amber-500" />;
    default:
      return <Activity className="h-3.5 w-3.5 text-primary" />;
  }
};

export function RecentActivityCard({
  logs = [],
  isLoading,
  isError = false,
  onRetry,
}: RecentActivityCardProps) {
  return (
    <Card className="shadow-sm">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1">
            <CardTitle className="text-sm font-semibold tracking-tight flex items-center gap-2">
              <Activity className="h-4 w-4 text-primary" />
              Aktivitas Platform Terbaru
            </CardTitle>
            <CardDescription className="text-xs">
              Aktivitas terbaru pada sistem dan manajemen lembaga
            </CardDescription>
          </div>
          <Link
            to="/superadmin/audit-logs"
            className="text-xs font-medium text-primary hover:underline shrink-0"
          >
            Lihat semua
          </Link>
        </div>
      </CardHeader>
      <CardContent className="px-4 pb-4">
        {isLoading ? (
          <div className="space-y-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="h-8 w-8 rounded-full" />
                <div className="space-y-1 flex-1">
                  <Skeleton className="h-3 w-3/4" />
                  <Skeleton className="h-2.5 w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : isError ? (
          <div className="py-6 flex flex-col items-center justify-center gap-3 text-center">
            <p className="text-xs text-destructive">Gagal memuat log aktivitas terbaru.</p>
            {onRetry && (
              <Button variant="outline" size="sm" onClick={onRetry} className="h-7 text-xs">
                <RefreshCw className="h-3 w-3 mr-1.5" />
                Coba Lagi
              </Button>
            )}
          </div>
        ) : logs.length === 0 ? (
          <div className="py-6 text-center text-xs text-muted-foreground">
            Belum ada log aktivitas tercatat.
          </div>
        ) : (
          <div className="divide-y divide-border/60">
            {logs.slice(0, 6).map((log) => {
              const meta = getAuditActionMeta(log.action);
              const parsedDate = new Date(log.created_at);
              const timeLabel = Number.isNaN(parsedDate.getTime())
                ? "-"
                : formatDistanceToNow(parsedDate, { addSuffix: true, locale: idLocale });

              return (
                <div key={log.id_log} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="p-1.5 rounded-full bg-muted shrink-0">
                      {renderActionIcon(meta.iconKey)}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-foreground truncate">
                        {log.actor_name || "Pengguna"}
                      </p>
                      <p className="text-[10px] text-muted-foreground truncate">
                        {log.details || log.action || "-"}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end shrink-0 gap-1">
                    <Badge variant={meta.badgeVariant} className={meta.badgeClass}>
                      {meta.label}
                    </Badge>
                    <span className="text-[10px] text-muted-foreground">{timeLabel}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
