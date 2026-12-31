import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/custom/theme/ThemeToggle";
import { ArrowLeft, Monitor, RefreshCw } from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  formatRelativeSyncTime,
  type DisplayConnectionState,
} from "../../utils/displayRotation";

interface SantriDetailHeaderProps {
  santriName?: string;
  tvMode?: boolean;
  onToggleTvMode?: () => void;
  connectionState?: DisplayConnectionState;
  lastUpdatedAt?: number;
  onRefresh?: () => void;
}

export function SantriDetailHeader({
  tvMode = false,
  onToggleTvMode,
  connectionState = "connected",
  lastUpdatedAt,
  onRefresh,
}: SantriDetailHeaderProps) {
  const navigate = useNavigate();
  const timeLabel = formatRelativeSyncTime(lastUpdatedAt || 0);

  return (
    <header className="sticky top-0 z-50 px-4 md:px-8 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))] bg-white/95 dark:bg-background/95 backdrop-blur border-b border-[#E4E4E7] dark:border-border">
      <div className="mx-auto max-w-6xl flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#09090B] dark:text-foreground hover:text-[#336400] transition-colors cursor-pointer shrink-0"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Kembali ke Direktori Santri</span>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          {connectionState === "offline_stale" && (
            <span
              role="status"
              aria-live="polite"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#FECACA] bg-[#FEF2F2] px-3 py-1 text-xs font-medium text-[#991B1B]"
            >
              <span aria-hidden="true">✕</span>
              <span className="hidden sm:inline tabular-nums">
                Offline · {timeLabel}
              </span>
            </span>
          )}
          {connectionState === "degraded_stale" && (
            <button
              type="button"
              onClick={onRefresh}
              role="status"
              aria-live="polite"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#D97706] bg-[#FEF3C7] px-3 py-1 text-xs font-medium text-[#92400E] cursor-pointer"
            >
              <span aria-hidden="true">⚠</span>
              <span className="hidden sm:inline tabular-nums">
                Koneksi lambat · {timeLabel}
              </span>
            </button>
          )}
          {connectionState === "syncing" && (
            <span
              role="status"
              aria-live="polite"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E4E4E7] bg-[#F4F4F5] px-3 py-1 text-xs font-medium text-[#52525B]"
            >
              <RefreshCw className="h-3 w-3 animate-spin" aria-hidden="true" />
              <span className="hidden sm:inline">Menyegarkan...</span>
            </span>
          )}
          {connectionState === "connected" && (
            <span
              role="status"
              aria-live="polite"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#E2F6D4] px-3 py-1 text-xs font-medium text-[#336400]"
            >
              <span
                className="h-2 w-2 rounded-full bg-[#5EA500] shrink-0"
                aria-hidden="true"
              />
              <span className="hidden sm:inline tabular-nums">
                {lastUpdatedAt
                  ? `Terhubung · Diperbarui ${timeLabel}`
                  : "Terhubung"}
              </span>
              <span className="sm:hidden">Terhubung</span>
            </span>
          )}

          {onToggleTvMode && (
            <Button
              variant={tvMode ? "default" : "outline"}
              size="sm"
              onClick={onToggleTvMode}
              className={
                tvMode
                  ? "h-8 text-xs bg-[#336400] hover:bg-[#285000] text-white"
                  : "h-8 text-xs bg-white dark:bg-card border-[#E4E4E7] dark:border-border"
              }
            >
              <Monitor className="h-3.5 w-3.5 sm:mr-1.5" aria-hidden="true" />
              <span className="hidden sm:inline">
                {tvMode ? "TV Aktif" : "Mode TV"}
              </span>
            </Button>
          )}
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
