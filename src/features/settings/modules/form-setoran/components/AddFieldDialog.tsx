import { useState, useEffect } from "react";
import { HelpCircle, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { CustomField } from "../types/form-setoran.types";
import {
  normalizeFieldId,
  type CustomFieldValidationErrors,
} from "../utils/formSetoranUtils";

interface AddFieldDialogProps {
  isAddOpen: boolean;
  setIsAddOpen: (open: boolean) => void;
  newFieldLabel: string;
  setNewFieldLabel: (val: string) => void;
  newFieldId: string;
  setNewFieldId: (val: string) => void;
  newFieldType: CustomField["type"];
  setNewFieldType: (val: CustomField["type"]) => void;
  newFieldOptionsString: string;
  setNewFieldOptionsString: (val: string) => void;
  newFieldRequired: boolean;
  setNewFieldRequired: (val: boolean) => void;
  fieldErrors: CustomFieldValidationErrors;
  clearFieldError: (key: keyof CustomFieldValidationErrors) => void;
  handleAddField: () => boolean;
}

export function AddFieldDialog({
  isAddOpen,
  setIsAddOpen,
  newFieldLabel,
  setNewFieldLabel,
  newFieldId,
  setNewFieldId,
  newFieldType,
  setNewFieldType,
  newFieldOptionsString,
  setNewFieldOptionsString,
  newFieldRequired,
  setNewFieldRequired,
  fieldErrors,
  clearFieldError,
  handleAddField,
}: AddFieldDialogProps) {
  const [isIdManuallyEdited, setIsIdManuallyEdited] = useState(false);

  useEffect(() => {
    if (!isAddOpen) {
      setIsIdManuallyEdited(false);
    }
  }, [isAddOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleAddField();
  };

  return (
    <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
      <DialogTrigger asChild>
        <Button type="button" size="sm" className="h-9 gap-1.5 shrink-0">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Tambah Field
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[460px]">
        <form onSubmit={handleSubmit} noValidate>
          <DialogHeader>
            <DialogTitle className="text-base font-bold">
              Tambah Field Kustom Baru
            </DialogTitle>
            <DialogDescription className="text-xs">
              Tambahkan kolom input kustom baru ke dalam formulir setoran muhafiz.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-1.5">
              <Label htmlFor="field-label" className="text-xs font-semibold">
                Label Field <span className="text-destructive">*</span>
              </Label>
              <Input
                id="field-label"
                placeholder="Contoh: Kualitas Tajwid, Buku Mutaba'ah"
                value={newFieldLabel}
                maxLength={80}
                aria-invalid={Boolean(fieldErrors.label)}
                aria-describedby={fieldErrors.label ? "field-label-error" : undefined}
                onChange={(e) => {
                  const value = e.target.value;
                  setNewFieldLabel(value);
                  if (fieldErrors.label) clearFieldError("label");
                  if (!isIdManuallyEdited) {
                    setNewFieldId(normalizeFieldId(value));
                    if (fieldErrors.id) clearFieldError("id");
                  }
                }}
                className="h-9 text-sm"
              />
              {fieldErrors.label && (
                <p id="field-label-error" role="alert" className="text-xs text-destructive">
                  {fieldErrors.label}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="field-id" className="text-xs font-semibold">
                ID / Key Field <span className="text-destructive">*</span>
              </Label>
              <Input
                id="field-id"
                placeholder="Contoh: kualitas_tajwid"
                value={newFieldId}
                maxLength={64}
                aria-invalid={Boolean(fieldErrors.id)}
                aria-describedby={fieldErrors.id ? "field-id-error" : "field-id-hint"}
                onChange={(e) => {
                  setIsIdManuallyEdited(true);
                  setNewFieldId(e.target.value);
                  if (fieldErrors.id) clearFieldError("id");
                }}
                className="h-9 text-sm font-mono"
              />
              {fieldErrors.id ? (
                <p id="field-id-error" role="alert" className="text-xs text-destructive">
                  {fieldErrors.id}
                </p>
              ) : (
                <p
                  id="field-id-hint"
                  className="text-[11px] text-muted-foreground flex items-center gap-1"
                >
                  <HelpCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
                  Kunci penyimpanan di database (huruf kecil, angka, underscore).
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="field-type" className="text-xs font-semibold">
                Tipe Input
              </Label>
              <Select
                value={newFieldType}
                onValueChange={(val) => {
                  setNewFieldType(val as CustomField["type"]);
                  if (fieldErrors.options) clearFieldError("options");
                }}
              >
                <SelectTrigger id="field-type" className="h-9 text-xs">
                  <SelectValue placeholder="Pilih tipe..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="text" className="text-xs">
                    Teks Bebas (Satu Baris)
                  </SelectItem>
                  <SelectItem value="number" className="text-xs">
                    Angka / Numerik
                  </SelectItem>
                  <SelectItem value="select" className="text-xs">
                    Pilihan (Dropdown Select)
                  </SelectItem>
                  <SelectItem value="boolean" className="text-xs">
                    Checkbox (Ya / Tidak)
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {newFieldType === "select" && (
              <div className="space-y-1.5">
                <Label htmlFor="field-options" className="text-xs font-semibold">
                  Pilihan Opsi <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="field-options"
                  placeholder="Contoh: Mumtaz, Jayyid Jiddan, Jayyid, Maqbul"
                  value={newFieldOptionsString}
                  aria-invalid={Boolean(fieldErrors.options)}
                  aria-describedby={
                    fieldErrors.options ? "field-options-error" : "field-options-hint"
                  }
                  onChange={(e) => {
                    setNewFieldOptionsString(e.target.value);
                    if (fieldErrors.options) clearFieldError("options");
                  }}
                  className="h-9 text-sm"
                />
                {fieldErrors.options ? (
                  <p id="field-options-error" role="alert" className="text-xs text-destructive">
                    {fieldErrors.options}
                  </p>
                ) : (
                  <p id="field-options-hint" className="text-[11px] text-muted-foreground">
                    Pisahkan setiap pilihan dropdown dengan tanda koma.
                  </p>
                )}
              </div>
            )}

            <div className="flex items-center space-x-2 pt-1">
              <Checkbox
                id="field-required"
                checked={newFieldRequired}
                onCheckedChange={(checked) => setNewFieldRequired(checked === true)}
              />
              <Label
                htmlFor="field-required"
                className="text-xs font-normal cursor-pointer select-none"
              >
                Wajib diisi oleh Muhafiz
              </Label>
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsAddOpen(false)}
              className="h-9"
            >
              Batal
            </Button>
            <Button type="submit" size="sm" className="h-9">
              Tambahkan Field
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
