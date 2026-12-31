import { useState } from "react";
import { MessageSquareHeart } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useKonfigurasiKeuangan } from "../api/queries/useKeuanganQueries";
import { useKirimPengingatWa } from "../api/mutations/useKeuanganMutations";
import { formatPeriodeBulan } from "../utils/format";

interface KirimPengingatWaDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  periodeBulan: string;
  idTagihanList?: number[];
  targetLabel?: string;
}

export function KirimPengingatWaDialog({
  open,
  onOpenChange,
  periodeBulan,
  idTagihanList,
  targetLabel,
}: KirimPengingatWaDialogProps) {
  const [templateType, setTemplateType] = useState<"h3" | "due">("h3");
  const { data: config } = useKonfigurasiKeuangan();
  const kirimWa = useKirimPengingatWa();

  const previewText =
    templateType === "due" ? config?.template_wa_due : config?.template_wa_h3;

  const handleSend = async () => {
    await kirimWa.mutateAsync({
      periode_bulan: periodeBulan,
      id_tagihan_list: idTagihanList,
      template_type: templateType,
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageSquareHeart className="h-5 w-5 text-primary" />
            Kirim Pengingat WhatsApp Santun
          </DialogTitle>
          <DialogDescription>
            {targetLabel
              ? `Pesan akan dikirim ke wali: ${targetLabel}.`
              : `Pengingat massal untuk periode ${formatPeriodeBulan(periodeBulan)}.`}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Pilih Template Pesan</Label>
            <Select
              value={templateType}
              onValueChange={(v) => setTemplateType(v as "h3" | "due")}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="h3">Pengingat Halus (H-3 Jatuh Tempo)</SelectItem>
                <SelectItem value="due">Pengingat Hari Jatuh Tempo</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="rounded-lg border border-[#cdeab9] bg-[#e2f6d4]/60 dark:bg-emerald-950/30 p-3.5 text-xs whitespace-pre-line leading-relaxed text-foreground">
            {previewText ||
              "Assalamu'alaikum warahmatullahi wabarakatuh. Memuat pratinjau template..."}
          </div>

          <Alert>
            <AlertDescription className="text-xs">
              Sistem otomatis melewati santri berstatus <strong>Lunas</strong>,{" "}
              <strong>Beasiswa (Rp 0)</strong>, <strong>Batal</strong>, dan{" "}
              <strong>Menunggu Verifikasi</strong>.
            </AlertDescription>
          </Alert>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
          <Button onClick={handleSend} disabled={kirimWa.isPending}>
            {kirimWa.isPending ? "Mengirim..." : "Kirim Pengingat WA"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
