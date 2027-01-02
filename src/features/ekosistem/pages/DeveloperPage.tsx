import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { format } from "date-fns";
import {
  ArrowLeft,
  KeyRound,
  Webhook,
  Plus,
  Copy,
  Ban,
  Play,
  Trash2,
  X,
  AlertCircle,
  WifiOff,
} from "lucide-react";
import { getErrorMessage } from "@/utils/error";
import { useAuth } from "@/features/auth/components/auth-provider";
import { useOnlineStatus } from "@/features/settings/hooks/useOnlineStatus";
import { Role } from "@/types/domain/enums";
import { platformService, type ApiClientItem, type WebhookItem } from "../api/platformService";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

function ApiClientsTableSkeleton() {
  return (
    <div className="rounded-lg border border-border overflow-hidden">
      <div className="bg-muted/40 px-4 py-3 border-b border-border grid grid-cols-5 gap-4">
        <Skeleton className="h-3.5 w-24" />
        <Skeleton className="h-3.5 w-20" />
        <Skeleton className="h-3.5 w-32" />
        <Skeleton className="h-3.5 w-16" />
        <Skeleton className="h-3.5 w-12 ml-auto" />
      </div>
      <div className="divide-y divide-border">
        {[1, 2, 3, 4].map((row) => (
          <div key={row} className="px-4 py-3.5 grid grid-cols-5 gap-4 items-center">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-4 w-44" />
            <Skeleton className="h-5 w-14 rounded-full" />
            <Skeleton className="h-7 w-16 ml-auto rounded-md" />
          </div>
        ))}
      </div>
    </div>
  );
}

