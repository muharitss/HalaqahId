export interface SchemaField {
  key: string;
  label: string;
  type: "COUNTER" | "SLIDER" | "TEXTAREA" | "NUMBER";
  min?: number;
  max?: number;
  default?: any;
  isKeyUnlocked?: boolean;
}

export interface PredikatRule {
  min: number;
  label: string;
}

export interface AturanKelulusan {
  kkm?: number;
  predikat_rules?: PredikatRule[];
}

export const RESERVED_VARIABLE_KEYS = new Set(["__proto__", "constructor", "prototype"]);
export const AGGREGATION_PREFIXES = ["total_", "avg_", "max_", "min_"] as const;

export const DEFAULT_PREDIKAT_RULES: PredikatRule[] = [
  { min: 90, label: "Mumtaz" },
  { min: 80, label: "Jayyid Jiddan" },
  { min: 70, label: "Jayyid" },
  { min: 60, label: "Maqbul" },
  { min: 0, label: "Rasib (Mengulang)" },
];

export function resolvePredikat(
  nilaiAkhir: number,
  aturan?: AturanKelulusan | Record<string, any> | null,
): string {
  const customRules =
    aturan && Array.isArray((aturan as any).predikat_rules)
      ? ((aturan as any).predikat_rules as PredikatRule[])
      : null;

  const rules =
    customRules && customRules.length > 0
      ? customRules
          .filter(
            (r) =>
              r &&
              typeof r === "object" &&
              Number.isFinite(Number(r.min)) &&
              typeof r.label === "string" &&
              r.label.trim().length > 0,
          )
          .map((r) => ({ min: Number(r.min), label: r.label.trim() }))
          .sort((a, b) => b.min - a.min)
      : DEFAULT_PREDIKAT_RULES;

  for (const rule of rules) {
    if (nilaiAkhir >= rule.min) return rule.label;
  }
  return "Rasib (Mengulang)";
}

export function getAllowedFormulaVariables(
  mode: "SINGLE_PASS" | "MULTI_SOAL",
  schemaFields: Array<Pick<SchemaField, "key" | "type">>,
): string[] {
  const allowed: string[] = [];
  for (const field of schemaFields) {
    const key = String(field.key || "").trim();
    if (!key) continue;
    if (String(field.type || "NUMBER").toUpperCase() === "TEXTAREA") continue;
    if (mode === "MULTI_SOAL") {
      for (const prefix of AGGREGATION_PREFIXES) {
        allowed.push(`${prefix}${key}`);
      }
    } else {
      allowed.push(key);
    }
  }
  return allowed;
}

export function validateFormulaVariables(
  formula: string,
  mode: "SINGLE_PASS" | "MULTI_SOAL",
  schemaFields: Array<Pick<SchemaField, "key" | "type">>,
): { valid: boolean; unknown: string[] } {
  if (!formula || typeof formula !== "string") {
    return { valid: true, unknown: [] };
  }
  const allowed = new Set(getAllowedFormulaVariables(mode, schemaFields));
  const tokens = formula.match(/[a-zA-Z_][a-zA-Z0-9_]*/g) || [];
  const unknown = Array.from(new Set(tokens.filter((t) => !allowed.has(t))));
  return { valid: unknown.length === 0, unknown };
}

/**
 * Builds strict numeric evaluation context aligned 1:1 with backend computeExamScore.
 * - Ignores TEXTAREA fields and empty/non-numeric values (never silently casts "" to 0).
 * - SINGLE_PASS: plain `{ [key]: number }`
 * - MULTI_SOAL: aggregated `{ total_[key], avg_[key], max_[key], min_[key] }`
 */
export function buildFormulaContext(
  mode: "SINGLE_PASS" | "MULTI_SOAL",
  inputData: Record<string, any> | undefined,
  questions: Array<{ input_data?: Record<string, any> } | Record<string, any>> | undefined,
  schemaFields: Array<Pick<SchemaField, "key" | "type">> = [],
): Record<string, number> {
  const context: Record<string, number> = {};
  const textareaKeys = new Set(
    schemaFields
      .filter((f) => String(f.type || "").toUpperCase() === "TEXTAREA")
      .map((f) => f.key),
  );

  const parseStrictNumeric = (val: unknown): number | null => {
    if (val === "" || val === null || val === undefined || typeof val === "boolean") {
      return null;
    }
    const num = typeof val === "number" ? val : Number(val);
    return Number.isFinite(num) ? num : null;
  };

  if (mode === "MULTI_SOAL") {
    const variableLists: Record<string, number[]> = {};
    for (const q of questions || []) {
      const qData =
        q && typeof q === "object" && "input_data" in q && q.input_data && typeof q.input_data === "object"
          ? q.input_data
          : (q as Record<string, any>) || {};
      for (const key of Object.keys(qData)) {
        if (textareaKeys.has(key)) continue;
        const num = parseStrictNumeric(qData[key]);
        if (num !== null) {
          if (!variableLists[key]) variableLists[key] = [];
          variableLists[key].push(num);
        }
      }
    }

    for (const key of Object.keys(variableLists)) {
      const list = variableLists[key];
      if (list.length === 0) continue;
      const total = list.reduce((a, b) => a + b, 0);
      context[`total_${key}`] = total;
      context[`avg_${key}`] = total / list.length;
      context[`max_${key}`] = Math.max(...list);
      context[`min_${key}`] = Math.min(...list);
    }
    return context;
  }

  const data = inputData || {};
  for (const key of Object.keys(data)) {
    if (textareaKeys.has(key)) continue;
    const num = parseStrictNumeric(data[key]);
    if (num !== null) {
      context[key] = num;
    }
  }
  return context;
}

