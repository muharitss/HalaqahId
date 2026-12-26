// src/features/muhafiz/components/RekapAbsensiAsatidz.tsx

import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, getDate, getMonth, getYear, subMonths } from "date-fns";
import { id } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { muhafizService } from "../../../api";
import { type Muhafiz, type MonthlyAbsensiAsatidzRecord, type MonthlyAbsensiAsatidzItem } from "@/features/muhafiz/types";
import { type SesiHalaqah } from "@/types/domain/sesi-halaqah";

interface Props {
  muhafizList: Muhafiz[];
  sesiList: SesiHalaqah[];
}

export const getRecentMonthOptions = (count = 12, baseDate = new Date()) => {
  const anchor = startOfMonth(baseDate);
  return Array.from({ length: count }).map((_, i) => {
    const d = subMonths(anchor, i);
    return { value: format(d, "yyyy-MM"), label: format(d, "MMMM yyyy", { locale: id }) };
  });
};

export const buildRekapStatusMap = (monthlyData: MonthlyAbsensiAsatidzRecord[]) => {
  const map = new Map<string, MonthlyAbsensiAsatidzItem>();
  for (const day of monthlyData) {
    if (!day?.data) continue;
    for (const item of day.data) {
      const sesiKey = item.id_sesi == null ? "null" : String(item.id_sesi);
      const key = `${item.id_user}|${day.tanggal}|${sesiKey}`;
      if (!map.has(key)) {
        map.set(key, item);
      }
    }
  }
  return map;
};

