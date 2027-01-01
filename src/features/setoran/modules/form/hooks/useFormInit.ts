import { useEffect, useMemo, useRef } from "react";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { type SetoranFormFields } from "../../../types";
import {
  getFormDefaults,
  getTodayString,
  TEMP_STORAGE_KEY,
  DRAFT_EXPIRY_MS,
} from "../constants/form.constants";

export interface DraftScope {
  userId?: number | null;
  sekolahId?: number | null;
}

export function useFormInit(
  customFields: any[],
  schema: any,
  scope?: DraftScope,
  schoolTimezone?: string | null
) {
  const tempDefaults = useMemo(() => {
    try {
      const stored = localStorage.getItem(TEMP_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        const meta = parsed?._meta;
        if (meta) {
          const isExpired = !meta.savedAt || Date.now() - meta.savedAt >= DRAFT_EXPIRY_MS;
          const wrongUser = scope?.userId != null && meta.userId != null && meta.userId !== scope.userId;
          const wrongSchool = scope?.sekolahId != null && meta.sekolahId != null && meta.sekolahId !== scope.sekolahId;
          if (isExpired || wrongUser || wrongSchool) return {};
          return {
            id_santri: parsed.id_santri || undefined,
            id_sesi: parsed.id_sesi || undefined,
            id_kategori: parsed.id_kategori || undefined,
          };
        }
        // Legacy unscoped format: expire quickly
        if (parsed && parsed.timestamp && Date.now() - parsed.timestamp < DRAFT_EXPIRY_MS && scope?.userId == null) {
          return {
            id_santri: parsed.id_santri || undefined,
            id_sesi: parsed.id_sesi || undefined,
            id_kategori: parsed.id_kategori || undefined,
          };
        }
      }
    } catch {
      // ignore
    }
    return {};
  }, [scope?.userId, scope?.sekolahId]);

  const initialDefaults = useMemo(
    () => getFormDefaults(schoolTimezone),
    // Initialize defaults once on mount; timezone updates handled safely below
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );
  const initialDateRef = useRef(initialDefaults.tanggal_setoran);

  const form = useForm<SetoranFormFields>({
    resolver: zodResolver(schema) as Resolver<SetoranFormFields>,
    defaultValues: {
      ...initialDefaults,
      id_santri: tempDefaults.id_santri ?? initialDefaults.id_santri,
      id_sesi: tempDefaults.id_sesi ?? initialDefaults.id_sesi,
      id_kategori: tempDefaults.id_kategori ?? initialDefaults.id_kategori,
    },
  });

  // Update default tanggal_setoran when schoolTimezone finishes loading (only if untouched)
  useEffect(() => {
    const tzToday = getTodayString(schoolTimezone);
    if (
      form.getValues("tanggal_setoran") === initialDateRef.current &&
      !form.getFieldState("tanggal_setoran").isDirty &&
      tzToday !== initialDateRef.current
    ) {
      form.setValue("tanggal_setoran", tzToday);
      initialDateRef.current = tzToday;
    }
  }, [schoolTimezone, form]);

  // Init custom_values defaults
  useEffect(() => {
    if (customFields.length > 0) {
      const currentValues = form.getValues("custom_values") || {};
      const newCustomValues = { ...currentValues };
      customFields.forEach((field) => {
        if (newCustomValues[field.id] === undefined) {
          newCustomValues[field.id] =
            field.defaultValue !== undefined
              ? field.defaultValue
              : field.type === "boolean"
                ? false
                : "";
        }
      });
      form.setValue("custom_values", newCustomValues);
    }
  }, [customFields, form]);

  return { form, schema, tempDefaults };
}
