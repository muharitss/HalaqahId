import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Building2,
  Edit,
  Globe,
  Languages,
  Layers,
  Loader2,
  Palette,
  School,
  Sliders,
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { cn } from "@/lib/utils";
import { useSekolahQueryList } from "@/features/sekolah/api/queries/useSekolahQueryList";
import { buildTenantAccessUrl } from "@/utils/tenant";
import { useTenantDetail, useTenantFeatures } from "../hooks/useTenants";
import { TenantStatusBadge } from "./TenantStatusBadge";
import { TenantBrandForm } from "./TenantBrandForm";
import { TenantTerminologyForm } from "./TenantTerminologyForm";
import { TenantFeatureToggle } from "./TenantFeatureToggle";
import type { TenantListItem, TenantStatus } from "../types";

interface TenantDetailDrawerProps {
  tenant: TenantListItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: (tenant: TenantListItem) => void;
  onStatusChange: (tenant: TenantListItem, status: TenantStatus) => Promise<void>;
  isStatusPending?: boolean;
}

const STATUS_SWITCHER: Array<{
  value: TenantStatus;
  label: string;
  activeClass: string;
  idleClass: string;
}> = [
  {
    value: "ACTIVE",
    label: "Aktif",
    activeClass:
      "bg-[#e2f6d4] text-[#336400] border-[#5ea500] dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-700",
    idleClass: "text-foreground",
  },
  {
    value: "TRIAL",
    label: "Trial",
    activeClass:
      "bg-amber-100/80 text-amber-800 border-amber-500 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-700",
    idleClass: "text-amber-700 dark:text-amber-400",
  },
  {
    value: "SUSPENDED",
    label: "Ditangguhkan",
    activeClass:
      "bg-red-50 text-red-700 border-red-400 dark:bg-red-950/60 dark:text-red-300 dark:border-red-700",
    idleClass: "text-destructive",
  },
];

