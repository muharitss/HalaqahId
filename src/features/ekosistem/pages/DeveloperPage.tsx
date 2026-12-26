import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { format } from "date-fns";
import { Code2, KeyRound, Webhook, Plus, Copy, Ban, Play, Trash2, Loader2, X } from "lucide-react";
import { getErrorMessage } from "@/utils/error";
import { platformService, type ApiClientItem, type WebhookItem } from "../api/platformService";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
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

export default function DeveloperPage() {
  const queryClient = useQueryClient();

  const [clientDialog, setClientDialog] = useState(false);
  const [clientForm, setClientForm] = useState({ nama_client: "", scopes: "read:santri, read:setoran", rate_limit_rpm: "120" });
  const [revealedSecret, setRevealedSecret] = useState<{ client_key: string; client_secret: string } | null>(null);
  const [confirmRevokeClient, setConfirmRevokeClient] = useState<ApiClientItem | null>(null);

  const [whDialog, setWhDialog] = useState(false);
  const [whForm, setWhForm] = useState({ target_url: "", events: "setoran.created, ijazah.issued" });
  const [revealedWebhookSecret, setRevealedWebhookSecret] = useState<{ target_url: string; secret_hmac: string } | null>(null);
  const [confirmDeleteWebhook, setConfirmDeleteWebhook] = useState<WebhookItem | null>(null);

  const { data: clients = [], isLoading: loadingClients } = useQuery({
    queryKey: ["dev-api-clients"],
    queryFn: platformService.getApiClients,
  });

  const { data: webhooks = [], isLoading: loadingWebhooks } = useQuery({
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
        scopes: clientForm.scopes.split(",").map((s) => s.trim()).filter(Boolean),
        rate_limit_rpm: parsedRpm,
      });
    },
    onSuccess: (created) => {
      toast.success("API Client dibuat. Salin Client Secret sekarang!");
      setClientDialog(false);
      setClientForm({ nama_client: "", scopes: "read:santri, read:setoran", rate_limit_rpm: "120" });
      if (created.client_secret) {
        setRevealedSecret({ client_key: created.client_key, client_secret: created.client_secret });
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
        events: whForm.events.split(",").map((s) => s.trim()).filter(Boolean),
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

  const copyText = (val: string) => {
    void navigator.clipboard?.writeText(val);
    toast.success("Disalin ke clipboard");
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="border-b pb-5">
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <Code2 className="h-6 w-6 text-primary" />
          Integrasi API &amp; Webhooks
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Kelola API key eksternal (SIMPON/LMS) dan endpoint webhook real-time bertanda tangan HMAC-SHA256.
        </p>
      </div>

      <Tabs defaultValue="clients" className="space-y-4">
        <TabsList>
          <TabsTrigger value="clients" className="gap-1.5">
            <KeyRound className="h-4 w-4" /> API Clients
          </TabsTrigger>
          <TabsTrigger value="webhooks" className="gap-1.5">
            <Webhook className="h-4 w-4" /> Webhooks
          </TabsTrigger>
        </TabsList>

        <TabsContent value="clients" className="space-y-4">
          {revealedSecret && (
            <Card className="border-amber-500/40 bg-amber-500/5">
              <CardHeader className="pb-2 flex flex-row items-start justify-between gap-2">
                <CardTitle className="text-sm">Simpan Client Secret Ini Sekarang (Hanya Ditampilkan Sekali)</CardTitle>
                <Button size="icon" variant="ghost" className="h-6 w-6 shrink-0" onClick={() => setRevealedSecret(null)} aria-label="Tutup">
                  <X className="h-3.5 w-3.5" />
                </Button>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2 bg-card p-2 rounded border">
                  <span>Key: <code className="font-mono">{revealedSecret.client_key}</code></span>
                  <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => copyText(revealedSecret.client_key)}>
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                </div>
                <div className="flex items-center justify-between gap-2 bg-card p-2 rounded border">
                  <span>Secret: <code className="font-mono break-all">{revealedSecret.client_secret}</code></span>
                  <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => copyText(revealedSecret.client_secret)}>
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base">Daftar API Clients</CardTitle>
                <CardDescription className="text-xs">Kredensial mesin untuk integrasi sistem akademik lain.</CardDescription>
              </div>
              <Button size="sm" onClick={() => setClientDialog(true)}>
                <Plus className="h-4 w-4 mr-1.5" /> Buat API Client
              </Button>
            </CardHeader>
            <CardContent>
              {loadingClients ? (
                <div className="py-8 text-center text-xs text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin inline mr-2" /> Memuat API clients...
                </div>
              ) : clients.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted-foreground border rounded-md border-dashed">
                  Belum ada API client terdaftar.
                </div>
              ) : (
                <div className="rounded-md border overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Nama Client</TableHead>
                        <TableHead>Client Key</TableHead>
                        <TableHead>Scopes</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Aksi</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {clients.map((c) => (
                        <TableRow key={c.id_client}>
                          <TableCell className="font-medium text-sm">{c.nama_client}</TableCell>
                          <TableCell className="font-mono text-xs">{c.client_key}</TableCell>
                          <TableCell className="text-xs">
                            {(c.scopes || []).join(", ")} ({c.rate_limit_rpm} RPM)
                          </TableCell>
                          <TableCell>
                            <Badge variant={c.is_active ? "default" : "destructive"}>
                              {c.is_active ? "Aktif" : "Dicabut"}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            {c.is_active && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 text-xs text-destructive"
                                onClick={() => setConfirmRevokeClient(c)}
                              >
                                <Ban className="h-3.5 w-3.5 mr-1" /> Cabut
                              </Button>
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

        <TabsContent value="webhooks" className="space-y-4">
          {revealedWebhookSecret && (
            <Card className="border-amber-500/40 bg-amber-500/5">
              <CardHeader className="pb-2 flex flex-row items-start justify-between gap-2">
                <CardTitle className="text-sm">Simpan Secret HMAC Webhook Ini Sekarang (Hanya Ditampilkan Sekali)</CardTitle>
                <Button size="icon" variant="ghost" className="h-6 w-6 shrink-0" onClick={() => setRevealedWebhookSecret(null)} aria-label="Tutup">
                  <X className="h-3.5 w-3.5" />
                </Button>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                <div className="bg-card p-2 rounded border">
                  <span className="text-muted-foreground">Target: </span>
                  <code className="font-mono break-all">{revealedWebhookSecret.target_url}</code>
                </div>
                <div className="flex items-center justify-between gap-2 bg-card p-2 rounded border">
                  <span>Secret HMAC: <code className="font-mono break-all">{revealedWebhookSecret.secret_hmac}</code></span>
                  <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => copyText(revealedWebhookSecret.secret_hmac)}>
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base">Endpoint Webhook</CardTitle>
                <CardDescription className="text-xs">Kirim event otomatis saat setoran dibuat atau ijazah terbit.</CardDescription>
              </div>
              <Button size="sm" onClick={() => setWhDialog(true)}>
                <Plus className="h-4 w-4 mr-1.5" /> Tambah Webhook
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              {loadingWebhooks ? (
                <div className="py-8 text-center text-xs text-muted-foreground">Memuat webhooks...</div>
              ) : webhooks.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted-foreground border rounded-md border-dashed">
                  Belum ada endpoint webhook.
                </div>
              ) : (
                webhooks.map((wh) => (
                  <div key={wh.id_webhook} className="rounded-lg border p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3 flex-wrap">
                      <div>
                        <div className="font-mono text-xs font-semibold break-all">{wh.target_url}</div>
                        <div className="flex items-center gap-2 mt-1 flex-wrap">
                          <Badge variant={wh.is_active ? "default" : "secondary"} className="text-[10px]">
                            {wh.is_active ? "Aktif" : "Nonaktif"}
                          </Badge>
                          {wh.secret_preview && (
                            <span className="text-[11px] font-mono text-muted-foreground">{wh.secret_preview}</span>
                          )}
                          <span className="text-[11px] text-muted-foreground">
                            Events: {(wh.events || []).join(", ")}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-xs"
                          disabled={testWhMutation.isPending}
                          onClick={() => testWhMutation.mutate(wh.id_webhook)}
                        >
                          <Play className="h-3 w-3 mr-1" /> Test
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-xs"
                          onClick={() => toggleWhMutation.mutate({ id: wh.id_webhook, is_active: !wh.is_active })}
                        >
                          {wh.is_active ? "Nonaktifkan" : "Aktifkan"}
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7 text-destructive"
                          onClick={() => setConfirmDeleteWebhook(wh)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>

                    {wh.logs && wh.logs.length > 0 && (
                      <div className="text-[11px] bg-muted/30 rounded p-2.5 space-y-1">
                        <div className="font-semibold text-muted-foreground">Log Pengiriman Terakhir:</div>
                        {wh.logs.slice(0, 3).map((l) => (
                          <div key={l.id_log} className="flex items-center justify-between">
                            <span>
                              <code>{l.event_name}</code> — <strong>{l.status}</strong> (HTTP {l.response_code ?? "-"})
                            </span>
                            <span className="text-muted-foreground">
                              {format(new Date(l.created_at), "dd/MM HH:mm")}
                            </span>
                          </div>
                        ))}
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
              <Label className="text-xs">Nama Integrasi</Label>
              <Input
                value={clientForm.nama_client}
                onChange={(e) => setClientForm((p) => ({ ...p, nama_client: e.target.value }))}
                placeholder="Contoh: SIMPON Pesantren"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Scopes (pisahkan koma)</Label>
              <Input
                value={clientForm.scopes}
                onChange={(e) => setClientForm((p) => ({ ...p, scopes: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Rate Limit (RPM)</Label>
              <Input
                type="number"
                min={1}
                max={10000}
                value={clientForm.rate_limit_rpm}
                onChange={(e) => setClientForm((p) => ({ ...p, rate_limit_rpm: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setClientDialog(false)}>Batal</Button>
            <Button disabled={!clientForm.nama_client.trim() || createClientMutation.isPending} onClick={() => createClientMutation.mutate()}>
              Buat Key
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog Create Webhook */}
      <Dialog open={whDialog} onOpenChange={setWhDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Daftarkan Endpoint Webhook</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs">URL Target (HTTPS/HTTP)</Label>
              <Input
                value={whForm.target_url}
                onChange={(e) => setWhForm((p) => ({ ...p, target_url: e.target.value }))}
                placeholder="https://example.org/webhooks/halaqah"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Daftar Event (pisahkan koma)</Label>
              <Input
                value={whForm.events}
                onChange={(e) => setWhForm((p) => ({ ...p, events: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setWhDialog(false)}>Batal</Button>
            <Button disabled={!whForm.target_url.trim() || createWhMutation.isPending} onClick={() => createWhMutation.mutate()}>
              Daftarkan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* AlertDialog Confirm Revoke API Client */}
      <AlertDialog open={Boolean(confirmRevokeClient)} onOpenChange={(open) => !open && setConfirmRevokeClient(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cabut API Client?</AlertDialogTitle>
            <AlertDialogDescription>
              Kredensial <strong>{confirmRevokeClient?.nama_client}</strong> akan langsung dinonaktifkan dan tidak dapat digunakan lagi oleh integrasi eksternal.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={revokeClientMutation.isPending}>Batal</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={revokeClientMutation.isPending}
              onClick={() => confirmRevokeClient && revokeClientMutation.mutate(confirmRevokeClient.id_client)}
            >
              Ya, Cabut Kredensial
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* AlertDialog Confirm Delete Webhook */}
      <AlertDialog open={Boolean(confirmDeleteWebhook)} onOpenChange={(open) => !open && setConfirmDeleteWebhook(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Endpoint Webhook?</AlertDialogTitle>
            <AlertDialogDescription>
              Webhook ke <code className="font-mono break-all">{confirmDeleteWebhook?.target_url}</code> beserta riwayat pengirimannya akan dihapus permanen.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteWhMutation.isPending}>Batal</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteWhMutation.isPending}
              onClick={() => confirmDeleteWebhook && deleteWhMutation.mutate(confirmDeleteWebhook.id_webhook)}
            >
              Ya, Hapus Webhook
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
