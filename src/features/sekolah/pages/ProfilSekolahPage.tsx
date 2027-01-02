import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import {
  Building2,
  MapPin,
  UserCheck,
  SlidersHorizontal,
  AlertCircle,
  RefreshCw,
  Info,
  WifiOff,
  Eye,
  EyeOff,
  Copy,
  Check,
  ExternalLink,
  RotateCcw,
  Lock,
  Loader2,
  ArrowRight,
} from "lucide-react";
import { toast } from "sonner";
import axiosClient from "@/lib/axiosClient";
import { useProfilSekolah } from "../hooks/useProfilSekolah";
import {
  buildProfilSekolahDefaultValues,
  buildPublicDisplayUrl,
  calculateSekolahCompleteness,
  formatSekolahAddress,
  getSekolahProfilePermissions,
  JENJANG_SUGGESTIONS,
  JENIS_LEMBAGA_NONE_VALUE,
  maskDisplayToken,
  profilSekolahRedesignSchema,
  SCHOOL_TIMEZONE_OPTIONS,
  type ProfilSekolahRedesignValues,
} from "../utils/sekolah.utils";
import { JENIS_LEMBAGA_OPTIONS, type JenisLembaga, type Sekolah } from "@/types/domain/sekolah";
import { useTerminology } from "@/hooks/useTerminology";
import { Term } from "@/components/ui/Term";
import { useAuthStore } from "@/store/useAuthStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { ImageUploadField } from "@/components/ui/ImageUploadField";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  SettingsDetailLayout,
  UnsavedChangesBar,
  type SettingsNavItem,
  type SettingsRelatedLink,
} from "@/features/settings/components";
import { useOnlineStatus } from "@/features/settings/hooks/useOnlineStatus";
import { useUnsavedChangesGuard } from "@/features/settings/hooks/useUnsavedChangesGuard";
import { cn } from "@/lib/utils";

type SekolahTabId = "identitas" | "alamat-kontak" | "pimpinan-profil" | "operasional";
const VALID_TABS: SekolahTabId[] = [
  "identitas",
  "alamat-kontak",
  "pimpinan-profil",
  "operasional",
];

interface MushafOption {
  id_mushaf: number;
  kode_mushaf: string;
  nama_mushaf: string;
  total_halaman: number;
  baris_per_halaman: number;
}

const MUSHAF_NONE_VALUE = "__NONE__";

function buildDefaults(sekolah: Sekolah): ProfilSekolahRedesignValues {
  const base = buildProfilSekolahDefaultValues(sekolah);
  return {
    ...base,
    timezone: sekolah.timezone || "Asia/Jakarta",
    default_mushaf_id: sekolah.default_mushaf_id ? String(sekolah.default_mushaf_id) : "",
    slug: sekolah.slug || "",
  };
}

function getTabForField(field: string): SekolahTabId {
  if (
    ["nama_sekolah", "nama_singkat", "jenis_lembaga", "jenjang", "logo_url"].includes(field)
  ) {
    return "identitas";
  }
  if (
    [
      "email",
      "no_telepon",
      "whatsapp",
      "alamat",
      "kelurahan",
      "kecamatan",
      "kota",
      "provinsi",
      "kode_pos",
      "negara",
    ].includes(field)
  ) {
    return "alamat-kontak";
  }
  if (
    ["kepala_sekolah", "jabatan_kepala", "foto_kepala_url", "deskripsi", "visi", "misi"].includes(
      field
    )
  ) {
    return "pimpinan-profil";
  }
  return "operasional";
}

