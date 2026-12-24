import { describe, it, expect } from "vitest";
import { evaluateFormula } from "../evaluateFormula";

describe("evaluateFormula", () => {
  it("evaluates arithmetic expressions with operator precedence", () => {
    expect(evaluateFormula("a + b * 2", { a: 10, b: 5 })).toBe(20);
    expect(evaluateFormula("(a + b) / 2", { a: 80, b: 90 })).toBe(85);
  });

  it("handles unary negative numbers", () => {
    expect(evaluateFormula("-5 + a", { a: 10 })).toBe(5);
    expect(evaluateFormula("(-2) * 3", {})).toBe(-6);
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
});
