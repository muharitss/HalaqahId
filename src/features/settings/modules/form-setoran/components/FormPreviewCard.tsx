import { Eye } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { Select, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { CustomField } from "../types/form-setoran.types";

interface FormPreviewCardProps {
  fields: CustomField[];
}

export function FormPreviewCard({ fields }: FormPreviewCardProps) {
  return (
    <Card className="border-border shadow-sm bg-card">
      <CardHeader className="pb-3 border-b border-border">
        <CardTitle className="text-base font-semibold flex items-center gap-2">
          <Eye className="h-4 w-4 text-primary" aria-hidden="true" />
          Pratinjau Form Muhafiz
        </CardTitle>
        <CardDescription className="text-xs">
          Simulasi tampilan di bagian bawah form pencatatan setoran.
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-4 space-y-4">
        {/* Core context summary */}
        <div className="rounded-lg border border-border bg-muted/40 p-3 space-y-0.5">
          <p className="text-[11px] font-medium text-muted-foreground">
            Konteks Setoran Standar
          </p>
          <p className="text-xs font-semibold text-foreground">
            Santri: Muhammad Fatih · Al-Mulk 1–15
          </p>
        </div>

        <Separator />

        {/* Dynamic fields preview */}
        <div className="space-y-3">
          {fields.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-6 px-3 bg-muted/20 rounded-lg border border-dashed border-border">
              Tidak ada field kustom. Hanya kolom standar yang akan tampil di form muhafiz.
            </p>
          ) : (
            fields.map((field) => (
              <div key={field.id} className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">
                  {field.label}{" "}
                  {field.required && (
                    <span className="text-destructive" aria-hidden="true">
                      *
                    </span>
                  )}
                </Label>

                {field.type === "text" && (
                  <Input
                    placeholder={`Masukkan ${field.label.toLowerCase()}...`}
                    readOnly
                    className="h-9 text-xs bg-muted/20"
                  />
                )}

                {field.type === "number" && (
                  <Input
                    type="number"
                    placeholder="0"
                    readOnly
                    className="h-9 text-xs bg-muted/20 tabular-nums"
                  />
                )}

                {field.type === "select" && (
                  <Select disabled>
                    <SelectTrigger className="h-9 text-xs bg-muted/20">
                      <SelectValue
                        placeholder={
                          field.options && field.options.length > 0
                            ? `Pilih (${field.options[0]}, ...)`
                            : "Pilih salah satu..."
                        }
                      />
                    </SelectTrigger>
                  </Select>
                )}

                {field.type === "boolean" && (
                  <div className="flex items-center space-x-2 pt-0.5">
                    <Checkbox id={`preview-${field.id}`} disabled />
                    <label
                      htmlFor={`preview-${field.id}`}
                      className="text-xs font-normal text-muted-foreground pointer-events-none"
                    >
                      Ya / Terpenuhi
                    </label>
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled
          className="w-full h-9 text-xs mt-2"
        >
          Simpan Setoran (Mode Pratinjau)
        </Button>
      </CardContent>
    </Card>
  );
}
