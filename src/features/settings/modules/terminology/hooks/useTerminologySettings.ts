import { useState, useEffect, useCallback, useMemo } from "react";
import { useTenant } from "@/store/tenant-context";
import { tenantApi } from "@/lib/api/tenant.api";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { TENANT_QUERY_KEYS } from "@/features/tenant/hooks/useTenants";
import {
  ENTITY_CONFIGS,
  MAX_TERMINOLOGY_LENGTH,
} from "../constants/terminology.constants";

function normalizeCustomValue(raw: string | undefined, defaultLabel: string): string | null {
  const trimmed = raw?.trim() ?? "";
  if (!trimmed || trimmed === defaultLabel) return null;
  return trimmed;
}

function getErrorMessage(err: unknown, fallback: string): string {
  const error = err as { response?: { data?: { message?: string } }; message?: string };
  return error?.response?.data?.message || error?.message || fallback;
}

export function useTerminologySettings() {
  const {
    tenant,
    activeTenantId,
    terminology,
    isLoadingTerminology,
    terminologyError,
    refetchTerminology,
  } = useTenant();
  const queryClient = useQueryClient();

  const targetTenantId = activeTenantId ?? tenant?.id_tenant ?? null;

  const savedLabels = useMemo(() => {
    const mapped: Record<string, string> = {};
    for (const t of terminology ?? []) {
      const code = t.kode_entity.toUpperCase();
      mapped[code] = t.label_custom?.trim() || "";
    }
    return mapped;
  }, [terminology]);

  const [draftLabels, setDraftLabels] = useState<Record<string, string>>({});
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [isSavingAll, setIsSavingAll] = useState(false);

  // Reset unsaved drafts when active tenant changes
  useEffect(() => {
    setDraftLabels({});
  }, [targetTenantId]);

  const customLabels = useMemo(() => {
    const merged: Record<string, string> = {};
    for (const item of ENTITY_CONFIGS) {
      merged[item.code] =
        item.code in draftLabels
          ? draftLabels[item.code]
          : savedLabels[item.code] ?? "";
    }
    return merged;
  }, [draftLabels, savedLabels]);

  const changedCount = useMemo(() => {
    return ENTITY_CONFIGS.filter((item) => {
      const nextVal = normalizeCustomValue(customLabels[item.code], item.defaultLabel);
      const savedVal = normalizeCustomValue(savedLabels[item.code], item.defaultLabel);
      return nextVal !== savedVal;
    }).length;
  }, [customLabels, savedLabels]);

  const hasChanges = changedCount > 0;

  const invalidateTerminologyQueries = useCallback(
    async (tenantId: number) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["tenant-terminology", tenantId],
        }),
        queryClient.invalidateQueries({
          queryKey: TENANT_QUERY_KEYS.terminology(tenantId),
        }),
      ]);
    },
    [queryClient]
  );

  const handleLabelChange = useCallback((code: string, val: string) => {
    setDraftLabels((prev) => ({
      ...prev,
      [code]: val,
    }));
  }, []);

  const handleDiscardChanges = useCallback(() => {
    setDraftLabels({});
  }, []);

  const handleResetItem = useCallback(
    async (code: string) => {
      if (!targetTenantId) {
        toast.error("Tenant aktif tidak ditemukan.");
        return;
      }

      setSavingKey(code);
      try {
        await tenantApi.updateTerminology(targetTenantId, {
          kode_entity: code,
          label_custom: null,
        });

        setDraftLabels((prev) => {
          const next = { ...prev };
          delete next[code];
          return next;
        });

        await invalidateTerminologyQueries(targetTenantId);
        toast.success(`Terminologi ${code} dikembalikan ke default.`);
      } catch (err: unknown) {
        toast.error(getErrorMessage(err, `Gagal mereset terminologi ${code}`));
      } finally {
        setSavingKey(null);
      }
    },
    [targetTenantId, invalidateTerminologyQueries]
  );

  const handleSaveAll = useCallback(
    async (e?: React.FormEvent): Promise<boolean> => {
      if (e) e.preventDefault();
      if (!targetTenantId) {
        toast.error("Tenant aktif tidak ditemukan.");
        return false;
      }

      for (const item of ENTITY_CONFIGS) {
        const trimmed = customLabels[item.code]?.trim() ?? "";
        if (trimmed.length > MAX_TERMINOLOGY_LENGTH) {
          toast.error(
            `Label ${item.defaultLabel} maksimal ${MAX_TERMINOLOGY_LENGTH} karakter.`
          );
          return false;
        }
      }

      const items = ENTITY_CONFIGS.map((item) => ({
        kode_entity: item.code,
        label_custom: normalizeCustomValue(customLabels[item.code], item.defaultLabel),
      }));

      setIsSavingAll(true);
      try {
        await tenantApi.updateTerminologyBatch(targetTenantId, items);
        setDraftLabels({});
        await invalidateTerminologyQueries(targetTenantId);
        toast.success("Semua perubahan terminologi berhasil disimpan!");
        return true;
      } catch (err: unknown) {
        toast.error(
          getErrorMessage(err, "Gagal menyimpan perubahan terminologi")
        );
        return false;
      } finally {
        setIsSavingAll(false);
      }
    },
    [targetTenantId, customLabels, invalidateTerminologyQueries]
  );

  return {
    tenant,
    targetTenantId,
    terminology,
    isLoadingTerminology,
    terminologyError,
    refetchTerminology,
    entityConfigs: ENTITY_CONFIGS,
    savedLabels,
    customLabels,
    hasChanges,
    changedCount,
    savingKey,
    isSavingAll,
    handleLabelChange,
    handleDiscardChanges,
    handleResetItem,
    handleSaveAll,
  };
}
