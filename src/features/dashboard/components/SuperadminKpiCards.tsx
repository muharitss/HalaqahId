import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { School, Users, Building2, UserCheck, LayoutGrid, RefreshCw } from "lucide-react";

interface KpiData {
  totalTenant?: number;
  totalSekolah: number;
  totalSantri: number;
  totalHalaqah?: number;
  totalUser: number;
}

interface SuperadminKpiCardsProps {
  kpi: KpiData;
  isLoading: boolean;
  isPlatformSuperadmin?: boolean;
  isError?: boolean;
  onRetry?: () => void;
}

const platformCards = [
  {
    key: "totalTenant" as const,
    label: "Jumlah Tenant",
    desc: "Institusi / Organisasi",
    icon: Building2,
  },
  {
    key: "totalSekolah" as const,
    label: "Total Sekolah",
    desc: "Unit sekolah terdaftar",
    icon: School,
  },
  {
    key: "totalSantri" as const,
    label: "Total Santri",
    desc: "Santri seluruh sekolah",
    icon: Users,
  },
  {
    key: "totalUser" as const,
    label: "Total Pengguna",
    desc: "Admin, Muhafiz & Staff",
    icon: UserCheck,
  },
];

const tenantCards = [
  {
    key: "totalSekolah" as const,
    label: "Total Sekolah",
    desc: "Unit sekolah di tenant ini",
    icon: School,
  },
  {
    key: "totalHalaqah" as const,
    label: "Total Halaqah",
    desc: "Halaqah aktif di tenant ini",
    icon: LayoutGrid,
  },
  {
    key: "totalSantri" as const,
    label: "Total Santri",
    desc: "Santri seluruh unit sekolah",
    icon: Users,
  },
  {
    key: "totalUser" as const,
    label: "Total Pengguna",
    desc: "Admin, Muhafiz & Staff",
    icon: UserCheck,
  },
];

export function SuperadminKpiCards({
  kpi,
  isLoading,
  isPlatformSuperadmin = true,
  isError = false,
  onRetry,
}: SuperadminKpiCardsProps) {
  const cards = isPlatformSuperadmin ? platformCards : tenantCards;

  return (
    <div className="space-y-3">
      {isError && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-xs text-destructive">
          <span>Gagal memuat ringkasan statistik dashboard.</span>
          {onRetry && (
            <Button variant="outline" size="sm" onClick={onRetry} className="h-7 text-xs w-fit">
              <RefreshCw className="h-3 w-3 mr-1.5" />
              Coba Lagi
            </Button>
          )}
        </div>
      )}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        {cards.map(({ key, label, desc, icon: Icon }) => (
          <Card key={key}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{label}</CardTitle>
              <Icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-8 w-24 mt-1" />
              ) : isError ? (
                <div className="text-2xl font-bold text-muted-foreground">-</div>
              ) : (
                <div className="text-2xl font-bold">
                  {(kpi[key] ?? 0).toLocaleString("id-ID")}
                </div>
              )}
              <p className="text-xs text-muted-foreground mt-1">{desc}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
