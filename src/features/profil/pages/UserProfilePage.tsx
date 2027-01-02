import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  UserCircle2,
  Award,
  KeyRound,
  Lock,
  AlertCircle,
  RefreshCw,
  ShieldCheck,
  ShieldAlert,
  Shield,
  WifiOff,
  Loader2,
  Mail,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import axiosClient from "@/lib/axiosClient";
import { getErrorMessage } from "@/utils/error";
import { useAuthStore } from "@/store/useAuthStore";
import { isKepalaRole, Role } from "@/types/domain/enums";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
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
} from "@/features/settings/components";
import { useOnlineStatus } from "@/features/settings/hooks/useOnlineStatus";
import { useUnsavedChangesGuard } from "@/features/settings/hooks/useUnsavedChangesGuard";
import { cn } from "@/lib/utils";
import { useProfilMuhafiz } from "../hooks/useProfilMuhafiz";
import { AvatarCard } from "../components/AvatarCard";
import { AvatarUpload } from "../components/AvatarUpload";
import { InfoHalaqahCard } from "../components/InfoHalaqahCard";
import { GantiPasswordForm } from "../components/GantiPasswordForm";
import { profileFormSchema, type ProfileFormSchemaValues } from "../validation/profile.schema";

type ProfileTabId = "umum" | "kredensial" | "keamanan";

const VALID_TABS: ProfileTabId[] = ["umum", "kredensial", "keamanan"];
const SPESIALISASI_CHIPS = [
  "Tahfidz 30 Juz",
  "Tahsin & Tajwid",
  "Qira'at",
  "Sanad Al-Qur'an",
];

function getInitialTab(raw: string | null, canShowKredensial: boolean): ProfileTabId {
  if (raw === "kredensial" && canShowKredensial) return "kredensial";
  if (raw === "keamanan") return "keamanan";
  return "umum";
}

