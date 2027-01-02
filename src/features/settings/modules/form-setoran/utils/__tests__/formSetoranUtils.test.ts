import { describe, it, expect } from "vitest";
import {
  areCustomFieldsEqual,
  getFieldTypeLabel,
  normalizeFieldId,
  reorderCustomFields,
  validateCustomFieldInput,
} from "../formSetoranUtils";
import type { CustomField } from "../../types/form-setoran.types";

const BASE_FIELDS: CustomField[] = [
  { id: "tajwid", label: "Kualitas Tajwid", type: "select", required: true, options: ["Mumtaz", "Jayyid"] },
  { id: "catatan_ortu", label: "Catatan Orang Tua", type: "text", required: false },
];

describe("formSetoranUtils", () => {
  it("normalizes field ids cleanly", () => {
    expect(normalizeFieldId("  Kualitas Tajwid!!  ")).toBe("kualitas_tajwid");
    expect(normalizeFieldId("Buku___Mutabaah")).toBe("buku_mutabaah");
  });

  it("validates required fields, reserved keys, duplicates, and select options", () => {
    expect(
      validateCustomFieldInput(
        { id: "", label: "", type: "text", optionsString: "" },
        BASE_FIELDS
      ).valid
    ).toBe(false);

    expect(
      validateCustomFieldInput(
        { id: "__proto__", label: "Proto", type: "text", optionsString: "" },
        BASE_FIELDS
      ).errors.id
    ).toBeDefined();

    expect(
      validateCustomFieldInput(
        { id: "tajwid", label: "Duplikat", type: "text", optionsString: "" },
        BASE_FIELDS
      ).errors.id
    ).toBeDefined();

    expect(
      validateCustomFieldInput(
        { id: "nilai_baru", label: "Nilai Baru", type: "select", optionsString: " , " },
        BASE_FIELDS
      ).errors.options
    ).toBeDefined();

    const ok = validateCustomFieldInput(
      { id: "nilai_baru", label: "Nilai Baru", type: "select", optionsString: "A, B, C" },
      BASE_FIELDS
    );
    expect(ok.valid).toBe(true);
    expect(ok.field?.options).toEqual(["A", "B", "C"]);
  });

  it("reorders fields immutably and guards out-of-range indexes", () => {
    const swapped = reorderCustomFields(BASE_FIELDS, 0, 1);
    expect(swapped.map((f) => f.id)).toEqual(["catatan_ortu", "tajwid"]);
    expect(BASE_FIELDS.map((f) => f.id)).toEqual(["tajwid", "catatan_ortu"]);
    expect(reorderCustomFields(BASE_FIELDS, 0, 5)).toBe(BASE_FIELDS);
  });

  it("detects equality accurately for dirty tracking", () => {
    expect(areCustomFieldsEqual(BASE_FIELDS, [...BASE_FIELDS])).toBe(true);
    expect(
      areCustomFieldsEqual(BASE_FIELDS, [BASE_FIELDS[1], BASE_FIELDS[0]])
    ).toBe(false);
    expect(
      areCustomFieldsEqual(BASE_FIELDS, [
        { ...BASE_FIELDS[0], options: ["Mumtaz"] },
        BASE_FIELDS[1],
      ])
    ).toBe(false);
  });

  it("maps field types to Indonesian display labels", () => {
    expect(getFieldTypeLabel("text")).toBe("Teks");
    expect(getFieldTypeLabel("number")).toBe("Angka");
    expect(getFieldTypeLabel("select")).toBe("Pilihan");
    expect(getFieldTypeLabel("boolean")).toBe("Checkbox");
  });
});
