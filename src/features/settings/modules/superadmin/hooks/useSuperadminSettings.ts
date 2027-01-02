import { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { systemSettingsService } from "@/features/settings/api/services/systemSettingsService";
import { toast } from "sonner";
import { landingService, seoService } from "@/features/landing/api";
import { getErrorMessage } from "@/utils/error";
import type {
  LandingSection,
  RedirectRule,
  SuperadminFormErrors,
} from "../types/superadmin.types";
import {
  buildDirtySettingsPayload,
  getDirtyFormTabs,
  getDirtySettingKeys,
  normalizeSettingsSnapshot,
  validateRedirectInput,
  validateSuperadminSettings,
} from "../utils/superadmin-settings.utils";

export type { LandingSection, RedirectRule };

function mapSettingsResponse(
  items: Array<{ key: string; value: string }>
): Record<string, string> {
  const dataMap: Record<string, string> = {};
  for (const item of items) {
    dataMap[item.key] = item.value;
  }
  return normalizeSettingsSnapshot(dataMap);
}

export function useSuperadminSettings() {
  const navigate = useNavigate();
  const [initialFormData, setInitialFormData] = useState<Record<string, string>>({});
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [formErrors, setFormErrors] = useState<SuperadminFormErrors>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showOpenaiKey, setShowOpenaiKey] = useState(false);
  const [showWaKey, setShowWaKey] = useState(false);
  const [showSmtpPassword, setShowSmtpPassword] = useState(false);

  // --- Redirects State ---
  const [redirects, setRedirects] = useState<RedirectRule[]>([]);
  const [fromPath, setFromPath] = useState("");
  const [toPath, setToPath] = useState("");
  const [statusCode, setStatusCode] = useState("301");
  const [editingRedirectId, setEditingRedirectId] = useState<number | null>(null);
  const [savingRedirect, setSavingRedirect] = useState(false);

  // --- Landing Sections State ---
  const [landingSections, setLandingSections] = useState<LandingSection[]>([]);
  const [editingSectionKey, setEditingSectionKey] = useState<string | null>(null);
  const [savingSection, setSavingSection] = useState(false);
  const [togglingSectionKey, setTogglingSectionKey] = useState<string | null>(null);
  const [sectTitle, setSectTitle] = useState("");
  const [sectSubtitle, setSectSubtitle] = useState("");
  const [sectActive, setSectActive] = useState(true);
  const [sectOrder, setSectOrder] = useState("0");

  const dirtyKeys = useMemo(
    () => getDirtySettingKeys(formData, initialFormData),
    [formData, initialFormData]
  );
  const dirtyTabs = useMemo(() => getDirtyFormTabs(dirtyKeys), [dirtyKeys]);
  const isDirty = dirtyKeys.length > 0;

  const fetchSettings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await systemSettingsService.getSettings();
      if (res.success && res.data) {
        const normalized = mapSettingsResponse(res.data);
        setInitialFormData(normalized);
        setFormData(normalized);
        setFormErrors({});
      } else {
        toast.error("Gagal memuat pengaturan sistem.");
      }
    } catch (error) {
      toast.error(getErrorMessage(error, "Terjadi kesalahan saat memuat pengaturan."));
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchRedirects = useCallback(async () => {
    try {
      const res = await seoService.getRedirects();
      if (res && res.success) {
        setRedirects(Array.isArray(res.data) ? res.data : []);
      }
    } catch {
      toast.error("Gagal memuat daftar pengalihan URL.");
    }
  }, []);

  const fetchLandingSections = useCallback(async () => {
    try {
      const res = await landingService.getAdminSections();
      if (res && res.success) {
        setLandingSections(Array.isArray(res.data) ? res.data : []);
      }
    } catch {
      toast.error("Gagal memuat daftar seksi landing page.");
    }
  }, []);

  useEffect(() => {
    void fetchSettings();
    void fetchRedirects();
    void fetchLandingSections();
  }, [fetchSettings, fetchRedirects, fetchLandingSections]);

  const handleInputChange = useCallback((key: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [key]: value,
    }));
    setFormErrors((prev) => {
      if (!(key in prev)) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }, []);

  const handleDiscardChanges = useCallback(() => {
    setFormData(initialFormData);
    setFormErrors({});
  }, [initialFormData]);

  const saveSettings = useCallback(async (): Promise<boolean> => {
    if (dirtyKeys.length === 0) return true;

    const validationErrors = validateSuperadminSettings(formData, dirtyKeys);
    if (Object.keys(validationErrors).length > 0) {
      setFormErrors(validationErrors);
      toast.error("Periksa kembali kolom yang masih belum valid.");
      return false;
    }

    setSaving(true);
    try {
      const payload = buildDirtySettingsPayload(formData, dirtyKeys);
      const res = await systemSettingsService.updateSettings(payload);
      if (res.success) {
        toast.success("Pengaturan sistem berhasil diperbarui.");
        if (res.data) {
          const normalized = mapSettingsResponse(res.data);
          setInitialFormData(normalized);
          setFormData(normalized);
        } else {
          setInitialFormData(formData);
        }
        setFormErrors({});
        return true;
      }
      toast.error("Gagal menyimpan pengaturan.");
      return false;
    } catch (error) {
      toast.error(getErrorMessage(error, "Terjadi kesalahan saat menyimpan pengaturan."));
      return false;
    } finally {
      setSaving(false);
    }
  }, [dirtyKeys, formData]);

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      void saveSettings();
    },
    [saveSettings]
  );

  // --- Redirect Handlers ---
  const handleSaveRedirect = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationError = validateRedirectInput(fromPath, toPath);
    if (validationError) {
      toast.error(validationError);
      return;
    }

    setSavingRedirect(true);
    try {
      const parsedStatus = Number.parseInt(statusCode, 10);
      const safeStatus = Number.isInteger(parsedStatus) ? parsedStatus : 301;
      if (editingRedirectId) {
        await seoService.updateRedirect(editingRedirectId, {
          from_path: fromPath.trim(),
          to_path: toPath.trim(),
          status_code: safeStatus,
        });
        toast.success("Redireksi berhasil diperbarui.");
      } else {
        await seoService.createRedirect({
          from_path: fromPath.trim(),
          to_path: toPath.trim(),
          status_code: safeStatus,
        });
        toast.success("Redireksi baru berhasil dibuat.");
      }
      setFromPath("");
      setToPath("");
      setStatusCode("301");
      setEditingRedirectId(null);
      await fetchRedirects();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Gagal menyimpan redireksi."));
    } finally {
      setSavingRedirect(false);
    }
  };

  const handleDeleteRedirect = async (id: number) => {
    try {
      await seoService.deleteRedirect(id);
      toast.success("Redireksi berhasil dihapus.");
      if (editingRedirectId === id) {
        setEditingRedirectId(null);
        setFromPath("");
        setToPath("");
        setStatusCode("301");
      }
      await fetchRedirects();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Gagal menghapus redireksi."));
    }
  };

  const handleEditRedirectClick = (red: RedirectRule) => {
    setEditingRedirectId(red.id_redirect);
    setFromPath(red.from_path);
    setToPath(red.to_path);
    setStatusCode(red.status_code.toString());
  };

  // --- Landing Section Handlers ---
  const handleEditSection = (section: LandingSection) => {
    setEditingSectionKey(section.section_key);
    setSectTitle(section.title || "");
    setSectSubtitle(section.subtitle || "");
    setSectActive(section.is_active);
    setSectOrder(section.order.toString());
  };

  const handleSaveSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSectionKey) return;

    setSavingSection(true);
    try {
      const parsedOrder = Number.parseInt(sectOrder, 10);
      await landingService.updateAdminSection(editingSectionKey, {
        title: sectTitle,
        subtitle: sectSubtitle,
        is_active: sectActive,
        order: Number.isFinite(parsedOrder) ? parsedOrder : 0,
      });
      toast.success("Seksi landing page berhasil diperbarui.");
      setEditingSectionKey(null);
      await fetchLandingSections();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Gagal menyimpan seksi landing page."));
    } finally {
      setSavingSection(false);
    }
  };

  const handleToggleSectionActive = async (
    section: LandingSection,
    nextActive: boolean
  ) => {
    setTogglingSectionKey(section.section_key);
    try {
      await landingService.updateAdminSection(section.section_key, {
        title: section.title ?? "",
        subtitle: section.subtitle ?? "",
        is_active: nextActive,
        order: section.order,
      });
      toast.success(
        nextActive
          ? `Seksi "${section.section_key}" diaktifkan.`
          : `Seksi "${section.section_key}" dinonaktifkan.`
      );
      await fetchLandingSections();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Gagal mengubah status seksi."));
    } finally {
      setTogglingSectionKey(null);
    }
  };

  return {
    navigate,
    initialFormData,
    formData,
    formErrors,
    dirtyKeys,
    dirtyTabs,
    isDirty,
    loading,
    saving,
    showOpenaiKey,
    setShowOpenaiKey,
    showWaKey,
    setShowWaKey,
    showSmtpPassword,
    setShowSmtpPassword,
    redirects,
    fromPath,
    setFromPath,
    toPath,
    setToPath,
    statusCode,
    setStatusCode,
    editingRedirectId,
    setEditingRedirectId,
    savingRedirect,
    landingSections,
    editingSectionKey,
    setEditingSectionKey,
    savingSection,
    togglingSectionKey,
    sectTitle,
    setSectTitle,
    sectSubtitle,
    setSectSubtitle,
    sectActive,
    setSectActive,
    sectOrder,
    setSectOrder,
    handleInputChange,
    handleDiscardChanges,
    saveSettings,
    handleSubmit,
    handleSaveRedirect,
    handleDeleteRedirect,
    handleEditRedirectClick,
    handleSaveSection,
    handleEditSection,
    handleToggleSectionActive,
  };
}
