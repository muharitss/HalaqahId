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
  const fullContext: Record<string, number> = { ...context };

  const variableNames = expression.match(/[a-zA-Z_][a-zA-Z0-9_]*/g) || [];
  for (const name of variableNames) {
    if (!(name in fullContext)) {
      fullContext[name] = 0;
    }
  }

  const keys = Object.keys(fullContext).sort((a, b) => b.length - a.length);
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
