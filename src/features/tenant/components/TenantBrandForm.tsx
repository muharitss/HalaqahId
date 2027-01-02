import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { ImageUploadField } from "@/components/ui/ImageUploadField";
import { Palette, Loader2, RotateCcw } from "lucide-react";
import { useTenantBrand, useUpdateTenantBrand } from "../hooks/useTenants";
import type { UpdateTenantBrandPayload } from "../types";
import {
  BRAND_TEXT_LIMITS,
  DEFAULT_PRIMARY_COLOR,
  DEFAULT_SECONDARY_PICKER_COLOR,
  LEGACY_DEFAULT_SECONDARY_COLOR,
  getBrandAccentColors,
  getColorPickerValue,
  getContrastForeground,
  getSafeBrandUrl,
  normalizeHexColor,
  validateTenantBrandPayload,
} from "@/utils/brand-theme";
import { useThemeStore } from "@/store/useThemeStore";

export interface TenantBrandDirtyActions {
  isDirty: boolean;
  isSaving: boolean;
  hasValidationError: boolean;
  discard: () => void;
  resetToDefault: () => void;
  save: () => Promise<boolean>;
}

interface TenantBrandFormProps {
  tenantId: number;
  hideFooter?: boolean;
  isOnline?: boolean;
  onDirtyStateChange?: (state: TenantBrandDirtyActions) => void;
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

function normalizeFormSnapshot(values: UpdateTenantBrandPayload): UpdateTenantBrandPayload {
  return {
    nama_aplikasi: (values.nama_aplikasi || "").trim(),
    logo_url: (values.logo_url || "").trim(),
    favicon_url: (values.favicon_url || "").trim(),
    warna_primer: (values.warna_primer || "").trim().toLowerCase(),
    warna_sekunder: (values.warna_sekunder || "").trim().toLowerCase(),
    copyright_text: (values.copyright_text || "").trim(),
    login_background_url: (values.login_background_url || "").trim(),
  };
}

function areBrandFormsEqual(
  a: UpdateTenantBrandPayload,
  b: UpdateTenantBrandPayload
): boolean {
  const na = normalizeFormSnapshot(a);
  const nb = normalizeFormSnapshot(b);
  return (
    na.nama_aplikasi === nb.nama_aplikasi &&
    na.logo_url === nb.logo_url &&
    na.favicon_url === nb.favicon_url &&
    na.warna_primer === nb.warna_primer &&
    na.warna_sekunder === nb.warna_sekunder &&
    na.copyright_text === nb.copyright_text &&
    na.login_background_url === nb.login_background_url
  );
}

function TenantBrandSkeleton() {
  return (
    <div className="space-y-5">
      <Card>
        <CardHeader className="space-y-2">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-10 w-full rounded-md" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-10 w-full rounded-md" />
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="space-y-2">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-4 w-80 max-w-full" />
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Skeleton className="h-44 w-full rounded-xl" />
          <Skeleton className="h-44 w-full rounded-xl" />
          <Skeleton className="h-44 w-full rounded-xl" />
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="space-y-2">
          <Skeleton className="h-5 w-52" />
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Skeleton className="h-10 w-full rounded-md" />
            <Skeleton className="h-10 w-full rounded-md" />
          </div>
          <Skeleton className="h-24 w-full rounded-xl" />
        </CardContent>
      </Card>
    </div>
  );
}

export function TenantBrandForm({
  tenantId,
  hideFooter = false,
  isOnline = true,
  onDirtyStateChange,
}: TenantBrandFormProps) {
  const effectiveTheme = useThemeStore((state) => state.effectiveTheme);
  const { data: brand, isLoading, isError, refetch } = useTenantBrand(tenantId);
  const updateMutation = useUpdateTenantBrand(tenantId);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [brokenPreviews, setBrokenPreviews] = useState<Partial<Record<PreviewKey, string>>>({});
  const [initialForm, setInitialForm] = useState<UpdateTenantBrandPayload>(EMPTY_FORM);
  const [form, setForm] = useState<UpdateTenantBrandPayload>(EMPTY_FORM);

  useEffect(() => {
    setValidationError(null);
    setBrokenPreviews({});
  }, [tenantId]);

  useEffect(() => {
    if (brand) {
      const normalizedSecondary = normalizeHexColor(brand.warna_sekunder);
      const snapshot: UpdateTenantBrandPayload = {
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
      };
      setInitialForm(snapshot);
      setForm(snapshot);
    }
  }, [brand]);

  const isDirty = useMemo(() => !areBrandFormsEqual(form, initialForm), [form, initialForm]);
  const isDefault = useMemo(() => areBrandFormsEqual(form, EMPTY_FORM), [form]);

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

  const handleDiscard = useCallback(() => {
    setForm(initialForm);
    setValidationError(null);
    setBrokenPreviews({});
  }, [initialForm]);

  const handleResetToDefault = useCallback(() => {
    setForm(EMPTY_FORM);
    setValidationError(null);
    setBrokenPreviews({});
  }, []);

  const submitBrand = useCallback(async (): Promise<boolean> => {
    if (!isOnline) return false;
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
      return false;
    }

    if (payload.warna_primer) {
      payload.warna_primer = normalizeHexColor(payload.warna_primer);
    }
    if (payload.warna_sekunder) {
      payload.warna_sekunder = normalizeHexColor(payload.warna_sekunder);
    }

    try {
      await updateMutation.mutateAsync(payload);
      setInitialForm({
        nama_aplikasi: payload.nama_aplikasi || "",
        copyright_text: payload.copyright_text || "",
        logo_url: payload.logo_url || "",
        favicon_url: payload.favicon_url || "",
        login_background_url: payload.login_background_url || "",
        warna_primer: payload.warna_primer || "",
        warna_sekunder: payload.warna_sekunder || "",
      });
      return true;
    } catch {
      // Handled in hook toast
      return false;
    }
  }, [form, isOnline, updateMutation]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitBrand();
  };

