import { useEffect, useState } from "react";
import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import { ThemeToggle } from "@/components/custom/theme/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Monitor, RefreshCw } from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  formatRelativeSyncTime,
  getInitials,
  type DisplayConnectionState,
} from "../utils/displayRotation";

interface DisplayHeaderProps {
  schoolName?: string;
  mode?: "tv" | "directory";
  onModeChange?: (mode: "tv" | "directory") => void;
  connectionState?: DisplayConnectionState;
  lastUpdatedAt?: number;
  onRefresh?: () => void;
}

function ConnectionBadge({
  state,
  lastUpdatedAt,
  onRefresh,
}: {
  state: DisplayConnectionState;
  lastUpdatedAt?: number;
  onRefresh?: () => void;
}) {
  const timeLabel = formatRelativeSyncTime(lastUpdatedAt || 0);

  if (state === "offline_stale") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="inline-flex items-center gap-1.5 rounded-full border border-[#FECACA] bg-[#FEF2F2] px-3 py-1 text-xs font-medium text-[#991B1B]"
      >
        <span aria-hidden="true">✕</span>
        <span className="hidden md:inline tabular-nums">
          Offline · Data terakhir {timeLabel}
        </span>
        <span className="md:hidden">Offline</span>
      </div>
    );
  }

  if (state === "degraded_stale") {
    return (
      <button
        type="button"
        onClick={onRefresh}
        role="status"
        aria-live="polite"
        className="inline-flex items-center gap-1.5 rounded-full border border-[#D97706] bg-[#FEF3C7] px-3 py-1 text-xs font-medium text-[#92400E] hover:bg-[#FDE68A] transition-colors cursor-pointer"
        title="Gagal menyegarkan data terbaru. Menampilkan data terakhir."
      >
        <span aria-hidden="true">⚠</span>
        <span className="hidden md:inline tabular-nums">
          Koneksi lambat · Menampilkan data terakhir {timeLabel}
        </span>
        <span className="md:hidden">Ulangi</span>
      </button>
    );
  }

  if (state === "syncing") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="inline-flex items-center gap-1.5 rounded-full border border-[#E4E4E7] dark:border-border bg-[#F4F4F5] dark:bg-muted px-3 py-1 text-xs font-medium text-[#52525B] dark:text-muted-foreground"
      >
        <RefreshCw className="h-3 w-3 animate-spin" aria-hidden="true" />
        <span className="hidden sm:inline">Menyegarkan...</span>
      </div>
    );
  }

  if (state === "connected") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="inline-flex items-center gap-1.5 rounded-full bg-[#E2F6D4] px-3 py-1 text-xs font-medium text-[#336400]"
      >
        <span
          className="h-2 w-2 rounded-full bg-[#5EA500] shrink-0"
          aria-hidden="true"
        />
        <span className="hidden md:inline tabular-nums">
          {lastUpdatedAt ? `Terhubung · Diperbarui ${timeLabel}` : "Terhubung"}
        </span>
        <span className="md:hidden">Terhubung</span>
      </div>
    );
  }

  return null;
}

export function DisplayHeader({
  schoolName,
  mode = "directory",
  onModeChange,
  connectionState = "connected",
  lastUpdatedAt,
  onRefresh,
}: DisplayHeaderProps) {
  const navigate = useNavigate();
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    if (mode !== "tv") return;
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 15_000);
    return () => window.clearInterval(id);
  }, [mode]);

  const clock = `${formatRelativeSyncTime(now.getTime())} WIB`;
  const dateLabel = format(now, "EEEE, dd MMMM yyyy", { locale: idLocale });
  const monogram = getInitials(schoolName || "HalaqahId");

  return (
    <header className="sticky top-0 z-50 px-4 md:px-8 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))] bg-white/95 dark:bg-background/95 backdrop-blur border-b border-[#E4E4E7] dark:border-border">
      <div className="mx-auto max-w-7xl flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => navigate("/")}
            aria-label="Kembali ke beranda"
            className="h-10 w-10 rounded-lg bg-[#336400] hover:bg-[#285000] text-white font-bold text-sm flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          >
            {monogram}
          </button>
          <div className="min-w-0">
            <p className="text-base font-bold leading-tight text-[#09090B] dark:text-foreground truncate">
              {schoolName || "HalaqahId"}
            </p>
            <p className="text-xs text-[#52525B] dark:text-muted-foreground leading-tight truncate hidden sm:block">
              {mode === "tv"
                ? "Layar Informasi Tahfidz"
                : "Direktori Santri Publik"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          <ConnectionBadge
            state={connectionState}
            lastUpdatedAt={lastUpdatedAt}
            onRefresh={onRefresh}
          />

          {mode === "tv" && (
            <div className="hidden lg:flex flex-col items-end leading-tight pl-1">
              <span
                className="text-xl font-bold tabular-nums text-[#09090B] dark:text-foreground"
                aria-label={`Pukul ${clock}`}
              >
                {clock}
              </span>
              <span className="text-[11px] text-[#52525B] dark:text-muted-foreground tabular-nums">
                {dateLabel}
              </span>
            </div>
          )}

          {onModeChange && mode === "tv" && (
            <div
              className="inline-flex items-center rounded-lg border border-[#E4E4E7] dark:border-border bg-white dark:bg-card p-1"
              role="group"
              aria-label="Mode tampilan layar"
            >
              <button
                type="button"
                onClick={() => onModeChange("tv")}
                aria-pressed
                className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold bg-[#09090B] text-white dark:bg-foreground dark:text-background cursor-pointer transition-colors"
              >
                <span className="hidden sm:inline">Mode TV</span>
                <span
                  className="h-1.5 w-1.5 rounded-full bg-white dark:bg-background"
                  aria-hidden="true"
                />
              </button>
              <button
                type="button"
                onClick={() => onModeChange("directory")}
                aria-pressed={false}
                className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-[#52525B] dark:text-muted-foreground hover:text-[#09090B] dark:hover:text-foreground cursor-pointer transition-colors"
              >
                <span className="hidden sm:inline">Direktori</span>
                <span className="sm:hidden">Dir</span>
              </button>
            </div>
          )}

          {onModeChange && mode === "directory" && (
            <Button
              type="button"
              size="sm"
              onClick={() => onModeChange("tv")}
              className="h-9 rounded-lg bg-[#336400] hover:bg-[#285000] text-white px-3.5 text-xs font-semibold"
            >
              <Monitor className="h-3.5 w-3.5 sm:mr-1.5" aria-hidden="true" />
              <span className="hidden sm:inline">Buka Mode TV</span>
            </Button>
          )}

          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
