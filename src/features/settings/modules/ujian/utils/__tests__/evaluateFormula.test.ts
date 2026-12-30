import { describe, it, expect } from "vitest";
import {
  buildFormulaContext,
  evaluateFormula,
  resolvePredikat,
  validateFormulaSyntax,
  validateFormulaVariables,
} from "../evaluateFormula";

describe("evaluateFormula", () => {
  it("evaluates arithmetic expressions with operator precedence", () => {
    expect(evaluateFormula("a + b * 2", { a: 10, b: 5 })).toBe(20);
    expect(evaluateFormula("(a + b) / 2", { a: 80, b: 90 })).toBe(85);
  });

  it("handles unary negative numbers with precedence 3 (BE parity)", () => {
    expect(evaluateFormula("-5 + a", { a: 10 })).toBe(5);
    expect(evaluateFormula("(-2) * 3", {})).toBe(-6);
    expect(evaluateFormula("2 * -(3 + 1)", {})).toBe(-8);
    expect(evaluateFormula("100 + (-2 * salah)", { salah: 3 })).toBe(94);
    expect(evaluateFormula("10 - -5", {})).toBe(15);
  });

  it("returns 0 for empty, invalid, or mismatched-parenthesis expressions", () => {
    expect(evaluateFormula("", {})).toBe(0);
    expect(evaluateFormula("(a + b", { a: 5, b: 5 })).toBe(0);
    expect(evaluateFormula("a + b)", { a: 5, b: 5 })).toBe(0);
  });

  it("defaults missing variables to 0 and guards non-finite results", () => {
    expect(evaluateFormula("a + unknown_var", { a: 7 })).toBe(7);
    expect(evaluateFormula("10 / 0", {})).toBe(0);
    expect(evaluateFormula("a / b", { a: 10, b: 0 })).toBe(0);
  });

  it("validates formula syntax, variables, and resolves custom predikat", () => {
    expect(validateFormulaSyntax("100 - __proto__").valid).toBe(false);
    expect(validateFormulaSyntax("100 - ()").valid).toBe(false);
    expect(validateFormulaSyntax("2 * -(3 + 1)").valid).toBe(true);

    const schema = [
      { key: "salah_jali", type: "COUNTER" as const },
      { key: "catatan", type: "TEXTAREA" as const },
    ];
    expect(validateFormulaVariables("100 - salah_jali", "SINGLE_PASS", schema).valid).toBe(true);
    expect(validateFormulaVariables("100 - total_salah_jali", "SINGLE_PASS", schema).unknown).toEqual([
      "total_salah_jali",
    ]);
    expect(validateFormulaVariables("100 - total_salah_jali", "MULTI_SOAL", schema).valid).toBe(true);

    expect(
      buildFormulaContext("SINGLE_PASS", { salah_jali: "2", catatan: "ok" }, undefined, schema),
    ).toEqual({ salah_jali: 2 });
    expect(
      buildFormulaContext(
        "MULTI_SOAL",
        undefined,
        [{ input_data: { salah_jali: 1 } }, { input_data: { salah_jali: "" } }, { input_data: { salah_jali: 3 } }],
        schema,
      ),
    ).toEqual({
      total_salah_jali: 4,
      avg_salah_jali: 2,
      max_salah_jali: 3,
      min_salah_jali: 1,
    });

    expect(resolvePredikat(91, {})).toBe("Mumtaz");
    expect(
      resolvePredikat(78, {
        kkm: 75,
        predikat_rules: [
          { min: 90, label: "Sangat Baik" },
          { min: 75, label: "Lulus" },
          { min: 0, label: "Mengulang" },
        ],
      }),
    ).toBe("Lulus");
  });
});