  // Expose dirty state and stable action wrappers to parent Settings shell
  const discardRef = useRef(handleDiscard);
  const resetRef = useRef(handleResetToDefault);
  const saveRef = useRef(submitBrand);
  const callbackRef = useRef(onDirtyStateChange);

  useEffect(() => {
    discardRef.current = handleDiscard;
    resetRef.current = handleResetToDefault;
    saveRef.current = submitBrand;
    callbackRef.current = onDirtyStateChange;
  });

  const stableDiscard = useCallback(() => discardRef.current(), []);
  const stableReset = useCallback(() => resetRef.current(), []);
  const stableSave = useCallback(() => saveRef.current(), []);

  const hasValidationError = Boolean(validationError);
  const isSaving = updateMutation.isPending;

  useEffect(() => {
    callbackRef.current?.({
      isDirty,
      isSaving,
      hasValidationError,
      discard: stableDiscard,
      resetToDefault: stableReset,
      save: stableSave,
    });
  }, [isDirty, isSaving, hasValidationError, stableDiscard, stableReset, stableSave]);

  const renderAssetPreview = (
    key: PreviewKey,
    label: string,
    url?: string | null,
    sizeClass = "w-9 h-9"
  ) => {
    const safeUrl = getSafeBrandUrl(url);
    if (!safeUrl) return null;
    const isBroken = brokenPreviews[key] === safeUrl;

    return (
      <div
        className={`${sizeClass} shrink-0 border border-border rounded-md p-1 flex items-center justify-center bg-muted overflow-hidden`}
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
    return <TenantBrandSkeleton />;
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
  const previewAccent = getBrandAccentColors(previewPrimary);
  const previewSidebarBg = effectiveTheme === "dark" ? previewAccent.darkBg : previewAccent.lightBg;
  const previewSidebarFg = effectiveTheme === "dark" ? previewAccent.darkFg : previewAccent.lightFg;
  const previewSecondary = normalizeHexColor(form.warna_sekunder);
  const previewSecondaryFg = previewSecondary
    ? getContrastForeground(previewSecondary)
    : undefined;

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {validationError && (
        <div
          role="alert"
          className="text-xs text-destructive bg-destructive/10 border border-destructive/30 px-3.5 py-2.5 rounded-lg font-medium"
        >
          {validationError}
        </div>
      )}

      {/* Card 1: Identitas Aplikasi */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Identitas Aplikasi</CardTitle>
          <CardDescription className="max-w-[65ch]">
            Nama aplikasi dan hak cipta footer yang ditampilkan pada portal white-label tenant.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="nama_aplikasi">Nama Aplikasi Kustom</Label>
            <Input
              id="nama_aplikasi"
              maxLength={BRAND_TEXT_LIMITS.nama_aplikasi}
              placeholder="Contoh: Portal Tahfidz Al-Hikmah"
              value={form.nama_aplikasi || ""}
              onChange={(e) => handleChange("nama_aplikasi", e.target.value)}
              className="h-10"
            />
            <p className="text-xs text-muted-foreground">
              Tampil pada sidebar dan judul tab browser (kosongkan untuk default).
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="copyright_text">Teks Hak Cipta Footer</Label>
            <Input
              id="copyright_text"
              maxLength={BRAND_TEXT_LIMITS.copyright_text}
              placeholder="Contoh: © 2027 Yayasan Al-Hikmah."
              value={form.copyright_text || ""}
              onChange={(e) => handleChange("copyright_text", e.target.value)}
              className="h-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Card 2: Aset Visual White-Label */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Aset Visual White-Label</CardTitle>
          <CardDescription className="max-w-[65ch]">
            Tampil pada sidebar, tab browser, dan halaman masuk portal. Perubahan baru tersimpan saat Anda menekan Simpan Konfigurasi Brand.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
        </CardContent>
      </Card>

      {/* Card 3: Skema Warna Identitas & Pratinjau */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Palette className="h-4 w-4 text-primary shrink-0" />
              <CardTitle className="text-base">
                Skema Warna Identitas &amp; Pratinjau
              </CardTitle>
            </div>
            <Badge
              variant="outline"
              className="text-xs border-transparent bg-sidebar-accent text-sidebar-accent-foreground font-semibold"
            >
              Pratinjau Langsung
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="warna_primer">Warna Primer</Label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  id="warna_primer_picker"
                  aria-label="Pilih warna primer"
                  className="w-10 h-10 rounded-md border border-border p-0.5 cursor-pointer bg-transparent shrink-0"
                  value={previewPrimary}
                  onChange={(e) => handleChange("warna_primer", e.target.value)}
                />
                <Input
                  id="warna_primer"
                  className="font-mono uppercase text-xs h-10"
                  value={form.warna_primer || ""}
                  onChange={(e) => handleChange("warna_primer", e.target.value)}
                  placeholder={DEFAULT_PRIMARY_COLOR}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Kosongkan untuk memakai hijau default platform ({DEFAULT_PRIMARY_COLOR}).
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="warna_sekunder">Warna Sekunder</Label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  id="warna_sekunder_picker"
                  aria-label="Pilih warna sekunder"
                  className="w-10 h-10 rounded-md border border-border p-0.5 cursor-pointer bg-transparent shrink-0"
                  value={getColorPickerValue(
                    form.warna_sekunder,
                    DEFAULT_SECONDARY_PICKER_COLOR
                  )}
                  onChange={(e) => handleChange("warna_sekunder", e.target.value)}
                />
                <Input
                  id="warna_sekunder"
                  className="font-mono uppercase text-xs h-10"
                  value={form.warna_sekunder || ""}
                  onChange={(e) => handleChange("warna_sekunder", e.target.value)}
                  placeholder="Adaptif terang/gelap (default)"
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Kosongkan agar otomatis adaptif pada mode terang dan gelap.
              </p>
            </div>
          </div>

          {/* Preview Mini — sentence-case header per DESIGN.md */}
          <div className="p-4 rounded-xl border border-border bg-muted/30 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-foreground">
                Pratinjau Elemen Antarmuka
              </p>
              <span className="text-xs font-medium text-muted-foreground">
                {form.nama_aplikasi?.trim() || "HalaqahId"}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div
                className="px-4 py-2 rounded-md font-medium text-xs shadow-xs"
                style={{
                  backgroundColor: previewPrimary,
                  color: previewPrimaryFg,
                }}
              >
                Tombol Primer
              </div>
              <div
                className={`px-4 py-2 rounded-md font-medium text-xs shadow-xs ${
                  previewSecondary ? "" : "bg-secondary text-secondary-foreground border border-border"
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
                Tombol Sekunder
              </div>
              <div
                className="px-3.5 py-2 rounded-md font-medium text-xs"
                style={{
                  backgroundColor: previewSidebarBg,
                  color: previewSidebarFg,
                }}
              >
                Menu Sidebar Aktif
              </div>
            </div>
          </div>
        </CardContent>

        {hideFooter ? (
          <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
            <p className="text-xs text-muted-foreground">
              Perubahan diterapkan ke portal web &amp; halaman login tenant setelah disimpan.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleResetToDefault}
              disabled={isSaving || isDefault}
              className="gap-1.5"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset ke Default
            </Button>
          </CardFooter>
        ) : (
          <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={handleResetToDefault}
              disabled={isSaving || isDefault}
            >
              <RotateCcw className="mr-2 h-4 w-4" />
              Reset ke Default
            </Button>
            <Button type="submit" disabled={!isDirty || isSaving || !isOnline}>
              {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Simpan Konfigurasi Brand
            </Button>
          </CardFooter>
        )}
      </Card>
    </form>
  );
}
