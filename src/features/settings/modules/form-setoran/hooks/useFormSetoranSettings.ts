import { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { sekolahService } from "@/features/sekolah";
import { toast } from "sonner";
import type { CustomField } from "../types/form-setoran.types";
import {
  areCustomFieldsEqual,
  reorderCustomFields,
  validateCustomFieldInput,
  type CustomFieldValidationErrors,
} from "../utils/formSetoranUtils";

export type { CustomField };

export function useFormSetoranSettings() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [savedFields, setSavedFields] = useState<CustomField[]>([]);
  const [fields, setFields] = useState<CustomField[]>([]);
  const [isAddOpen, setIsAddOpen] = useState(false);

  // Form states for new field
  const [newFieldId, setNewFieldId] = useState("");
  const [newFieldLabel, setNewFieldLabel] = useState("");
  const [newFieldType, setNewFieldType] = useState<CustomField["type"]>("text");
  const [newFieldRequired, setNewFieldRequired] = useState(false);
  const [newFieldOptionsString, setNewFieldOptionsString] = useState("");
  const [fieldErrors, setFieldErrors] = useState<CustomFieldValidationErrors>({});

  const {
    data: profileData,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["schoolProfile"],
    queryFn: () => sekolahService.getProfile(),
  });

  const isDirty = useMemo(
    () => !areCustomFieldsEqual(savedFields, fields),
    [savedFields, fields]
  );

  useEffect(() => {
    if (isDirty || isError || !profileData) return;
    const incoming = Array.isArray(profileData?.data?.form_setoran_config)
      ? (profileData.data.form_setoran_config as CustomField[])
      : [];
    setSavedFields(incoming);
    setFields(incoming);
  }, [profileData, isDirty, isError]);

  const saveMutation = useMutation({
    mutationFn: (newConfig: CustomField[]) =>
      sekolahService.updateProfile({ form_setoran_config: newConfig }),
    onSuccess: (_res, submittedFields) => {
      setSavedFields(submittedFields);
      toast.success("Pengaturan form setoran berhasil disimpan!");
      queryClient.invalidateQueries({ queryKey: ["schoolProfile"] });
      queryClient.invalidateQueries({ queryKey: ["profil-sekolah"] });
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : "Terjadi kesalahan";
      toast.error(`Gagal menyimpan pengaturan: ${msg}`);
    },
  });

  const resetAddForm = useCallback(() => {
    setNewFieldId("");
    setNewFieldLabel("");
    setNewFieldType("text");
    setNewFieldRequired(false);
    setNewFieldOptionsString("");
    setFieldErrors({});
  }, []);

  const handleSetAddOpen = useCallback(
    (open: boolean) => {
      setIsAddOpen(open);
      if (!open) {
        setFieldErrors({});
      }
    },
    []
  );

  const clearFieldError = useCallback(
    (key: keyof CustomFieldValidationErrors) => {
      setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
    },
    []
  );

  const handleAddField = useCallback((): boolean => {
    const result = validateCustomFieldInput(
      {
        id: newFieldId,
        label: newFieldLabel,
        type: newFieldType,
        optionsString: newFieldOptionsString,
      },
      fields
    );

    if (!result.valid || !result.field) {
      setFieldErrors(result.errors);
      return false;
    }

    const fieldToAdd: CustomField = {
      ...result.field,
      required: newFieldRequired,
    };

    setFields((prev) => [...prev, fieldToAdd]);
    setIsAddOpen(false);
    resetAddForm();
    toast.success("Field ditambahkan ke daftar sementara. Klik Simpan Perubahan untuk menerapkan.");
    return true;
  }, [
    fields,
    newFieldId,
    newFieldLabel,
    newFieldType,
    newFieldRequired,
    newFieldOptionsString,
    resetAddForm,
  ]);

  const handleRemoveField = useCallback((id: string) => {
    setFields((prev) => prev.filter((f) => f.id !== id));
    toast.success("Field dihapus dari daftar sementara.");
  }, []);

  const handleMoveField = useCallback((fromIndex: number, toIndex: number) => {
    setFields((prev) => reorderCustomFields(prev, fromIndex, toIndex));
  }, []);

  const handleDiscardChanges = useCallback(() => {
    setFields(savedFields);
  }, [savedFields]);

  const handleSaveConfig = useCallback(async (): Promise<boolean> => {
    if (isError) {
      toast.error(
        "Profil sekolah gagal dimuat. Muat ulang halaman sebelum menyimpan."
      );
      return false;
    }
    try {
      await saveMutation.mutateAsync(fields);
      return true;
    } catch {
      return false;
    }
  }, [fields, isError, saveMutation]);

  return {
    navigate,
    fields,
    isDirty,
    isAddOpen,
    setIsAddOpen: handleSetAddOpen,
    newFieldId,
    setNewFieldId,
    newFieldLabel,
    setNewFieldLabel,
    newFieldType,
    setNewFieldType,
    newFieldRequired,
    setNewFieldRequired,
    newFieldOptionsString,
    setNewFieldOptionsString,
    fieldErrors,
    clearFieldError,
    isLoading,
    isError,
    error,
    refetch,
    isSaving: saveMutation.isPending,
    handleAddField,
    handleRemoveField,
    handleMoveField,
    handleDiscardChanges,
    handleSaveConfig,
  };
}