export const RekapAbsensiAsatidz = ({ muhafizList, sesiList }: Props) => {
  const [viewDate, setViewDate] = useState<Date>(() => startOfMonth(new Date()));

  const month = getMonth(viewDate) + 1;
  const year = getYear(viewDate);

  const { data: monthlyData = [], isLoading } = useQuery<MonthlyAbsensiAsatidzRecord[]>({
    queryKey: ["absensi-muhafiz-rekap", month, year],
    queryFn: async () => {
      const res = await muhafizService.getMonthlyAsatidz(month, year);
      return res.success && Array.isArray(res.data) ? res.data : [];
    },
  });

  const monthOptions = useMemo(() => getRecentMonthOptions(12), []);

  const daysInMonth = useMemo(() => eachDayOfInterval({
    start: startOfMonth(viewDate),
    end: endOfMonth(viewDate)
  }), [viewDate]);

  const relevantSesi = useMemo(() => {
    return sesiList.length > 0 ? sesiList : [{ id_sesi: 0, nama_sesi: "Sesi" } as unknown as SesiHalaqah];
  }, [sesiList]);

  const statusMap = useMemo(() => buildRekapStatusMap(monthlyData), [monthlyData]);

  const getCellStatus = (userId: number, dateStr: string, sesiId: number, sesiIndex: number) => {
    if (sesiId === 0) {
      return statusMap.get(`${userId}|${dateStr}|null`)?.status;
    }
    const exact = statusMap.get(`${userId}|${dateStr}|${sesiId}`)?.status;
    if (exact) return exact;
    // Attribute session-less (id_sesi: null) records to only the first sesi slot to avoid double-counting
    if (sesiIndex === 0) {
      return statusMap.get(`${userId}|${dateStr}|null`)?.status;
    }
    return undefined;
  };

  const getStatusStyle = (status?: string, hasSesi?: boolean) => {
    const base = "text-center p-0 border-r h-10 min-w-[34px] text-xs font-bold uppercase transition-colors";
    if (!hasSesi) {
      return cn(base, "bg-slate-100/50 text-slate-300 dark:bg-muted/10 dark:text-muted-foreground/20 font-normal");
    }
    switch (status) {
      case "HADIR": return cn(base, "bg-green-500 text-white hover:bg-green-600");
      case "IZIN": return cn(base, "bg-blue-500 text-white hover:bg-blue-600");
      case "SAKIT": return cn(base, "bg-yellow-500 text-white hover:bg-yellow-600");
      case "ALFA": return cn(base, "bg-red-500 text-white hover:bg-red-600");
      case "TERLAMBAT": return cn(base, "bg-orange-500 text-white hover:bg-orange-600");
      default: return cn(base, "text-muted-foreground/10");
    }
  };

  return (
    <div>
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h3 className="font-bold text-lg leading-tight p-4">Rekap Kehadiran Muhafiz</h3>
        <Select
          value={format(viewDate, "yyyy-MM")}
          onValueChange={(val) => {
            const [y, m] = val.split("-").map(Number);
            if (y && m) setViewDate(new Date(y, m - 1, 1));
          }}
        >
          <SelectTrigger className="w-full sm:w-44 h-9">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {monthOptions.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* TABLE WRAPPER */}
      <div className="relative border rounded-lg overflow-hidden bg-slate-50/50 dark:bg-card shadow-sm">
        <div className="overflow-x-auto overflow-y-hidden scrollbar-thin scrollbar-thumb-slate-300">
          <Table className="border-separate border-spacing-0 w-full min-w-[900px]">
            <TableHeader>
              <TableRow className="bg-slate-100 dark:bg-muted/50">
                <TableHead 
                  rowSpan={2}
                  className="min-w-[150px] md:min-w-[200px] sticky left-0 z-20 bg-slate-100 dark:bg-muted font-bold border-r border-b shadow-[1px_0_0_0_#e2e8f0] dark:shadow-[1px_0_0_0_var(--border)] h-12 align-middle"
                >
                  Nama Muhafiz
                </TableHead>
                {daysInMonth.map((date) => (
                  <TableHead 
                    key={date.toString()} 
                    colSpan={relevantSesi.length}
                    className="text-center p-1 text-xs font-bold border-r border-b min-w-[32px] align-middle"
                  >
                    {getDate(date)}
                  </TableHead>
                ))}
                <TableHead 
                  colSpan={5}
                  className="text-center min-w-[40px] bg-primary/10 font-bold border-r border-b text-primary text-xs h-12 align-middle"
                >
                  Total
                </TableHead>
              </TableRow>
              <TableRow className="bg-slate-50/50 dark:bg-muted/30">
                {daysInMonth.map((date) => {
                  return relevantSesi.map((sesi) => (
                    <TableHead
                      key={`${date.toString()}-${sesi.id_sesi}`}
                      className="text-center p-1 text-[9px] min-w-[35px] border-r border-b text-muted-foreground truncate align-middle h-10"
                      title={sesi.nama_sesi}
                    >
                      {sesi.nama_sesi.substring(0, 3)}
                    </TableHead>
                  ));
                })}
                {['H', 'I', 'S', 'A', 'T'].map(l => (
                  <TableHead 
                    key={l} 
                    className="text-center min-w-[36px] bg-primary/5 font-bold border-r border-b text-primary text-xs align-middle"
                  >
                    {l}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody className="bg-white dark:bg-transparent">
              {isLoading ? (
                <TableRow>
                  <TableCell 
                    colSpan={daysInMonth.length * relevantSesi.length + 6} 
                    className="p-10 text-center"
                  >
                    <Skeleton className="h-10 w-full" />
                  </TableCell>
                </TableRow>
              ) : muhafizList.length === 0 ? (
                <TableRow>
                  <TableCell 
                    colSpan={daysInMonth.length * relevantSesi.length + 6} 
                    className="p-10 text-center text-muted-foreground text-sm"
                  >
                    Tidak ada data muhafiz.
                  </TableCell>
                </TableRow>
              ) : (
                muhafizList.map((m) => {
                  const sesiListForM = m.halaqah?.sesi_halaqahs || m.halaqah?.halaqah_sesi;
                  const grandTotals = { HADIR: 0, IZIN: 0, SAKIT: 0, ALFA: 0, TERLAMBAT: 0 };
                  daysInMonth.forEach((date) => {
                    const dateStr = format(date, "yyyy-MM-dd");
                    relevantSesi.forEach((sesi, sesiIndex) => {
                      const hasSesi = sesi.id_sesi === 0 || (
                        sesiListForM?.some((s) => s.id_sesi === sesi.id_sesi)
                      ) || false;
                      if (!hasSesi) return;
                      const st = getCellStatus(m.id_user, dateStr, sesi.id_sesi, sesiIndex) as keyof typeof grandTotals | undefined;
                      if (st && st in grandTotals) {
                        grandTotals[st]++;
                      }
                    });
                  });

                  return (
                    <TableRow key={m.id_user} className="group hover:bg-slate-50/50 dark:hover:bg-muted/30 transition-colors">
                      <TableCell className="sticky left-0 z-10 bg-white dark:bg-background group-hover:bg-slate-50/50 dark:group-hover:bg-muted/30 border-r border-b py-3 text-xs font-semibold shadow-[1px_0_0_0_#e2e8f0] dark:shadow-[1px_0_0_0_var(--border)] truncate align-middle">
                        <span className="truncate block w-32 md:w-40 font-bold" title={m.name}>
                          {m.name}
                        </span>
                      </TableCell>
                      {daysInMonth.map((date) => {
                        const dateStr = format(date, "yyyy-MM-dd");
                        return relevantSesi.map((sesi, sesiIndex) => {
                          const hasSesi = sesi.id_sesi === 0 || (
                            sesiListForM?.some((s) => s.id_sesi === sesi.id_sesi)
                          ) || false;
                          const status = hasSesi ? getCellStatus(m.id_user, dateStr, sesi.id_sesi, sesiIndex) : undefined;
                          return (
                            <TableCell
                              key={`${date.toString()}-${sesi.id_sesi}`}
                              className={cn(getStatusStyle(status, hasSesi), "border-b h-10 text-center")}
                              title={hasSesi ? `${m.name} - ${format(date, "dd MMM")} - ${sesi.nama_sesi} : ${status || "Belum Ada"}` : `${m.name} - Tidak ada halaqah di sesi ini`}
                            >
                              <div className="flex h-9 w-full items-center justify-center">
                                {hasSesi ? (status ? status.charAt(0) : "") : "-"}
                              </div>
                            </TableCell>
                          );
                        });
                      })}
                      <TableCell className="text-center font-bold border-b border-r text-green-600 bg-green-50/20 dark:text-green-400 dark:bg-green-950/25 text-xs align-middle">{grandTotals.HADIR}</TableCell>
                      <TableCell className="text-center font-bold border-b border-r text-blue-600 bg-blue-50/20 dark:text-blue-400 dark:bg-blue-950/25 text-xs align-middle">{grandTotals.IZIN}</TableCell>
                      <TableCell className="text-center font-bold border-b border-r text-yellow-600 bg-yellow-50/20 dark:text-yellow-400 dark:bg-yellow-950/25 text-xs align-middle">{grandTotals.SAKIT}</TableCell>
                      <TableCell className="text-center font-bold border-b border-r text-red-600 bg-red-50/20 dark:text-red-400 dark:bg-red-950/25 text-xs align-middle">{grandTotals.ALFA}</TableCell>
                      <TableCell className="text-center font-bold border-b border-r text-orange-600 bg-orange-50/20 dark:text-orange-400 dark:bg-orange-950/25 text-xs align-middle">{grandTotals.TERLAMBAT}</TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* LEGENDA */}
      <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-muted-foreground pt-4 border-t px-2 mt-4 font-medium">
        <span className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 bg-green-500 rounded-sm" /> HADIR</span>
        <span className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 bg-blue-500 rounded-sm" /> IZIN</span>
        <span className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 bg-yellow-500 rounded-sm" /> SAKIT</span>
        <span className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 bg-red-500 rounded-sm" /> ALFA</span>
        <span className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 bg-orange-500 rounded-sm" /> TERLAMBAT</span>
      </div>
    </div>
  );
};
