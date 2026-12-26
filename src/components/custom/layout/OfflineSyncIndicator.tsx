import React, { useState } from "react";
import { WifiOff, RefreshCw, AlertTriangle, CheckCircle2, XCircle, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useOfflineSync } from "@/hooks/useOfflineSync";
import { ConflictReviewDialog } from "@/lib/offline/ConflictReviewDialog";

export const OfflineSyncIndicator: React.FC<{ enabled: boolean }> = ({ enabled }) => {
  const {
    isOnline,
    isSyncing,
    pendingCount,
    conflictItems,
    rejectedItems,
    activeConflict,
    syncNow,
    refreshStats,
    dismissRejected,
  } = useOfflineSync(enabled);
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
      ) : rejectedItems.length > 0 ? (
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" className="h-8 gap-1.5 text-xs border-destructive/40 text-destructive">
              <XCircle className="h-3.5 w-3.5" />
              <span>{rejectedItems.length} Ditolak</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-80 space-y-2">
            <div className="text-xs font-semibold">Mutasi Offline Ditolak Server</div>
            <div className="max-h-60 overflow-y-auto space-y-2">
              {rejectedItems.map((item) => (
                <div key={item.client_mutation_id} className="rounded-md border p-2 text-xs space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono font-semibold">{item.type}</span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 text-muted-foreground hover:text-destructive"
                      aria-label="Hapus mutasi ditolak"
                      onClick={() => void dismissRejected(item.client_mutation_id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                  <p className="text-[11px] text-destructive">
                    {item.error_reason || "Mutasi ditolak oleh server"}
                  </p>
                </div>
              ))}
            </div>
          </PopoverContent>
        </Popover>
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
          onClick={() => void syncNow()}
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
          open={showConflictDialog}
          onOpenChange={setShowConflictDialog}
          conflictItem={activeConflict}
          onResolved={() => {
            setShowConflictDialog(false);
            void refreshStats();
          }}
        />
      )}
    </>
  );
};
