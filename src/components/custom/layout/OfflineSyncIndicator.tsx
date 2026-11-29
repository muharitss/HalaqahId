import React, { useState } from "react";
import { WifiOff, RefreshCw, AlertTriangle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useOfflineSync } from "@/hooks/useOfflineSync";
import { ConflictReviewDialog } from "@/lib/offline/ConflictReviewDialog";

export const OfflineSyncIndicator: React.FC<{ enabled: boolean }> = ({ enabled }) => {
  const { isOnline, isSyncing, pendingCount, conflictItems, activeConflict, syncNow, refreshStats } =
    useOfflineSync(enabled);
  const [showConflictDialog, setShowConflictDialog] = useState(false);

  if (!enabled) return null;

  return (
    <>
      {conflictItems.length > 0 ? (
        <Button
          variant="destructive"
          size="sm"
          className="h-8 gap-1.5 text-xs"
          onClick={() => setShowConflictDialog(true)}
        >
          <AlertTriangle className="h-3.5 w-3.5" />
          <span>{conflictItems.length} Konflik</span>
        </Button>
      ) : !isOnline ? (
        <Badge variant="outline" className="gap-1.5 bg-amber-500/10 text-amber-600 border-amber-500/30">
          <WifiOff className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Offline</span>
          {pendingCount > 0 && <span>({pendingCount})</span>}
        </Badge>
      ) : pendingCount > 0 || isSyncing ? (
        <Button
          variant="outline"
          size="sm"
          className="h-8 gap-1.5 text-xs"
          onClick={syncNow}
          disabled={isSyncing}
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? "animate-spin" : ""}`} />
          <span>{isSyncing ? "Menyinkronkan..." : `Sync (${pendingCount})`}</span>
        </Button>
      ) : (
        <span className="hidden lg:inline-flex items-center gap-1 text-[11px] text-muted-foreground" title="Offline sync siap & terhubung">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
        </span>
      )}

      {showConflictDialog && activeConflict && (
        <ConflictReviewDialog
          conflictItem={activeConflict}
          onResolved={() => {
            setShowConflictDialog(false);
            refreshStats();
          }}
        />
      )}
    </>
  );
};
