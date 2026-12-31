import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/custom/theme/ThemeToggle";
import { ArrowLeft, BookOpen, ChevronRight, Monitor, WifiOff, AlertCircle, RefreshCw } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { formatRelativeSyncTime, type DisplayConnectionState } from "../../utils/displayRotation";

interface SantriDetailHeaderProps {
  santriName?: string;
  tvMode?: boolean;
  onToggleTvMode?: () => void;
  connectionState?: DisplayConnectionState;
  lastUpdatedAt?: number;
  onRefresh?: () => void;
}

export function SantriDetailHeader({
  santriName,
  tvMode = false,
  onToggleTvMode,
  connectionState = "connected",
  lastUpdatedAt,
  onRefresh,
}: SantriDetailHeaderProps) {
  const navigate = useNavigate();
  const timeLabel = formatRelativeSyncTime(lastUpdatedAt || 0);

  return (
    <header className="sticky top-0 z-50 px-4 md:px-8 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))] bg-background/95 backdrop-blur border-b border-border">
      <div className="mx-auto max-w-6xl flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(-1)}
            aria-label="Kembali"
            className="h-9 w-9 rounded-md shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>

          <nav className="flex items-center gap-1.5 text-sm min-w-0" aria-label="Breadcrumb">
            <BookOpen className="h-3.5 w-3.5 text-primary shrink-0" aria-hidden="true" />
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="text-muted-foreground hover:text-foreground transition-colors font-medium cursor-pointer shrink-0"
            >
              Layar
            </button>
            {santriName && (
              <>
                <ChevronRight className="h-3 w-3 text-muted-foreground shrink-0" aria-hidden="true" />
                <span className="text-foreground font-semibold truncate max-w-[180px] sm:max-w-xs">
                  {santriName}
                </span>
              </>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {connectionState === "offline_stale" && (
            <span
              role="status"
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-2.5 py-1 text-xs font-medium text-foreground"
            >
              <WifiOff className="h-3.5 w-3.5 text-destructive" aria-hidden="true" />
              <span className="hidden sm:inline">Offline · {timeLabel}</span>
            </span>
          )}
          {connectionState === "degraded_stale" && (
            <button
              type="button"
              onClick={onRefresh}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-2.5 py-1 text-xs font-medium text-foreground cursor-pointer"
            >
              <AlertCircle className="h-3.5 w-3.5 text-destructive" aria-hidden="true" />
              <span className="hidden sm:inline">Ulangi · {timeLabel}</span>
            </button>
          )}
          {connectionState === "syncing" && (
            <RefreshCw className="h-3.5 w-3.5 animate-spin text-muted-foreground" aria-label="Menyegarkan data" />
          )}

          {onToggleTvMode && (
            <Button
              variant={tvMode ? "default" : "outline"}
              size="sm"
              onClick={onToggleTvMode}
              className="h-8 text-xs"
            >
              <Monitor className="h-3.5 w-3.5 sm:mr-1.5" aria-hidden="true" />
              <span className="hidden sm:inline">{tvMode ? "TV Aktif" : "Mode TV"}</span>
            </Button>
          )}
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
