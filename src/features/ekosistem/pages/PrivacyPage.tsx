import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  Download,
  CheckCircle2,
  ArrowLeft,
  AlertCircle,
  WifiOff,
  Loader2,
} from "lucide-react";
import { getErrorMessage } from "@/utils/error";
import { downloadBlob } from "@/utils/download";
import { platformService } from "../api/platformService";
import { santriService } from "@/features/santri/api/services/santriService";
import { useAuth } from "@/features/auth/components/auth-provider";
import { useOnlineStatus } from "@/features/settings/hooks/useOnlineStatus";
import { isKepalaRole, Role } from "@/types/domain/enums";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const DEFAULT_CONSENT_TYPES = [
  "DATA_SANTRI",
  "WA_NOTIFIKASI",
  "AUDIO_SETORAN",
  "DISPLAY_MASKED",
] as const;

export const DEFAULT_DATA_RIGHTS = [
  "ACCESS",
  "PORTABILITY_EXPORT",
  "RECTIFICATION",
  "ERASURE",
] as const;

// eslint-disable-next-line react-refresh/only-export-components
export const PRIVACY_CONSENT_LABELS: Record<string, string> = {
  DATA_SANTRI: "Data Pokok Santri",
  WA_NOTIFIKASI: "Notifikasi WhatsApp Wali",
  AUDIO_SETORAN: "Rekaman Audio Setoran",
  DISPLAY_MASKED: "Display TV Tersamarkan",
};

// eslint-disable-next-line react-refresh/only-export-components
export const PRIVACY_RIGHT_LABELS: Record<string, string> = {
  ACCESS: "Hak Akses Data",
  PORTABILITY_EXPORT: "Ekspor Portabilitas JSON",
  RECTIFICATION: "Perbaikan Data",
  ERASURE: "Hak Penghapusan PII",
};

