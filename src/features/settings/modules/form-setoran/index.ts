// Hook: Page-level logic
export { useFormSetoranSettings } from "./hooks/useFormSetoranSettings";
export type { CustomField } from "./hooks/useFormSetoranSettings";

// Components
export { AddFieldDialog } from "./components/AddFieldDialog";
export { CustomFieldsList } from "./components/CustomFieldsList";
export { FormPreviewCard } from "./components/FormPreviewCard";

// Utils
export {
  FIELD_ID_REGEX,
  RESERVED_FIELD_KEYS,
  normalizeFieldId,
  validateCustomFieldInput,
  reorderCustomFields,
  areCustomFieldsEqual,
  getFieldTypeLabel,
} from "./utils/formSetoranUtils";
export type { CustomFieldValidationErrors } from "./utils/formSetoranUtils";
