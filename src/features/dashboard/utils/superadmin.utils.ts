import type { TenantGrowthPoint } from "@/features/sekolah/api/services/sekolahService";

const ID_SHORT_MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
] as const;

export function formatUptime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "0 detik";
  const whole = Math.floor(seconds);
  const days = Math.floor(whole / (3600 * 24));
  const hours = Math.floor((whole % (3600 * 24)) / 3600);
  const minutes = Math.floor((whole % 3600) / 60);
  const secs = whole % 60;

  const parts: string[] = [];
  if (days > 0) parts.push(`${days} hari`);
  if (hours > 0) parts.push(`${hours} jam`);
  if (minutes > 0) parts.push(`${minutes} menit`);
  if (secs > 0 || parts.length === 0) parts.push(`${secs} detik`);

  return parts.join(", ");
}

export function calculateHeapPercent(heapUsed: number, heapTotal: number): number {
  if (!Number.isFinite(heapUsed) || !Number.isFinite(heapTotal) || heapTotal <= 0) {
    return 0;
  }
  return Math.max(0, Math.min(100, Math.round((heapUsed / heapTotal) * 100)));
}

export interface HealthStatusMeta {
  label: string;
  dotClass: string;
  pingClass: string;
  animate: boolean;
}

export function getHealthStatusMeta(status?: string): HealthStatusMeta {
  const normalized = (status || "").toUpperCase();
  if (normalized === "HEALTHY" || normalized === "UP") {
    return {
      label: "Sehat",
      dotClass: "bg-emerald-500",
      pingClass: "bg-emerald-400",
      animate: true,
    };
  }
  if (normalized === "DEGRADED") {
    return {
      label: "Perlu Perhatian",
      dotClass: "bg-amber-500",
      pingClass: "bg-amber-400",
      animate: true,
    };
  }
  return {
    label: "Bermasalah",
    dotClass: "bg-red-500",
    pingClass: "bg-red-400",
    animate: false,
  };
}

export interface TenantGrowthChartPoint {
  bulan: string;
  total: number;
  newTenants: number;
}

export function prepareTenantGrowthChartData(
  points?: TenantGrowthPoint[]
): TenantGrowthChartPoint[] {
  if (!points || points.length === 0) return [];

  const sorted = [...points].sort((a, b) => a.month.localeCompare(b.month));
  const series: TenantGrowthChartPoint[] = sorted.map((p) => ({
    bulan: p.label || p.month,
    total: p.total,
    newTenants: p.newTenants,
  }));

  if (series.length === 1) {
    const match = /^(\d{4})-(\d{2})$/.exec(sorted[0].month);
    if (match) {
      let year = parseInt(match[1], 10);
      let monthIdx = parseInt(match[2], 10) - 2; // previous 0-based month
      if (monthIdx < 0) {
        monthIdx = 11;
        year -= 1;
      }
      const prevLabel = `${ID_SHORT_MONTHS[monthIdx]} ${String(year).slice(-2)}`;
      return [{ bulan: prevLabel, total: 0, newTenants: 0 }, series[0]];
    }
  }

  return series;
}

export type AuditActionIconKey =
  | "login"
  | "logout"
  | "tenant"
  | "tenant_danger"
  | "school"
  | "user"
  | "impersonate"
  | "activity";

export interface AuditActionMeta {
  label: string;
  badgeVariant: "default" | "secondary" | "destructive" | "outline";
  badgeClass: string;
  iconKey: AuditActionIconKey;
}

export function getAuditActionMeta(action?: string): AuditActionMeta {
  const raw = (action || "").trim();
  const act = raw.toUpperCase();

  if (act.includes("LOGIN_FAIL") || act.includes("AUTH_FAIL")) {
    return {
      label: "Gagal Login",
      badgeVariant: "destructive",
      badgeClass: "text-[10px] py-0",
      iconKey: "tenant_danger",
    };
  }
  if (act.includes("IMPERSONAT")) {
    return {
      label: act.includes("STOP") || act.includes("END") ? "Selesai Impersonasi" : "Impersonasi",
      badgeVariant: "outline",
      badgeClass: "text-[10px] py-0 bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
      iconKey: "impersonate",
    };
  }
  if (act.includes("LOGOUT")) {
    return {
      label: "Logout",
      badgeVariant: "secondary",
      badgeClass: "text-[10px] py-0",
      iconKey: "logout",
    };
  }
  if (act.includes("LOGIN")) {
    return {
      label: "Login",
      badgeVariant: "secondary",
      badgeClass: "text-[10px] py-0",
      iconKey: "login",
    };
  }
  if (act.includes("TENANT")) {
    if (act.includes("DELETE") || act.includes("REMOVE")) {
      return {
        label: "Hapus Tenant",
        badgeVariant: "destructive",
        badgeClass: "text-[10px] py-0",
        iconKey: "tenant_danger",
      };
    }
    if (act.includes("SUSPEND")) {
      return {
        label: "Suspensi Tenant",
        badgeVariant: "outline",
        badgeClass: "text-[10px] py-0 bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
        iconKey: "tenant_danger",
      };
    }
    if (act.includes("CREATE") || act.includes("REGISTER") || act.includes("ONBOARD")) {
      return {
        label: "Tenant Baru",
        badgeVariant: "outline",
        badgeClass: "text-[10px] py-0 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
        iconKey: "tenant",
      };
    }
    return {
      label: "Ubah Tenant",
      badgeVariant: "outline",
      badgeClass: "text-[10px] py-0",
      iconKey: "tenant",
    };
  }
  if (act.includes("SCHOOL_DELETE")) {
    return {
      label: "Hapus Sekolah",
      badgeVariant: "destructive",
      badgeClass: "text-[10px] py-0",
      iconKey: "school",
    };
  }
  if (act.includes("SCHOOL_CREATE")) {
    return {
      label: "Sekolah Baru",
      badgeVariant: "outline",
      badgeClass: "text-[10px] py-0 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
      iconKey: "school",
    };
  }
  if (act.includes("SCHOOL")) {
    return {
      label: "Sekolah",
      badgeVariant: "outline",
      badgeClass: "text-[10px] py-0",
      iconKey: "school",
    };
  }
  if (act.includes("USER")) {
    return {
      label: raw || "Pengguna",
      badgeVariant: "outline",
      badgeClass: "text-[10px] py-0",
      iconKey: "user",
    };
  }

  return {
    label: raw || "Aktivitas",
    badgeVariant: "outline",
    badgeClass: "text-[10px] py-0",
    iconKey: "activity",
  };
}
