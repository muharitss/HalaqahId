import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  Check,
  XCircle,
  ArrowLeft,
  ArrowRight,
  AlertTriangle,
  CalendarClock,
  Minus,
} from "lucide-react";
import {
  platformService,
  type PlanItem,
  type SubscribeResponse,
} from "../api/platformService";
import { useAuth } from "@/features/auth/components/auth-provider";
import { formatDateOnlyId } from "@/features/akademik/utils/date";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
import { QuotaUsagePanel } from "../components/QuotaUsagePanel";
import { CheckoutPanel } from "../components/CheckoutPanel";
import { InvoiceHistoryCard } from "../components/InvoiceHistoryCard";
import {
  calculatePlanTotal,
  formatFeatureLabel,
  formatRupiah,
  getSubscriptionStatusMeta,
  normalizePlanFeatures,
} from "../utils/subscription";

const DURATION_OPTIONS = [1, 3, 6, 12] as const;

export default function SubscriptionPage({ publicMode = false }: { publicMode?: boolean }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAuthenticated = Boolean(user) && !publicMode;
  const canManageBilling = user?.role === "ADMIN" || user?.role === "SUPERADMIN";

  const [durationMonths, setDurationMonths] = useState<number>(1);
  const [provider, setProvider] = useState<"midtrans" | "xendit">("midtrans");
  const [selectedPlan, setSelectedPlan] = useState<PlanItem | null>(null);
  const [pendingResult, setPendingResult] = useState<SubscribeResponse | null>(null);
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);

  const { data: plans = [], isLoading: loadingPlans } = useQuery({
    queryKey: ["subscription-plans"],
    queryFn: platformService.getPlans,
  });

  const { data: currentSub, isLoading: loadingSub } = useQuery({
    queryKey: ["subscription-current"],
    queryFn: platformService.getMySubscription,
    enabled: isAuthenticated,
  });

  const { data: usage, isLoading: loadingUsage } = useQuery({
    queryKey: ["subscription-usage"],
    queryFn: platformService.getUsage,
    enabled: isAuthenticated,
  });

  const { data: fetchedInvoices, isLoading: loadingInvoices } = useQuery({
    queryKey: ["subscription-invoices"],
    queryFn: platformService.getInvoices,
    enabled: isAuthenticated,
  });

  const invoices = fetchedInvoices ?? currentSub?.invoices ?? [];

  const subscribeMutation = useMutation({
    mutationFn: (payload: {
      kode_plan: string;
      duration_months: number;
      provider: "midtrans" | "xendit";
    }) => platformService.subscribe(payload),
    onSuccess: (res) => {
      toast.success(res.message || "Langganan berhasil diproses");
      setSelectedPlan(null);
      if (res.requires_payment || res.invoice) {
        setPendingResult(res);
      } else {
        setPendingResult(null);
      }
      void queryClient.invalidateQueries({ queryKey: ["subscription-current"] });
      void queryClient.invalidateQueries({ queryKey: ["subscription-usage"] });
      void queryClient.invalidateQueries({ queryKey: ["subscription-invoices"] });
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

  const allFeatureCodes = useMemo(() => {
    const set = new Set<string>();
    plans.forEach((plan) => {
      normalizePlanFeatures(plan.fitur_diizinkan).forEach((code) => set.add(code));
    });
    return Array.from(set);
  }, [plans]);

  const handlePlanSelect = (plan: PlanItem) => {
    if (!isAuthenticated) {
      navigate("/register-tenant");
      return;
    }
    const isTrialOrFree =
      Number(plan.harga_bulanan) === 0 ||
      plan.kode_plan.toUpperCase().includes("TRIAL");

    if (isTrialOrFree) {
      subscribeMutation.mutate({
        kode_plan: plan.kode_plan,
        duration_months: 1,
        provider,
      });
      return;
    }

    setPendingResult(null);
    setSelectedPlan(plan);
  };

  const handleConfirmCheckout = () => {
    if (!selectedPlan) return;
    subscribeMutation.mutate({
      kode_plan: selectedPlan.kode_plan,
      duration_months: durationMonths,
      provider,
    });
  };

  const statusMeta = getSubscriptionStatusMeta(
    currentSub?.status || usage?.subscription_status || "NO_SUBSCRIPTION"
  );
  const recommendedPlan = usage?.recommended_plan;
  const showRecommendationBanner = Boolean(
    isAuthenticated && recommendedPlan && !recommendedPlan.is_current_plan
  );
  const isTrialOrExpiringSoon = Boolean(
    currentSub?.is_active &&
      (currentSub.status === "TRIAL" ||
        (usage?.days_remaining !== undefined && usage.days_remaining <= 7))
  );

  return (
    <div
      className={
        publicMode
          ? "min-h-screen bg-background p-4 md:p-8 max-w-6xl mx-auto space-y-6"
          : "space-y-6 w-full"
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
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b pb-5">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Langganan &amp; Kuota Lembaga
          </h1>
          <p className="text-sm text-muted-foreground max-w-[65ch]">
            Pantau kapasitas aktif pesantren, bandingkan paket dengan jelas, dan selesaikan perpanjangan atau upgrade melalui Midtrans maupun Xendit.
          </p>
        </div>

        <div
          role="group"
          aria-label="Pilih durasi langganan"
          className="inline-flex items-center rounded-lg border bg-muted/50 p-1 self-start sm:self-auto"
        >
          {DURATION_OPTIONS.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setDurationMonths(m)}
              aria-pressed={durationMonths === m}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                durationMonths === m
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {m} Bln
            </button>
          ))}
        </div>
      </div>

      {/* Top Row: Active Plan + Quota Usage */}
      {isAuthenticated && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-5 shadow-sm flex flex-col justify-between">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Paket Aktif Saat Ini</CardTitle>
              <CardDescription className="text-xs">
                Ringkasan status langganan lembaga Anda.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              {loadingSub ? (
                <div className="space-y-3">
                  <Skeleton className="h-6 w-48" />
                  <Skeleton className="h-4 w-56" />
                  <Skeleton className="h-8 w-36" />
                </div>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-lg font-bold text-foreground leading-snug">
                      {currentSub?.plan?.nama_plan || usage?.plan_name || "Belum Berlangganan"}
                    </span>
                    <Badge variant={statusMeta.variant} className="shrink-0 text-[11px]">
                      {statusMeta.label}
                    </Badge>
                  </div>

                  {currentSub?.selesai && (
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <CalendarClock className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>
                        Berlaku sampai{" "}
                        <strong className="font-medium text-foreground">
                          {formatDateOnlyId(currentSub.selesai)}
                        </strong>{" "}
                        ({usage?.days_remaining ?? 0} hari tersisa)
                      </span>
                    </div>
                  )}

                  {isTrialOrExpiringSoon && (
                    <div className="rounded-lg border bg-muted/50 p-3 flex items-start gap-2.5 text-xs text-muted-foreground">
                      <AlertTriangle
                        className="h-4 w-4 text-foreground shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>
                        {currentSub?.status === "TRIAL"
                          ? "Masa uji coba aktif. Pilih paket berbayar sebelum periode berakhir agar fitur tetap berjalan."
                          : "Masa aktif tersisa kurang dari 7 hari. Perpanjang lebih awal untuk mencegah jeda akses."}
                      </span>
                    </div>
                  )}
                </>
              )}
            </CardContent>

            {currentSub?.is_active && canManageBilling && (
              <CardFooter className="pt-0">
                <Button
                  variant="outline"
                  size="sm"
                  className="text-destructive border-destructive/30 hover:bg-destructive/10 text-xs gap-1.5"
                  disabled={cancelMutation.isPending}
                  onClick={() => setCancelConfirmOpen(true)}
                >
                  <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  Batalkan Langganan
                </Button>
              </CardFooter>
            )}
          </Card>

          <QuotaUsagePanel usage={usage} isLoading={loadingUsage} />
        </div>
      )}

      {/* Smart Plan Recommendation */}
      {showRecommendationBanner && recommendedPlan && (
        <div className="rounded-xl border bg-muted/40 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-semibold text-foreground">
                Rekomendasi Paket: {recommendedPlan.nama_plan}
              </span>
              <Badge variant="secondary" className="text-[11px]">
                Sesuai Kapasitas
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground max-w-[65ch]">
              {recommendedPlan.reason}
            </p>
          </div>
          {canManageBilling && (
            <Button
              size="sm"
              className="gap-1.5 shrink-0 self-start sm:self-center"
              onClick={() => {
                const matched = plans.find((p) => p.kode_plan === recommendedPlan.kode_plan);
                if (matched) handlePlanSelect(matched);
              }}
            >
              Pilih {recommendedPlan.nama_plan.split(" ")[1] || "Paket"}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          )}
        </div>
      )}

      {/* Inline Checkout / Pending Invoice Panel */}
      {(selectedPlan || pendingResult) && (
        <CheckoutPanel
          selectedPlan={selectedPlan}
          durationMonths={durationMonths}
          provider={provider}
          onProviderChange={setProvider}
          onConfirm={handleConfirmCheckout}
          onCancel={() => setSelectedPlan(null)}
          isSubmitting={subscribeMutation.isPending}
          pendingResult={pendingResult}
          onDismissResult={() => setPendingResult(null)}
        />
      )}

      {/* Plans Cards */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-foreground">Pilihan Paket Langganan</h2>
          <p className="text-xs text-muted-foreground">
            Harga ditampilkan per bulan; total tagihan menyesuaikan durasi{" "}
            <strong className="text-foreground">{durationMonths} bulan</strong>.
          </p>
        </div>

        {loadingPlans ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="shadow-sm">
                <CardHeader className="space-y-2">
                  <Skeleton className="h-5 w-40" />
                  <Skeleton className="h-7 w-28" />
                </CardHeader>
                <CardContent className="space-y-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-5/6" />
                  <Skeleton className="h-4 w-2/3" />
                </CardContent>
                <CardFooter>
                  <Skeleton className="h-9 w-full" />
                </CardFooter>
              </Card>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {plans.map((plan) => {
              const isCurrent =
                currentSub?.plan?.kode_plan === plan.kode_plan && currentSub.is_active;
              const isRecommended =
                recommendedPlan?.kode_plan === plan.kode_plan && !isCurrent;
              const features = normalizePlanFeatures(plan.fitur_diizinkan);
              const total = calculatePlanTotal(plan.harga_bulanan, durationMonths);
              const isPaid = Number(plan.harga_bulanan) > 0;

              return (
                <Card
                  key={plan.id_plan}
                  className={`shadow-sm flex flex-col justify-between ${
                    isCurrent || isRecommended ? "border-foreground/40" : "border-border"
                  }`}
                >
                  <CardHeader className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle className="text-base font-semibold text-foreground leading-snug">
                        {plan.nama_plan}
                      </CardTitle>
                      {isCurrent ? (
                        <Badge variant="secondary" className="text-[11px] shrink-0">
                          Aktif
                        </Badge>
                      ) : isRecommended ? (
                        <Badge variant="default" className="text-[11px] shrink-0">
                          Rekomendasi
                        </Badge>
                      ) : null}
                    </div>

                    <div className="pt-1">
                      <div className="text-2xl font-bold text-foreground tabular-nums">
                        {formatRupiah(plan.harga_bulanan)}
                        {isPaid && (
                          <span className="text-xs font-normal text-muted-foreground"> / bulan</span>
                        )}
                      </div>
                      {isPaid && durationMonths > 1 && (
                        <p className="text-xs text-muted-foreground mt-0.5 tabular-nums">
                          Total {durationMonths} bulan: {formatRupiah(total)}
                        </p>
                      )}
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-4 text-xs flex-1">
                    <div className="rounded-lg bg-muted/40 p-3 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Maksimal Santri</span>
                        <strong className="font-semibold text-foreground tabular-nums">
                          {plan.batas_santri === null
                            ? "Tanpa Batas"
                            : plan.batas_santri.toLocaleString("id-ID")}
                        </strong>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Maksimal Halaqah</span>
                        <strong className="font-semibold text-foreground tabular-nums">
                          {plan.batas_halaqah === null
                            ? "Tanpa Batas"
                            : plan.batas_halaqah.toLocaleString("id-ID")}
                        </strong>
                      </div>
                    </div>

                    <ul className="space-y-2">
                      {features.map((code) => (
                        <li key={code} className="flex items-center gap-2 text-foreground">
                          <Check className="h-3.5 w-3.5 text-muted-foreground shrink-0" aria-hidden="true" />
                          <span>{formatFeatureLabel(code)}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>

                  <CardFooter className="pt-2">
                    <Button
                      className="w-full"
                      size="sm"
                      variant={
                        isCurrent
                          ? "outline"
                          : isRecommended || (!recommendedPlan && isPaid)
                            ? "default"
                            : "outline"
                      }
                      disabled={
                        isCurrent ||
                        subscribeMutation.isPending ||
                        (isAuthenticated && !canManageBilling)
                      }
                      onClick={() => handlePlanSelect(plan)}
                    >
                      {!isAuthenticated
                        ? "Daftar Lembaga"
                        : isCurrent
                          ? "Paket Aktif"
                          : !canManageBilling
                            ? "Khusus Admin"
                            : isPaid
                              ? "Pilih Paket"
                              : "Aktifkan Paket Gratis"}
                    </Button>
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Comparison Matrix */}
      {plans.length > 1 && allFeatureCodes.length > 0 && (
        <Card className="shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Perbandingan Fitur &amp; Kuota</CardTitle>
            <CardDescription className="text-xs">
              Rincian cakupan fitur setiap paket untuk membantu pengambilan keputusan lembaga.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-lg border overflow-x-auto">
              <Table>
                <TableHeader className="bg-muted/40">
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="text-xs font-medium min-w-[200px]">Fitur / Kuota</TableHead>
                    {plans.map((p) => (
                      <TableHead key={p.id_plan} className="text-xs font-medium text-center min-w-[140px]">
                        {p.nama_plan}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell className="text-xs font-medium">Batas Santri</TableCell>
                    {plans.map((p) => (
                      <TableCell key={p.id_plan} className="text-xs text-center tabular-nums">
                        {p.batas_santri === null ? "Tanpa Batas" : p.batas_santri.toLocaleString("id-ID")}
                      </TableCell>
                    ))}
                  </TableRow>
                  <TableRow>
                    <TableCell className="text-xs font-medium">Batas Halaqah</TableCell>
                    {plans.map((p) => (
                      <TableCell key={p.id_plan} className="text-xs text-center tabular-nums">
                        {p.batas_halaqah === null ? "Tanpa Batas" : p.batas_halaqah.toLocaleString("id-ID")}
                      </TableCell>
                    ))}
                  </TableRow>
                  {allFeatureCodes.map((code) => (
                    <TableRow key={code}>
                      <TableCell className="text-xs text-foreground">{formatFeatureLabel(code)}</TableCell>
                      {plans.map((p) => {
                        const included = normalizePlanFeatures(p.fitur_diizinkan).includes(code);
                        return (
                          <TableCell key={p.id_plan} className="text-center">
                            {included ? (
                              <>
                                <Check className="h-4 w-4 text-primary mx-auto" aria-hidden="true" />
                                <span className="sr-only">Termasuk</span>
                              </>
                            ) : (
                              <>
                                <Minus className="h-4 w-4 text-muted-foreground mx-auto" aria-hidden="true" />
                                <span className="sr-only">Tidak termasuk</span>
                              </>
                            )}
                          </TableCell>
                        );
                      })}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Invoice History */}
      {isAuthenticated && (
        <InvoiceHistoryCard
          invoices={invoices}
          isLoading={loadingInvoices && loadingSub}
        />
      )}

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
