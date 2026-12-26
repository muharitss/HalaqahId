export interface SchemaField {
  key: string;
  label: string;
  type: "COUNTER" | "SLIDER" | "TEXTAREA" | "NUMBER";
  min?: number;
  max?: number;
  default?: any;
  isKeyUnlocked?: boolean;
}

/** Client-side expression evaluator aligned with backend expression-evaluator */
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

    if (isUnaryPosition) {
      const next = rawTokens[i + 1];
      if (next !== undefined && /^\d+(\.\d+)?$/.test(next)) {
        tokens.push(`-${next}`);
        i++;
      } else {
        tokens.push("0", "-");
      }
    } else {
      tokens.push(curr);
    }
  }

  const values: number[] = [];
  const ops: string[] = [];

  const precedence = (op: string): number => {
    if (op === "+" || op === "-") return 1;
    if (op === "*" || op === "/") return 2;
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

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (/^-?\d+(\.\d+)?$/.test(t)) {
      values.push(Number(t));
    } else if (t === "(") {
      ops.push(t);
    } else if (t === ")") {
      while (ops.length && ops[ops.length - 1] !== "(") {
        const val2 = values.pop();
        const val1 = values.pop();
        const op = ops.pop();
        if (val1 !== undefined && val2 !== undefined && op !== undefined) {
          values.push(applyOp(op, val2, val1));
        }
      }
      ops.pop();
    } else if (["+", "-", "*", "/"].includes(t)) {
      while (ops.length && precedence(ops[ops.length - 1]) >= precedence(t)) {
        const val2 = values.pop();
        const val1 = values.pop();
        const op = ops.pop();
        if (val1 !== undefined && val2 !== undefined && op !== undefined) {
          values.push(applyOp(op, val2, val1));
        }
      }
      ops.push(t);
    }
  }

  while (ops.length) {
    const val2 = values.pop();
    const val1 = values.pop();
    const op = ops.pop();
    if (val1 !== undefined && val2 !== undefined && op !== undefined) {
      values.push(applyOp(op, val2, val1));
    }
  }

  const result = values[0] ?? 0;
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
  if (variableNames.some((n) => n === "__proto__" || n === "constructor" || n === "prototype")) {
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

  // Strict token balance check (operands vs binary operators)
  const replaced = trimmed.replace(/[a-zA-Z_][a-zA-Z0-9_]*/g, "0");
  const rawTokens = replaced.match(/(\d+(\.\d+)?|\+|-|\*|\/|\(|\))/g) || [];
  if (rawTokens.length === 0) {
    return { valid: false, error: "Formula tidak memuat ekspresi yang valid" };
  }
  const values: number[] = [];
  const ops: string[] = [];
  const tokens: string[] = [];
  for (let i = 0; i < rawTokens.length; i++) {
    const curr = rawTokens[i];
    const prev = i > 0 ? rawTokens[i - 1] : undefined;
    const isUnary =
      curr === "-" &&
      (prev === undefined || prev === "(" || ["+", "-", "*", "/"].includes(prev));
    if (isUnary) {
      const next = rawTokens[i + 1];
      if (next !== undefined && /^\d+(\.\d+)?$/.test(next)) {
        tokens.push(`-${next}`);
        i++;
      } else {
        tokens.push("0", "-");
      }
    } else {
      tokens.push(curr);
    }
  }
  const apply = (op: string, b: number, a: number): number => {
    if (op === "+") return a + b;
    if (op === "-") return a - b;
    if (op === "*") return a * b;
    if (op === "/") return b === 0 ? 0 : a / b;
    return 0;
  };
  const prec = (op: string) => (op === "+" || op === "-" ? 1 : op === "*" || op === "/" ? 2 : 0);
  for (const t of tokens) {
    if (/^-?\d+(\.\d+)?$/.test(t)) values.push(Number(t));
    else if (t === "(") ops.push(t);
    else if (t === ")") {
      while (ops.length && ops[ops.length - 1] !== "(") {
        const b = values.pop();
        const a = values.pop();
        const op = ops.pop();
        if (a === undefined || b === undefined || op === undefined) {
          return { valid: false, error: "Operator dan operand tidak seimbang" };
        }
        values.push(apply(op, b, a));
      }
      ops.pop();
    } else if (["+", "-", "*", "/"].includes(t)) {
      while (ops.length && prec(ops[ops.length - 1]) >= prec(t)) {
        const b = values.pop();
        const a = values.pop();
        const op = ops.pop();
        if (a === undefined || b === undefined || op === undefined) {
          return { valid: false, error: "Operator dan operand tidak seimbang" };
        }
        values.push(apply(op, b, a));
      }
      ops.push(t);
    }
  }
  while (ops.length) {
    const b = values.pop();
    const a = values.pop();
    const op = ops.pop();
    if (a === undefined || b === undefined || op === undefined) {
      return { valid: false, error: "Operator dan operand tidak seimbang" };
    }
    values.push(apply(op, b, a));
  }
  if (values.length !== 1 || !Number.isFinite(values[0])) {
    return { valid: false, error: "Operand dan operator tidak seimbang" };
  }
  return { valid: true };
}
