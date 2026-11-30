import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { TrendingUp, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { kurikulumService } from "../api/kurikulumService";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface SnapshotChartSectionProps {
  santriId: number;
  enabled: boolean;
}

export function SnapshotChartSection({ santriId, enabled }: SnapshotChartSectionProps) {
  const [days, setDays] = useState<string>("30");

  const { data: points = [], isLoading } = useQuery({
    queryKey: ["santri-snapshots-chart", santriId, days],
    queryFn: () => kurikulumService.getSantriSnapshotChart(santriId, Number(days)),
    enabled,
  });

  const formattedPoints = points.map((p) => {
    const parsed = new Date(p.tanggal);
    return {
      ...p,
      label: Number.isNaN(parsed.getTime()) ? String(p.tanggal) : format(parsed, "dd MMM"),
      halaman_terakhir: Number(p.halaman_terakhir ?? 0),
      rata_rata_harian: Number(p.rata_rata_harian ?? 0),
      juz_terakhir: Number(p.juz_terakhir ?? 0),
    };
  });

  return (
    <div className="border-t bg-card/40 px-6 py-4 space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
          <TrendingUp className="h-4 w-4 text-primary" />
          <span>Tren Snapshot Progres Harian</span>
        </div>
        <Select value={days} onValueChange={setDays}>
          <SelectTrigger className="h-7 w-[125px] text-xs">
            <SelectValue placeholder="Rentang" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="14">14 Hari</SelectItem>
            <SelectItem value="30">30 Hari</SelectItem>
            <SelectItem value="90">90 Hari</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="h-40 flex items-center justify-center text-xs text-muted-foreground gap-2">
          <Loader2 className="h-4 w-4 animate-spin text-primary" />
          <span>Memuat grafik snapshot...</span>
        </div>
      ) : formattedPoints.length === 0 ? (
        <div className="h-24 flex items-center justify-center rounded-md border border-dashed text-xs text-muted-foreground">
          Belum ada data snapshot historis. Gunakan tombol Generate Snapshot untuk merekam capaian harian.
        </div>
      ) : (
        <div className="h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={formattedPoints} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border/60" />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} className="text-muted-foreground" />
              <YAxis tick={{ fontSize: 11 }} className="text-muted-foreground" />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  borderColor: "hsl(var(--border))",
                  borderRadius: "0.5rem",
                  fontSize: "12px",
                }}
              />
              <Area
                type="monotone"
                dataKey="halaman_terakhir"
                name="Halaman Terakhir"
                stroke="hsl(var(--primary))"
                fill="hsl(var(--primary) / 0.18)"
                strokeWidth={2}
              />
              <Area
                type="monotone"
                dataKey="rata_rata_harian"
                name="Rata-rata Baris/Hari"
                stroke="hsl(var(--chart-2, 160 60% 45%))"
                fill="hsl(var(--chart-2, 160 60% 45%) / 0.12)"
                strokeWidth={1.5}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