function formatFallbackCode(code: string): string {
  return code
    .trim()
    .toLowerCase()
    .split(/[_\s]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

// eslint-disable-next-line react-refresh/only-export-components
export function formatConsentTypeLabel(code: string): string {
  const key = code.trim().toUpperCase();
  if (PRIVACY_CONSENT_LABELS[key]) return PRIVACY_CONSENT_LABELS[key];
  return formatFallbackCode(code);
}

// eslint-disable-next-line react-refresh/only-export-components
export function formatDataRightLabel(code: string): string {
  const key = code.trim().toUpperCase();
  if (PRIVACY_RIGHT_LABELS[key]) return PRIVACY_RIGHT_LABELS[key];
  return formatFallbackCode(code);
}

export default function PrivacyPage({ publicMode = false }: { publicMode?: boolean }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isOnline = useOnlineStatus();

  const isAuthenticated = Boolean(user) && !publicMode;
  const isAdmin = user?.role ? isKepalaRole(user.role) : false;
  const backPath =
    user?.role === Role.SUPERADMIN
      ? "/superadmin/settings"
      : user && isKepalaRole(user.role)
        ? "/kepala-muhafidz/settings"
        : "/muhafidz/settings";

  const [selectedSantriId, setSelectedSantriId] = useState("");
  const [consentType, setConsentType] = useState<string>(DEFAULT_CONSENT_TYPES[0]);
  const [erasureReason, setErasureReason] = useState("");
  const [erasureConfirm, setErasureConfirm] = useState("");
  const [lastConsentNote, setLastConsentNote] = useState<string | null>(null);

  const handleSelectSantri = (value: string) => {
    setSelectedSantriId(value);
    setErasureReason("");
    setErasureConfirm("");
  };

  const {
    data: policy,
    isLoading: loadingPolicy,
    isError: policyError,
    refetch: refetchPolicy,
  } = useQuery({
    queryKey: ["privacy-policy"],
    queryFn: platformService.getPrivacyPolicy,
  });

  const {
    data: santriList = [],
    isLoading: loadingSantri,
    isError: santriError,
    refetch: refetchSantri,
  } = useQuery({
    queryKey: ["santri-list-all"],
    queryFn: () => santriService.getAll(),
    enabled: isAuthenticated,
  });

  const consentTypes =
    policy?.consent_types && policy.consent_types.length > 0
      ? policy.consent_types
      : [...DEFAULT_CONSENT_TYPES];

  const dataRights =
    policy?.rights && policy.rights.length > 0
      ? policy.rights
      : [...DEFAULT_DATA_RIGHTS];

  const activeSantri =
    santriList.find((s) => String(s.id_santri) === selectedSantriId) || santriList[0] || null;

  const consentMutation = useMutation({
    mutationFn: () =>
      platformService.recordParentalConsent({
        id_santri: activeSantri?.id_santri,
        jenis_persetujuan: consentType,
        versi_kebijakan: policy?.version || "1.0-UUPDP-2026",
      }),
    onSuccess: () => {
      const label = formatConsentTypeLabel(consentType);
      const timeLabel = new Intl.DateTimeFormat("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(new Date());
      setLastConsentNote(
        `Log consent "${label}" dicatat pada ${timeLabel} (versi ${policy?.version || "1.0-UUPDP-2026"}).`
      );
      toast.success("Log persetujuan (consent) UU PDP tercatat");
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err, "Gagal mencatat persetujuan"));
    },
  });

  const exportMutation = useMutation({
    mutationFn: () => platformService.exportSantriData(activeSantri!.id_santri),
    onSuccess: (payload) => {
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      downloadBlob(blob, `uupdp-export-santri-${activeSantri?.id_santri}.json`);
      toast.success("Ekspor portabilitas data JSON berhasil diunduh");
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err, "Gagal mengekspor data santri"));
    },
  });

  const eraseMutation = useMutation({
    mutationFn: () =>
      platformService.requestSantriErasure(activeSantri!.id_santri, erasureReason.trim()),
    onSuccess: () => {
      toast.success("Data PII santri telah dianonimisasi dan ditandai terhapus");
      setErasureReason("");
      setErasureConfirm("");
      setSelectedSantriId("");
      setLastConsentNote(null);
      void queryClient.invalidateQueries({ queryKey: ["santri-list-all"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err, "Gagal memproses penghapusan data"));
    },
  });

  return (
    <div
      className={
        publicMode
          ? "min-h-screen bg-background p-4 md:p-8 max-w-4xl mx-auto space-y-6"
          : "w-full space-y-6 pb-20 md:pb-12"
      }
    >
      {publicMode && (
        <Link
          to="/"
          className="inline-flex items-center text-xs text-muted-foreground hover:text-foreground gap-1.5"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Kembali ke Beranda
        </Link>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-5">
        <div className="flex items-start gap-3 min-w-0">
          {!publicMode && (
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => navigate(backPath)}
              className="rounded-xl h-9 w-9 shrink-0 bg-card hover:bg-muted shadow-xs mt-0.5"
              title="Kembali ke Pengaturan"
              aria-label="Kembali ke Pengaturan"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Button>
          )}
          <div className="min-w-0 space-y-1">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              Privasi &amp; Kepatuhan UU PDP
            </h1>
            <p className="text-sm text-muted-foreground max-w-[65ch]">
              {policy?.regulation ||
                "UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP)."}
            </p>
          </div>
        </div>
      </div>

      {/* Offline Banner */}
      {!publicMode && !isOnline && (
        <div
          role="status"
          className="rounded-xl border border-amber-500/40 bg-amber-500/5 px-4 py-3 flex items-start gap-2.5 text-xs"
        >
          <WifiOff
            className="h-4 w-4 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="space-y-0.5">
            <p className="font-medium text-amber-900 dark:text-amber-200">
              Koneksi Internet Terputus
            </p>
            <p className="text-amber-800/90 dark:text-amber-300/90 max-w-[65ch]">
              Mode baca aktif. Pencatatan consent, ekspor portabilitas data, dan anonimisasi PII dinonaktifkan sampai koneksi kembali tersambung.
            </p>
          </div>
        </div>
      )}

      {/* Card 1: Kebijakan Perlindungan Data Santri */}
      <Card className="rounded-xl border border-border shadow-sm">
        <CardHeader>
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div className="space-y-1">
              <CardTitle className="text-base">Kebijakan Perlindungan Data Santri</CardTitle>
              <CardDescription className="text-xs max-w-[65ch]">
                Cakupan pemrosesan data pribadi dan hak subjek data yang berlaku di seluruh halaqah lembaga.
              </CardDescription>
            </div>
            {policy?.version && (
              <Badge variant="outline" className="text-[11px] shrink-0">
                Versi {policy.version}
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {loadingPolicy ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {[1, 2].map((col) => (
                <div key={col} className="space-y-2.5">
                  <Skeleton className="h-4 w-44" />
                  <div className="flex flex-wrap gap-2">
                    <Skeleton className="h-6 w-32 rounded-full" />
                    <Skeleton className="h-6 w-36 rounded-full" />
                    <Skeleton className="h-6 w-28 rounded-full" />
                    <Skeleton className="h-6 w-32 rounded-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : policyError ? (
            <div className="rounded-lg border border-destructive/30 bg-destructive/5 py-6 px-4 text-center space-y-2.5">
              <AlertCircle className="h-5 w-5 text-destructive mx-auto" aria-hidden="true" />
              <p className="text-xs font-medium text-destructive">
                Gagal memuat rincian kebijakan privasi terbaru.
              </p>
              <Button variant="outline" size="sm" onClick={() => void refetchPolicy()}>
                Coba Lagi
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
              <div className="space-y-2.5">
                <p className="font-semibold text-foreground">Kategori Data yang Diproses</p>
                <div className="flex flex-wrap gap-2">
                  {consentTypes.map((code) => (
                    <Badge key={code} variant="secondary" className="font-medium">
                      {formatConsentTypeLabel(code)}
                    </Badge>
                  ))}
                </div>
              </div>
              <div className="space-y-2.5">
                <p className="font-semibold text-foreground">
                  Hak Subjek Data (Pasal 5–13 UU PDP)
                </p>
                <div className="flex flex-wrap gap-2">
                  {dataRights.map((code) => (
                    <Badge key={code} variant="outline" className="font-medium">
                      {formatDataRightLabel(code)}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Card 2: Aksi Compliance Data Santri */}
      {isAuthenticated && (
        <Card className="rounded-xl border border-border shadow-sm">
          <CardHeader>
            <CardTitle className="text-base">Aksi Compliance Data Santri</CardTitle>
            <CardDescription className="text-xs max-w-[65ch]">
              Catat persetujuan tertulis wali santri atau ekspor salinan data portabel dalam format JSON terstruktur.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {loadingSantri ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Skeleton className="h-3.5 w-24" />
                  <Skeleton className="h-9 w-full rounded-md" />
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-3.5 w-36" />
                  <Skeleton className="h-9 w-full rounded-md" />
                </div>
              </div>
            ) : santriError ? (
              <div className="rounded-lg border border-destructive/30 bg-destructive/5 py-6 px-4 text-center space-y-2.5">
                <AlertCircle className="h-5 w-5 text-destructive mx-auto" aria-hidden="true" />
                <p className="text-xs font-medium text-destructive">
                  Gagal memuat daftar santri untuk aksi kepatuhan.
                </p>
                <Button variant="outline" size="sm" onClick={() => void refetchSantri()}>
                  Coba Lagi
                </Button>
              </div>
            ) : santriList.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border py-8 px-4 text-center text-xs text-muted-foreground">
                Belum ada data santri aktif yang tersedia untuk dipilih.
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="privacy-santri-select" className="text-xs">
                      Pilih Santri
                    </Label>
                    <Select
                      value={activeSantri ? String(activeSantri.id_santri) : ""}
                      onValueChange={handleSelectSantri}
                    >
                      <SelectTrigger id="privacy-santri-select">
                        <SelectValue placeholder="Pilih santri..." />
                      </SelectTrigger>
                      <SelectContent>
                        {santriList.map((s) => (
                          <SelectItem key={s.id_santri} value={String(s.id_santri)}>
                            {s.nama_santri}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="privacy-consent-select" className="text-xs">
                      Jenis Persetujuan (Consent)
                    </Label>
                    <Select value={consentType} onValueChange={setConsentType}>
                      <SelectTrigger id="privacy-consent-select">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {consentTypes.map((code) => (
                          <SelectItem key={code} value={code}>
                            {formatConsentTypeLabel(code)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {activeSantri && (
                  <div className="border-t border-border pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <p className="text-xs text-muted-foreground flex items-start gap-2 max-w-[65ch]">
                      <CheckCircle2
                        className="h-4 w-4 text-sidebar-accent-foreground shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>
                        {lastConsentNote ||
                          `Persetujuan akan dicatat mengacu pada kebijakan versi ${
                            policy?.version || "1.0-UUPDP-2026"
                          }.`}
                      </span>
                    </p>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={consentMutation.isPending || !isOnline}
                        onClick={() => consentMutation.mutate()}
                      >
                        {consentMutation.isPending ? "Menyimpan..." : "Simpan Log Consent"}
                      </Button>
                      <Button
                        size="sm"
                        disabled={exportMutation.isPending || !isOnline}
                        onClick={() => exportMutation.mutate()}
                      >
                        {exportMutation.isPending ? (
                          <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <Download className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                        )}
                        Unduh JSON Portabel
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      )}

      {/* Card 3: Zona Bahaya — Penghapusan & Anonimisasi PII (Terpisah, Khusus Admin) */}
      {isAuthenticated && isAdmin && (
        <Card className="rounded-xl border border-destructive/30 bg-destructive/5 shadow-sm">
          <CardHeader>
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div className="space-y-1">
                <CardTitle className="text-base font-semibold text-destructive">
                  Zona Bahaya — Penghapusan &amp; Anonimisasi PII
                </CardTitle>
                <CardDescription className="text-xs max-w-[65ch]">
                  Menghapus identitas pribadi santri (nama lengkap, nomor telepon wali, alamat) secara permanen sambil menjaga statistik setoran teranonimisasi.
                </CardDescription>
              </div>
              <Badge variant="destructive" className="shrink-0 text-[11px]">
                Khusus Admin
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {!activeSantri ? (
              <p className="text-xs text-muted-foreground">
                Pilih santri pada bagian Aksi Compliance Data Santri terlebih dahulu untuk memproses permintaan penghapusan data pribadi.
              </p>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="privacy-erasure-reason" className="text-xs">
                      Alasan Permintaan Tertulis Wali
                    </Label>
                    <Input
                      id="privacy-erasure-reason"
                      value={erasureReason}
                      onChange={(e) => setErasureReason(e.target.value)}
                      placeholder="Contoh: Surat permintaan tertulis wali No. 014/XII/2026"
                      className="text-xs bg-card"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="privacy-erasure-confirm" className="text-xs">
                      Konfirmasi Nama Santri
                    </Label>
                    <Input
                      id="privacy-erasure-confirm"
                      value={erasureConfirm}
                      onChange={(e) => setErasureConfirm(e.target.value)}
                      placeholder={`Ketik "${activeSantri.nama_santri}" untuk konfirmasi`}
                      className="text-xs bg-card"
                    />
                  </div>
                </div>

                <div className="border-t border-destructive/20 pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-xs text-muted-foreground max-w-[65ch]">
                    Tindakan ini tidak dapat dibatalkan dan akan tercatat di log audit kepatuhan lembaga.
                  </p>
                  <Button
                    size="sm"
                    variant="destructive"
                    className="shrink-0 self-start sm:self-auto"
                    disabled={
                      erasureConfirm.trim() !== activeSantri.nama_santri ||
                      eraseMutation.isPending ||
                      !isOnline
                    }
                    onClick={() => eraseMutation.mutate()}
                  >
                    {eraseMutation.isPending ? "Memproses..." : "Anonimisasi Data PII Santri"}
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
