import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/custom/theme/ThemeToggle";
import {
  ArrowLeft,
  BookOpen,
  Monitor,
  LayoutGrid,
  Wifi,
  WifiOff,
  RefreshCw,
  AlertCircle,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  formatRelativeSyncTime,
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
        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-2.5 py-1 text-xs font-medium text-foreground"
      >
        <WifiOff className="h-3.5 w-3.5 text-destructive" aria-hidden="true" />
        <span className="hidden md:inline">Offline · Data {timeLabel}</span>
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
        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-2.5 py-1 text-xs font-medium text-foreground hover:bg-muted/80 transition-colors cursor-pointer"
        title="Gagal menyegarkan data terbaru. Menampilkan data terakhir."
      >
        <AlertCircle className="h-3.5 w-3.5 text-destructive" aria-hidden="true" />
        <span className="hidden md:inline">Koneksi lambat · {timeLabel}</span>
        <span className="md:hidden">Ulangi</span>
      </button>
    );
  }

  if (state === "syncing") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-1 text-xs font-medium text-muted-foreground"
      >
        <RefreshCw className="h-3 w-3 animate-spin" aria-hidden="true" />
        <span className="hidden sm:inline">Menyegarkan...</span>
      </div>
    );
  }

  if (state === "connected" && lastUpdatedAt) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-1 text-xs font-medium text-muted-foreground"
      >
        <Wifi className="h-3 w-3 text-primary" aria-hidden="true" />
        <span className="hidden md:inline tabular-nums">Terbarui {timeLabel}</span>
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
  const [clock, setClock] = useState<string>(() =>
    formatRelativeSyncTime(Date.now())
  );

  useEffect(() => {
    if (mode !== "tv") return;
    const tick = () => setClock(formatRelativeSyncTime(Date.now()));
    tick();
    const id = window.setInterval(tick, 15_000);
    return () => window.clearInterval(id);
  }, [mode]);

  return (
    <header className="sticky top-0 z-50 px-4 md:px-8 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))] bg-background/95 backdrop-blur border-b border-border">
      <div className="mx-auto max-w-7xl flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/")}
            aria-label="Kembali ke beranda"
            className="h-9 w-9 rounded-md shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-8 w-8 rounded-md bg-primary text-primary-foreground flex items-center justify-center shrink-0">
              <BookOpen className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold leading-tight text-foreground truncate">
                {schoolName || "HalaqahId"}
              </p>
              <p className="text-xs text-muted-foreground leading-tight hidden sm:block">
                Layar Informasi Tahfidz
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {mode === "tv" && (
            <span
              className="hidden lg:inline-block text-lg font-semibold tabular-nums text-foreground px-2"
              aria-label={`Pukul ${clock}`}
            >
              {clock}
            </span>
          )}

          <ConnectionBadge
            state={connectionState}
            lastUpdatedAt={lastUpdatedAt}
            onRefresh={onRefresh}
          />

          {onModeChange && (
            <div
              className="inline-flex items-center rounded-md border border-border bg-muted p-0.5"
              role="group"
              aria-label="Mode tampilan layar"
            >
              <button
                type="button"
                onClick={() => onModeChange("tv")}
                aria-pressed={mode === "tv"}
                className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  mode === "tv"
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Mode TV</span>
              </button>
              <button
                type="button"
                onClick={() => onModeChange("directory")}
                aria-pressed={mode === "directory"}
                className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  mode === "directory"
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Direktori</span>
              </button>
            </div>
          )}

          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
