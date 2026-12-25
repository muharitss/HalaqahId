import { useMemo } from "react";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { TrendingUp, RefreshCw } from "lucide-react";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import type { TenantGrowthPoint } from "@/features/sekolah/api/services/sekolahService";
import { prepareTenantGrowthChartData } from "../utils/superadmin.utils";

interface TenantGrowthChartProps {
  data?: TenantGrowthPoint[];
  isLoading: boolean;
  isError?: boolean;
  onRetry?: () => void;
}

const chartConfig = {
  total: {
    label: "Total Tenant",
    color: "hsl(var(--primary))",
  },
} satisfies ChartConfig;

export function TenantGrowthChart({
  data,
  isLoading,
  isError = false,
  onRetry,
}: TenantGrowthChartProps) {
  const chartData = useMemo(() => prepareTenantGrowthChartData(data), [data]);

  return (
    <Card className="shadow-sm">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <CardTitle className="text-sm font-semibold tracking-tight flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" />
              Pertumbuhan Tenant
            </CardTitle>
            <CardDescription className="text-xs">
              Akumulasi pendaftaran tenant baru per bulan (WIB)
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="px-2 pb-4">
        {isLoading ? (
          <Skeleton className="h-[220px] w-full" />
        ) : isError ? (
          <div className="h-[220px] flex flex-col items-center justify-center gap-3 text-center px-4">
            <p className="text-xs text-destructive">Gagal memuat data pertumbuhan tenant.</p>
            {onRetry && (
              <Button variant="outline" size="sm" onClick={onRetry} className="h-7 text-xs">
                <RefreshCw className="h-3 w-3 mr-1.5" />
                Coba Lagi
              </Button>
            )}
          </div>
        ) : chartData.length === 0 ? (
          <div className="h-[220px] flex items-center justify-center text-xs text-muted-foreground">
            Belum ada data pertumbuhan tenant.
          </div>
        ) : (
          <ChartContainer config={chartConfig} className="h-[220px] w-full min-w-0">
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="fillTenant" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.3} />
              <XAxis dataKey="bulan" tickLine={false} axisLine={false} tickMargin={8} fontSize={11} />
              <YAxis tickLine={false} axisLine={false} tickMargin={8} fontSize={11} allowDecimals={false} />
              <ChartTooltip content={<ChartTooltipContent indicator="line" />} />
              <Area
                type="monotone"
                dataKey="total"
                stroke="hsl(var(--primary))"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#fillTenant)"
              />
            </AreaChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}
