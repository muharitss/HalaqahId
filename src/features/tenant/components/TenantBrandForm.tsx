import React, { useEffect, useState } from "react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ImageUploadField } from "@/components/ui/ImageUploadField";
import { Palette, Loader2, RotateCcw } from "lucide-react";
import { useTenantBrand, useUpdateTenantBrand } from "../hooks/useTenants";
import type { UpdateTenantBrandPayload } from "../types";
import {
  BRAND_TEXT_LIMITS,
  DEFAULT_PRIMARY_COLOR,
  DEFAULT_SECONDARY_PICKER_COLOR,
  LEGACY_DEFAULT_SECONDARY_COLOR,
  getColorPickerValue,
  getContrastForeground,
  getSafeBrandUrl,
  normalizeHexColor,
  validateTenantBrandPayload,
} from "@/utils/brand-theme";

interface TenantBrandFormProps {
  tenantId: number;
}

type PreviewKey = "logo_url" | "favicon_url" | "login_background_url";

const EMPTY_FORM: UpdateTenantBrandPayload = {
  nama_aplikasi: "",
  logo_url: "",
  favicon_url: "",
  warna_primer: "",
  warna_sekunder: "",
  copyright_text: "",
  login_background_url: "",
};

export function TenantBrandForm({ tenantId }: TenantBrandFormProps) {
  const { data: brand, isLoading, isError, refetch } = useTenantBrand(tenantId);
  const updateMutation = useUpdateTenantBrand(tenantId);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [brokenPreviews, setBrokenPreviews] = useState<Partial<Record<PreviewKey, string>>>({});
  const [form, setForm] = useState<UpdateTenantBrandPayload>(EMPTY_FORM);

  useEffect(() => {
    setValidationError(null);
    setBrokenPreviews({});
  }, [tenantId]);

  useEffect(() => {
    if (brand) {
      const normalizedSecondary = normalizeHexColor(brand.warna_sekunder);
      setForm({
        nama_aplikasi: brand.nama_aplikasi || "",
        logo_url: brand.logo_url || "",
        favicon_url: brand.favicon_url || "",
        warna_primer: normalizeHexColor(brand.warna_primer) || "",
        warna_sekunder:
          normalizedSecondary && normalizedSecondary !== LEGACY_DEFAULT_SECONDARY_COLOR
            ? normalizedSecondary
            : "",
        copyright_text: brand.copyright_text || "",
        login_background_url: brand.login_background_url || "",
      });
    }
  }, [brand]);

  const handleChange = (key: keyof UpdateTenantBrandPayload, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (validationError) {
      setValidationError(null);
    }
    if (key === "logo_url" || key === "favicon_url" || key === "login_background_url") {
      setBrokenPreviews((prev) => {
        if (!prev[key]) return prev;
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const handleResetToDefault = () => {
    setForm(EMPTY_FORM);
    setValidationError(null);
    setBrokenPreviews({});
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    const normalize = (val?: string | null) => {
      const trimmed = val?.trim();
      return trimmed ? trimmed : null;
    };

    const payload: UpdateTenantBrandPayload = {
      nama_aplikasi: normalize(form.nama_aplikasi),
      copyright_text: normalize(form.copyright_text),
      logo_url: normalize(form.logo_url),
      favicon_url: normalize(form.favicon_url),
      login_background_url: normalize(form.login_background_url),
      warna_primer: normalize(form.warna_primer),
      warna_sekunder: normalize(form.warna_sekunder),
    };

    const error = validateTenantBrandPayload(payload);
    if (error) {
      setValidationError(error);
      return;
    }

    if (payload.warna_primer) {
      payload.warna_primer = normalizeHexColor(payload.warna_primer);
    }
    if (payload.warna_sekunder) {
      payload.warna_sekunder = normalizeHexColor(payload.warna_sekunder);
    }

    try {
      await updateMutation.mutateAsync(payload);
    } catch {
      // Handled in hook toast
    }
  };

  const renderAssetPreview = (key: PreviewKey, label: string, url?: string | null, sizeClass = "w-9 h-9") => {
    const safeUrl = getSafeBrandUrl(url);
    if (!safeUrl) return null;
    const isBroken = brokenPreviews[key] === safeUrl;

    return (
      <div
        className={`${sizeClass} shrink-0 border rounded-md p-1 flex items-center justify-center bg-muted overflow-hidden`}
        title={isBroken ? `Gagal memuat ${label}` : label}
      >
        {isBroken ? (
          <span className="text-[10px] text-destructive font-semibold">!</span>
        ) : (
          <img
            src={safeUrl}
            alt={label}
            className="max-h-full max-w-full object-contain"
            onError={() =>
              setBrokenPreviews((prev) => ({
                ...prev,
                [key]: safeUrl,
              }))
            }
          />
        )}
      </div>
    );
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-12 flex justify-center items-center">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  if (isError) {
    return (
      <Card>
        <CardContent className="py-12 flex flex-col justify-center items-center gap-3 text-destructive">
          <p className="text-sm font-medium">Gagal memuat konfigurasi branding</p>
          <Button variant="outline" size="sm" onClick={() => void refetch()}>
            Coba Lagi
          </Button>
        </CardContent>
      </Card>
    );
  }

  const previewPrimary = getColorPickerValue(form.warna_primer, DEFAULT_PRIMARY_COLOR);
  const previewPrimaryFg = getContrastForeground(previewPrimary);
  const previewSecondary = normalizeHexColor(form.warna_sekunder);
  const previewSecondaryFg = previewSecondary
    ? getContrastForeground(previewSecondary)
    : undefined;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <div className="p-2 bg-primary/10 rounded-lg text-primary">
            <Palette className="w-5 h-5" />
          </div>
          <div>
            <CardTitle>Branding & Tampilan Tenant</CardTitle>
            <CardDescription>
              Kustomisasi identitas visual aplikasi untuk institusi ini
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-6">
          {validationError && (
            <div className="text-xs text-destructive bg-destructive/10 p-2.5 rounded-md font-medium">
              {validationError}
            </div>
          )}

          {/* Identitas Aplikasi */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="nama_aplikasi">Nama Aplikasi Kustom</Label>
              <Input
                id="nama_aplikasi"
                maxLength={BRAND_TEXT_LIMITS.nama_aplikasi}
                placeholder="Contoh: Portal Tahfidz Al-Hikmah"
                value={form.nama_aplikasi || ""}
                onChange={(e) => handleChange("nama_aplikasi", e.target.value)}
              />
              <p className="text-[11px] text-muted-foreground">
                Tampil pada navbar dan judul halaman web (kosongkan untuk default)
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="copyright_text">Teks Hak Cipta (Footer)</Label>
              <Input
                id="copyright_text"
                maxLength={BRAND_TEXT_LIMITS.copyright_text}
                placeholder="Contoh: © 2026 Yayasan Al-Hikmah. All rights reserved."
                value={form.copyright_text || ""}
                onChange={(e) => handleChange("copyright_text", e.target.value)}
              />
            </div>
          </div>

          {/* Logo & Asset URL */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <ImageUploadField
                label="Logo Lembaga"
                description="Upload langsung atau isi URL di bawah"
                value={form.logo_url || ""}
                onChange={(url) => handleChange("logo_url", url)}
                folder="branding-logos"
              />
              <div className="flex gap-2">
                <Input
                  id="logo_url"
                  maxLength={BRAND_TEXT_LIMITS.url}
                  placeholder="https://.../logo.png"
                  value={form.logo_url || ""}
                  onChange={(e) => handleChange("logo_url", e.target.value)}
                />
                {renderAssetPreview("logo_url", "Logo preview", form.logo_url)}
              </div>
            </div>

            <div className="space-y-2">
              <ImageUploadField
                label="Favicon"
                description="Upload langsung atau isi URL di bawah"
                value={form.favicon_url || ""}
                onChange={(url) => handleChange("favicon_url", url)}
                folder="branding-favicons"
              />
              <div className="flex gap-2">
                <Input
                  id="favicon_url"
                  maxLength={BRAND_TEXT_LIMITS.url}
                  placeholder="https://.../favicon.ico"
                  value={form.favicon_url || ""}
                  onChange={(e) => handleChange("favicon_url", e.target.value)}
                />
                {renderAssetPreview("favicon_url", "Favicon preview", form.favicon_url)}
              </div>
            </div>

            <div className="space-y-2">
              <ImageUploadField
                label="Background Login"
                description="Upload langsung atau isi URL di bawah"
                value={form.login_background_url || ""}
                onChange={(url) => handleChange("login_background_url", url)}
                folder="branding-bg"
              />
              <div className="flex gap-2">
                <Input
                  id="login_background_url"
                  maxLength={BRAND_TEXT_LIMITS.url}
                  placeholder="https://.../bg.jpg"
                  value={form.login_background_url || ""}
                  onChange={(e) => handleChange("login_background_url", e.target.value)}
                />
                {renderAssetPreview(
                  "login_background_url",
                  "Background login preview",
                  form.login_background_url,
                  "w-12 h-9"
                )}
              </div>
            </div>
          </div>

          {/* Warna Tema */}
          <div className="space-y-3 pt-2 border-t">
            <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <Palette className="w-4 h-4 text-primary" />
              Skema Warna Identitas
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="warna_primer">Warna Primer</Label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    id="warna_primer_picker"
                    className="w-10 h-10 rounded border p-0.5 cursor-pointer bg-transparent"
                    value={previewPrimary}
                    onChange={(e) => handleChange("warna_primer", e.target.value)}
                  />
                  <Input
                    id="warna_primer"
                    className="font-mono uppercase text-xs"
                    value={form.warna_primer || ""}
                    onChange={(e) => handleChange("warna_primer", e.target.value)}
                    placeholder={DEFAULT_PRIMARY_COLOR}
                  />
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Kosongkan untuk memakai warna hijau default platform
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="warna_sekunder">Warna Sekunder</Label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    id="warna_sekunder_picker"
                    className="w-10 h-10 rounded border p-0.5 cursor-pointer bg-transparent"
                    value={getColorPickerValue(
                      form.warna_sekunder,
                      DEFAULT_SECONDARY_PICKER_COLOR
                    )}
                    onChange={(e) => handleChange("warna_sekunder", e.target.value)}
                  />
                  <Input
                    id="warna_sekunder"
                    className="font-mono uppercase text-xs"
                    value={form.warna_sekunder || ""}
                    onChange={(e) => handleChange("warna_sekunder", e.target.value)}
                    placeholder="Adaptif terang/gelap (default)"
                  />
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Kosongkan agar otomatis adaptif di mode terang dan gelap
                </p>
              </div>
            </div>
          </div>

          {/* Preview Mini */}
          <div className="p-4 rounded-xl border bg-muted/40 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Preview Komponen Tema
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <div
                className="px-4 py-2 rounded-lg font-medium text-xs shadow-xs"
                style={{
                  backgroundColor: previewPrimary,
                  color: previewPrimaryFg,
                }}
              >
                Button Primer
              </div>
              <div
                className={`px-4 py-2 rounded-lg font-medium text-xs shadow-xs ${
                  previewSecondary ? "" : "bg-secondary text-secondary-foreground border"
                }`}
                style={
                  previewSecondary
                    ? {
                        backgroundColor: previewSecondary,
                        color: previewSecondaryFg,
                      }
                    : undefined
                }
              >
                Button Sekunder
              </div>
              <span className="text-xs text-foreground font-semibold">
                {form.nama_aplikasi || "Nama Aplikasi"}
              </span>
            </div>
          </div>
        </CardContent>

        <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={handleResetToDefault}
            disabled={updateMutation.isPending}
          >
            <RotateCcw className="mr-2 h-4 w-4" />
            Reset ke Default
          </Button>
          <Button type="submit" disabled={updateMutation.isPending}>
            {updateMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Simpan Konfigurasi Brand
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