/** Client-side expression evaluator with right-associative unary minus ("u-", precedence 3), matching backend expression-evaluator.ts */
export function evaluateFormula(
  expression: string,
  context: Record<string, number>,
): number {
  if (!expression || typeof expression !== "string") return 0;

  let exprStr = expression;
  const fullContext: Record<string, number> = Object.assign(Object.create(null), context);

  const variableNames: string[] = expression.match(/[a-zA-Z_][a-zA-Z0-9_]*/g) || [];
  for (const name of variableNames) {
    if (!Object.prototype.hasOwnProperty.call(fullContext, name)) {
      fullContext[name] = 0;
    }
  }

  const keys = Object.keys(fullContext).sort((a, b) => b.length - a.length);
  if (variableNames.includes("__proto__") && !keys.includes("__proto__")) {
    keys.push("__proto__");
  }
  for (const key of keys) {
    const escapedKey = key.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&");
    const regex = new RegExp(`\\b${escapedKey}\\b`, "g");
    const val = Number(fullContext[key]);
    exprStr = exprStr.replace(regex, Number.isFinite(val) ? String(val) : "0");
  }

  const rawTokens = exprStr.match(/(\d+(\.\d+)?|\+|-|\*|\/|\(|\))/g) || [];
  if (rawTokens.length === 0) return 0;

  let parenDepth = 0;
  for (const tok of rawTokens) {
    if (tok === "(") parenDepth++;
    else if (tok === ")") {
      parenDepth--;
      if (parenDepth < 0) return 0;
    }
  }
  if (parenDepth !== 0) return 0;

  const tokens: string[] = [];
  for (let i = 0; i < rawTokens.length; i++) {
    const curr = rawTokens[i];
    const prev = i > 0 ? rawTokens[i - 1] : undefined;
    const isUnaryPosition =
      curr === "-" &&
      (prev === undefined || prev === "(" || ["+", "-", "*", "/"].includes(prev));
    tokens.push(isUnaryPosition ? "u-" : curr);
  }

  const values: number[] = [];
  const ops: string[] = [];

  const precedence = (op: string): number => {
    if (op === "+" || op === "-") return 1;
    if (op === "*" || op === "/") return 2;
    if (op === "u-") return 3;
    return 0;
  };

  const applyOp = (op: string, b: number, a: number): number => {
    switch (op) {
      case "+":
        return a + b;
      case "-":
        return a - b;
      case "*":
        return a * b;
      case "/":
        return b === 0 ? 0 : a / b;
    }
    return 0;
  };

  const popAndApply = (): boolean => {
    const op = ops.pop();
    if (op === undefined) return false;
    if (op === "u-") {
      const val = values.pop();
      if (val === undefined) return false;
      values.push(-val);
      return true;
    }
    const val2 = values.pop();
    const val1 = values.pop();
    if (val1 === undefined || val2 === undefined) return false;
    values.push(applyOp(op, val2, val1));
    return true;
  };

  for (const t of tokens) {
    if (/^\d+(\.\d+)?$/.test(t)) {
      values.push(Number(t));
    } else if (t === "(") {
      ops.push(t);
    } else if (t === ")") {
      while (ops.length && ops[ops.length - 1] !== "(") {
        if (!popAndApply()) return 0;
      }
      ops.pop();
    } else if (t === "u-") {
      ops.push(t);
    } else if (["+", "-", "*", "/"].includes(t)) {
      while (ops.length && precedence(ops[ops.length - 1]) >= precedence(t)) {
        if (!popAndApply()) return 0;
      }
      ops.push(t);
    }
  }

  while (ops.length) {
    if (!popAndApply()) return 0;
  }

  if (values.length !== 1) return 0;
  const result = values[0];
  return Number.isFinite(result) ? result : 0;
}