function SekolahSkeleton() {
  return (
    <div className="w-full space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <Skeleton className="h-16 w-full rounded-xl" />
      <div className="flex flex-col md:flex-row gap-6">
        <div className="hidden md:flex flex-col gap-2 w-[220px] shrink-0">
          <Skeleton className="h-9 w-full rounded-lg" />
          <Skeleton className="h-9 w-full rounded-lg" />
          <Skeleton className="h-9 w-full rounded-lg" />
          <Skeleton className="h-9 w-full rounded-lg" />
        </div>
        <div className="flex-1 space-y-5 max-w-3xl">
          <Skeleton className="h-44 w-full rounded-xl" />
          <Skeleton className="h-72 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}

export default function ProfilSekolahPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const isOnline = useOnlineStatus();
  const labelSekolah = useTerminology("SEKOLAH");
  const userRole = useAuthStore((s) => s.user?.role);
  const {
    canEditGeneralProfile,
    canEditSensitiveFields,
    isKoordinatorScoped,
  } = getSekolahProfilePermissions(userRole);

  const {
    sekolah,
    loading,
    isError,
    error,
    hasSchool,
    saving,
    rotatingToken,
    updateProfileWithError,
    rotateDisplayToken,
    refetch,
  } = useProfilSekolah();

  const rawTab = searchParams.get("tab") as SekolahTabId | null;
  const activeTab: SekolahTabId =
    rawTab && VALID_TABS.includes(rawTab) ? rawTab : "identitas";

  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [revealToken, setRevealToken] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [rotateDialogOpen, setRotateDialogOpen] = useState(false);
  const [conflictBanner, setConflictBanner] = useState<string | null>(null);
  const [confirmSensitive, setConfirmSensitive] = useState<{
    open: boolean;
    emailChanged: boolean;
    slugChanged: boolean;
    oldEmail: string;
    newEmail: string;
    oldSlug: string;
    newSlug: string;
  } | null>(null);

  const { data: mushafOptions = [] } = useQuery<MushafOption[]>({
    queryKey: ["quran-mushaf-list"],
    queryFn: async () => {
      const res = await axiosClient.get("/quran/mushaf");
      return res.data?.data ?? [];
    },
    staleTime: 1000 * 60 * 60,
  });

  const form = useForm<ProfilSekolahRedesignValues>({
    resolver: zodResolver(profilSekolahRedesignSchema),
    mode: "onChange",
    defaultValues: {
      nama_sekolah: "",
      nama_singkat: "",
      email: "",
      no_telepon: "",
      whatsapp: "",
      logo_url: "",
      alamat: "",
      kelurahan: "",
      kecamatan: "",
      kota: "",
      provinsi: "",
      kode_pos: "",
      negara: "Indonesia",
      kepala_sekolah: "",
      jabatan_kepala: "",
      foto_kepala_url: "",
      jenis_lembaga: "",
      jenjang: "",
      deskripsi: "",
      visi: "",
      misi: "",
      timezone: "Asia/Jakarta",
      default_mushaf_id: "",
      slug: "",
    },
  });

  useEffect(() => {
    if (!sekolah) return;
    form.reset(buildDefaults(sekolah));
    setConflictBanner(null);
  }, [sekolah, form]);

  const setActiveTab = (tab: string) => {
    const valid = VALID_TABS.includes(tab as SekolahTabId) ? tab : "identitas";
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set("tab", valid);
      return next;
    });
  };

  const commitSave = async (): Promise<boolean> => {
    if (!sekolah || !canEditGeneralProfile || !isOnline) return false;
    const values = form.getValues();
    const trim = (v?: string) => (v !== undefined ? v.trim() : undefined);

    const parsedMushaf = values.default_mushaf_id?.trim()
      ? Number(values.default_mushaf_id)
      : null;

    const result = await updateProfileWithError({
      nama_sekolah: values.nama_sekolah.trim(),
      nama_singkat: trim(values.nama_singkat),
      ...(canEditSensitiveFields
        ? { email: values.email.trim().toLowerCase() }
        : {}),
      no_telepon: trim(values.no_telepon),
      whatsapp: trim(values.whatsapp),
      logo_url: trim(values.logo_url),
      alamat: trim(values.alamat),
      kelurahan: trim(values.kelurahan),
      kecamatan: trim(values.kecamatan),
      kota: trim(values.kota),
      provinsi: trim(values.provinsi),
      kode_pos: trim(values.kode_pos),
      negara: trim(values.negara),
      kepala_sekolah: trim(values.kepala_sekolah),
      jabatan_kepala: trim(values.jabatan_kepala),
      foto_kepala_url: trim(values.foto_kepala_url),
      jenis_lembaga: values.jenis_lembaga
        ? (values.jenis_lembaga as JenisLembaga)
        : "",
      jenjang: trim(values.jenjang),
      deskripsi: trim(values.deskripsi),
      visi: trim(values.visi),
      misi: trim(values.misi),
      timezone: values.timezone.trim(),
      default_mushaf_id:
        parsedMushaf !== null && Number.isInteger(parsedMushaf) && parsedMushaf > 0
          ? parsedMushaf
          : null,
      ...(canEditSensitiveFields && values.slug?.trim()
        ? { slug: values.slug.trim().toLowerCase() }
        : {}),
      expected_updated_at: sekolah.updated_at,
    });

    if (result.ok) {
      setConflictBanner(null);
      form.reset(values);
      return true;
    }

    const msg = result.error.toLowerCase();
    if (msg.includes("admin lain") || msg.includes("muat data terbaru")) {
      setConflictBanner(result.error);
    } else if (canEditSensitiveFields && msg.includes("email")) {
      form.setError("email", { message: result.error });
      setActiveTab("alamat-kontak");
    } else if (canEditSensitiveFields && msg.includes("slug")) {
      form.setError("slug", { message: result.error });
      setActiveTab("operasional");
    }
    return false;
  };

  const handleRequestSave = async (): Promise<boolean> => {
    if (!sekolah || !canEditGeneralProfile) return false;
    if (!isOnline) {
      toast.error("Koneksi internet diperlukan untuk menyimpan perubahan.");
      return false;
    }
    if (isUploadingMedia) {
      toast.info("Tunggu hingga unggahan gambar selesai.");
      return false;
    }

    const valid = await form.trigger();
    if (!valid) {
      const firstKey = Object.keys(form.formState.errors)[0];
      if (firstKey) {
        setActiveTab(getTabForField(firstKey));
      }
      return false;
    }

    if (canEditSensitiveFields) {
      const values = form.getValues();
      const oldEmail = (sekolah.email || "").trim().toLowerCase();
      const newEmail = values.email.trim().toLowerCase();
      const oldSlug = (sekolah.slug || "").trim().toLowerCase();
      const newSlug = (values.slug || "").trim().toLowerCase();

      const emailChanged = Boolean(oldEmail && newEmail !== oldEmail);
      const slugChanged = Boolean(oldSlug && newSlug && newSlug !== oldSlug);

      if (emailChanged || slugChanged) {
        setConfirmSensitive({
          open: true,
          emailChanged,
          slugChanged,
          oldEmail,
          newEmail,
          oldSlug,
          newSlug,
        });
        return false;
      }
    }

    return commitSave();
  };

  const {
    isDialogOpen,
    requestTabChange,
    cancelLeave,
    confirmDiscard,
    confirmSaveAndProceed,
  } = useUnsavedChangesGuard({
    isDirty: canEditGeneralProfile && form.formState.isDirty,
    onDiscard: () => {
      if (sekolah) form.reset(buildDefaults(sekolah));
    },
    onSave: commitSave,
  });

  const handleCopyDisplayLink = async () => {
    if (!sekolah) return;
    const url = buildPublicDisplayUrl(
      window.location.origin,
      sekolah.slug,
      sekolah.display_token
    );
    if (!url) {
      toast.error("Pastikan slug dan token display sudah tersedia.");
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      toast.success("Link Display TV publik berhasil disalin.");
      window.setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      toast.error("Gagal menyalin link ke clipboard.");
    }
  };

  const handleOpenDisplay = () => {
    if (!sekolah) return;
    const url = buildPublicDisplayUrl(
      window.location.origin,
      sekolah.slug,
      sekolah.display_token
    );
    if (!url) return;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const toggleJenjangChip = (chip: string) => {
    if (!canEditGeneralProfile) return;
    const current = (form.getValues("jenjang") || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const exists = current.some((s) => s.toLowerCase() === chip.toLowerCase());
    const next = exists
      ? current.filter((s) => s.toLowerCase() !== chip.toLowerCase())
      : [...current, chip];
    form.setValue("jenjang", next.join(", "), { shouldDirty: true, shouldValidate: true });
  };

  if (!hasSchool) {
    return (
      <div className="w-full py-12 flex items-center justify-center">
        <Card className="w-full max-w-md text-center">
          <CardContent className="p-8 space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-muted border">
              <Building2 className="h-6 w-6 text-muted-foreground" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-lg font-semibold text-foreground">
                Belum Terhubung ke {labelSekolah}
              </h2>
              <p className="text-sm text-muted-foreground">
                Akun Anda saat ini belum terafiliasi dengan {labelSekolah.toLowerCase()} aktif. Hubungi Superadmin untuk mendapatkan penugasan lembaga.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate("/kepala-muhafidz/settings")}
            >
              Kembali ke Pengaturan
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (loading && !sekolah) {
    return <SekolahSkeleton />;
  }

  if (isError || !sekolah) {
    const errorMessage =
      error instanceof Error
        ? error.message
        : `Gagal memuat profil ${labelSekolah.toLowerCase()}.`;

    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <div className="space-y-2 flex-1">
          <AlertTitle>Gagal Memuat Data</AlertTitle>
          <AlertDescription>{errorMessage}</AlertDescription>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void refetch()}
            className="gap-1.5"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Coba Lagi
          </Button>
        </div>
      </Alert>
    );
  }

  const watched = form.watch();
  const errors = form.formState.errors;
  const errorKeys = Object.keys(errors);

  const tabHasError: Record<SekolahTabId, boolean> = {
    identitas: errorKeys.some((k) => getTabForField(k) === "identitas"),
    "alamat-kontak": errorKeys.some((k) => getTabForField(k) === "alamat-kontak"),
    "pimpinan-profil": errorKeys.some((k) => getTabForField(k) === "pimpinan-profil"),
    operasional: errorKeys.some((k) => getTabForField(k) === "operasional"),
  };

  const completeness = calculateSekolahCompleteness({
    ...sekolah,
    ...watched,
    jenis_lembaga: watched.jenis_lembaga
      ? (watched.jenis_lembaga as JenisLembaga)
      : null,
    default_mushaf_id: watched.default_mushaf_id ? Number(watched.default_mushaf_id) : null,
  });

  const formattedAddress = formatSekolahAddress(watched);
  const waDigits = (watched.whatsapp || "").replace(/[^0-9]/g, "");
  const displayUrl = buildPublicDisplayUrl(
    window.location.origin,
    sekolah.slug,
    sekolah.display_token
  );
  const isDirty = form.formState.isDirty;
  const originHost = `${window.location.origin}/display/`;

  const navItems: SettingsNavItem[] = [
    {
      id: "identitas",
      label: "Identitas & Logo",
      icon: <Building2 className="h-4 w-4 shrink-0" />,
      hasError: tabHasError.identitas,
    },
    {
      id: "alamat-kontak",
      label: "Alamat & Kontak",
      icon: <MapPin className="h-4 w-4 shrink-0" />,
      hasError: tabHasError["alamat-kontak"],
    },
    {
      id: "pimpinan-profil",
      label: "Pimpinan & Visi-Misi",
      icon: <UserCheck className="h-4 w-4 shrink-0" />,
      hasError: tabHasError["pimpinan-profil"],
    },
    {
      id: "operasional",
      label: "Operasional & Publik",
      icon: <SlidersHorizontal className="h-4 w-4 shrink-0" />,
      hasError: tabHasError.operasional,
    },
  ];

  const relatedLinks: SettingsRelatedLink[] = [
    ...(canEditSensitiveFields
      ? [
          {
            label: "Branding & Tema",
            description: "Warna UI & favicon tenant",
            to: "/kepala-muhafidz/settings/brand",
          },
          {
            label: "Terminologi Lembaga",
            description: "Istilah santri & halaqah",
            to: "/kepala-muhafidz/settings/terminology",
          },
        ]
      : []),
    {
      label: "SOP Lembaga",
      description: "Panduan & tata tertib",
      to: "/kepala-muhafidz/settings/info",
    },
  ];

  return (
    <>
      <SettingsDetailLayout
        title={
          <>
            Profil <Term code="SEKOLAH" />
          </>
        }
        description="Data resmi lembaga untuk kop rapor, ijazah, portal wali, dan Display TV."
        backPath="/kepala-muhafidz/settings"
        activeSection="sekolah"
        showQuickSwitcher
        navItems={navItems}
        activeTab={activeTab}
        onTabChange={(tab) => requestTabChange(tab, setActiveTab)}
        relatedLinks={relatedLinks}
        banners={
          <div className="space-y-3">
            {isKoordinatorScoped ? (
              <Alert className="border-border bg-muted/40">
                <Info className="h-4 w-4 text-muted-foreground" />
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <AlertTitle className="mb-0">Catatan Hak Akses Role</AlertTitle>
                    <Badge variant="secondary" className="text-xs font-medium">
                      Koordinator Tahfidz
                    </Badge>
                  </div>
                  <AlertDescription className="max-w-[65ch]">
                    Admin mengedit penuh; sebagai Koordinator Tahfidz Anda dapat mengubah profil umum &amp; operasional, sedangkan Email Resmi, Slug alamat web, dan Rotasi Display Token terkunci khusus Admin.
                  </AlertDescription>
                </div>
              </Alert>
            ) : !canEditGeneralProfile ? (
              <Alert>
                <Info className="h-4 w-4" />
                <AlertTitle>Mode Hanya Baca</AlertTitle>
                <AlertDescription className="max-w-[65ch]">
                  Perubahan profil resmi, slug, dan rotasi token Display TV hanya dapat dilakukan oleh Admin atau Superadmin.
                </AlertDescription>
              </Alert>
            ) : null}

            {conflictBanner && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 w-full">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <AlertTitle className="mb-0">Data telah diubah admin lain</AlertTitle>
                      <Badge variant="destructive" className="text-xs font-medium">
                        Optimistic Lock · 409
                      </Badge>
                    </div>
                    <AlertDescription>
                      Versi di server lebih baru. Muat ulang data agar pengaturan terbaru tidak tertimpa.
                    </AlertDescription>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setConflictBanner(null);
                      void refetch();
                    }}
                    className="gap-1.5 shrink-0"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Muat Data Terbaru
                  </Button>
                </div>
              </Alert>
            )}

            {!isOnline && (
              <Alert className="border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/30 dark:text-amber-200">
                <WifiOff className="h-4 w-4" />
                <AlertTitle>Koneksi Internet Terputus</AlertTitle>
                <AlertDescription>
                  Perubahan profil lembaga memerlukan koneksi internet aktif.
                </AlertDescription>
              </Alert>
            )}
          </div>
        }
        headerStrip={
          completeness.percentage < 100 ? (
            <Card className="p-0">
              <CardContent className="p-4 sm:px-5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="font-semibold text-foreground">
                    Kelengkapan Profil: {completeness.percentage}%
                    {completeness.missingLabels.length > 0 && (
                      <span className="font-normal text-muted-foreground">
                        {" "}· Lengkapi {completeness.missingLabels[0]}
                      </span>
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab(completeness.firstMissingTab)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-sidebar-accent-foreground hover:underline cursor-pointer"
                  >
                    Lihat
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
                <Progress value={completeness.percentage} className="h-2" />
              </CardContent>
            </Card>
          ) : undefined
        }
        stickyBar={
          canEditGeneralProfile ? (
            <UnsavedChangesBar
              visible={isDirty || isUploadingMedia}
              isSaving={saving || isUploadingMedia}
              isOnline={isOnline}
              errorCount={errorKeys.length}
              message={
                isUploadingMedia
                  ? "Mengunggah gambar..."
                  : "Perubahan belum disimpan ke profil lembaga"
              }
              onDiscard={() => form.reset(buildDefaults(sekolah))}
              onSave={() => void handleRequestSave()}
            />
          ) : undefined
        }
      >
        {/* TAB 1: Identitas & Logo */}
        {activeTab === "identitas" && (
          <div className="space-y-5">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Logo Resmi Lembaga</CardTitle>
                <CardDescription>
                  Digunakan pada kop rapor, ijazah PDF, dan layar Display TV.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {canEditGeneralProfile ? (
                  <ImageUploadField
                    value={watched.logo_url || ""}
                    onChange={(url) =>
                      form.setValue("logo_url", url, { shouldDirty: true, shouldValidate: true })
                    }
                    label="Logo Resmi"
                    folder="sekolah-logos"
                    accept="image/png,image/jpeg,image/webp"
                    onUploadingChange={setIsUploadingMedia}
                    description="Perubahan logo baru tersimpan ke profil setelah Anda menekan Simpan Perubahan."
                  />
                ) : (
                  <div className="flex items-center gap-4">
                    <div className="h-20 w-20 rounded-xl border bg-muted flex items-center justify-center overflow-hidden">
                      {sekolah.logo_url ? (
                        <img
                          src={sekolah.logo_url}
                          alt={sekolah.nama_sekolah}
                          className="h-full w-full object-contain p-1"
                        />
                      ) : (
                        <Building2 className="h-8 w-8 text-muted-foreground" />
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {sekolah.logo_url ? "Logo resmi terpasang." : "Belum ada logo resmi."}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Identitas Dasar</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="sek-nama">Nama Lembaga *</Label>
                  <Input
                    id="sek-nama"
                    {...form.register("nama_sekolah")}
                    disabled={!canEditGeneralProfile}
                    aria-invalid={Boolean(errors.nama_sekolah)}
                    aria-describedby={errors.nama_sekolah ? "sek-nama-error" : undefined}
                    className="h-10"
                  />
                  {errors.nama_sekolah && (
                    <p id="sek-nama-error" className="text-xs text-destructive">
                      {errors.nama_sekolah.message}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="sek-singkat">Nama Singkat</Label>
                    <Input
                      id="sek-singkat"
                      {...form.register("nama_singkat")}
                      disabled={!canEditGeneralProfile}
                      placeholder="Contoh: Darqu"
                      className="h-10"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="sek-jenis">Jenis Lembaga</Label>
                    <Select
                      disabled={!canEditGeneralProfile}
                      value={watched.jenis_lembaga || JENIS_LEMBAGA_NONE_VALUE}
                      onValueChange={(val) =>
                        form.setValue(
                          "jenis_lembaga",
                          val === JENIS_LEMBAGA_NONE_VALUE
                            ? ""
                            : (val as ProfilSekolahRedesignValues["jenis_lembaga"]),
                          { shouldDirty: true, shouldValidate: true }
                        )
                      }
                    >
                      <SelectTrigger id="sek-jenis" className="h-10">
                        <SelectValue placeholder="Pilih jenis lembaga" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={JENIS_LEMBAGA_NONE_VALUE}>Tidak dipilih</SelectItem>
                        {JENIS_LEMBAGA_OPTIONS.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <Label htmlFor="sek-jenjang">Jenjang Pendidikan</Label>
                  <Input
                    id="sek-jenjang"
                    {...form.register("jenjang")}
                    disabled={!canEditGeneralProfile}
                    placeholder="Contoh: SMP/MTs, SMA/MA"
                    className="h-10"
                  />
                  {canEditGeneralProfile && (
                    <div className="flex flex-wrap gap-2">
                      {JENJANG_SUGGESTIONS.map((chip) => {
                        const selected = (watched.jenjang || "")
                          .split(",")
                          .map((s) => s.trim().toLowerCase())
                          .includes(chip.toLowerCase());
                        return (
                          <button
                            key={chip}
                            type="button"
                            onClick={() => toggleJenjangChip(chip)}
                            className={cn(
                              "rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
                              selected
                                ? "bg-sidebar-accent text-sidebar-accent-foreground font-semibold"
                                : "bg-muted text-muted-foreground hover:text-foreground"
                            )}
                          >
                            {chip}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Live Preview Kop Dokumen */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-base">
                    Pratinjau Langsung Kop Dokumen (Rapor &amp; Ijazah PDF)
                  </CardTitle>
                  <Badge
                    variant="outline"
                    className="text-xs border-transparent bg-sidebar-accent text-sidebar-accent-foreground font-semibold"
                  >
                    Pratinjau Langsung
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="rounded-lg border bg-white text-zinc-900 p-5 space-y-2.5">
                  <div className="flex items-center gap-4">
                    <div className="h-12 w-12 shrink-0 rounded-lg border border-zinc-200 bg-zinc-50 flex items-center justify-center overflow-hidden">
                      {watched.logo_url ? (
                        <img
                          src={watched.logo_url}
                          alt="Logo kop"
                          className="h-full w-full object-contain p-1"
                        />
                      ) : (
                        <Building2 className="h-6 w-6 text-zinc-400" />
                      )}
                    </div>
                    <div className="flex-1 text-center min-w-0">
                      <p className="text-sm sm:text-base font-bold tracking-tight uppercase truncate">
                        {watched.nama_sekolah?.trim() || "NAMA LEMBAGA"}
                      </p>
                      <p className="text-xs text-zinc-600 line-clamp-2">
                        {formattedAddress || "Alamat lengkap lembaga belum diisi"}
                      </p>
                      <p className="text-[11px] text-zinc-500 truncate mt-0.5">
                        {[
                          watched.no_telepon?.trim() ? `Telp. ${watched.no_telepon.trim()}` : "",
                          watched.whatsapp?.trim() ? `WA ${watched.whatsapp.trim()}` : "",
                          watched.email?.trim() || "",
                        ]
                          .filter(Boolean)
                          .join(" · ") || "Kontak resmi belum diisi"}
                      </p>
                    </div>
                  </div>
                  <div className="space-y-1 pt-1">
                    <div className="h-[2px] w-full bg-zinc-900" />
                    <div className="h-px w-full bg-zinc-500" />
                  </div>
                  <p className="text-[11px] text-zinc-500 text-center pt-1">
                    Rapor Capaian Tahfidz &amp; Ijazah Resmi
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* TAB 2: Alamat & Kontak Resmi */}
        {activeTab === "alamat-kontak" && (
          <div className="space-y-5">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Kontak Resmi</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Label htmlFor="sek-email">Email Resmi *</Label>
                    {!canEditSensitiveFields && (
                      <Badge variant="secondary" className="text-[11px] font-medium gap-1">
                        <Lock className="h-3 w-3" />
                        Terkunci · Khusus Admin
                      </Badge>
                    )}
                  </div>
                  <div className="relative">
                    <Input
                      id="sek-email"
                      type="email"
                      {...form.register("email")}
                      disabled={!canEditSensitiveFields}
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={errors.email ? "sek-email-error" : "sek-email-helper"}
                      className={cn("h-10", !canEditSensitiveFields && "bg-muted pr-9 text-muted-foreground")}
                    />
                    {!canEditSensitiveFields && (
                      <Lock className="h-4 w-4 text-muted-foreground absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    )}
                  </div>
                  {errors.email ? (
                    <p id="sek-email-error" className="text-xs text-destructive">
                      {errors.email.message}
                    </p>
                  ) : !canEditSensitiveFields ? (
                    <p id="sek-email-helper" className="text-xs text-muted-foreground max-w-[65ch]">
                      Email resmi hanya dapat diubah oleh Admin atau Superadmin.
                    </p>
                  ) : (
                    <div
                      id="sek-email-helper"
                      className="rounded-lg border border-amber-300/70 bg-amber-50 text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/30 dark:text-amber-200 px-3 py-2 text-xs"
                    >
                      Email resmi harus unik antar lembaga aktif. Mengubah email akan meminta konfirmasi sebelum disimpan.
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="sek-telp">No. Telepon Kantor</Label>
                    <Input
                      id="sek-telp"
                      {...form.register("no_telepon")}
                      disabled={!canEditGeneralProfile}
                      placeholder="(022) 4231900"
                      aria-invalid={Boolean(errors.no_telepon)}
                      aria-describedby={errors.no_telepon ? "sek-telp-error" : undefined}
                      className="h-10"
                    />
                    {errors.no_telepon && (
                      <p id="sek-telp-error" className="text-xs text-destructive">
                        {errors.no_telepon.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="sek-wa">WhatsApp Resmi</Label>
                    <Input
                      id="sek-wa"
                      {...form.register("whatsapp")}
                      disabled={!canEditGeneralProfile}
                      placeholder="+6281234567890"
                      aria-invalid={Boolean(errors.whatsapp)}
                      aria-describedby={errors.whatsapp ? "sek-wa-error" : undefined}
                      className="h-10"
                    />
                    {errors.whatsapp ? (
                      <p id="sek-wa-error" className="text-xs text-destructive">
                        {errors.whatsapp.message}
                      </p>
                    ) : waDigits.length >= 8 ? (
                      <p className="text-xs text-sidebar-accent-foreground font-medium">
                        Pratinjau tautan: wa.me/{waDigits}
                      </p>
                    ) : null}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Alamat Lembaga</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="sek-alamat">Alamat Lengkap</Label>
                  <Textarea
                    id="sek-alamat"
                    rows={3}
                    {...form.register("alamat")}
                    disabled={!canEditGeneralProfile}
                    placeholder="Jalan, nomor, komplek/gedung..."
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="sek-kelurahan">Kelurahan / Desa</Label>
                    <Input
                      id="sek-kelurahan"
                      {...form.register("kelurahan")}
                      disabled={!canEditGeneralProfile}
                      className="h-10"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="sek-kecamatan">Kecamatan</Label>
                    <Input
                      id="sek-kecamatan"
                      {...form.register("kecamatan")}
                      disabled={!canEditGeneralProfile}
                      className="h-10"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="sek-kota">Kota / Kabupaten</Label>
                    <Input
                      id="sek-kota"
                      {...form.register("kota")}
                      disabled={!canEditGeneralProfile}
                      className="h-10"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="sek-provinsi">Provinsi</Label>
                    <Input
                      id="sek-provinsi"
                      {...form.register("provinsi")}
                      disabled={!canEditGeneralProfile}
                      className="h-10"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="sek-kodepos">Kode Pos</Label>
                    <Input
                      id="sek-kodepos"
                      {...form.register("kode_pos")}
                      disabled={!canEditGeneralProfile}
                      className="h-10"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="sek-negara">Negara</Label>
                    <Input
                      id="sek-negara"
                      {...form.register("negara")}
                      disabled={!canEditGeneralProfile}
                      className="h-10"
                    />
                  </div>
                </div>

                <div className="rounded-lg border bg-muted/30 p-3.5 space-y-1">
                  <p className="text-xs font-semibold text-muted-foreground">
                    Pratinjau Alamat Terformat
                  </p>
                  <p className="text-sm text-foreground">
                    {formattedAddress || "Belum ada data alamat yang diisi."}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* TAB 3: Pimpinan & Visi-Misi */}
        {activeTab === "pimpinan-profil" && (
          <div className="space-y-5">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Pimpinan / Penandatangan Lembaga</CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                {canEditGeneralProfile ? (
                  <ImageUploadField
                    value={watched.foto_kepala_url || ""}
                    onChange={(url) =>
                      form.setValue("foto_kepala_url", url, {
                        shouldDirty: true,
                        shouldValidate: true,
                      })
                    }
                    label="Foto Pimpinan (1:1)"
                    folder="sekolah-pimpinan"
                    accept="image/png,image/jpeg,image/webp"
                    onUploadingChange={setIsUploadingMedia}
                  />
                ) : (
                  <div className="flex items-center gap-3">
                    <div className="h-16 w-16 rounded-full border bg-muted overflow-hidden flex items-center justify-center">
                      {sekolah.foto_kepala_url ? (
                        <img
                          src={sekolah.foto_kepala_url}
                          alt={sekolah.kepala_sekolah || "Pimpinan"}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <UserCheck className="h-6 w-6 text-muted-foreground" />
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">Foto pimpinan lembaga.</p>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="sek-pimpinan">Nama Pimpinan / Mudir</Label>
                    <Input
                      id="sek-pimpinan"
                      {...form.register("kepala_sekolah")}
                      disabled={!canEditGeneralProfile}
                      placeholder="Contoh: KH. Abdurrahman Al-Hafidz"
                      className="h-10"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="sek-jabatan">Jabatan Pimpinan</Label>
                    <Input
                      id="sek-jabatan"
                      {...form.register("jabatan_kepala")}
                      disabled={!canEditGeneralProfile}
                      placeholder="Contoh: Mudir Ma'had"
                      className="h-10"
                    />
                    <p className="text-xs text-muted-foreground">
                      Mudir Ma'had, Pengasuh, Kepala Sekolah, atau Ketua Yayasan.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Deskripsi, Visi &amp; Misi</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="sek-deskripsi">Deskripsi Singkat</Label>
                    <span className="text-xs text-muted-foreground">
                      {(watched.deskripsi || "").length} / 1500
                    </span>
                  </div>
                  <Textarea
                    id="sek-deskripsi"
                    rows={3}
                    {...form.register("deskripsi")}
                    disabled={!canEditGeneralProfile}
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="sek-visi">Visi Lembaga</Label>
                    <span className="text-xs text-muted-foreground">
                      {(watched.visi || "").length} / 1000
                    </span>
                  </div>
                  <Textarea
                    id="sek-visi"
                    rows={3}
                    {...form.register("visi")}
                    disabled={!canEditGeneralProfile}
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="sek-misi">Misi Lembaga</Label>
                    <span className="text-xs text-muted-foreground">
                      {(watched.misi || "").length} / 2000
                    </span>
                  </div>
                  <Textarea
                    id="sek-misi"
                    rows={4}
                    {...form.register("misi")}
                    disabled={!canEditGeneralProfile}
                    placeholder="Gunakan baris baru untuk memisahkan poin misi..."
                  />
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* TAB 4: Operasional & Akses Publik */}
        {activeTab === "operasional" && (
          <div className="space-y-5">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Konfigurasi Operasional Tahfidz</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="sek-tz">Zona Waktu Lembaga *</Label>
                    <Select
                      disabled={!canEditGeneralProfile}
                      value={watched.timezone || "Asia/Jakarta"}
                      onValueChange={(val) =>
                        form.setValue("timezone", val, { shouldDirty: true, shouldValidate: true })
                      }
                    >
                      <SelectTrigger id="sek-tz" className="h-10">
                        <SelectValue placeholder="Pilih zona waktu" />
                      </SelectTrigger>
                      <SelectContent>
                        {SCHOOL_TIMEZONE_OPTIONS.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="sek-mushaf">Default Mushaf Standar</Label>
                    <Select
                      disabled={!canEditGeneralProfile}
                      value={watched.default_mushaf_id || MUSHAF_NONE_VALUE}
                      onValueChange={(val) =>
                        form.setValue(
                          "default_mushaf_id",
                          val === MUSHAF_NONE_VALUE ? "" : val,
                          { shouldDirty: true, shouldValidate: true }
                        )
                      }
                    >
                      <SelectTrigger id="sek-mushaf" className="h-10">
                        <SelectValue placeholder="Pilih mushaf standar" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={MUSHAF_NONE_VALUE}>Bawaan Sistem</SelectItem>
                        {mushafOptions.map((m) => (
                          <SelectItem key={m.id_mushaf} value={String(m.id_mushaf)}>
                            {m.nama_mushaf} ({m.total_halaman} hal · {m.baris_per_halaman} baris/hal)
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground max-w-[65ch]">
                  Zona waktu menentukan batas pergantian hari (cutoff 00:00) untuk absensi halaqah, tenggat setoran harian, dan rekap dashboard. Default mushaf menjadi acuan awal input setoran.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="text-base">
                    Alamat Web (Slug) &amp; Layar Display TV Publik
                  </CardTitle>
                  <Badge variant="secondary" className="text-xs font-medium gap-1">
                    <Lock className="h-3 w-3" />
                    Terkunci · Khusus Admin
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="sek-slug">Slug Alamat Display TV</Label>
                  <div className="flex flex-col sm:flex-row rounded-lg border overflow-hidden focus-within:ring-2 focus-within:ring-ring">
                    <span className="inline-flex items-center bg-muted px-3 py-2 text-xs sm:text-sm text-muted-foreground border-b sm:border-b-0 sm:border-r shrink-0">
                      {originHost}
                    </span>
                    <Input
                      id="sek-slug"
                      {...form.register("slug", {
                        onChange: (e) => {
                          e.target.value = String(e.target.value).toLowerCase();
                        },
                      })}
                      disabled={!canEditSensitiveFields}
                      placeholder="contoh-pesantren"
                      aria-invalid={Boolean(errors.slug)}
                      aria-describedby={errors.slug ? "sek-slug-error" : "sek-slug-helper"}
                      className={cn(
                        "border-0 rounded-none h-10 focus-visible:ring-0",
                        !canEditSensitiveFields && "bg-muted/50 text-muted-foreground"
                      )}
                    />
                  </div>
                  {errors.slug ? (
                    <p id="sek-slug-error" className="text-xs text-destructive">
                      {errors.slug.message}
                    </p>
                  ) : (
                    <p id="sek-slug-helper" className="text-xs text-muted-foreground max-w-[65ch]">
                      Huruf kecil, angka, dan tanda hubung (3–63 karakter). Perubahan slug memutus tautan Display TV lama.
                    </p>
                  )}
                </div>

                {canEditSensitiveFields ? (
                  <>
                    <Separator />
                    <div className="space-y-3">
                      <p className="text-sm font-semibold text-foreground">
                        Token Display TV
                      </p>

                      {!sekolah.slug ? (
                        <Alert>
                          <Info className="h-4 w-4" />
                          <AlertDescription>
                            Atur dan simpan Alamat Web (Slug) di atas terlebih dahulu untuk mengaktifkan link Display TV publik.
                          </AlertDescription>
                        </Alert>
                      ) : (
                        <>
                          <div className="flex items-center justify-between gap-3 rounded-lg border bg-muted/30 px-4 py-2.5">
                            <span className="text-sm font-medium text-foreground break-all">
                              {revealToken && sekolah.display_token
                                ? sekolah.display_token
                                : maskDisplayToken(sekolah.display_token)}
                            </span>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setRevealToken((v) => !v)}
                              className="gap-1.5 shrink-0"
                            >
                              {revealToken ? (
                                <>
                                  <EyeOff className="h-3.5 w-3.5" />
                                  Sembunyikan
                                </>
                              ) : (
                                <>
                                  <Eye className="h-3.5 w-3.5" />
                                  Tampilkan
                                </>
                              )}
                            </Button>
                          </div>

                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div className="flex flex-wrap gap-2">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => void handleCopyDisplayLink()}
                                disabled={!displayUrl}
                                className="gap-1.5"
                              >
                                {copiedLink ? (
                                  <Check className="h-3.5 w-3.5" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5" />
                                )}
                                {copiedLink ? "Tersalin" : "Salin Link Publik"}
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={handleOpenDisplay}
                                disabled={!displayUrl}
                                className="gap-1.5"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                                Buka Layar Display
                              </Button>
                            </div>

                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setRotateDialogOpen(true)}
                              disabled={rotatingToken || !isOnline}
                              className="gap-1.5 text-destructive border-destructive/30 hover:bg-destructive/10 hover:text-destructive"
                            >
                              {rotatingToken ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <RotateCcw className="h-3.5 w-3.5" />
                              )}
                              Rotasi Token
                            </Button>
                          </div>

                          <p className="text-xs text-muted-foreground max-w-[65ch]">
                            Digunakan untuk menayangkan papan capaian tahfidz di layar TV masjid atau ruang santri tanpa login. Rotasi token akan memutus tampilan Display TV yang sedang aktif.
                          </p>
                        </>
                      )}
                    </div>
                  </>
                ) : (
                  <>
                    <Separator />
                    <div className="rounded-lg border bg-muted/30 px-4 py-3 text-xs text-muted-foreground max-w-[65ch]">
                      Token Display TV dan rotasi tautan layar publik hanya dapat dilihat serta dikelola oleh Admin atau Superadmin.
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            {/* Ringkasan Tab Alamat & Pimpinan (Artboard 09) */}
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="text-base">
                    Ringkasan Tab Alamat &amp; Pimpinan
                  </CardTitle>
                  <span className="text-xs text-muted-foreground">
                    Data baca cepat dari tab lain
                  </span>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-lg border bg-muted/30 p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-foreground">
                        Alamat &amp; Kontak
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveTab("alamat-kontak")}
                        className="text-xs font-medium text-sidebar-accent-foreground hover:underline cursor-pointer"
                      >
                        Ubah
                      </button>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {formattedAddress || "Alamat belum dilengkapi"}
                      {waDigits.length >= 8 ? ` · wa.me/${waDigits}` : ""}
                    </p>
                  </div>

                  <div className="rounded-lg border bg-muted/30 p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-foreground">
                        Pimpinan &amp; Visi-Misi
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveTab("pimpinan-profil")}
                        className="text-xs font-medium text-sidebar-accent-foreground hover:underline cursor-pointer"
                      >
                        Ubah
                      </button>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {[
                        watched.kepala_sekolah?.trim() || "Pimpinan belum diisi",
                        watched.jabatan_kepala?.trim() || "",
                      ]
                        .filter(Boolean)
                        .join(" · ")}{" "}
                      ·{" "}
                      {watched.visi?.trim() && watched.misi?.trim()
                        ? "Visi & Misi terisi"
                        : "Visi/Misi belum lengkap"}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-muted-foreground">
                  <span>
                    ID Sekolah #{sekolah.id_sekolah} · Diperbarui{" "}
                    {new Date(sekolah.updated_at).toLocaleDateString("id-ID", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                  <Badge
                    variant="outline"
                    className={cn(
                      "text-xs font-medium",
                      completeness.percentage === 100
                        ? "border-transparent bg-sidebar-accent text-sidebar-accent-foreground font-semibold"
                        : ""
                    )}
                  >
                    Profil Lengkap {completeness.percentage}%
                  </Badge>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </SettingsDetailLayout>

      {/* 3-Layer Unsaved Changes Guard Dialog */}
      <AlertDialog open={isDialogOpen} onOpenChange={(open) => !open && cancelLeave()}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Perubahan Belum Disimpan</AlertDialogTitle>
            <AlertDialogDescription>
              Anda memiliki perubahan yang belum disimpan pada profil {labelSekolah.toLowerCase()}. Pilih tindakan sebelum berpindah.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:gap-2">
            <AlertDialogCancel onClick={cancelLeave}>Tetap di Sini</AlertDialogCancel>
            <Button
              type="button"
              variant="outline"
              onClick={() => confirmDiscard(setActiveTab)}
            >
              Abaikan
            </Button>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                void confirmSaveAndProceed(setActiveTab);
              }}
              disabled={saving || !isOnline}
            >
              Simpan & Lanjutkan
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Sensitive Email / Slug Change Confirmation Dialog */}
      <AlertDialog
        open={Boolean(confirmSensitive?.open)}
        onOpenChange={(open) => !open && setConfirmSensitive(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Konfirmasi Perubahan Sensitif</AlertDialogTitle>
            <AlertDialogDescription>
              Perubahan berikut memengaruhi kop dokumen resmi atau tautan publik Display TV:
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-3 rounded-lg border bg-muted/30 p-3.5 text-xs">
            {confirmSensitive?.emailChanged && (
              <div className="space-y-1">
                <p className="font-semibold text-foreground">Email Resmi Lembaga</p>
                <p className="text-destructive">Lama: {confirmSensitive.oldEmail}</p>
                <p className="text-sidebar-accent-foreground font-medium">
                  Baru: {confirmSensitive.newEmail}
                </p>
              </div>
            )}
            {confirmSensitive?.slugChanged && (
              <div className="space-y-1">
                <p className="font-semibold text-foreground">Alamat Web (Slug)</p>
                <p className="text-destructive">Lama: /display/{confirmSensitive.oldSlug}</p>
                <p className="text-sidebar-accent-foreground font-medium">
                  Baru: /display/{confirmSensitive.newSlug}
                </p>
              </div>
            )}
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={saving}>Batal</AlertDialogCancel>
            <AlertDialogAction
              disabled={saving || !isOnline}
              onClick={(e) => {
                e.preventDefault();
                setConfirmSensitive(null);
                void commitSave();
              }}
            >
              Konfirmasi & Simpan
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Rotate Display Token Confirmation Dialog (Artboard 25 Modal 2) */}
      <AlertDialog open={rotateDialogOpen} onOpenChange={setRotateDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <div className="flex flex-wrap items-center gap-2">
              <AlertDialogTitle>Rotasi Display TV Token</AlertDialogTitle>
              <Badge variant="destructive" className="text-xs font-medium">
                Aksi Sensitif
              </Badge>
            </div>
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs font-medium text-destructive">
              Tautan Display TV lama langsung terputus dan layar TV perlu diperbarui.
            </div>
            <AlertDialogDescription>
              Token baru akan langsung menggantikan token lama pada seluruh layar Display TV {sekolah.nama_sekolah}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={rotatingToken}>Batal</AlertDialogCancel>
            <Button
              type="button"
              variant="destructive"
              disabled={rotatingToken || !isOnline}
              onClick={async () => {
                const ok = await rotateDisplayToken();
                if (ok) {
                  setRevealToken(false);
                  setRotateDialogOpen(false);
                }
              }}
            >
              {rotatingToken ? "Merotasi..." : "Ya, Rotasi Token"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
