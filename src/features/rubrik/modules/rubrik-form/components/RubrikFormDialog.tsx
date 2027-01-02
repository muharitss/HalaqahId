import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
import { toast } from "sonner";
import { KriteriaEditor } from "./KriteriaEditor";
import {
  rubrikFormSchema,
  type KriteriaItemFormValues,
} from "../validation/rubrik.schema";
import { useRubrikMutations } from "../../../api/mutations/useRubrikMutations";
import type { RubrikTemplate, TipeRubrik, RubrikKriteria } from "../../../types";
import { getErrorMessage } from "@/utils/error";

export interface RubrikPresetSeed {
  nama: string;
  tipe: TipeRubrik;
  is_default: boolean;
  kriteria: KriteriaItemFormValues[];
}

export const DEFAULT_KRITERIA: KriteriaItemFormValues[] = [
  { nama: "Tajwid & Makhorijul Huruf", bobot: 40, skala_min: 1, skala_max: 4, urutan: 1 },
  { nama: "Kelancaran & Fashohah", bobot: 40, skala_min: 1, skala_max: 4, urutan: 2 },
  { nama: "Adab & Kesopanan", bobot: 20, skala_min: 1, skala_max: 4, urutan: 3 },
];

export const STANDARD_RUBRIK_TEMPLATE: RubrikPresetSeed = {
  nama: "Rubrik Standar Setoran",
  tipe: "SETORAN",
  is_default: true,
  kriteria: DEFAULT_KRITERIA,
};

interface RubrikFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialData?: RubrikTemplate | null;
  inline?: boolean;
  presetTemplate?: RubrikPresetSeed | null;
  onLinkKategori?: () => void;
}

