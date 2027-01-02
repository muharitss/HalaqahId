import {
  normalizeInputSchema,
  type ExamTemplate,
} from "@/features/setoran/api/ujian-api";
import {
  DEFAULT_PREDIKAT_RULES,
  buildFormulaContext,
  evaluateFormula,
  resolvePredikat,
  validateFormulaSyntax,
  type AturanKelulusan,
} from "./evaluateFormula";

export type UjianSettingsTab = "templates" | "calendar" | "laporan";

export function parseUjianTabParam(raw: string | null): UjianSettingsTab {
  const normalized = (raw ?? "").trim().toLowerCase();
  if (normalized === "calendar" || normalized === "jadwal") {
    return "calendar";
  }
  if (normalized === "laporan") {
    return "laporan";
  }
  return "templates";
}

export function formatPredikatSummary(
  aturan?: AturanKelulusan | null,
  limit = 3
): string {
  const rawRules =
    aturan && Array.isArray(aturan.predikat_rules)
      ? aturan.predikat_rules
      : [];

  const validRules = rawRules
    .filter(
      (r) =>
        r &&
        typeof r === "object" &&
        Number.isFinite(Number(r.min)) &&
        typeof r.label === "string" &&
        r.label.trim().length > 0
    )
    .map((r) => ({ min: Number(r.min), label: r.label.trim() }))
    .sort((a, b) => b.min - a.min);

  const source = validRules.length > 0 ? validRules : DEFAULT_PREDIKAT_RULES;
  return source
    .slice(0, Math.max(1, limit))
    .map((r) => `${r.label} ≥ ${r.min}`)
    .join(", ");
}

export interface TemplatePreviewResult {
  score: number;
  predikat: string;
  isLulus: boolean;
  kkm: number;
  valid: boolean;
}

export function buildTemplatePreviewResult(
  template: ExamTemplate,
  inputValues: Record<string, number>
): TemplatePreviewResult {
  const kkm = Number.isFinite(Number(template.aturan_kelulusan?.kkm))
    ? Number(template.aturan_kelulusan?.kkm)
    : 70;
  const formula = template.formula_expression?.trim() ?? "";

  if (!formula || template.metode_penilaian === "RUBRIK") {
    return {
      score: 0,
      predikat: "-",
      isLulus: false,
      kkm,
      valid: false,
    };
  }

  const syntax = validateFormulaSyntax(formula);
  if (!syntax.valid) {
    return {
      score: 0,
      predikat: "-",
      isLulus: false,
      kkm,
      valid: false,
    };
  }

  const schemaFields = normalizeInputSchema(template.input_schema);
  const mode = template.jenis_ujian === "MULTI_SOAL" ? "MULTI_SOAL" : "SINGLE_PASS";
  const questionCount =
    mode === "MULTI_SOAL" ? Math.max(1, Number(template.jumlah_soal) || 1) : 1;

  const normalizedInput: Record<string, number> = {};
  for (const field of schemaFields) {
    if (field.type === "TEXTAREA") continue;
    const raw = inputValues[field.key];
    const fallback =
      field.default !== undefined && Number.isFinite(Number(field.default))
        ? Number(field.default)
        : 0;
    normalizedInput[field.key] =
      raw !== undefined && Number.isFinite(Number(raw)) ? Number(raw) : fallback;
  }

  const context = buildFormulaContext(
    mode,
    normalizedInput,
    mode === "MULTI_SOAL"
      ? Array.from({ length: questionCount }, () => ({
          input_data: { ...normalizedInput },
        }))
      : undefined,
    schemaFields
  );

  const rawScore = evaluateFormula(formula, context);
  const score = Math.max(0, Math.min(100, Math.round(rawScore * 100) / 100));
  const predikat = resolvePredikat(score, template.aturan_kelulusan);

  return {
    score,
    predikat,
    isLulus: score >= kkm,
    kkm,
    valid: true,
  };
}
