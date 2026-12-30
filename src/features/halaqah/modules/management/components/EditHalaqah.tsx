import { useQueryClient } from "@tanstack/react-query";
import { HalaqahForm } from "./HalaqahForm";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Pencil } from "lucide-react";
import { Term } from "@/components/ui/Term";
import type { EditHalaqahProps } from "@/features/halaqah/types";

export function EditHalaqah({ halaqah, isOpen, onClose, onSuccess }: EditHalaqahProps) {
  const queryClient = useQueryClient();
  if (!halaqah) return null;

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          queryClient.invalidateQueries({ queryKey: ["halaqah-management"] });
          onClose();
        }
      }}
    >
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Pencil className="h-5 w-5 text-primary" />
            Edit <Term code="HALAQAH" />
          </DialogTitle>
          <DialogDescription>
            Perbarui informasi dasar dan sesi untuk{" "}
            <span className="font-semibold text-foreground">{halaqah.name_halaqah}</span>. Tim pengampu dapat dikelola langsung dari tab <strong>Tim Muhafidz</strong>.
          </DialogDescription>
        </DialogHeader>

        <div className="pt-2">
          <HalaqahForm
            initialData={{
              id_halaqah: halaqah.id_halaqah,
              name_halaqah: halaqah.name_halaqah,
              jenis: halaqah.jenis,
              id_muhafiz: halaqah.id_muhafiz,
              sesi_halaqahs: halaqah.sesi_halaqahs,
              muhafiz: halaqah.muhafiz,
              muhafiz_list: halaqah.muhafiz_list,
            }}
            onSuccess={() => {
              onSuccess();
              onClose();
            }}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
