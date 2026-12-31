import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  Legend,
} from "recharts";
import type { JuzProgressItem, ProgressSummaryData } from "../types";

interface ProgressChartProps {
  summaryData: ProgressSummaryData | null;
  juzBreakdown?: JuzProgressItem[];
  onSelectJuz?: (juz: number) => void;
}

const COLORS = {
  LANCAR: "#0284c7",
  SELESAI: "#5ea500",
  PROSES: "#d97706",
  BELUM: "#a1a1aa",
};

export function ProgressChart({
  summaryData,
  juzBreakdown = [],
  onSelectJuz,
}: ProgressChartProps) {
  const s = summaryData?.summary;

  const pieData = useMemo(() => {
    const lancar = s?.total_surat_lancar ?? 0;
    const selesaiOnly = Math.max(0, (s?.total_surat_selesai ?? 0) - lancar);
    return [
      { name: "Lancar", value: lancar, color: COLORS.LANCAR },
      { name: "Selesai", value: selesaiOnly, color: COLORS.SELESAI },
      { name: "Proses", value: s?.total_surat_proses ?? 0, color: COLORS.PROSES },
      { name: "Belum", value: s?.total_surat_belum ?? 0, color: COLORS.BELUM },
    ].filter((item) => item.value > 0);
  }, [s]);

  const completedJuzSet = useMemo(() => new Set(s?.daftar_juz_selesai || []), [s?.daftar_juz_selesai]);

  const metaByJuz = useMemo(() => {
    const map = new Map<number, JuzProgressItem>();
    for (const item of juzBreakdown) map.set(item.juz, item);
    return map;
  }, [juzBreakdown]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
      <Card className="md:col-span-5 border-border shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Distribusi Status 114 Surat</CardTitle>
          <CardDescription className="text-xs">
            Proporsi tingkat ketuntasan hafalan per kategori status.
          </CardDescription>
        </CardHeader>
        <CardContent className="h-[260px] flex items-center justify-center">
          {pieData.length === 0 ? (
            <div className="text-xs text-muted-foreground">Belum ada data progres hafalan.</div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={82}
                  paddingAngle={2}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <RechartsTooltip
                  formatter={(val: unknown) => [`${String(val)} Surat`, "Jumlah"]}
                  contentStyle={{
                    borderRadius: "8px",
                    fontSize: "12px",
                    backgroundColor: "hsl(var(--background))",
                    borderColor: "hsl(var(--border))",
                  }}
                />
                <Legend
                  verticalAlign="bottom"
                  height={36}
                  formatter={(value: string) => (
                    <span className="text-xs text-muted-foreground">{value}</span>
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <Card className="md:col-span-7 border-border shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Peta Ketuntasan 30 Juz</CardTitle>
          <CardDescription className="text-xs">
            {onSelectJuz
              ? "Klik kotak juz untuk memfilter daftar surat pada juz tersebut."
              : "Indikator status capaian pada masing-masing dari 30 Juz Al-Quran."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-5 sm:grid-cols-6 gap-2 pt-1">
            {Array.from({ length: 30 }, (_, i) => i + 1).map((juzNum) => {
              const meta = metaByJuz.get(juzNum);
              const isCompleted = meta ? meta.status === "SELESAI" : completedJuzSet.has(juzNum);
              const isProses = !isCompleted && meta?.status === "PROSES";
              const pct = meta ? meta.persentase : isCompleted ? 100 : 0;

              return (
                <button
                  key={juzNum}
                  type="button"
                  onClick={() => onSelectJuz?.(juzNum)}
                  className={`p-2 rounded-lg text-center border transition-colors tabular-nums ${
                    onSelectJuz ? "cursor-pointer hover:border-primary/60" : "cursor-default"
                  } ${
                    isCompleted
                      ? "bg-emerald-50 border-emerald-300 text-emerald-900 dark:bg-emerald-950/30 dark:border-emerald-800 dark:text-emerald-300"
                      : isProses
                      ? "bg-amber-50 border-amber-300 text-amber-900 dark:bg-amber-950/30 dark:border-amber-800 dark:text-amber-300"
                      : "bg-card border-border text-muted-foreground"
                  }`}
                  title={`Juz ${juzNum}: ${isCompleted ? "Selesai Tuntas" : isProses ? `Dalam Proses (${pct}%)` : "Belum Dimulai"}`}
                >
                  <div className="text-[10px] font-medium opacity-80">
                    Juz {isCompleted ? "✓" : isProses ? "◐" : "○"}
                  </div>
                  <div className="text-sm font-bold leading-tight">{juzNum}</div>
                  <div className="w-full h-1 bg-muted rounded-full overflow-hidden mt-1">
                    <div
                      className={`h-full ${
                        isCompleted ? "bg-primary" : isProses ? "bg-amber-600" : "bg-transparent"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-4 pt-3 text-xs text-muted-foreground">
            <span>✓ Selesai ({juzBreakdown.filter((j) => j.status === "SELESAI").length || completedJuzSet.size})</span>
            <span>◐ Proses ({juzBreakdown.filter((j) => j.status === "PROSES").length})</span>
            <span>○ Belum ({juzBreakdown.length > 0 ? juzBreakdown.filter((j) => j.status === "BELUM").length : 30 - completedJuzSet.size})</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