export function RubrikFormDialog({
  open,
  onOpenChange,
  initialData,
  inline = false,
  presetTemplate = null,
  onLinkKategori,
}: RubrikFormDialogProps) {
  const isEdit = !!initialData;
  const { createMutation, updateMutation } = useRubrikMutations();

  const [nama, setNama] = useState("");
  const [namaError, setNamaError] = useState<string | undefined>();
  const [tipe, setTipe] = useState<TipeRubrik>("SETORAN");
  const [isDefault, setIsDefault] = useState(false);
  const [kriteria, setKriteria] = useState<KriteriaItemFormValues[]>(DEFAULT_KRITERIA);
  const [kriteriaError, setKriteriaError] = useState<string | undefined>();
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (initialData) {
      setNama(initialData.nama);
      setTipe(initialData.tipe);
      setIsDefault(initialData.is_default);
      setKriteria(
        initialData.kriteria?.length > 0
          ? initialData.kriteria.map((k: RubrikKriteria) => ({
              id_kriteria: k.id_kriteria,
              nama: k.nama,
              bobot: k.bobot,
              skala_min: k.skala_min,
              skala_max: k.skala_max,
              urutan: k.urutan,
            }))
          : DEFAULT_KRITERIA
      );
    } else if (presetTemplate) {
      setNama(presetTemplate.nama);
      setTipe(presetTemplate.tipe);
      setIsDefault(presetTemplate.is_default);
      setKriteria(presetTemplate.kriteria.map((k) => ({ ...k })));
    } else {
      setNama("");
      setTipe("SETORAN");
      setIsDefault(false);
      setKriteria(DEFAULT_KRITERIA);
    }
    setNamaError(undefined);
    setKriteriaError(undefined);
  }, [initialData, presetTemplate, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNamaError(undefined);
    setKriteriaError(undefined);

    const validationResult = rubrikFormSchema.safeParse({
      nama,
      tipe,
      is_default: isDefault,
      kriteria,
    });

    if (!validationResult.success) {
      const issue = validationResult.error.issues[0];
      if (issue.path.includes("nama")) {
        setNamaError(issue.message);
      } else if (issue.path.includes("kriteria")) {
        setKriteriaError(issue.message);
      } else {
        toast.error(issue.message);
      }
      return;
    }

    setIsSubmitting(true);
    try {
      if (!isEdit) {
        await createMutation.mutateAsync({
          nama: nama.trim(),
          tipe,
          is_default: isDefault,
          kriteria: kriteria.map((k, idx) => ({
            nama: k.nama.trim(),
            bobot: Number(k.bobot),
            skala_min: Number(k.skala_min),
            skala_max: Number(k.skala_max),
            urutan: idx + 1,
          })),
        });
        toast.success("Template rubrik penilaian berhasil dibuat");
      } else {
        await updateMutation.mutateAsync({
          id: initialData.id_rubrik,
          payload: {
            nama: nama.trim(),
            tipe,
            is_default: isDefault,
            kriteria: kriteria.map((k: KriteriaItemFormValues, idx: number) => ({
              ...(k.id_kriteria ? { id_kriteria: k.id_kriteria } : {}),
              nama: k.nama.trim(),
              bobot: Number(k.bobot),
              skala_min: Number(k.skala_min),
              skala_max: Number(k.skala_max),
              urutan: idx + 1,
            })),
          },
        });
        toast.success("Rubrik penilaian berhasil diperbarui");
      }

      onOpenChange(false);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Gagal menyimpan rubrik penilaian"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const formContent = (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="rubrik-nama" className="text-xs font-medium">
            Nama Rubrik Penilaian <span className="text-destructive">*</span>
          </Label>
          <Input
            id="rubrik-nama"
            placeholder="Misal: Rubrik Standar Ziyadah"
            value={nama}
            onChange={(e) => {
              setNama(e.target.value);
              if (namaError) setNamaError(undefined);
            }}
            aria-invalid={Boolean(namaError)}
            aria-describedby={namaError ? "rubrik-nama-error" : undefined}
            className="h-9 text-sm"
          />
          {namaError && (
            <p id="rubrik-nama-error" role="alert" className="text-xs text-destructive">
              {namaError}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="rubrik-tipe" className="text-xs font-medium">
            Peruntukan / Tipe Rubrik <span className="text-destructive">*</span>
          </Label>
          <Select
            value={tipe}
            onValueChange={(val) => setTipe(val as TipeRubrik)}
          >
            <SelectTrigger id="rubrik-tipe" className="h-9 text-sm">
              <SelectValue placeholder="Pilih Tipe Rubrik" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="SETORAN">Setoran Harian (Ziyadah/Murajaah)</SelectItem>
              <SelectItem value="UJIAN">Ujian Tahfidz / Tasmi&apos;</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex items-center space-x-2 pt-1">
        <Checkbox
          id="rubrik-default"
          checked={isDefault}
          onCheckedChange={(checked) => setIsDefault(!!checked)}
        />
        <Label
          htmlFor="rubrik-default"
          className="text-xs font-normal cursor-pointer"
        >
          Jadikan sebagai rubrik standar utama untuk tipe ini
        </Label>
      </div>

      <div className="border-t pt-4">
        <KriteriaEditor
          kriteria={kriteria}
          onChange={(next) => {
            setKriteria(next);
            setKriteriaError(undefined);
          }}
          error={kriteriaError}
        />
      </div>

      <div className="pt-4 border-t border-border flex flex-wrap items-center justify-between gap-2">
        <div>
          {onLinkKategori && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onLinkKategori}
              disabled={isSubmitting}
              className="h-9 text-xs"
            >
              Tautkan Kategori
            </Button>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
            className="h-9"
          >
            Batal
          </Button>
          <Button type="submit" size="sm" disabled={isSubmitting} className="h-9">
            {isSubmitting ? "Menyimpan..." : isEdit ? "Simpan Rubrik" : "Simpan Rubrik"}
          </Button>
        </div>
      </div>
    </form>
  );

  if (inline) {
    if (!open) return null;
    return (
      <Card className="shadow-sm border border-border bg-card">
        <CardHeader className="pb-3 border-b border-border">
          <CardTitle className="text-base font-semibold">
            {isEdit
              ? `Editor Kriteria — ${initialData.nama}`
              : "Tambah Template Rubrik Baru"}
          </CardTitle>
          <CardDescription className="text-xs max-w-[65ch]">
            Pastikan total bobot seluruh kriteria berjumlah tepat 100% agar nilai akhir terhitung akurat.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-4">{formContent}</CardContent>
      </Card>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Edit Template Rubrik" : "Tambah Template Rubrik Baru"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Perbarui parameter penilaian dan kriteria pada template rubrik ini."
              : "Buat panduan penilaian terstandar untuk evaluasi setoran atau ujian tahfidz."}
          </DialogDescription>
        </DialogHeader>

        {formContent}
        <DialogFooter className="hidden" />
      </DialogContent>
    </Dialog>
  );
}
