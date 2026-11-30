import { HalaqahForm } from "./HalaqahForm";
import { HalaqahTimMuhafizPanel } from "./HalaqahTimMuhafizPanel";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEdit } from "@fortawesome/free-solid-svg-icons";
import type { EditHalaqahProps } from "@/features/halaqah/types";

export function EditHalaqah({ halaqah, isOpen, onClose, onSuccess }: EditHalaqahProps) {
  // Guard clause: Jangan render apapun jika data halaqah belum ada
  if (!halaqah) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <FontAwesomeIcon icon={faEdit} className="text-primary" />
            Edit Data Halaqah
          </DialogTitle>
          <DialogDescription>
            Perbarui informasi &amp; tim pengampu untuk halaqah:{" "}
            <span className="font-semibold text-foreground">{halaqah.name_halaqah}</span> (ID #{halaqah.id_halaqah})
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="info" className="w-full pt-2">
          <TabsList className="grid w-full grid-cols-2 mb-3">
            <TabsTrigger value="info" className="text-xs">Info Dasar</TabsTrigger>
            <TabsTrigger value="tim" className="text-xs">
              Tim Muhafiz ({halaqah.muhafiz_list?.length || 1})
            </TabsTrigger>
          </TabsList>
          <TabsContent value="info">
            <HalaqahForm
              initialData={{
                id_halaqah: halaqah.id_halaqah,
                name_halaqah: halaqah.name_halaqah,
                id_muhafiz: halaqah.id_muhafiz,
                sesi_halaqahs: halaqah.sesi_halaqahs,
              }}
              onSuccess={() => {
                onSuccess();
                onClose();
              }}
            />
          </TabsContent>
          <TabsContent value="tim">
            <HalaqahTimMuhafizPanel halaqahId={halaqah.id_halaqah} onUpdated={onSuccess} />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