function WebhooksSkeleton() {
  return (
    <div className="space-y-3">
      {[1, 2].map((item) => (
        <div key={item} className="rounded-xl border border-border p-4 space-y-3">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div className="space-y-2 flex-1 min-w-[200px]">
              <Skeleton className="h-4 w-64 max-w-full" />
              <div className="flex items-center gap-2">
                <Skeleton className="h-5 w-14 rounded-full" />
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="h-3.5 w-40" />
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <Skeleton className="h-8 w-16 rounded-md" />
              <Skeleton className="h-8 w-24 rounded-md" />
              <Skeleton className="h-8 w-8 rounded-md" />
            </div>
          </div>
          <div className="rounded-lg border border-border/70 bg-muted/30 p-3 space-y-2">
            <Skeleton className="h-3.5 w-36" />
            <Skeleton className="h-4 w-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

function getHttpBadgeClass(code?: number | null, status?: string): string {
  if (typeof code === "number" && code >= 200 && code < 300) {
    return "bg-sidebar-accent text-sidebar-accent-foreground border-0";
  }
  const normalized = String(status || "").toUpperCase();
  if (normalized === "SUCCESS" || normalized === "DELIVERED") {
    return "bg-sidebar-accent text-sidebar-accent-foreground border-0";
  }
  if ((typeof code === "number" && code >= 400) || normalized === "FAILED" || normalized === "ERROR") {
    return "bg-destructive/10 text-destructive border-destructive/30";
  }
  return "";
}

export default function DeveloperPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isOnline = useOnlineStatus();
  const [searchParams, setSearchParams] = useSearchParams();

  const backPath =
    user?.role === Role.SUPERADMIN
      ? "/superadmin/settings"
      : "/kepala-muhafidz/settings";

  const rawTab = searchParams.get("tab");
  const activeTab = rawTab === "webhooks" ? "webhooks" : "clients";

  const handleTabChange = (nextTab: string) => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set("tab", nextTab === "webhooks" ? "webhooks" : "clients");
    setSearchParams(nextParams, { replace: true });
  };

  const [clientDialog, setClientDialog] = useState(false);
  const [clientForm, setClientForm] = useState({
    nama_client: "",
    scopes: "read:santri, read:setoran",
    rate_limit_rpm: "120",
  });
  const [revealedSecret, setRevealedSecret] = useState<{
    client_key: string;
    client_secret: string;
  } | null>(null);
  const [confirmRevokeClient, setConfirmRevokeClient] = useState<ApiClientItem | null>(null);

  const [whDialog, setWhDialog] = useState(false);
  const [whForm, setWhForm] = useState({
    target_url: "",
    events: "setoran.created, ijazah.issued",
  });
  const [revealedWebhookSecret, setRevealedWebhookSecret] = useState<{
    target_url: string;
    secret_hmac: string;
  } | null>(null);
  const [confirmDeleteWebhook, setConfirmDeleteWebhook] = useState<WebhookItem | null>(null);

  const {
    data: clients = [],
    isLoading: loadingClients,
    isError: clientsError,
    refetch: refetchClients,
  } = useQuery({
    queryKey: ["dev-api-clients"],
    queryFn: platformService.getApiClients,
  });

  const {
    data: webhooks = [],
    isLoading: loadingWebhooks,
    isError: webhooksError,
    refetch: refetchWebhooks,
  } = useQuery({
    queryKey: ["dev-webhooks"],
    queryFn: platformService.getWebhooks,
  });

  const createClientMutation = useMutation({
    mutationFn: () => {
      const parsedRpm = Number(clientForm.rate_limit_rpm);
      if (!Number.isInteger(parsedRpm) || parsedRpm < 1 || parsedRpm > 10000) {
        throw new Error("Rate limit harus berupa angka bulat antara 1 dan 10000 RPM");
      }
      return platformService.createApiClient({
        nama_client: clientForm.nama_client.trim(),
        scopes: clientForm.scopes
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        rate_limit_rpm: parsedRpm,
      });
    },
    onSuccess: (created) => {
      toast.success("API Client dibuat. Salin Client Secret sekarang!");
      setClientDialog(false);
      setClientForm({
        nama_client: "",
        scopes: "read:santri, read:setoran",
        rate_limit_rpm: "120",
      });
      if (created.client_secret) {
        setRevealedSecret({
          client_key: created.client_key,
          client_secret: created.client_secret,
        });
      }
      void queryClient.invalidateQueries({ queryKey: ["dev-api-clients"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err, "Gagal membuat API client"));
    },
  });

  const revokeClientMutation = useMutation({
    mutationFn: platformService.revokeApiClient,
    onSuccess: () => {
      toast.success("API Client dicabut");
      setConfirmRevokeClient(null);
      void queryClient.invalidateQueries({ queryKey: ["dev-api-clients"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err, "Gagal mencabut API client"));
    },
  });

  const createWhMutation = useMutation({
    mutationFn: () => {
      const trimmedUrl = whForm.target_url.trim();
      if (!/^https?:\/\//i.test(trimmedUrl)) {
        throw new Error("URL webhook harus diawali http:// atau https://");
      }
      return platformService.createWebhook({
        target_url: trimmedUrl,
        events: whForm.events
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      });
    },
    onSuccess: (created) => {
      toast.success("Webhook terdaftar. Salin Secret HMAC sekarang!");
      setWhDialog(false);
      setWhForm({ target_url: "", events: "setoran.created, ijazah.issued" });
      if (created.secret_hmac) {
        setRevealedWebhookSecret({
          target_url: created.target_url,
          secret_hmac: created.secret_hmac,
        });
      }
      void queryClient.invalidateQueries({ queryKey: ["dev-webhooks"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err, "Gagal mendaftarkan webhook"));
    },
  });

  const toggleWhMutation = useMutation({
    mutationFn: ({ id, is_active }: { id: number; is_active: boolean }) =>
      platformService.updateWebhook(id, { is_active }),
    onSuccess: () => {
      toast.success("Status webhook diperbarui");
      void queryClient.invalidateQueries({ queryKey: ["dev-webhooks"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err, "Gagal memperbarui status webhook"));
    },
  });

  const testWhMutation = useMutation({
    mutationFn: platformService.testWebhook,
    onSuccess: (res) => {
      toast.info(`Uji webhook: ${res.log.status} (HTTP ${res.log.response_code ?? "-"})`);
      void queryClient.invalidateQueries({ queryKey: ["dev-webhooks"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err, "Gagal menguji pengiriman webhook"));
    },
  });

  const deleteWhMutation = useMutation({
    mutationFn: platformService.deleteWebhook,
    onSuccess: () => {
      toast.success("Webhook dihapus");
      setConfirmDeleteWebhook(null);
      void queryClient.invalidateQueries({ queryKey: ["dev-webhooks"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err, "Gagal menghapus webhook"));
    },
  });

  const copyText = (val: string, label = "Nilai") => {
    void navigator.clipboard?.writeText(val);
    toast.success(`${label} disalin ke clipboard`);
  };

  return (
    <div className="w-full space-y-6 pb-20 md:pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-5">
        <div className="flex items-start gap-3 min-w-0">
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
          <div className="min-w-0 space-y-1">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              Portal Developer &amp; Webhook
            </h1>
            <p className="text-sm text-muted-foreground max-w-[65ch]">
              Kelola API Client eksternal (SIMPON/LMS) dan endpoint webhook bertanda tangan HMAC-SHA256.
            </p>
          </div>
        </div>
      </div>

      {/* Offline Banner */}
      {!isOnline && (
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
              Mode baca aktif. Pembuatan, pencabutan, pengujian, dan penghapusan kredensial dinonaktifkan sampai koneksi kembali tersambung.
            </p>
          </div>
        </div>
      )}

      <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-4">
        <TabsList>
          <TabsTrigger value="clients" className="gap-1.5">
            <KeyRound className="h-4 w-4" aria-hidden="true" />
            <span>API Clients</span>
            {!loadingClients && (
              <Badge variant="secondary" className="ml-1 px-1.5 py-0 text-[11px] tabular-nums">
                {clients.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="webhooks" className="gap-1.5">
            <Webhook className="h-4 w-4" aria-hidden="true" />
            <span>Webhooks</span>
            {!loadingWebhooks && (
              <Badge variant="secondary" className="ml-1 px-1.5 py-0 text-[11px] tabular-nums">
                {webhooks.length}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="clients" className="space-y-4 focus-visible:outline-none">
          {revealedSecret && (
            <Card className="rounded-xl border border-amber-500/40 bg-amber-500/5 shadow-sm">
              <CardHeader className="pb-2 flex flex-row items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge
                      variant="outline"
                      className="border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300 text-[11px]"
                    >
                      Sekali Tampil
                    </Badge>
                    <CardTitle className="text-sm font-semibold">
                      Simpan Client Secret Sekarang (Hanya Ditampilkan Sekali)
                    </CardTitle>
                  </div>
                  <CardDescription className="text-xs max-w-[65ch]">
                    Salin kredensial berikut ke server SIMPON atau LMS Anda. Secret tidak dapat ditampilkan kembali setelah banner ini ditutup.
                  </CardDescription>
                </div>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 shrink-0"
                  onClick={() => setRevealedSecret(null)}
                  aria-label="Tutup banner kredensial API client"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </Button>
              </CardHeader>
              <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="flex items-center justify-between gap-2 bg-card px-3 py-2 rounded-lg border border-border">
                  <span className="min-w-0 truncate">
                    <span className="text-muted-foreground mr-1.5">Key:</span>
                    <code className="font-mono text-foreground">{revealedSecret.client_key}</code>
                  </span>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7 shrink-0"
                    onClick={() => copyText(revealedSecret.client_key, "API Key")}
                    aria-label="Salin API Key"
                  >
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </div>
                <div className="flex items-center justify-between gap-2 bg-card px-3 py-2 rounded-lg border border-border">
                  <span className="min-w-0">
                    <span className="text-muted-foreground mr-1.5">Secret:</span>
                    <code className="font-mono break-all text-foreground">
                      {revealedSecret.client_secret}
                    </code>
                  </span>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7 shrink-0"
                    onClick={() => copyText(revealedSecret.client_secret, "Client Secret")}
                    aria-label="Salin Client Secret"
                  >
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          <Card className="rounded-xl border border-border shadow-sm">
            <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <CardTitle className="text-base">Daftar API Clients</CardTitle>
                <CardDescription className="text-xs max-w-[65ch]">
                  Kredensial mesin untuk integrasi sistem akademik lain seperti SIMPON, SIAKAD, atau LMS lembaga.
                </CardDescription>
              </div>
              <Button
                size="sm"
                className="self-start sm:self-auto shrink-0"
                disabled={!isOnline}
                onClick={() => setClientDialog(true)}
              >
                <Plus className="h-4 w-4 mr-1.5" aria-hidden="true" />
                Buat API Client
              </Button>
            </CardHeader>
            <CardContent>
              {loadingClients ? (
                <ApiClientsTableSkeleton />
              ) : clientsError ? (
                <div className="rounded-lg border border-destructive/30 bg-destructive/5 py-10 px-4 text-center space-y-3">
                  <AlertCircle className="h-5 w-5 text-destructive mx-auto" aria-hidden="true" />
                  <p className="text-sm font-medium text-destructive">
                    Gagal memuat daftar API client.
                  </p>
                  <Button variant="outline" size="sm" onClick={() => void refetchClients()}>
                    Coba Lagi
                  </Button>
                </div>
              ) : clients.length === 0 ? (
                <div className="py-10 px-4 text-center text-sm text-muted-foreground border border-dashed border-border rounded-xl space-y-1">
                  <p className="font-medium text-foreground">Belum ada API client terdaftar</p>
                  <p className="text-xs max-w-md mx-auto">
                    Buat kredensial baru untuk menghubungkan sistem eksternal ke REST API HalaqahId.
                  </p>
                </div>
              ) : (
                <div className="rounded-lg border border-border overflow-x-auto">
                  <Table>
                    <TableHeader className="bg-muted/40">
                      <TableRow className="hover:bg-transparent">
                        <TableHead className="text-xs font-medium">Nama Client</TableHead>
                        <TableHead className="text-xs font-medium">API Key</TableHead>
                        <TableHead className="text-xs font-medium">Scope &amp; Rate Limit</TableHead>
                        <TableHead className="text-xs font-medium">Status</TableHead>
                        <TableHead className="text-xs font-medium text-right">Aksi</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {clients.map((c) => (
                        <TableRow key={c.id_client} className="hover:bg-muted/30">
                          <TableCell className="font-medium text-sm text-foreground">
                            {c.nama_client}
                          </TableCell>
                          <TableCell className="font-mono text-xs text-muted-foreground">
                            <div className="inline-flex items-center gap-1.5">
                              <span>{c.client_key}</span>
                              <Button
                                type="button"
                                size="icon"
                                variant="ghost"
                                className="h-6 w-6 shrink-0"
                                onClick={() => copyText(c.client_key, "API Key")}
                                aria-label={`Salin API Key ${c.nama_client}`}
                              >
                                <Copy className="h-3 w-3" aria-hidden="true" />
                              </Button>
                            </div>
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground tabular-nums">
                            {(c.scopes || []).join(", ")} ({c.rate_limit_rpm} RPM)
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={c.is_active ? "secondary" : "destructive"}
                              className={
                                c.is_active
                                  ? "bg-sidebar-accent text-sidebar-accent-foreground border-0"
                                  : ""
                              }
                            >
                              {c.is_active ? "Aktif" : "Dicabut"}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            {c.is_active ? (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 text-xs text-destructive border-destructive/30 hover:bg-destructive/10"
                                disabled={!isOnline}
                                onClick={() => setConfirmRevokeClient(c)}
                              >
                                <Ban className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
                                Cabut
                              </Button>
                            ) : (
                              <span className="text-xs text-muted-foreground">—</span>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="webhooks" className="space-y-4 focus-visible:outline-none">
          {revealedWebhookSecret && (
            <Card className="rounded-xl border border-amber-500/40 bg-amber-500/5 shadow-sm">
              <CardHeader className="pb-2 flex flex-row items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge
                      variant="outline"
                      className="border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300 text-[11px]"
                    >
                      Sekali Tampil
                    </Badge>
                    <CardTitle className="text-sm font-semibold">
                      Simpan Secret HMAC Webhook Sekarang (Hanya Ditampilkan Sekali)
                    </CardTitle>
                  </div>
                  <CardDescription className="text-xs max-w-[65ch]">
                    Gunakan secret ini untuk memverifikasi tanda tangan HMAC-SHA256 pada server penerima webhook. Secret tidak dapat dilihat ulang setelah banner ditutup.
                  </CardDescription>
                </div>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 shrink-0"
                  onClick={() => setRevealedWebhookSecret(null)}
                  aria-label="Tutup banner secret webhook"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </Button>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                <div className="bg-card px-3 py-2 rounded-lg border border-border">
                  <span className="text-muted-foreground mr-1.5">Target:</span>
                  <code className="font-mono break-all text-foreground">
                    {revealedWebhookSecret.target_url}
                  </code>
                </div>
                <div className="flex items-center justify-between gap-2 bg-card px-3 py-2 rounded-lg border border-border">
                  <span className="min-w-0">
                    <span className="text-muted-foreground mr-1.5">Secret HMAC:</span>
                    <code className="font-mono break-all text-foreground">
                      {revealedWebhookSecret.secret_hmac}
                    </code>
                  </span>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7 shrink-0"
                    onClick={() => copyText(revealedWebhookSecret.secret_hmac, "Secret HMAC")}
                    aria-label="Salin Secret HMAC"
                  >
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          <Card className="rounded-xl border border-border shadow-sm">
            <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <CardTitle className="text-base">Endpoint Webhook</CardTitle>
                <CardDescription className="text-xs max-w-[65ch]">
                  Kirim notifikasi event real-time bertanda tangan HMAC-SHA256 saat setoran dibuat atau ijazah terbit.
                </CardDescription>
              </div>
              <Button
                size="sm"
                className="self-start sm:self-auto shrink-0"
                disabled={!isOnline}
                onClick={() => setWhDialog(true)}
              >
                <Plus className="h-4 w-4 mr-1.5" aria-hidden="true" />
                Tambah Webhook
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              {loadingWebhooks ? (
                <WebhooksSkeleton />
              ) : webhooksError ? (
                <div className="rounded-lg border border-destructive/30 bg-destructive/5 py-10 px-4 text-center space-y-3">
                  <AlertCircle className="h-5 w-5 text-destructive mx-auto" aria-hidden="true" />
                  <p className="text-sm font-medium text-destructive">
                    Gagal memuat endpoint webhook.
                  </p>
                  <Button variant="outline" size="sm" onClick={() => void refetchWebhooks()}>
                    Coba Lagi
                  </Button>
                </div>
              ) : webhooks.length === 0 ? (
                <div className="py-10 px-4 text-center text-sm text-muted-foreground border border-dashed border-border rounded-xl space-y-1">
                  <p className="font-medium text-foreground">Belum ada endpoint webhook</p>
                  <p className="text-xs max-w-md mx-auto">
                    Tambahkan URL HTTPS server Anda untuk menerima event halaqah secara otomatis.
                  </p>
                </div>
              ) : (
                webhooks.map((wh) => (
                  <div
                    key={wh.id_webhook}
                    className="rounded-xl border border-border bg-card p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3 flex-wrap">
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs font-semibold break-all text-foreground">
                            {wh.target_url}
                          </span>
                          <Badge
                            variant="secondary"
                            className={`text-[11px] ${
                              wh.is_active
                                ? "bg-sidebar-accent text-sidebar-accent-foreground border-0"
                                : ""
                            }`}
                          >
                            {wh.is_active ? "Aktif" : "Nonaktif"}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-x-3 gap-y-1 flex-wrap text-xs text-muted-foreground">
                          {wh.secret_preview && (
                            <span>
                              Signing Secret:{" "}
                              <code className="font-mono text-foreground">{wh.secret_preview}</code>
                            </span>
                          )}
                          <span>Event: {(wh.events || []).join(", ")}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 text-xs"
                          disabled={testWhMutation.isPending || !isOnline}
                          onClick={() => testWhMutation.mutate(wh.id_webhook)}
                        >
                          <Play className="h-3 w-3 mr-1" aria-hidden="true" />
                          Test
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 text-xs"
                          disabled={toggleWhMutation.isPending || !isOnline}
                          onClick={() =>
                            toggleWhMutation.mutate({
                              id: wh.id_webhook,
                              is_active: !wh.is_active,
                            })
                          }
                        >
                          {wh.is_active ? "Nonaktifkan" : "Aktifkan"}
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 text-destructive hover:bg-destructive/10"
                          disabled={!isOnline}
                          onClick={() => setConfirmDeleteWebhook(wh)}
                          aria-label={`Hapus webhook ${wh.target_url}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                      </div>
                    </div>

                    {wh.logs && wh.logs.length > 0 && (
                      <div className="text-xs bg-muted/30 border border-border/70 rounded-lg p-3 space-y-2">
                        <div className="font-medium text-muted-foreground">
                          Log Pengiriman Terakhir
                        </div>
                        <div className="space-y-1.5">
                          {wh.logs.slice(0, 3).map((l) => (
                            <div
                              key={l.id_log}
                              className="flex items-center justify-between gap-2 flex-wrap"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <Badge
                                  variant="outline"
                                  className={`text-[11px] tabular-nums shrink-0 ${getHttpBadgeClass(
                                    l.response_code,
                                    l.status
                                  )}`}
                                >
                                  HTTP {l.response_code ?? "-"}
                                </Badge>
                                <span className="truncate text-foreground">
                                  <code className="font-mono">{l.event_name}</code> —{" "}
                                  <strong className="font-medium">{l.status}</strong>
                                </span>
                              </div>
                              <span className="text-muted-foreground tabular-nums shrink-0">
                                {format(new Date(l.created_at), "dd/MM HH:mm")}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Dialog Create API Client */}
      <Dialog open={clientDialog} onOpenChange={setClientDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Buat API Client Baru</DialogTitle>
            <DialogDescription className="text-xs">
              Generate kredensial untuk mengakses REST API secara terprogram.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="dev-client-name" className="text-xs">
                Nama Integrasi
              </Label>
              <Input
                id="dev-client-name"
                value={clientForm.nama_client}
                onChange={(e) => setClientForm((p) => ({ ...p, nama_client: e.target.value }))}
                placeholder="Contoh: SIMPON Pesantren"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dev-client-scopes" className="text-xs">
                Scopes (pisahkan koma)
              </Label>
              <Input
                id="dev-client-scopes"
                value={clientForm.scopes}
                onChange={(e) => setClientForm((p) => ({ ...p, scopes: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dev-client-rpm" className="text-xs">
                Rate Limit (RPM)
              </Label>
              <Input
                id="dev-client-rpm"
                type="number"
                min={1}
                max={10000}
                value={clientForm.rate_limit_rpm}
                onChange={(e) => setClientForm((p) => ({ ...p, rate_limit_rpm: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setClientDialog(false)}>
              Batal
            </Button>
            <Button
              disabled={!clientForm.nama_client.trim() || createClientMutation.isPending || !isOnline}
              onClick={() => createClientMutation.mutate()}
            >
              {createClientMutation.isPending ? "Membuat..." : "Buat Key"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog Create Webhook */}
      <Dialog open={whDialog} onOpenChange={setWhDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Daftarkan Endpoint Webhook</DialogTitle>
            <DialogDescription className="text-xs">
              Tentukan URL penerima dan daftar event yang akan dikirim secara real-time.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="dev-webhook-url" className="text-xs">
                URL Target (HTTPS/HTTP)
              </Label>
              <Input
                id="dev-webhook-url"
                value={whForm.target_url}
                onChange={(e) => setWhForm((p) => ({ ...p, target_url: e.target.value }))}
                placeholder="https://example.org/webhooks/halaqah"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dev-webhook-events" className="text-xs">
                Daftar Event (pisahkan koma)
              </Label>
              <Input
                id="dev-webhook-events"
                value={whForm.events}
                onChange={(e) => setWhForm((p) => ({ ...p, events: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setWhDialog(false)}>
              Batal
            </Button>
            <Button
              disabled={!whForm.target_url.trim() || createWhMutation.isPending || !isOnline}
              onClick={() => createWhMutation.mutate()}
            >
              {createWhMutation.isPending ? "Mendaftarkan..." : "Daftarkan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* AlertDialog Confirm Revoke API Client */}
      <AlertDialog
        open={Boolean(confirmRevokeClient)}
        onOpenChange={(open) => !open && setConfirmRevokeClient(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cabut API Client?</AlertDialogTitle>
            <AlertDialogDescription>
              Kredensial <strong>{confirmRevokeClient?.nama_client}</strong> akan langsung
              dinonaktifkan dan tidak dapat digunakan lagi oleh integrasi eksternal.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={revokeClientMutation.isPending}>Batal</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={revokeClientMutation.isPending}
              onClick={() =>
                confirmRevokeClient && revokeClientMutation.mutate(confirmRevokeClient.id_client)
              }
            >
              {revokeClientMutation.isPending ? "Mencabut..." : "Ya, Cabut Kredensial"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* AlertDialog Confirm Delete Webhook */}
      <AlertDialog
        open={Boolean(confirmDeleteWebhook)}
        onOpenChange={(open) => !open && setConfirmDeleteWebhook(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Endpoint Webhook?</AlertDialogTitle>
            <AlertDialogDescription>
              Webhook ke{" "}
              <code className="font-mono break-all">{confirmDeleteWebhook?.target_url}</code> beserta
              riwayat pengirimannya akan dihapus permanen.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteWhMutation.isPending}>Batal</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteWhMutation.isPending}
              onClick={() =>
                confirmDeleteWebhook && deleteWhMutation.mutate(confirmDeleteWebhook.id_webhook)
              }
            >
              {deleteWhMutation.isPending ? "Menghapus..." : "Ya, Hapus Webhook"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
