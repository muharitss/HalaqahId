import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { systemSettingsService } from "@/features/settings/api/services/systemSettingsService";
import { toast } from "sonner";
import { landingService, seoService } from "@/features/landing/api";
import { getErrorMessage } from "@/utils/error";
import type { LandingSection, RedirectRule } from "../types/superadmin.types";

export type { LandingSection, RedirectRule };

export function useSuperadminSettings() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState<Record<string, string>>({});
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
  const [sectTitle, setSectTitle] = useState("");
  const [sectSubtitle, setSectSubtitle] = useState("");
  const [sectActive, setSectActive] = useState(true);
  const [sectOrder, setSectOrder] = useState("0");

  useEffect(() => {
    void fetchSettings();
    void fetchRedirects();
    void fetchLandingSections();
  }, []);

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const res = await systemSettingsService.getSettings();
      if (res.success && res.data) {
        const dataMap: Record<string, string> = {};
        res.data.forEach((item) => {
          dataMap[item.key] = item.value;
        });
        setFormData(dataMap);
      } else {
        toast.error("Gagal memuat pengaturan sistem.");
      }
    } catch (error) {
      toast.error(getErrorMessage(error, "Terjadi kesalahan"));
    } finally {
      setLoading(false);
    }
  };

  const fetchRedirects = async () => {
    try {
      const res = await seoService.getRedirects();
      if (res && res.success) {
        setRedirects(res.data);
      }
    } catch {
      console.error("Gagal memuat pengalihan URL");
    }
  };

  const fetchLandingSections = async () => {
    try {
      const res = await landingService.getAdminSections();
      if (res && res.success) {
        setLandingSections(res.data);
      }
    } catch {
      console.error("Gagal memuat section landing page");
    }
  };

  const handleInputChange = (key: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await systemSettingsService.updateSettings(formData);
      if (res.success) {
        toast.success("Pengaturan sistem berhasil diperbarui!");
        if (res.data) {
          const dataMap: Record<string, string> = {};
          res.data.forEach((item) => {
            dataMap[item.key] = item.value;
          });
          setFormData(dataMap);
        }
      } else {
        toast.error("Gagal menyimpan pengaturan.");
      }
    } catch (error) {
      toast.error(getErrorMessage(error, "Terjadi kesalahan"));
    } finally {
      setSaving(false);
    }
  };

  // --- Redirect Handlers ---
  const handleSaveRedirect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fromPath || !toPath) return;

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
        toast.success("Redireksi berhasil diperbarui!");
      } else {
        await seoService.createRedirect({
          from_path: fromPath.trim(),
          to_path: toPath.trim(),
          status_code: safeStatus,
        });
        toast.success("Redireksi baru berhasil dibuat!");
      }
      setFromPath("");
      setToPath("");
      setStatusCode("301");
      setEditingRedirectId(null);
      await fetchRedirects();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Gagal menyimpan redireksi"));
    } finally {
      setSavingRedirect(false);
    }
  };

  const handleDeleteRedirect = async (id: number) => {
    try {
      await seoService.deleteRedirect(id);
      toast.success("Redireksi berhasil dihapus");
      await fetchRedirects();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Gagal menghapus redireksi"));
    }
  };

  // --- Redirect Handlers ---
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
      toast.success("Section landing page berhasil diperbarui!");
      setEditingSectionKey(null);
      await fetchLandingSections();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Gagal menyimpan section landing page"));
    } finally {
      setSavingSection(false);
    }
  };

  return {
    navigate,
    formData,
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
    sectTitle,
    setSectTitle,
    sectSubtitle,
    setSectSubtitle,
    sectActive,
    setSectActive,
    sectOrder,
    setSectOrder,
    handleInputChange,
    handleSubmit,
    handleSaveRedirect,
    handleDeleteRedirect,
    handleEditRedirectClick,
    handleSaveSection,
    handleEditSection,
  };
}
