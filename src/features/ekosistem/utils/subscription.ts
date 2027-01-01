export const FEATURE_LABELS: Record<string, string> = {
  TARGET: "Target Hafalan Santri",
  PORTAL_WALI: "Portal Wali & Santri",
  UJIAN: "Ujian & Tasmi'",
  RUBRIK: "Rubrik Penilaian Terstandar",
  BLOG: "Blog & Publikasi Lembaga",
  SANAD: "Manajemen Silsilah Sanad",
  IJAZAH: "E-Ijazah Hafalan",
  AI_VERIFIKASI: "Verifikasi AI Setoran",
  VOICE_SETORAN: "Input Setoran Suara",
  RAPOR: "Rapor Tahfidz Digital",
};

export function formatRupiah(amount: string | number | null | undefined): string {
  const num = Number(amount || 0);
  if (!Number.isFinite(num) || num === 0) return "Gratis";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(num);
}

export function calculatePlanTotal(
  monthlyPrice: string | number,
  durationMonths: number
): number {
  const price = Number(monthlyPrice || 0);
  const months = Math.max(1, Math.floor(Number(durationMonths) || 1));
  if (!Number.isFinite(price) || price <= 0) return 0;
  return price * months;
}

export function formatFeatureLabel(code: string): string {
  const key = code.trim().toUpperCase();
  if (FEATURE_LABELS[key]) return FEATURE_LABELS[key];
  return key
    .toLowerCase()
    .split(/[_\s]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function normalizePlanFeatures(
  fitur: string[] | Record<string, boolean> | null | undefined
): string[] {
  if (Array.isArray(fitur)) {
    return fitur.map((f) => String(f).trim().toUpperCase()).filter(Boolean);
  }
  if (fitur && typeof fitur === "object") {
    return Object.entries(fitur)
      .filter(([, enabled]) => Boolean(enabled))
      .map(([code]) => code.trim().toUpperCase());
  }
  return [];
}

export interface QuotaMetaInput {
  current: number;
  limit: number | null;
  status?: "unlimited" | "normal" | "warning" | "exceeded";
  is_exceeded?: boolean;
  is_near_limit?: boolean;
}

export function getQuotaStatusMeta(metric: QuotaMetaInput): {
  label: string;
  tone: "unlimited" | "normal" | "warning" | "exceeded";
  hint: string;
  percent: number;
} {
  if (metric.limit === null || metric.status === "unlimited") {
    return {
      label: "Tanpa Batas",
      tone: "unlimited",
      hint: "Tidak ada batasan kuota pada paket ini.",
      percent: 0,
    };
  }

  const safeLimit = Math.max(1, metric.limit);
  const percent = Math.min(100, Math.round((metric.current / safeLimit) * 100));
  const isExceeded = metric.is_exceeded || metric.status === "exceeded" || metric.current > metric.limit;
  const isWarning = !isExceeded && (metric.is_near_limit || metric.status === "warning" || percent >= 80);

  if (isExceeded) {
    return {
      label: "Melebihi Kuota",
      tone: "exceeded",
      hint: "Penambahan data baru ditahan sementara. Segera upgrade paket Anda.",
      percent: 100,
    };
  }
  if (isWarning) {
    return {
      label: "Mendekati Batas",
      tone: "warning",
      hint: "Kuota tersisa sedikit. Pertimbangkan upgrade agar operasional tidak terganggu.",
      percent,
    };
  }
  return {
    label: "Aman",
    tone: "normal",
    hint: `Tersisa ${Math.max(0, metric.limit - metric.current)} kuota.`,
    percent,
  };
}

export function getInvoiceStatusMeta(status: string): {
  label: string;
  variant: "default" | "secondary" | "outline" | "destructive";
} {
  switch (String(status).toUpperCase()) {
    case "PAID":
      return { label: "Lunas", variant: "secondary" };
    case "PENDING":
      return { label: "Menunggu Pembayaran", variant: "outline" };
    case "EXPIRED":
      return { label: "Kedaluwarsa", variant: "outline" };
    case "FAILED":
      return { label: "Gagal", variant: "destructive" };
    default:
      return { label: status || "Tidak Diketahui", variant: "outline" };
  }
}

export function getSubscriptionStatusMeta(status: string): {
  label: string;
  variant: "default" | "secondary" | "outline" | "destructive";
} {
  switch (String(status).toUpperCase()) {
    case "AKTIF":
      return { label: "Aktif", variant: "default" };
    case "TRIAL":
      return { label: "Masa Uji Coba", variant: "secondary" };
    case "PAST_DUE":
      return { label: "Menunggu Pembayaran", variant: "outline" };
    case "CANCELLED":
      return { label: "Dibatalkan", variant: "outline" };
    case "SUSPENDED":
      return { label: "Ditangguhkan", variant: "destructive" };
    case "NO_SUBSCRIPTION":
      return { label: "Belum Berlangganan", variant: "outline" };
    default:
      return { label: status || "Tidak Diketahui", variant: "outline" };
  }
}
