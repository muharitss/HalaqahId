import { useQueryClient } from "@tanstack/react-query";
import { HalaqahForm } from "./HalaqahForm";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEdit } from "@fortawesome/free-solid-svg-icons";
import type { EditHalaqahProps } from "@/features/halaqah/types";

export function EditHalaqah({ halaqah, isOpen, onClose, onSuccess }: EditHalaqahProps) {
  const queryClient = useQueryClient();
  // Guard clause: Jangan render apapun jika data halaqah belum ada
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
          <DialogTitle className="flex items-center gap-2 text-xl">
            <FontAwesomeIcon icon={faEdit} className="text-primary" />
            Edit Data Halaqah
          </DialogTitle>
          <DialogDescription>
            Perbarui informasi untuk halaqah: <span className="font-semibold text-foreground">{halaqah.name_halaqah}</span> (ID #{halaqah.id_halaqah})
          </DialogDescription>
        </DialogHeader>
        
        <div className="pt-4">
          <HalaqahForm 
            initialData={{
              id_halaqah: halaqah.id_halaqah,
              name_halaqah: halaqah.name_halaqah,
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
