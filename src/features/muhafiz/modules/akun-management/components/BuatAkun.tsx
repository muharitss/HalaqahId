import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AkunForm } from "./AkunForm";
import { Plus, UserCheck } from "lucide-react";
import type { BuatAkunProps } from "@/features/muhafiz/types";
import { Term } from "@/components/ui/Term";

export function BuatAkun({ onSuccess, open: controlledOpen, onOpenChange }: BuatAkunProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;
  const setOpen = (next: boolean) => {
    if (!isControlled) setInternalOpen(next);
    onOpenChange?.(next);
  };

  const handleSuccess = () => {
    setOpen(false);
    onSuccess();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          Tambah <Term code="MUHAFIZ" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserCheck className="h-5 w-5 text-primary" />
            Buat Akun <Term code="MUHAFIZ" /> Baru
          </DialogTitle>
          <DialogDescription>
            Isi formulir di bawah ini untuk mendaftarkan akun <Term code="MUHAFIZ" /> baru ke dalam sistem.
          </DialogDescription>
        </DialogHeader>
        <AkunForm onSuccess={handleSuccess} />
      </DialogContent>
    </Dialog>
  );
}