function ProfileSkeleton() {
  return (
    <div className="w-full space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <Skeleton className="h-28 w-full rounded-xl" />
      <div className="flex flex-col md:flex-row gap-6">
        <div className="hidden md:flex flex-col gap-2 w-[220px] shrink-0">
          <Skeleton className="h-9 w-full rounded-lg" />
          <Skeleton className="h-9 w-full rounded-lg" />
          <Skeleton className="h-9 w-full rounded-lg" />
        </div>
        <div className="flex-1 space-y-5 max-w-3xl">
          <Skeleton className="h-72 w-full rounded-xl" />
          <Skeleton className="h-44 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}

export function UserProfilePage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const isOnline = useOnlineStatus();

  const {
    user,
    isLoadingProfile,
    isError,
    error,
    refetch,
    isImpersonating,
    isSubmittingProfil,
    handleUpdateProfil,
    handleUploadAvatar,
    handleRemoveAvatar,
    isSubmittingPassword,
    handleGantiPassword,
  } = useProfilMuhafiz();

  const canShowKredensial =
    user?.role === Role.ADMIN ||
    user?.role === Role.KOORDINATOR_TAHFIZ ||
    user?.role === Role.MUHAFIZ;

  const activeTab = getInitialTab(searchParams.get("tab"), canShowKredensial);

  const [resendCooldown, setResendCooldown] = useState(0);
  const [isResending, setIsResending] = useState(false);
  const [isDeactivateOpen, setIsDeactivateOpen] = useState(false);
  const [deactivateConfirmEmail, setDeactivateConfirmEmail] = useState("");
  const [isDeactivating, setIsDeactivating] = useState(false);

  const form = useForm<ProfileFormSchemaValues>({
    resolver: zodResolver(profileFormSchema),
    mode: "onChange",
    defaultValues: {
      name: "",
      nama_lengkap: "",
      nomor_telepon: "",
      bio: "",
      spesialisasi: "",
      no_ijazah: "",
    },
  });

  useEffect(() => {
    if (!user) return;
    const displayName = user.nama_lengkap || user.name || "";
    form.reset({
      name: displayName,
      nama_lengkap: displayName,
      nomor_telepon: user.nomor_telepon || "",
      bio: user.bio || "",
      spesialisasi: user.spesialisasi || "",
      no_ijazah: user.no_ijazah || "",
    });
  }, [
    user?.id_user,
    user?.nama_lengkap,
    user?.name,
    user?.nomor_telepon,
    user?.bio,
    user?.spesialisasi,
    user?.no_ijazah,
    form,
  ]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const setActiveTab = (tab: string) => {
    const valid = VALID_TABS.includes(tab as ProfileTabId) ? tab : "umum";
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set("tab", valid);
      return next;
    });
  };

  const handleSaveProfile = async (): Promise<boolean> => {
    if (!isOnline) {
      toast.error("Koneksi internet diperlukan untuk menyimpan perubahan.");
      return false;
    }
    const valid = await form.trigger();
    if (!valid) {
      const err = form.formState.errors;
      if (err.spesialisasi || err.no_ijazah) {
        setActiveTab("kredensial");
      } else {
        setActiveTab("umum");
      }
      return false;
    }

    const values = form.getValues();
    const saved = await handleUpdateProfil({
      name: values.name.trim(),
      nama_lengkap: values.name.trim(),
      nomor_telepon: (values.nomor_telepon ?? "").trim(),
      bio: (values.bio ?? "").trim(),
      ...(canShowKredensial
        ? {
            spesialisasi: (values.spesialisasi ?? "").trim(),
            no_ijazah: (values.no_ijazah ?? "").trim(),
          }
        : {}),
    });
    if (!saved) return false;
    form.reset(values);
    return true;
  };

  const {
    isDialogOpen,
    requestTabChange,
    cancelLeave,
    confirmDiscard,
    confirmSaveAndProceed,
  } = useUnsavedChangesGuard({
    isDirty: form.formState.isDirty,
    onDiscard: () => form.reset(),
    onSave: handleSaveProfile,
  });

  const handleResendVerification = async () => {
    if (!user?.email || resendCooldown > 0 || !isOnline) return;
    setIsResending(true);
    try {
      await axiosClient.post("/halaqah/auth/resend-verification", {
        email: user.email,
      });
      toast.success("Email verifikasi telah dikirim ulang.");
      setResendCooldown(60);
    } catch (err) {
      toast.error(getErrorMessage(err, "Gagal mengirim ulang email verifikasi."));
    } finally {
      setIsResending(false);
    }
  };

  const handleDeactivateAccount = async () => {
    if (!user?.email || isImpersonating || !isOnline) return;
    if (deactivateConfirmEmail.trim().toLowerCase() !== user.email.toLowerCase()) {
      toast.error("Alamat email konfirmasi tidak cocok.");
      return;
    }
    setIsDeactivating(true);
    try {
      await axiosClient.post("/users/me/deactivate");
      toast.success("Akun Anda telah dinonaktifkan.");
      useAuthStore.getState().logout();
      navigate("/login", { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, "Gagal menonaktifkan akun."));
    } finally {
      setIsDeactivating(false);
      setIsDeactivateOpen(false);
      setDeactivateConfirmEmail("");
    }
  };

  const toggleSpesialisasiChip = (chip: string) => {
    const current = (form.getValues("spesialisasi") || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const exists = current.some((s) => s.toLowerCase() === chip.toLowerCase());
    const next = exists
      ? current.filter((s) => s.toLowerCase() !== chip.toLowerCase())
      : [...current, chip];
    form.setValue("spesialisasi", next.join(", "), { shouldDirty: true, shouldValidate: true });
  };

  if (isLoadingProfile && !user) {
    return <ProfileSkeleton />;
  }

  if (!user) return null;

  const isKepala = isKepalaRole(user.role);
  const basePath =
    user.role === Role.SUPERADMIN
      ? "/superadmin/settings"
      : isKepala
        ? "/kepala-muhafidz/settings"
        : "/muhafidz/settings";

  const errorMessage =
    error instanceof Error
      ? error.message
      : "Gagal memuat data profil terbaru dari server.";

  const bioValue = form.watch("bio") || "";
  const spesialisasiValue = form.watch("spesialisasi") || "";
  const errors = form.formState.errors;

  const umumHasError = Boolean(errors.name || errors.nomor_telepon || errors.bio);
  const kredensialHasError = Boolean(errors.spesialisasi || errors.no_ijazah);

  const navItems: SettingsNavItem[] = [
    {
      id: "umum",
      label: "Informasi Pribadi",
      icon: <UserCircle2 className="h-4 w-4 shrink-0" />,
      hasError: umumHasError,
    },
    ...(canShowKredensial
      ? [
          {
            id: "kredensial",
            label: "Kredensial Pengajar",
            icon: <Award className="h-4 w-4 shrink-0" />,
            hasError: kredensialHasError,
          },
        ]
      : []),
    {
      id: "keamanan",
      label: "Keamanan Akun",
      icon: <KeyRound className="h-4 w-4 shrink-0" />,
    },
  ];

  const errorCount = Object.keys(errors).length;

  return (
    <>
      <SettingsDetailLayout
        title="Profil Saya"
        description="Kelola identitas pribadi, kredensial pengajar, dan keamanan akun Anda."
        backPath={basePath}
        activeSection="profil"
        showQuickSwitcher={isKepala}
        navItems={navItems}
        activeTab={activeTab}
        onTabChange={(nextTab) => {
          if (activeTab === "keamanan") {
            setActiveTab(nextTab);
          } else {
            requestTabChange(nextTab, setActiveTab);
          }
        }}
        banners={
          <div className="space-y-3">
            {isError && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 w-full">
                  <div>
                    <AlertTitle>Gagal Memuat Profil Terbaru</AlertTitle>
                    <AlertDescription>{errorMessage}</AlertDescription>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void refetch()}
                    className="gap-1.5 shrink-0"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Coba Lagi
                  </Button>
                </div>
              </Alert>
            )}

            {isImpersonating && (
              <Alert className="border-blue-200 bg-blue-50 text-blue-900 dark:border-blue-900 dark:bg-blue-950/30 dark:text-blue-200">
                <ShieldAlert className="h-4 w-4" />
                <AlertTitle>Sesi Impersonasi Superadmin Aktif</AlertTitle>
                <AlertDescription>
                  Anda melihat akun ini dalam sesi impersonasi. Perubahan password dan penonaktifan akun dinonaktifkan.
                </AlertDescription>
              </Alert>
            )}

            {!isOnline && (
              <Alert className="border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/30 dark:text-amber-200">
                <WifiOff className="h-4 w-4" />
                <AlertTitle>Koneksi Internet Terputus</AlertTitle>
                <AlertDescription>
                  Perubahan profil dan keamanan memerlukan koneksi internet aktif.
                </AlertDescription>
              </Alert>
            )}
          </div>
        }
        headerStrip={
          <AvatarCard
            user={user}
            resendCooldown={resendCooldown}
            isResendingVerification={isResending}
            onResendVerification={handleResendVerification}
            avatarSlot={
              <AvatarUpload
                name={user.nama_lengkap || user.name || "User"}
                currentPhotoUrl={user.foto || user.foto_url || user.avatarUrl}
                onUpload={handleUploadAvatar}
                onRemove={handleRemoveAvatar}
              />
            }
          />
        }
        stickyBar={
          activeTab !== "keamanan" ? (
            <UnsavedChangesBar
              visible={form.formState.isDirty}
              isSaving={isSubmittingProfil}
              isOnline={isOnline}
              errorCount={errorCount}
              onDiscard={() => form.reset()}
              onSave={() => void handleSaveProfile()}
            />
          ) : undefined
        }
      >
        {activeTab === "umum" && (
          <div className="space-y-5">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Identitas & Kontak</CardTitle>
                <CardDescription>
                  Perubahan data langsung aktif pada header aplikasi dan direktori pengajar.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="profil-nama">Nama Lengkap *</Label>
                  <Input
                    id="profil-nama"
                    {...form.register("name")}
                    placeholder="Masukkan nama lengkap"
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? "profil-nama-error" : undefined}
                    className="h-10"
                  />
                  {errors.name && (
                    <p id="profil-nama-error" className="text-xs text-destructive">
                      {errors.name.message}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="profil-email">Email Akun (Read-only)</Label>
                    <div className="relative">
                      <Input
                        id="profil-email"
                        value={user.email}
                        readOnly
                        disabled
                        className="h-10 bg-muted pr-9 text-muted-foreground"
                      />
                      <Lock className="h-4 w-4 text-muted-foreground absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Email login tidak dapat diubah langsung.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="profil-telepon">No. Telepon / WhatsApp</Label>
                    <Input
                      id="profil-telepon"
                      {...form.register("nomor_telepon")}
                      placeholder="+6281234567890"
                      aria-invalid={Boolean(errors.nomor_telepon)}
                      aria-describedby={errors.nomor_telepon ? "profil-telepon-error" : undefined}
                      className="h-10"
                    />
                    {errors.nomor_telepon ? (
                      <p id="profil-telepon-error" className="text-xs text-destructive">
                        {errors.nomor_telepon.message}
                      </p>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        Format angka, +, -, atau spasi (8–20 karakter).
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="profil-bio">Bio Singkat</Label>
                    <span className="text-xs text-muted-foreground">
                      {bioValue.length} / 500
                    </span>
                  </div>
                  <Textarea
                    id="profil-bio"
                    rows={3}
                    {...form.register("bio")}
                    placeholder="Tuliskan peran atau pengalaman mengajar Anda..."
                    aria-invalid={Boolean(errors.bio)}
                    aria-describedby={errors.bio ? "profil-bio-error" : undefined}
                  />
                  {errors.bio && (
                    <p id="profil-bio-error" className="text-xs text-destructive">
                      {errors.bio.message}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>

            <InfoHalaqahCard user={user} />
          </div>
        )}

        {activeTab === "kredensial" && canShowKredensial && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Kredensial Pengajar & Tahfidz</CardTitle>
              <CardDescription>
                Data ini digunakan pada direktori pengajar, profil sanad, dan metadata penandatangan ijazah lembaga.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-2.5">
                <Label htmlFor="profil-spesialisasi">Spesialisasi</Label>
                <Input
                  id="profil-spesialisasi"
                  {...form.register("spesialisasi")}
                  placeholder="Contoh: Tahfidz 30 Juz, Qira'at"
                  aria-invalid={Boolean(errors.spesialisasi)}
                  aria-describedby={errors.spesialisasi ? "profil-spesialisasi-error" : undefined}
                  className="h-10"
                />
                <div className="flex flex-wrap gap-2">
                  {SPESIALISASI_CHIPS.map((chip) => {
                    const selected = spesialisasiValue
                      .split(",")
                      .map((s) => s.trim().toLowerCase())
                      .includes(chip.toLowerCase());
                    return (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => toggleSpesialisasiChip(chip)}
                        className={cn(
                          "rounded-full px-3 py-1 text-xs font-medium border transition-colors cursor-pointer",
                          selected
                            ? "bg-sidebar-accent text-sidebar-accent-foreground border-transparent font-semibold"
                            : "bg-muted text-muted-foreground border-transparent hover:text-foreground"
                        )}
                      >
                        {chip}
                      </button>
                    );
                  })}
                </div>
                {errors.spesialisasi && (
                  <p id="profil-spesialisasi-error" className="text-xs text-destructive">
                    {errors.spesialisasi.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="profil-ijazah">Nomor Ijazah / Sanad</Label>
                <Input
                  id="profil-ijazah"
                  {...form.register("no_ijazah")}
                  placeholder="Contoh: SANAD-2024-001"
                  aria-invalid={Boolean(errors.no_ijazah)}
                  aria-describedby={errors.no_ijazah ? "profil-ijazah-error" : "profil-ijazah-helper"}
                  className="h-10"
                />
                {errors.no_ijazah ? (
                  <p id="profil-ijazah-error" className="text-xs text-destructive">
                    {errors.no_ijazah.message}
                  </p>
                ) : (
                  <p id="profil-ijazah-helper" className="text-xs text-muted-foreground max-w-[65ch]">
                    Huruf, angka, spasi, titik, garis miring, dan tanda hubung (maks. 100 karakter).
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {activeTab === "keamanan" && (
          <div className="space-y-5">
            {/* Status Verifikasi Card */}
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="text-base">Status Verifikasi & Email</CardTitle>
                  {user.is_verified ? (
                    <Badge
                      variant="outline"
                      className="text-xs gap-1 border-transparent bg-sidebar-accent text-sidebar-accent-foreground font-semibold"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Terverifikasi
                    </Badge>
                  ) : (
                    <Badge
                      variant="outline"
                      className="text-xs gap-1 border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700/60 dark:bg-amber-950/30 dark:text-amber-300 font-semibold"
                    >
                      <ShieldAlert className="h-3.5 w-3.5" />
                      Belum Terverifikasi
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{user.email}</p>
                  <p className="text-xs text-muted-foreground">
                    {user.is_verified
                      ? "Alamat email akun Anda telah terverifikasi."
                      : "Kirim ulang tautan verifikasi · Cooldown 60 detik antar pengiriman."}
                  </p>
                </div>
                {!user.is_verified && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void handleResendVerification()}
                    disabled={isResending || resendCooldown > 0 || !isOnline}
                    className="gap-1.5 shrink-0"
                  >
                    {isResending ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Mail className="h-3.5 w-3.5" />
                    )}
                    {resendCooldown > 0
                      ? `Kirim ulang (${resendCooldown}d)`
                      : "Kirim Ulang Verifikasi"}
                  </Button>
                )}
              </CardContent>
            </Card>

            {/* Open Password Change Card */}
            <GantiPasswordForm
              isSubmitting={isSubmittingPassword}
              isImpersonating={isImpersonating}
              isOnline={isOnline}
              onSave={handleGantiPassword}
            />

            {/* 2FA Roadmap Slot (Non-Interactive) */}
            <Card className="bg-muted/30 shadow-none">
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Shield className="h-4 w-4 text-muted-foreground" />
                    Autentikasi 2 Langkah (2FA)
                  </CardTitle>
                  <Badge variant="secondary" className="text-xs font-medium">
                    Segera Hadir
                  </Badge>
                </div>
                <CardDescription className="max-w-[65ch]">
                  Perlindungan ekstra menggunakan kode aplikasi autentikator dan daftar sesi perangkat akan tersedia pada pembaruan berikutnya.
                </CardDescription>
              </CardHeader>
            </Card>

            {/* Danger Zone */}
            <Card>
              <CardHeader>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <CardTitle className="text-base text-destructive">
                      Zona Bahaya — Nonaktifkan Akun
                    </CardTitle>
                    <CardDescription className="max-w-[65ch]">
                      Menonaktifkan akun akan menghentikan akses masuk. Anda wajib mengetik alamat email akun sebagai konfirmasi.
                    </CardDescription>
                  </div>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    disabled={isImpersonating || !isOnline}
                    onClick={() => setIsDeactivateOpen(true)}
                    className="gap-1.5 shrink-0 self-start sm:self-center"
                  >
                    <Trash2 className="h-4 w-4" />
                    Nonaktifkan Akun
                  </Button>
                </div>
              </CardHeader>
            </Card>
          </div>
        )}
      </SettingsDetailLayout>

      {/* 3-Layer Unsaved Changes Dialog */}
      <AlertDialog open={isDialogOpen} onOpenChange={(open) => !open && cancelLeave()}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Perubahan Belum Disimpan</AlertDialogTitle>
            <AlertDialogDescription>
              Anda memiliki perubahan yang belum disimpan pada halaman profil. Pilih tindakan sebelum berpindah.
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
              disabled={isSubmittingProfil || !isOnline}
            >
              Simpan & Lanjutkan
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Deactivate Account Type-Email Confirmation Dialog (Artboard 25 Modal 1) */}
      <AlertDialog
        open={isDeactivateOpen}
        onOpenChange={(open) => {
          setIsDeactivateOpen(open);
          if (!open) setDeactivateConfirmEmail("");
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <div className="flex flex-wrap items-center gap-2">
              <AlertDialogTitle>Nonaktifkan Akun</AlertDialogTitle>
              <Badge variant="destructive" className="text-xs font-medium">
                Zona Bahaya
              </Badge>
            </div>
            <AlertDialogDescription>
              Akses Anda ke ruang kerja lembaga akan segera dicabut. Data setoran santri tetap aman tersimpan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-2 py-2">
            <Label htmlFor="deactivate-email-confirm">
              Ketik <span className="font-semibold text-foreground">{user.email}</span> untuk konfirmasi
            </Label>
            <Input
              id="deactivate-email-confirm"
              value={deactivateConfirmEmail}
              onChange={(e) => setDeactivateConfirmEmail(e.target.value)}
              placeholder={user.email}
              autoComplete="off"
              aria-invalid={
                deactivateConfirmEmail.length > 0 &&
                deactivateConfirmEmail.trim().toLowerCase() !== user.email.toLowerCase()
              }
              aria-describedby={
                deactivateConfirmEmail.length > 0 &&
                deactivateConfirmEmail.trim().toLowerCase() !== user.email.toLowerCase()
                  ? "deactivate-email-error"
                  : undefined
              }
            />
            {deactivateConfirmEmail.length > 0 &&
              deactivateConfirmEmail.trim().toLowerCase() !== user.email.toLowerCase() && (
                <p id="deactivate-email-error" className="text-xs text-destructive">
                  Alamat email belum cocok dengan akun Anda.
                </p>
              )}
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel
              disabled={isDeactivating}
              onClick={() => setDeactivateConfirmEmail("")}
            >
              Batal
            </AlertDialogCancel>
            <Button
              type="button"
              variant="destructive"
              disabled={
                isDeactivating ||
                !isOnline ||
                deactivateConfirmEmail.trim().toLowerCase() !== user.email.toLowerCase()
              }
              onClick={() => void handleDeactivateAccount()}
            >
              {isDeactivating ? "Memproses..." : "Nonaktifkan Akun"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export default UserProfilePage;
