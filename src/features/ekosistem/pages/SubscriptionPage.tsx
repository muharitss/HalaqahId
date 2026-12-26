import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { format } from "date-fns";
import { CreditCard, Sparkles, Check, AlertTriangle, XCircle, Loader2, BarChart3, ArrowLeft } from "lucide-react";
import { platformService, type PlanItem } from "../api/platformService";
import { useAuth } from "@/features/auth/components/auth-provider";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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
import { getErrorMessage } from "@/utils/error";

function formatRupiah(amount: string | number) {
  const num = Number(amount || 0);
  if (num === 0) return "Gratis";
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(num);
}

export default function SubscriptionPage({ publicMode = false }: { publicMode?: boolean }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAuthenticated = Boolean(user) && !publicMode;
  const canManageBilling = user?.role === "ADMIN" || user?.role === "SUPERADMIN";
  const [durationMonths, setDurationMonths] = useState("1");
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);
  const [invoiceNotice, setInvoiceNotice] = useState<{
    status: string;
    message: string;
    nomorInvoice?: string;
    jumlah?: number;
  } | null>(null);

  const { data: plans = [], isLoading: loadingPlans } = useQuery({
    queryKey: ["subscription-plans"],
    queryFn: platformService.getPlans,
  });

  const { data: currentSub, isLoading: loadingSub } = useQuery({
    queryKey: ["subscription-current"],
    queryFn: platformService.getMySubscription,
    enabled: isAuthenticated,
  });

  const { data: usage } = useQuery({
    queryKey: ["subscription-usage"],
    queryFn: platformService.getUsage,
    enabled: isAuthenticated,
  });

  const subscribeMutation = useMutation({
    mutationFn: (kodePlan: string) =>
      platformService.subscribe({
        kode_plan: kodePlan,
        duration_months: Number(durationMonths) || 1,
      }),
    onSuccess: (res) => {
      toast.success(res.message || "Langganan berhasil diproses");
      setInvoiceNotice({
        status: res.status,
        message: res.message,
        nomorInvoice: res.invoice?.nomor_invoice,
        jumlah: res.invoice?.jumlah,
      });
      void queryClient.invalidateQueries({ queryKey: ["subscription-current"] });
      void queryClient.invalidateQueries({ queryKey: ["subscription-usage"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err, "Gagal memproses langganan"));
    },
  });

  const cancelMutation = useMutation({
    mutationFn: platformService.cancelSubscription,
    onSuccess: () => {
      toast.success("Langganan berhasil dibatalkan");
      setCancelConfirmOpen(false);
      void queryClient.invalidateQueries({ queryKey: ["subscription-current"] });
      void queryClient.invalidateQueries({ queryKey: ["subscription-usage"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err, "Gagal membatalkan langganan"));
    },
  });

  const renderFeatures = (fitur: PlanItem["fitur_diizinkan"]) => {
    if (Array.isArray(fitur)) return fitur;
    if (fitur && typeof fitur === "object") {
      return Object.entries(fitur)
        .filter(([, v]) => Boolean(v))
        .map(([k]) => k);
    }
    return [];
  };

  return (
    <div className={publicMode ? "min-h-screen bg-background p-4 md:p-8 max-w-6xl mx-auto space-y-6" : "space-y-6 animate-in fade-in duration-300"}>
      {publicMode && (
        <Link to="/" className="inline-flex items-center text-xs text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-3.5 w-3.5 mr-1.5" /> Kembali ke Beranda
        </Link>
      )}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <CreditCard className="h-6 w-6 text-primary" />
            Langganan &amp; Kuota Lembaga
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Kelola paket SaaS tenant, pantau kuota santri/halaqah, dan upgrade fitur rapor, ijazah &amp; sanad.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Durasi:</span>
          <Select value={durationMonths} onValueChange={setDurationMonths}>
            <SelectTrigger className="w-32 h-8 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="1">1 Bulan</SelectItem>
              <SelectItem value="3">3 Bulan</SelectItem>
              <SelectItem value="6">6 Bulan</SelectItem>
              <SelectItem value="12">12 Bulan</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Status + Quota */}
      {isAuthenticated && (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="text-base">Paket Aktif Saat Ini</CardTitle>
            <CardDescription className="text-xs">Status billing tenant Anda.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {loadingSub ? (
              <div className="py-6 flex items-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Memuat status langganan...
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-lg font-bold">
                    {currentSub?.plan?.nama_plan || usage?.plan_name || "Belum Berlangganan"}
                  </span>
                  <Badge variant={currentSub?.is_active ? "default" : "secondary"}>
                    {currentSub?.status || usage?.subscription_status || "NO_SUBSCRIPTION"}
                  </Badge>
                </div>
                {currentSub?.selesai && (
                  <p className="text-xs text-muted-foreground">
                    Berlaku sampai{" "}
                    <span className="font-medium text-foreground">
                      {format(new Date(currentSub.selesai), "dd MMM yyyy")}
                    </span>{" "}
                    ({usage?.days_remaining ?? 0} hari tersisa)
                  </p>
                )}
                {currentSub?.is_active && canManageBilling && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-destructive border-destructive/30 hover:bg-destructive/10 mt-2"
                    disabled={cancelMutation.isPending}
                    onClick={() => setCancelConfirmOpen(true)}
                  >
                    <XCircle className="h-3.5 w-3.5 mr-1.5" /> Batalkan Langganan
                  </Button>
                )}
              </>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-primary" />
              Pemakaian Kuota Tenant
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {usage ? (
              <>
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center text-xs gap-2">
                    <span>Jumlah Santri</span>
                    <span
                      className={
                        usage.usage.santri.is_exceeded
                          ? "font-semibold text-destructive"
                          : "font-semibold"
                      }
                    >
                      {usage.usage.santri.current} /{" "}
                      {usage.usage.santri.limit ?? "Tanpa Batas"}
                      {usage.usage.santri.is_exceeded && " (Melebihi Kuota)"}
                    </span>
                  </div>
                  {usage.usage.santri.limit !== null ? (
                    <Progress
                      value={Math.min(
                        100,
                        (usage.usage.santri.current / Math.max(1, usage.usage.santri.limit)) * 100
                      )}
                      className="h-2"
                    />
                  ) : (
                    <Badge variant="outline" className="text-[10px]">Tanpa batas</Badge>
                  )}
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center text-xs gap-2">
                    <span>Jumlah Halaqah</span>
                    <span
                      className={
                        usage.usage.halaqah.is_exceeded
                          ? "font-semibold text-destructive"
                          : "font-semibold"
                      }
                    >
                      {usage.usage.halaqah.current} /{" "}
                      {usage.usage.halaqah.limit ?? "Tanpa Batas"}
                      {usage.usage.halaqah.is_exceeded && " (Melebihi Kuota)"}
                    </span>
                  </div>
                  {usage.usage.halaqah.limit !== null ? (
                    <Progress
                      value={Math.min(
                        100,
                        (usage.usage.halaqah.current / Math.max(1, usage.usage.halaqah.limit)) * 100
                      )}
                      className="h-2"
                    />
                  ) : (
                    <Badge variant="outline" className="text-[10px]">Tanpa batas</Badge>
                  )}
                </div>
                <div className="text-xs text-muted-foreground">
                  Sekolah terkelola dalam tenant: <strong>{usage.usage.sekolah_count}</strong>
                </div>
              </>
            ) : (
              <div className="text-xs text-muted-foreground">Memuat metrik pemakaian...</div>
            )}
          </CardContent>
        </Card>
      </div>
      )}

      {invoiceNotice && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-4 flex items-start gap-3 text-sm">
          <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-semibold">{invoiceNotice.message}</div>
            {invoiceNotice.nomorInvoice && (
              <p className="text-xs text-muted-foreground">
                No. Invoice: <span className="font-mono font-semibold">{invoiceNotice.nomorInvoice}</span> · Total:{" "}
                <strong>{formatRupiah(invoiceNotice.jumlah ?? 0)}</strong>
              </p>
            )}
          </div>
        </div>
      )}

      {/* Plans Grid */}
      <div className="space-y-3">
        <h2 className="text-lg font-semibold">Pilihan Paket Tersedia</h2>
        {loadingPlans ? (
          <div className="py-10 text-center text-sm text-muted-foreground">Memuat paket...</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {plans.map((plan) => {
              const isCurrent = currentSub?.plan?.kode_plan === plan.kode_plan && currentSub.is_active;
              const features = renderFeatures(plan.fitur_diizinkan);
              return (
                <Card key={plan.id_plan} className={isCurrent ? "border-primary" : undefined}>
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <CardTitle className="text-base">{plan.nama_plan}</CardTitle>
                      {isCurrent && <Badge>Aktif</Badge>}
                    </div>
                    <CardDescription className="text-lg font-bold text-foreground pt-1">
                      {formatRupiah(plan.harga_bulanan)}
                      {Number(plan.harga_bulanan) > 0 && (
                        <span className="text-xs font-normal text-muted-foreground"> / bulan</span>
                      )}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2 text-xs">
                    <div className="text-muted-foreground">
                      Maks Santri: <strong className="text-foreground">{plan.batas_santri ?? "Unlimited"}</strong>
                    </div>
                    <div className="text-muted-foreground">
                      Maks Halaqah: <strong className="text-foreground">{plan.batas_halaqah ?? "Unlimited"}</strong>
                    </div>
                    <div className="pt-2 border-t space-y-1">
                      {features.slice(0, 6).map((f) => (
                        <div key={f} className="flex items-center gap-1.5">
                          <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                          <span className="uppercase text-[11px]">{f}</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                  <CardFooter>
                    <Button
                      className="w-full"
                      size="sm"
                      variant={isCurrent ? "outline" : "default"}
                      disabled={isCurrent || subscribeMutation.isPending || (isAuthenticated && !canManageBilling)}
                      onClick={() => {
                        if (!isAuthenticated) {
                          navigate("/register-tenant");
                          return;
                        }
                        subscribeMutation.mutate(plan.kode_plan);
                      }}
                    >
                      <Sparkles className="h-3.5 w-3.5 mr-1.5" />
                      {!isAuthenticated
                        ? "Daftar Lembaga"
                        : isCurrent
                          ? "Paket Aktif"
                          : !canManageBilling
                            ? "Khusus Admin"
                            : "Pilih Paket"}
                    </Button>
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <AlertDialog open={cancelConfirmOpen} onOpenChange={setCancelConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Batalkan Langganan?</AlertDialogTitle>
            <AlertDialogDescription>
              Akses fitur premium lembaga Anda akan dihentikan setelah langganan dibatalkan. Anda dapat mengaktifkan paket lain kapan saja.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={cancelMutation.isPending}
              onClick={() => cancelMutation.mutate()}
            >
              {cancelMutation.isPending ? "Membatalkan..." : "Ya, Batalkan"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
