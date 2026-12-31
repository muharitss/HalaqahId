import { useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useVoidPembayaran } from "../api/mutations/useKeuanganMutations";
import { formatRupiah } from "../utils/format";

interface VoidPembayaranDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  idPembayaran: number | null;
  nomorKuitansi?: string | null;
  nominal?: number;
}

export function VoidPembayaranDialog({
  open,
  onOpenChange,
  idPembayaran,
  nomorKuitansi,
  nominal = 0,
}: VoidPembayaranDialogProps) {
  const [alasan, setAlasan] = useState("");
  const voidMutation = useVoidPembayaran();

  const handleConfirm = async () => {
    if (!idPembayaran || alasan.trim().length < 5) return;
    await voidMutation.mutateAsync({ idPembayaran, alasan: alasan.trim() });
    setAlasan("");
    onOpenChange(false);
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Batalkan (Void) Pembayaran?</AlertDialogTitle>
          <AlertDialogDescription>
            Kuitansi <strong>{nomorKuitansi || `#${idPembayaran}`}</strong> sebesar{" "}
            <strong className="tabular-nums">{formatRupiah(nominal)}</strong> tidak dihapus permanen,
            melainkan ditandai <strong>DIBATALKAN</strong> dan tercatat di log audit. Saldo tagihan
            akan dihitung ulang otomatis.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="space-y-2 py-2">
          <Label htmlFor="void-reason">Alasan pembatalan (wajib, min. 5 karakter)</Label>
          <Textarea
            id="void-reason"
            value={alasan}
            onChange={(e) => setAlasan(e.target.value)}
            placeholder="Contoh: Salah pilih santri saat pencatatan kas tunai..."
            rows={3}
          />
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={voidMutation.isPending}>Batal</AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => {
              e.preventDefault();
              handleConfirm();
            }}
            disabled={voidMutation.isPending || alasan.trim().length < 5}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {voidMutation.isPending ? "Memproses..." : "Ya, Batalkan Pembayaran"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