/** Validates exam formula syntax strictly, matching backend validateExpressionSyntax */
export function validateFormulaSyntax(formula: string): { valid: boolean; error?: string } {
  if (!formula || typeof formula !== "string" || formula.trim() === "") {
    return { valid: false, error: "Formula ekspresi wajib berupa string dan tidak boleh kosong" };
  }
  const trimmed = formula.trim();
  if (trimmed.length > 500) {
    return { valid: false, error: "Formula ekspresi tidak boleh melebihi 500 karakter" };
  }
  if (/[^a-zA-Z0-9_+\-*/(). \t\r\n]/.test(trimmed)) {
    return { valid: false, error: "Formula memuat karakter tidak valid" };
  }
  const variableNames = trimmed.match(/[a-zA-Z_][a-zA-Z0-9_]*/g) || [];
  if (variableNames.some((n) => RESERVED_VARIABLE_KEYS.has(n))) {
    return { valid: false, error: "Formula memuat kata kunci variabel tercadang" };
  }
  if (/^[+*/]/.test(trimmed) || /[+\-*/]$/.test(trimmed)) {
    return { valid: false, error: "Formula tidak boleh berawal atau berakhir dengan operator aritmatika biner" };
  }
  if (/[+\-*/]\s*[+*/]/.test(trimmed)) {
    return { valid: false, error: "Formula memuat operator ganda berurutan yang tidak valid" };
  }
  if (/\(\s*\)/.test(trimmed)) {
    return { valid: false, error: "Formula memuat tanda kurung kosong" };
  }
  let openCount = 0;
  for (const char of trimmed) {
    if (char === "(") openCount++;
    if (char === ")") openCount--;
    if (openCount < 0) {
      return { valid: false, error: "Kurung tutup tidak memiliki pasangan kurung buka yang sesuai" };
    }
  }
  if (openCount !== 0) {
    return { valid: false, error: "Terdapat kurung yang belum ditutup" };
  }

  const replaced = trimmed.replace(/[a-zA-Z_][a-zA-Z0-9_]*/g, "0");
  const rawTokens = replaced.match(/(\d+(\.\d+)?|\+|-|\*|\/|\(|\))/g) || [];
  if (rawTokens.length === 0) {
    return { valid: false, error: "Formula tidak memuat ekspresi yang valid" };
  }

  const tokens: string[] = [];
  for (let i = 0; i < rawTokens.length; i++) {
    const curr = rawTokens[i];
    const prev = i > 0 ? rawTokens[i - 1] : undefined;
    const isUnary =
      curr === "-" &&
      (prev === undefined || prev === "(" || ["+", "-", "*", "/"].includes(prev));
    tokens.push(isUnary ? "u-" : curr);
  }

  const values: number[] = [];
  const ops: string[] = [];
  const prec = (op: string) =>
    op === "+" || op === "-" ? 1 : op === "*" || op === "/" ? 2 : op === "u-" ? 3 : 0;
  const apply = (op: string, b: number, a: number): number => {
    if (op === "+") return a + b;
    if (op === "-") return a - b;
    if (op === "*") return a * b;
    if (op === "/") return b === 0 ? 0 : a / b;
    return 0;
  };
  const popCheck = (): boolean => {
    const op = ops.pop();
    if (op === undefined) return false;
    if (op === "u-") {
      const v = values.pop();
      if (v === undefined) return false;
      values.push(-v);
      return true;
    }
    const b = values.pop();
    const a = values.pop();
    if (a === undefined || b === undefined) return false;
    values.push(apply(op, b, a));
    return true;
  };

  for (const t of tokens) {
    if (/^\d+(\.\d+)?$/.test(t)) values.push(Number(t));
    else if (t === "(") ops.push(t);
    else if (t === ")") {
      while (ops.length && ops[ops.length - 1] !== "(") {
        if (!popCheck()) return { valid: false, error: "Operator dan operand tidak seimbang" };
      }
      ops.pop();
    } else if (t === "u-") {
      ops.push(t);
    } else if (["+", "-", "*", "/"].includes(t)) {
      while (ops.length && prec(ops[ops.length - 1]) >= prec(t)) {
        if (!popCheck()) return { valid: false, error: "Operator dan operand tidak seimbang" };
      }
      ops.push(t);
    }
  }
  while (ops.length) {
    if (!popCheck()) return { valid: false, error: "Operator dan operand tidak seimbang" };
  }
  if (values.length !== 1 || !Number.isFinite(values[0])) {
    return { valid: false, error: "Operand dan operator tidak seimbang" };
  }
  return { valid: true };
}
