import type { CustomField } from "../types/form-setoran.types";

export const FIELD_ID_REGEX = /^[a-z][a-z0-9_]{0,63}$/;
export const RESERVED_FIELD_KEYS = new Set([
  "__proto__",
  "constructor",
  "prototype",
  "toString",
  "tostring",
  "valueOf",
  "valueof",
]);

export interface CustomFieldValidationErrors {
  label?: string;
  id?: string;
  options?: string;
}

export function normalizeFieldId(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "");
}

export function validateCustomFieldInput(
  input: {
    id: string;
    label: string;
    type: CustomField["type"];
    optionsString: string;
  },
  existingFields: CustomField[]
): {
  valid: boolean;
  field?: CustomField;
  errors: CustomFieldValidationErrors;
} {
  const errors: CustomFieldValidationErrors = {};
  const cleanLabel = input.label.trim();
  const rawId = input.id.trim();
  const formattedId = normalizeFieldId(input.id);

  if (!cleanLabel) {
    errors.label = "Label field wajib diisi.";
  } else if (cleanLabel.length > 80) {
    errors.label = "Label field maksimal 80 karakter.";
  }

  const isReservedKey =
    RESERVED_FIELD_KEYS.has(rawId) ||
    RESERVED_FIELD_KEYS.has(rawId.toLowerCase()) ||
    RESERVED_FIELD_KEYS.has(formattedId);

  if (!formattedId) {
    errors.id = "ID / key field wajib diisi.";
  } else if (isReservedKey || !FIELD_ID_REGEX.test(formattedId)) {
    errors.id =
      "Harus diawali huruf kecil, berisi huruf kecil/angka/underscore (maks 64 karakter), dan bukan kata tercadang.";
  } else if (existingFields.some((f) => f.id === formattedId)) {
    errors.id = `ID field "${formattedId}" sudah digunakan.`;
  }

  let options: string[] | undefined;
  if (input.type === "select") {
    options = input.optionsString
      .split(",")
      .map((opt) => opt.trim())
      .filter((opt) => opt !== "");
    if (options.length === 0) {
      errors.options =
        "Pilihan opsi dropdown wajib diisi (pisahkan dengan koma).";
    }
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  const field: CustomField = {
    id: formattedId,
    label: cleanLabel,
    type: input.type,
    required: false,
    ...(options ? { options } : {}),
  };

  return { valid: true, field, errors: {} };
}

export function reorderCustomFields(
  fields: CustomField[],
  fromIndex: number,
  toIndex: number
): CustomField[] {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= fields.length ||
    toIndex >= fields.length
  ) {
    return fields;
  }
  const next = [...fields];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export function areCustomFieldsEqual(
  a: CustomField[],
  b: CustomField[]
): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    const fa = a[i];
    const fb = b[i];
    if (
      fa.id !== fb.id ||
      fa.label !== fb.label ||
      fa.type !== fb.type ||
      Boolean(fa.required) !== Boolean(fb.required)
    ) {
      return false;
    }
    const optsA = fa.options ?? [];
    const optsB = fb.options ?? [];
    if (optsA.length !== optsB.length) return false;
    for (let j = 0; j < optsA.length; j += 1) {
      if (optsA[j] !== optsB[j]) return false;
    }
  }
  return true;
}

export function getFieldTypeLabel(type: CustomField["type"]): string {
  switch (type) {
    case "select":
      return "Pilihan";
    case "boolean":
      return "Checkbox";
    case "number":
      return "Angka";
    case "text":
    default:
      return "Teks";
  }
}
