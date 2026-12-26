import React, { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getErrorMessage } from "@/utils/error";
import { flushOfflineMutations } from "./syncEngine";
import type { OfflineQueuedMutation } from "./mutationQueue";

interface ConflictReviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  conflictItem: OfflineQueuedMutation;
  onResolved: () => void;
}

export const ConflictReviewDialog: React.FC<ConflictReviewDialogProps> = ({
  open,
  onOpenChange,
  conflictItem,
  onResolved,
}) => {
  const [isResolving, setIsResolving] = useState(false);

  const handleResolve = async (resolution: "MERGE" | "OVERWRITE" | "DISCARD") => {
    setIsResolving(true);
    try {
      await flushOfflineMutations({
        clientMutationId: conflictItem.client_mutation_id,
        resolution,
      });
      toast.success("Konflik sinkronisasi berhasil diselesaikan.");
      onResolved();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Gagal menyelesaikan konflik sinkronisasi"));
    } finally {
      setIsResolving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !isResolving && onOpenChange(next)}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Konflik Sinkronisasi Offline (Perlu Tinjauan Muhafiz)</DialogTitle>
          <DialogDescription>
            Data setoran/absensi lokal berbenturan dengan data terbaru di server. Bandingkan kedua versi lalu pilih tindakan:
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="rounded-lg bg-muted p-3 text-xs font-mono space-y-1">
            <div>ID Mutasi: {conflictItem.client_mutation_id}</div>
            <div>Tipe: {conflictItem.type}</div>
            {conflictItem.error_reason && (
              <div className="text-destructive">Alasan: {conflictItem.error_reason}</div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="rounded-lg border border-border p-3 space-y-1.5">
              <p className="font-semibold text-foreground">Data Lokal (Offline)</p>
              <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-all font-mono text-[11px] text-muted-foreground">
                {JSON.stringify(conflictItem.payload, null, 2)}
              </pre>
            </div>
            <div className="rounded-lg border border-border p-3 space-y-1.5">
              <p className="font-semibold text-foreground">Data Server Saat Ini</p>
              <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-all font-mono text-[11px] text-muted-foreground">
                {conflictItem.server_conflict
                  ? JSON.stringify(conflictItem.server_conflict, null, 2)
                  : "Tidak ada snapshot data server"}
              </pre>
            </div>
          </div>
        </div>

        <DialogFooter className="flex flex-wrap justify-end gap-2 pt-2">
          <Button
            variant="outline"
            disabled={isResolving}
            onClick={() => handleResolve("DISCARD")}
          >
            {isResolving && <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />}
            Batalkan Lokal (Discard)
          </Button>
          <Button
            variant="secondary"
            disabled={isResolving}
            onClick={() => handleResolve("MERGE")}
          >
            Gabungkan (Merge)
          </Button>
          <Button
            variant="default"
            disabled={isResolving}
            onClick={() => handleResolve("OVERWRITE")}
          >
            Timpa dengan Audit Log (Overwrite)
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