export function TenantDetailDrawer({
  tenant,
  open,
  onOpenChange,
  onEdit,
  onStatusChange,
  isStatusPending = false,
}: TenantDetailDrawerProps) {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("overview");

  useEffect(() => {
    if (open) {
      setActiveTab("overview");
    }
  }, [open, tenant?.id_tenant]);

  const tenantId = tenant?.id_tenant ?? 0;
  const { data: detail } = useTenantDetail(open ? tenantId : 0);
  const { data: features = [], isLoading: isLoadingFeatures } = useTenantFeatures(
    open ? tenantId : 0
  );
  const { data: schoolsData, isLoading: isLoadingSchools } = useSekolahQueryList(
    1,
    5,
    undefined,
    undefined,
    tenantId,
    { enabled: open && tenantId > 0 }
  );

  if (!tenant) return null;

  const currentStatus: TenantStatus = detail?.status ?? tenant.status;
  const isPlatform = Boolean(tenant.is_platform) || tenant.id_tenant === 1;
  const brand = detail?.brand ?? tenant.brand;
  const schools = schoolsData?.data ?? [];
  const totalSchools = detail?._count?.sekolah ?? tenant._count?.sekolah ?? 0;
  const totalUsers = detail?._count?.users ?? tenant._count?.users ?? 0;
  const accessUrl = buildTenantAccessUrl(tenant.slug);
  const createdLabel = detail?.created_at ?? tenant.created_at;
  const formattedCreated = createdLabel
    ? new Date(createdLabel).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "-";

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-[560px] flex flex-col p-0 gap-0 border-l border-border"
      >
        {/* Header */}
        <SheetHeader className="p-6 pb-4 pr-12 border-b border-border shrink-0">
          <div className="flex items-start gap-3">
            <div className="h-11 w-11 rounded-xl bg-sidebar-accent border border-primary/20 flex items-center justify-center text-sidebar-accent-foreground font-bold text-sm shrink-0 overflow-hidden">
              <BrandLogo
                src={brand?.logo_url}
                alt={tenant.nama_tenant}
                className="w-full h-full"
                fallback={tenant.nama_tenant.slice(0, 2).toUpperCase()}
              />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <SheetTitle className="text-left text-base font-bold leading-snug">
                  {tenant.nama_tenant}
                </SheetTitle>
                {isPlatform && (
                  <Badge variant="outline" className="text-[11px] px-1.5 py-0">
                    Platform
                  </Badge>
                )}
              </div>
              <SheetDescription className="flex items-center gap-2 flex-wrap text-xs">
                <code className="font-mono text-foreground/80">{tenant.slug}</code>
                <span>·</span>
                <span>#{tenant.id_tenant}</span>
                <TenantStatusBadge status={currentStatus} />
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-6">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-5">
            <TabsList className="grid grid-cols-4 w-full h-9 p-1 bg-muted/60 border border-border">
              <TabsTrigger value="overview" className="text-xs gap-1.5">
                <Layers className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Ringkasan</span>
              </TabsTrigger>
              <TabsTrigger value="brand" className="text-xs gap-1.5">
                <Palette className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Branding</span>
              </TabsTrigger>
              <TabsTrigger value="terminology" className="text-xs gap-1.5">
                <Languages className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Istilah</span>
              </TabsTrigger>
              <TabsTrigger value="features" className="text-xs gap-1.5">
                <Sliders className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Fitur</span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-5 mt-0">
              {/* 3-stat strip */}
              <div className="rounded-xl border border-border bg-muted/30 grid grid-cols-3 divide-x divide-border py-3.5">
                <div className="text-center px-2">
                  <p className="text-lg font-bold leading-tight tabular-nums">
                    {totalSchools}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">Sekolah</p>
                </div>
                <div className="text-center px-2">
                  <p className="text-lg font-bold leading-tight tabular-nums">
                    {totalUsers}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">Pengguna</p>
                </div>
                <div className="text-center px-2">
                  <p className="text-sm font-semibold leading-tight pt-0.5">
                    {formattedCreated}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">Dibuat</p>
                </div>
              </div>

              {/* Quick status switcher */}
              {!isPlatform && (
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold text-foreground">
                    Ubah Status Cepat
                  </h4>
                  <div className="grid grid-cols-3 gap-2">
                    {STATUS_SWITCHER.map((item) => {
                      const active = currentStatus === item.value;
                      return (
                        <button
                          key={item.value}
                          type="button"
                          disabled={isStatusPending || active}
                          onClick={() =>
                            void onStatusChange(
                              { ...tenant, status: currentStatus },
                              item.value
                            )
                          }
                          className={cn(
                            "h-9 rounded-lg border text-xs font-medium transition-colors flex items-center justify-center gap-1.5",
                            active
                              ? cn("font-semibold cursor-default", item.activeClass)
                              : cn(
                                  "bg-card border-border hover:bg-muted/60 cursor-pointer",
                                  item.idleClass
                                ),
                            isStatusPending && "opacity-60"
                          )}
                        >
                          {isStatusPending && active ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            item.label
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Registered Schools */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <School className="h-3.5 w-3.5 text-muted-foreground" />
                    Unit Sekolah Terdaftar ({totalSchools})
                  </h4>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      onOpenChange(false);
                      navigate("/superadmin/sekolah");
                    }}
                    className="h-7 px-2 text-xs text-primary"
                  >
                    Kelola Sekolah
                  </Button>
                </div>

                {isLoadingSchools ? (
                  <div className="space-y-2">
                    <Skeleton className="h-12 w-full rounded-lg" />
                    <Skeleton className="h-12 w-full rounded-lg" />
                  </div>
                ) : schools.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-border bg-muted/20 p-4 text-center text-xs text-muted-foreground">
                    Belum ada unit sekolah terdaftar di tenant ini.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {schools.map((sch) => (
                      <div
                        key={sch.id_sekolah}
                        className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/25 px-3 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-foreground truncate">
                            {sch.nama_sekolah}
                          </p>
                          <p className="text-[11px] text-muted-foreground truncate">
                            {[sch.kota, sch.provinsi].filter(Boolean).join(", ") ||
                              "Lokasi belum diatur"}
                          </p>
                        </div>
                        <span className="text-xs text-muted-foreground shrink-0 tabular-nums">
                          {sch._count?.santri ?? 0} santri
                        </span>
                      </div>
                    ))}
                    {totalSchools > schools.length && (
                      <p className="text-[11px] text-muted-foreground text-right">
                        +{totalSchools - schools.length} unit sekolah lainnya
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Feature flags summary */}
              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-foreground">
                  Fitur Aktif (Feature Flags)
                </h4>
                {isLoadingFeatures ? (
                  <div className="flex flex-wrap gap-2">
                    <Skeleton className="h-7 w-28 rounded-full" />
                    <Skeleton className="h-7 w-24 rounded-full" />
                    <Skeleton className="h-7 w-32 rounded-full" />
                  </div>
                ) : features.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    Menggunakan konfigurasi fitur bawaan platform.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {features.slice(0, 8).map((feat) => (
                      <span
                        key={feat.feature_code}
                        className={cn(
                          "inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-medium",
                          feat.enabled
                            ? "bg-[#e2f6d4] text-[#336400] dark:bg-emerald-950/60 dark:text-emerald-300"
                            : "bg-muted text-muted-foreground border border-border"
                        )}
                      >
                        {feat.feature_code} · {feat.enabled ? "Aktif" : "Nonaktif"}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* System info */}
              <div className="rounded-lg border border-border bg-muted/25 p-3.5 space-y-2 text-xs">
                <div className="flex items-center gap-1.5 font-semibold text-foreground">
                  <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>Informasi Akses & Branding</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Globe className="h-3.5 w-3.5 shrink-0" />
                  <span className="font-mono text-foreground truncate">
                    {accessUrl.url}
                  </span>
                </div>
                <p className="text-muted-foreground">
                  Nama aplikasi:{" "}
                  <span className="text-foreground font-medium">
                    {brand?.nama_aplikasi || tenant.nama_tenant}
                  </span>
                  {brand?.warna_primer && (
                    <>
                      {" "}
                      · Warna primer:{" "}
                      <span className="font-mono text-foreground">
                        {brand.warna_primer}
                      </span>
                    </>
                  )}
                </p>
              </div>
            </TabsContent>

            <TabsContent value="brand" className="mt-0">
              <TenantBrandForm tenantId={tenant.id_tenant} />
            </TabsContent>

            <TabsContent value="terminology" className="mt-0">
              <TenantTerminologyForm tenantId={tenant.id_tenant} />
            </TabsContent>

            <TabsContent value="features" className="mt-0">
              <TenantFeatureToggle tenantId={tenant.id_tenant} />
            </TabsContent>
          </Tabs>
        </div>

        {/* Sticky Footer */}
        <div className="p-4 px-6 border-t border-border bg-card flex items-center justify-between gap-3 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onEdit({ ...tenant, status: currentStatus })}
            className="gap-1.5"
          >
            <Edit className="h-3.5 w-3.5" />
            Edit Info
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => {
              onOpenChange(false);
              navigate(`/superadmin/tenants/${tenant.id_tenant}`);
            }}
            className="flex-1 gap-1.5"
          >
            <span>Buka Halaman Konfigurasi</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
