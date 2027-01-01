import React, { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Building2, Globe } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCreateTenant, useUpdateTenant } from "../hooks/useTenants";
import {
  buildTenantAccessUrl,
  generateTenantSlug,
  validateSlugFormat,
} from "@/utils/tenant";
import type { TenantListItem, TenantStatus } from "../types";

export function validateTenantSlugClient(slug: string): string | null {
  const res = validateSlugFormat(slug);
  if (!res.cleanSlug) {
    return "Slug minimal 3 karakter (huruf kecil, angka, strip)";
  }
  return res.valid ? null : res.error || "Format slug tidak valid";
}

const STATUS_OPTIONS: Array<{
  value: TenantStatus;
  label: string;
  activeClass: string;
}> = [
  {
    value: "ACTIVE",
    label: "Aktif Penuh",
    activeClass:
      "bg-[#e2f6d4] text-[#336400] border-[#5ea500] dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-700",
  },
  {
    value: "TRIAL",
    label: "Masa Trial",
    activeClass:
      "bg-amber-100/80 text-amber-800 border-amber-500 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-700",
  },
  {
    value: "SUSPENDED",
    label: "Ditangguhkan",
    activeClass:
      "bg-red-50 text-red-700 border-red-400 dark:bg-red-950/60 dark:text-red-300 dark:border-red-700",
  },
];

interface TenantFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialData?: TenantListItem | null;
}

export function TenantForm({ open, onOpenChange, initialData }: TenantFormProps) {
  const isEditing = !!initialData;
  const isPlatformTenant =
    Boolean(initialData?.is_platform) || initialData?.id_tenant === 1;
  const createMutation = useCreateTenant();
  const updateMutation = useUpdateTenant();

  const [namaTenant, setNamaTenant] = useState("");
  const [slug, setSlug] = useState("");
  const [status, setStatus] = useState<TenantStatus>("ACTIVE");
  const [isSlugTouched, setIsSlugTouched] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (initialData) {
      setNamaTenant(initialData.nama_tenant);
      setSlug(initialData.slug);
      setStatus(initialData.status);
      setIsSlugTouched(true);
    } else {
      setNamaTenant("");
      setSlug("");
      setStatus("ACTIVE");
      setIsSlugTouched(false);
    }
    setValidationError(null);
  }, [initialData, open]);

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setNamaTenant(val);
    if (!isEditing && !isSlugTouched) {
      setSlug(generateTenantSlug(val));
    }
  };

  const handleSlugChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setIsSlugTouched(true);
    setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    const cleanName = namaTenant.trim();
    const cleanSlug = slug.trim().toLowerCase();

    if (cleanName.length < 3 || cleanName.length > 120) {
      setValidationError("Nama tenant harus 3-120 karakter");
      return;
    }

    if (!isPlatformTenant) {
      const slugErr = validateTenantSlugClient(cleanSlug);
      if (slugErr) {
        setValidationError(slugErr);
        return;
      }
    }

    try {
      if (isEditing && initialData) {
        await updateMutation.mutateAsync({
          id: initialData.id_tenant,
          payload: isPlatformTenant
            ? { nama_tenant: cleanName }
            : { nama_tenant: cleanName, slug: cleanSlug },
        });
      } else {
        await createMutation.mutateAsync({
          nama_tenant: cleanName,
          slug: cleanSlug,
          status,
        });
      }
      onOpenChange(false);
    } catch {
      // Error is handled in hook toast
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;
  const slugPreview = buildTenantAccessUrl(slug || "tenant");
  const slugFormatError =
    slug.length > 0 && !isPlatformTenant ? validateTenantSlugClient(slug) : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[544px]">
        <DialogHeader>
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-lg bg-sidebar-accent text-sidebar-accent-foreground flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <DialogTitle className="text-lg">
                {isEditing ? "Edit Informasi Tenant" : "Tambah Tenant Baru"}
              </DialogTitle>
              <DialogDescription className="text-xs mt-0.5">
                {isEditing
                  ? "Perbarui nama lembaga atau slug subdomain tenant."
                  : "Buat ruang multi-tenant baru beserta slug subdomain aksesnya."}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          {validationError && (
            <div className="text-xs text-destructive bg-destructive/10 border border-destructive/20 p-3 rounded-lg font-medium">
              {validationError}
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="nama_tenant" className="text-xs font-semibold">
              Nama Lembaga / Tenant <span className="text-destructive">*</span>
            </Label>
            <Input
              id="nama_tenant"
              placeholder="Contoh: Yayasan Pondok Tahfidz Al-Hikmah"
              value={namaTenant}
              onChange={handleNameChange}
              disabled={isPending}
              required
              className="h-10"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="slug" className="text-xs font-semibold">
              Slug Subdomain <span className="text-destructive">*</span>
            </Label>
            <Input
              id="slug"
              placeholder="alhikmah"
              value={slug}
              onChange={handleSlugChange}
              disabled={isPending || isPlatformTenant}
              required
              className="h-10 font-mono text-sm"
            />
            {isPlatformTenant ? (
              <p className="text-xs text-muted-foreground">
                Slug tenant platform tidak dapat diubah.
              </p>
            ) : slugFormatError ? (
              <p className="text-xs text-destructive">{slugFormatError}</p>
            ) : (
              <p className="text-xs text-[#336400] dark:text-emerald-400 flex items-center gap-1.5 font-medium">
                <Globe className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Pratinjau akses: {slugPreview.url}</span>
              </p>
            )}
          </div>

          {!isEditing && (
            <div className="space-y-2">
              <Label className="text-xs font-semibold">Status Awal Tenant</Label>
              <div className="grid grid-cols-3 gap-2">
                {STATUS_OPTIONS.map((opt) => {
                  const selected = status === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={isPending}
                      onClick={() => setStatus(opt.value)}
                      className={cn(
                        "h-9 rounded-lg border text-xs font-medium transition-colors cursor-pointer",
                        selected
                          ? cn("font-semibold", opt.activeClass)
                          : "bg-card border-border text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                      )}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <DialogFooter className="pt-4 border-t border-border gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
            >
              Batal
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isEditing ? "Simpan Perubahan" : "Buat Tenant"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
