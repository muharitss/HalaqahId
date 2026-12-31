import { PieChart as PieChartIcon } from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { useMemo } from "react";

const STATUS_CONFIG: Record<string, { label: string; color: string; symbol: string }> = {
  Hadir: { label: "Hadir", color: "#5EA500", symbol: "✓" },
  Izin: { label: "Izin", color: "#D97706", symbol: "◐" },
  Sakit: { label: "Sakit", color: "#F59E0B", symbol: "◐" },
  Terlambat: { label: "Terlambat", color: "#92400E", symbol: "◐" },
  Alfa: { label: "Alfa", color: "#B91C1C", symbol: "✕" },
};

interface StatistikKehadiranProps {
  data: Array<{ name: string; value: number }>;
}

export function StatistikKehadiran({ data }: StatistikKehadiranProps) {
  const total = useMemo(() => data.reduce((acc, d) => acc + d.value, 0), [data]);
  const hadirCount = useMemo(
    () => data.find((d) => d.name === "Hadir")?.value || 0,
    [data]
  );
  const percentage = total > 0 ? Math.round((hadirCount / total) * 100) : 0;

  return (
    <section className="rounded-xl border border-[#E4E4E7] dark:border-border bg-white dark:bg-card p-5">
      <div className="flex flex-col md:flex-row md:items-center gap-6">
        <div className="space-y-1 md:w-56 shrink-0">
          <h2 className="text-base font-bold text-[#09090B] dark:text-foreground">
            Statistik Kehadiran
          </h2>
          <p className="text-xs text-[#52525B] dark:text-muted-foreground">
            Proporsi kehadiran santri pada bulan yang dipilih.
          </p>
        </div>

        <div className="h-[160px] w-[160px] relative shrink-0 mx-auto md:mx-0">
          {data.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data}
                    innerRadius={52}
                    outerRadius={70}
                    dataKey="value"
                    stroke="none"
                    paddingAngle={2}
                    cornerRadius={3}
                  >
                    {data.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={STATUS_CONFIG[entry.name]?.color || "#52525B"}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#FFFFFF",
                      borderRadius: "8px",
                      border: "1px solid #E4E4E7",
                      color: "#09090B",
                      fontSize: "12px",
                      padding: "6px 10px",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none tabular-nums">
                <span className="text-2xl font-bold text-[#09090B] dark:text-foreground leading-none">
                  {percentage}%
                </span>
                <span className="text-[11px] text-[#52525B] dark:text-muted-foreground font-medium mt-1">
                  Hadir
                </span>
              </div>
            </>
          ) : (
            <div className="flex h-full flex-col items-center justify-center text-[#52525B]">
              <PieChartIcon className="h-8 w-8 opacity-40 mb-2" aria-hidden="true" />
              <p className="text-xs font-medium text-center">Belum ada data</p>
            </div>
          )}
        </div>

        {data.length > 0 && (
          <div className="flex flex-wrap gap-3 flex-1">
            {data.map((entry) => {
              const config = STATUS_CONFIG[entry.name];
              return (
                <div
                  key={entry.name}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#E4E4E7] dark:border-border bg-[#FAFAFA] dark:bg-muted/40 px-3 py-2 text-xs tabular-nums"
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: config?.color || "#52525B" }}
                    aria-hidden="true"
                  />
                  <span className="text-[#52525B] dark:text-muted-foreground font-medium">
                    {config?.symbol || "○"} {entry.name}
                  </span>
                  <span className="font-bold text-[#09090B] dark:text-foreground">
                    {entry.value}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
