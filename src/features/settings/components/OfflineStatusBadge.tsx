import { useEffect, useState } from "react";
import { AlertTriangle, RefreshCw, WifiOff } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useOnlineStatus } from "../hooks/useOnlineStatus";
import { OFFLINE_QUEUE_EVENT, getOfflineStats } from "@/lib/offline/syncEngine";

export function OfflineStatusBadge() {
  const isOnline = useOnlineStatus();
  const [pendingCount, setPendingCount] = useState(0);
  const [conflictCount, setConflictCount] = useState(0);

  useEffect(() => {
    let active = true;

    const loadStats = async () => {
      try {
        const stats = await getOfflineStats();
        if (!active) return;
        setPendingCount(stats.pendingCount);
        setConflictCount(stats.conflictItems.length);
      } catch {
        // Ignore IndexedDB unavailability in restricted environments
      }
    };

    void loadStats();
    window.addEventListener(OFFLINE_QUEUE_EVENT, loadStats);
    return () => {
      active = false;
      window.removeEventListener(OFFLINE_QUEUE_EVENT, loadStats);
    };
  }, []);

  if (conflictCount > 0) {
    return (
      <Badge
        variant="outline"
        className="gap-1.5 border-destructive/30 bg-destructive/10 text-destructive text-[11px] font-medium whitespace-nowrap"
      >
        <AlertTriangle className="h-3 w-3 shrink-0" />
        <span>{conflictCount} Konflik</span>
      </Badge>
    );
  }

  if (!isOnline) {
    return (
      <Badge
        variant="outline"
        className="gap-1.5 border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-300 text-[11px] font-medium whitespace-nowrap"
      >
        <WifiOff className="h-3 w-3 shrink-0" />
        <span>{pendingCount > 0 ? `Offline (${pendingCount})` : "Offline"}</span>
      </Badge>
    );
  }

  if (pendingCount > 0) {
    return (
      <Badge
        variant="outline"
        className="gap-1.5 border-border bg-muted text-foreground/80 text-[11px] font-medium whitespace-nowrap"
      >
        <RefreshCw className="h-3 w-3 shrink-0" />
        <span>Menunggu ({pendingCount})</span>
      </Badge>
    );
  }

  return (
    <Badge
      variant="outline"
      className="gap-1.5 border-transparent bg-sidebar-accent text-sidebar-accent-foreground text-[11px] font-medium whitespace-nowrap"
    >
      <span className="h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
      <span>Online · Tersinkron</span>
    </Badge>
  );
}
