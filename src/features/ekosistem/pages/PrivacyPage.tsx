import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Shield, Download, Trash2, CheckCircle2, ArrowLeft, Loader2 } from "lucide-react";
import { getErrorMessage } from "@/utils/error";
import { platformService } from "../api/platformService";
import { santriService } from "@/features/santri/api/services/santriService";
import { useAuth } from "@/features/auth/components/auth-provider";
import { isKepalaRole } from "@/types/domain/enums";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function PrivacyPage({ publicMode = false }: { publicMode?: boolean }) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const isAuthenticated = Boolean(user) && !publicMode;
  const isAdmin = user?.role ? isKepalaRole(user.role) : false;

  const [selectedSantriId, setSelectedSantriId] = useState("");
  const [consentType, setConsentType] = useState("DATA_SANTRI");
  const [erasureReason, setErasureReason] = useState("");
  const [erasureConfirm, setErasureConfirm] = useState("");

  const handleSelectSantri = (value: string) => {
    setSelectedSantriId(value);
    setErasureReason("");
    setErasureConfirm("");
  };

  const { data: policy } = useQuery({
    queryKey: ["privacy-policy"],
    queryFn: platformService.getPrivacyPolicy,
  });

  const { data: santriList = [] } = useQuery({
    queryKey: ["santri-list-all"],
    queryFn: () => santriService.getAll(),
    enabled: isAuthenticated,
  });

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
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `uupdp-export-santri-${activeSantri?.id_santri}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Ekspor portabilitas data JSON berhasil diunduh");
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err, "Gagal mengekspor data santri"));
    },
  });

  const eraseMutation = useMutation({
    mutationFn: () => platformService.requestSantriErasure(activeSantri!.id_santri, erasureReason.trim()),
    onSuccess: () => {
      toast.success("Data PII santri telah dianonimisasi dan ditandai terhapus");
      setErasureReason("");
      setErasureConfirm("");
      setSelectedSantriId("");
      void queryClient.invalidateQueries({ queryKey: ["santri-list-all"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err, "Gagal memproses penghapusan data"));
    },
  });

  return (
    <div className={publicMode ? "min-h-screen bg-background p-4 md:p-8 max-w-4xl mx-auto space-y-6" : "space-y-6 animate-in fade-in duration-300"}>
      {publicMode && (
        <Link to="/" className="inline-flex items-center text-xs text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-3.5 w-3.5 mr-1.5" /> Kembali ke Beranda
        </Link>
      )}

      <div className="border-b pb-5">
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <Shield className="h-6 w-6 text-primary" />
          Privasi &amp; Kepatuhan UU PDP
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          {policy?.regulation || "UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP)"}
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <CardTitle className="text-base">Kebijakan Perlindungan Data Anak &amp; Santri</CardTitle>
            {policy?.version && <Badge variant="outline">Versi {policy.version}</Badge>}
          </div>
          <CardDescription className="text-xs">
            Hak subjek data dan jenis persetujuan wali yang diakui platform.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-xs">
          <div>
            <p className="font-semibold mb-1.5">Jenis Persetujuan (Consent):</p>
            <div className="flex flex-wrap gap-1.5">
              {(policy?.consent_types || ["DATA_SANTRI", "WA_NOTIFIKASI", "AUDIO_SETORAN", "DISPLAY_MASKED"]).map((c) => (
                <Badge key={c} variant="secondary">{c}</Badge>
              ))}
            </div>
          </div>
          <div>
            <p className="font-semibold mb-1.5">Hak Subjek Data (Wali &amp; Lembaga):</p>
            <div className="flex flex-wrap gap-1.5">
              {(policy?.rights || ["ACCESS", "PORTABILITY_EXPORT", "RECTIFICATION", "ERASURE"]).map((r) => (
                <Badge key={r} variant="outline">{r}</Badge>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {isAuthenticated && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Aksi Compliance Data Santri</CardTitle>
            <CardDescription className="text-xs">
              Pilih santri untuk mencatat persetujuan wali, mengunduh arsip portabel JSON, atau anonimisasi PII.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="max-w-md space-y-1.5">
              <Label className="text-xs">Pilih Santri</Label>
              <Select
                value={activeSantri ? String(activeSantri.id_santri) : ""}
                onValueChange={handleSelectSantri}
              >
                <SelectTrigger><SelectValue placeholder="Pilih santri..." /></SelectTrigger>
                <SelectContent>
                  {santriList.map((s) => (
                    <SelectItem key={s.id_santri} value={String(s.id_santri)}>
                      {s.nama_santri}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {activeSantri && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-lg border p-4 space-y-3">
                  <div className="font-semibold text-sm flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-primary" />
                    Catat Consent Wali &amp; Ekspor Data
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Jenis Persetujuan</Label>
                    <Select value={consentType} onValueChange={setConsentType}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="DATA_SANTRI">DATA_SANTRI</SelectItem>
                        <SelectItem value="WA_NOTIFIKASI">WA_NOTIFIKASI</SelectItem>
                        <SelectItem value="AUDIO_SETORAN">AUDIO_SETORAN</SelectItem>
                        <SelectItem value="DISPLAY_MASKED">DISPLAY_MASKED</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="outline" disabled={consentMutation.isPending} onClick={() => consentMutation.mutate()}>
                      Simpan Log Consent
                    </Button>
                    <Button size="sm" disabled={exportMutation.isPending} onClick={() => exportMutation.mutate()}>
                      {exportMutation.isPending ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <Download className="h-3.5 w-3.5 mr-1.5" />}
                      Unduh JSON Portabel
                    </Button>
                  </div>
                </div>

                {isAdmin && (
                  <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 space-y-3">
                    <div className="font-semibold text-sm text-destructive flex items-center gap-2">
                      <Trash2 className="h-4 w-4" />
                      Permintaan Penghapusan &amp; Anonimisasi (Right to Erasure)
                    </div>
                    <Input
                      value={erasureReason}
                      onChange={(e) => setErasureReason(e.target.value)}
                      placeholder="Alasan permintaan (cth: Permintaan tertulis wali)"
                      className="text-xs"
                    />
                    <Input
                      value={erasureConfirm}
                      onChange={(e) => setErasureConfirm(e.target.value)}
                      placeholder={`Ketik "${activeSantri.nama_santri}" untuk konfirmasi`}
                      className="text-xs"
                    />
                    <Button
                      size="sm"
                      variant="destructive"
                      disabled={erasureConfirm.trim() !== activeSantri.nama_santri || eraseMutation.isPending}
                      onClick={() => eraseMutation.mutate()}
                    >
                      Anonimisasi Data PII Santri
                    </Button>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
