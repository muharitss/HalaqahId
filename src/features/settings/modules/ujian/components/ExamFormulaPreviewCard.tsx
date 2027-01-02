import { useEffect, useMemo, useState } from "react";
import { Minus, Plus } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  normalizeInputSchema,
  type ExamTemplate,
} from "@/features/setoran/api/ujian-api";
import { cn } from "@/lib/utils";
import {
  buildTemplatePreviewResult,
  formatPredikatSummary,
} from "../utils/ujianPreviewUtils";

interface ExamFormulaPreviewCardProps {
  template: ExamTemplate | null;
}

export function ExamFormulaPreviewCard({
  template,
}: ExamFormulaPreviewCardProps) {
  const schemaFields = useMemo(
    () =>
      template
        ? normalizeInputSchema(template.input_schema).filter(
            (f) => f.key && f.type !== "TEXTAREA"
          )
        : [],
    [template]
  );

  const [values, setValues] = useState<Record<string, number>>({});

  useEffect(() => {
    if (!template) {
      setValues({});
      return;
    }
    const next: Record<string, number> = {};
    for (const field of schemaFields) {
      const def = Number(field.default);
      next[field.key] = Number.isFinite(def) ? def : 0;
    }
    setValues(next);
  }, [template, schemaFields]);

  const result = useMemo(
    () => (template ? buildTemplatePreviewResult(template, values) : null),
    [template, values]
  );

  if (
    !template ||
    template.metode_penilaian === "RUBRIK" ||
    !template.formula_expression ||
    !result
  ) {
    return null;
  }

  const displayName =
    template.nama_template?.trim() ||
    template.nama_ujian?.trim() ||
    "Templat Formula";
  const predikatSummary = formatPredikatSummary(template.aturan_kelulusan, 3);
  const modeNote =
    template.jenis_ujian === "MULTI_SOAL"
      ? `Nilai per soal (${Math.max(1, template.jumlah_soal || 1)} soal)`
      : "Nilai input global (single pass)";

  const updateFieldValue = (key: string, nextVal: number, min?: number) => {
    const safeMin = min !== undefined && Number.isFinite(min) ? min : 0;
    const clamped = Number.isFinite(nextVal) ? Math.max(safeMin, nextVal) : safeMin;
    setValues((prev) => ({ ...prev, [key]: clamped }));
  };

  return (
    <Card className="border-border shadow-sm overflow-hidden">
      <CardHeader className="py-4 px-6 border-b border-border flex flex-col lg:flex-row lg:items-center justify-between gap-2 space-y-0">
        <div className="flex items-center gap-2 flex-wrap min-w-0">
          <CardTitle className="text-sm font-semibold text-foreground">
            Simulasi Formula &amp; Predikat — {displayName}
          </CardTitle>
          <Badge
            variant="secondary"
            className="rounded-full text-[11px] font-medium px-2.5 py-0.5 shrink-0"
          >
            FORMULA
          </Badge>
        </div>
        <CardDescription className="text-xs tabular-nums">
          KKM Lulus: <strong className="text-foreground">{result.kkm}</strong> · Predikat: {predikatSummary}
        </CardDescription>
      </CardHeader>

      <CardContent className="p-6 space-y-4">
        {/* Formula Expression Box */}
        <div className="rounded-lg border border-border bg-muted/40 px-4 py-3 space-y-1">
          <p className="text-[11px] font-medium text-muted-foreground">
            Rumus Penilaian Aktif
          </p>
          <p className="font-mono text-sm font-medium text-foreground break-all">
            {template.formula_expression}
          </p>
        </div>

        {/* Interactive Controls + Result */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {schemaFields.length === 0 ? (
              <div className="sm:col-span-2 rounded-lg border border-dashed border-border bg-muted/20 p-4 text-xs text-muted-foreground">
                Templat ini tidak memiliki variabel input numerik. Rumus dievaluasi langsung dari ekspresi aktif.
              </div>
            ) : (
              schemaFields.map((field) => {
                const current = values[field.key] ?? 0;
                const minVal = field.min !== undefined ? field.min : 0;
                const inputId = `sim-preview-${template.id_template}-${field.key}`;
                return (
                  <div
                    key={field.key}
                    className="rounded-lg border border-border bg-card p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Label
                        htmlFor={inputId}
                        className="text-xs font-medium text-foreground font-mono truncate"
                      >
                        {field.key}
                      </Label>
                      <span className="text-[11px] text-muted-foreground truncate">
                        {field.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-8 w-8 shrink-0"
                        aria-label={`Kurangi ${field.label}`}
                        onClick={() =>
                          updateFieldValue(field.key, current - 1, minVal)
                        }
                      >
                        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                      <Input
                        id={inputId}
                        type="number"
                        min={minVal}
                        aria-label={`Nilai simulasi untuk ${field.label}`}
                        value={current}
                        onChange={(e) =>
                          updateFieldValue(
                            field.key,
                            Number(e.target.value),
                            minVal
                          )
                        }
                        className="h-8 text-center text-xs font-semibold tabular-nums"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-8 w-8 shrink-0"
                        aria-label={`Tambah ${field.label}`}
                        onClick={() =>
                          updateFieldValue(field.key, current + 1, minVal)
                        }
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                    <p className="text-[11px] text-muted-foreground">{modeNote}</p>
                  </div>
                );
              })
            )}
          </div>

          <div
            className={cn(
              "lg:col-span-5 rounded-lg border p-4 flex flex-col justify-center gap-1.5",
              result.valid && result.isLulus
                ? "bg-sidebar-accent/70 border-primary/30 text-sidebar-accent-foreground"
                : result.valid
                  ? "bg-destructive/10 border-destructive/30 text-destructive"
                  : "bg-muted/40 border-border text-muted-foreground"
            )}
          >
            <p className="text-[11px] font-medium opacity-85">
              Hasil Simulasi Otomatis
            </p>
            {result.valid ? (
              <>
                <p className="text-base font-bold tabular-nums">
                  Skor Akhir: {result.score} · {result.predikat} ·{" "}
                  {result.isLulus ? "LULUS" : "TIDAK LULUS"}
                </p>
                <p className="text-xs opacity-90 tabular-nums">
                  {result.isLulus
                    ? `Memenuhi KKM ${result.kkm} berdasarkan rumus aktif.`
                    : `Di bawah KKM ${result.kkm} (perlu remedial).`}
                </p>
              </>
            ) : (
              <p className="text-xs">
                Rumus tidak dapat disimulasikan. Buka Ubah pada templat untuk memeriksa sintaks.
              </p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
