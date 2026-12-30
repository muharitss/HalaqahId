import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  getDate,
  getDay,
  getMonth,
  getYear,
  subMonths,
} from "date-fns";
import { id } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { muhafizService } from "../../../api";
import {
  type Muhafiz,
  type MonthlyAbsensiAsatidzRecord,
  type MonthlyAbsensiAsatidzItem,
} from "@/features/muhafiz/types";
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

/** Checks whether a date falls on an active weekday for a sesi (`hari`: 1=Mon..7=Sun or 0=Sun). */
function isSesiActiveOnDate(sesi: SesiHalaqah, date: Date): boolean {
  if (!Array.isArray(sesi.hari) || sesi.hari.length === 0 || sesi.hari.length === 7) {
    return true;
  }
  const jsDay = getDay(date); // 0=Sun, 1=Mon..6=Sat
  const isoDay = jsDay === 0 ? 7 : jsDay;
  return sesi.hari.includes(jsDay) || sesi.hari.includes(isoDay);
}

export const RekapAbsensiAsatidz = ({ muhafizList, sesiList }: Props) => {
  const [viewDate, setViewDate] = useState<Date>(() => startOfMonth(new Date()));
  const [searchTerm, setSearchTerm] = useState("");
  const [sesiFilter, setSesiFilter] = useState<string>("ALL");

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

  const daysInMonth = useMemo(
    () =>
      eachDayOfInterval({
        start: startOfMonth(viewDate),
        end: endOfMonth(viewDate),
      }),
    [viewDate]
  );

  const relevantSesi = useMemo(() => {
    if (sesiList.length === 0) {
      return [{ id_sesi: 0, nama_sesi: "Sesi" } as unknown as SesiHalaqah];
    }
    if (sesiFilter === "ALL") return sesiList;
    return sesiList.filter((s) => String(s.id_sesi) === sesiFilter);
  }, [sesiList, sesiFilter]);

  const filteredMuhafiz = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return muhafizList;
    return muhafizList.filter(
      (m) => m.name.toLowerCase().includes(q) || m.email.toLowerCase().includes(q)
    );
  }, [muhafizList, searchTerm]);

  const statusMap = useMemo(() => buildRekapStatusMap(monthlyData), [monthlyData]);

  const getCellStatus = (userId: number, dateStr: string, sesiId: number, sesiIndex: number) => {
    if (sesiId === 0) {
      return statusMap.get(`${userId}|${dateStr}|null`)?.status;
    }
    const exact = statusMap.get(`${userId}|${dateStr}|${sesiId}`)?.status;
    if (exact) return exact;
    if (sesiIndex === 0 && sesiFilter === "ALL") {
      return statusMap.get(`${userId}|${dateStr}|null`)?.status;
    }
    return undefined;
  };

  const summary = useMemo(() => {
    const totals = { HADIR: 0, IZIN: 0, SAKIT: 0, TERLAMBAT: 0, ALFA: 0 };
    filteredMuhafiz.forEach((m) => {
      const sesiListForM = m.halaqah?.sesi_halaqahs || m.halaqah?.halaqah_sesi;
      daysInMonth.forEach((date) => {
        const dateStr = format(date, "yyyy-MM-dd");
        relevantSesi.forEach((sesi, sesiIndex) => {
          const hasSesi =
            sesi.id_sesi === 0 || sesiListForM?.some((s) => s.id_sesi === sesi.id_sesi) || false;
          if (!hasSesi || !isSesiActiveOnDate(sesi, date)) return;
          const st = getCellStatus(m.id_user, dateStr, sesi.id_sesi, sesiIndex) as
            | keyof typeof totals
            | undefined;
          if (st && st in totals) totals[st]++;
        });
      });
    });
    const recorded = totals.HADIR + totals.IZIN + totals.SAKIT + totals.TERLAMBAT + totals.ALFA;
    const rate = recorded > 0 ? Math.round(((totals.HADIR + totals.TERLAMBAT) / recorded) * 100) : 0;
    return { ...totals, recorded, rate };
  }, [filteredMuhafiz, daysInMonth, relevantSesi, statusMap]);

  const getStatusStyle = (status?: string, hasSesi?: boolean, isDayActive?: boolean) => {
    const base = "text-center p-0 border-r h-9 min-w-[32px] text-[11px] font-bold uppercase transition-colors";
    if (!hasSesi || !isDayActive) {
      return cn(base, "bg-muted/40 text-muted-foreground/40 font-normal");
    }
    switch (status) {
      case "HADIR":
        return cn(base, "bg-emerald-600 text-white");
      case "IZIN":
        return cn(base, "bg-blue-600 text-white");
      case "SAKIT":
        return cn(base, "bg-amber-500 text-white");
      case "ALFA":
        return cn(base, "bg-rose-600 text-white");
      case "TERLAMBAT":
        return cn(base, "bg-orange-500 text-white");
      default:
        return cn(base, "text-muted-foreground/40 font-normal");
    }
  };

  return (
    <div className="space-y-4">
      {/* Summary Strip */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
        <div className="rounded-lg border bg-card px-3 py-2.5">
          <p className="text-[11px] text-muted-foreground">Rata-rata Hadir</p>
          <p className="text-lg font-bold tabular-nums text-foreground">{summary.rate}%</p>
        </div>
        <div className="rounded-lg border bg-card px-3 py-2.5">
          <p className="text-[11px] text-muted-foreground">Hadir</p>
          <p className="text-lg font-bold tabular-nums text-emerald-600 dark:text-emerald-400">{summary.HADIR}</p>
        </div>
        <div className="rounded-lg border bg-card px-3 py-2.5">
          <p className="text-[11px] text-muted-foreground">Izin</p>
          <p className="text-lg font-bold tabular-nums text-blue-600 dark:text-blue-400">{summary.IZIN}</p>
        </div>
        <div className="rounded-lg border bg-card px-3 py-2.5">
          <p className="text-[11px] text-muted-foreground">Sakit</p>
          <p className="text-lg font-bold tabular-nums text-amber-600 dark:text-amber-400">{summary.SAKIT}</p>
        </div>
        <div className="rounded-lg border bg-card px-3 py-2.5">
          <p className="text-[11px] text-muted-foreground">Terlambat</p>
          <p className="text-lg font-bold tabular-nums text-orange-600 dark:text-orange-400">{summary.TERLAMBAT}</p>
        </div>
        <div className="rounded-lg border bg-card px-3 py-2.5">
          <p className="text-[11px] text-muted-foreground">Alpa</p>
          <p className="text-lg font-bold tabular-nums text-rose-600 dark:text-rose-400">{summary.ALFA}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Cari nama muhafidz..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 h-9 text-xs sm:text-sm"
          />
        </div>
        <div className="flex items-center gap-2">
          {sesiList.length > 0 && (
            <Select value={sesiFilter} onValueChange={setSesiFilter}>
              <SelectTrigger className="w-full sm:w-44 h-9 text-xs sm:text-sm">
                <SelectValue placeholder="Semua Sesi" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua Sesi</SelectItem>
                {sesiList.map((s) => (
                  <SelectItem key={s.id_sesi} value={String(s.id_sesi)}>
                    {s.nama_sesi}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <Select
            value={format(viewDate, "yyyy-MM")}
            onValueChange={(val) => {
              const [y, m] = val.split("-").map(Number);
              if (y && m) setViewDate(new Date(y, m - 1, 1));
            }}
          >
            <SelectTrigger className="w-full sm:w-44 h-9 text-xs sm:text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {monthOptions.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Matrix Table */}
      <div className="relative border rounded-lg overflow-hidden bg-card">
        <div className="overflow-x-auto overflow-y-hidden">
          <Table className="border-separate border-spacing-0 w-full min-w-[900px]">
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead
                  rowSpan={2}
                  className="min-w-[160px] sticky left-0 z-20 bg-muted font-semibold border-r border-b h-11 align-middle text-xs"
                >
                  Nama Muhafidz
                </TableHead>
                {daysInMonth.map((date) => (
                  <TableHead
                    key={date.toString()}
                    colSpan={relevantSesi.length}
                    className="text-center p-1 text-xs font-semibold border-r border-b min-w-[32px] align-middle"
                  >
                    {getDate(date)}
                  </TableHead>
                ))}
                <TableHead
                  colSpan={6}
                  className="text-center bg-primary/10 font-semibold border-b text-primary text-xs h-11 align-middle"
                >
                  Ringkasan
                </TableHead>
              </TableRow>
              <TableRow className="bg-muted/30">
                {daysInMonth.map((date) =>
                  relevantSesi.map((sesi) => (
                    <TableHead
                      key={`${date.toString()}-${sesi.id_sesi}`}
                      className="text-center p-1 text-[9px] min-w-[32px] border-r border-b text-muted-foreground truncate align-middle h-8"
                      title={sesi.nama_sesi}
                    >
                      {sesi.nama_sesi.substring(0, 3)}
                    </TableHead>
                  ))
                )}
                {["H", "I", "S", "T", "A", "%"].map((l) => (
                  <TableHead
                    key={l}
                    className="text-center min-w-[36px] bg-primary/5 font-semibold border-r border-b text-primary text-xs align-middle"
                  >
                    {l}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={daysInMonth.length * relevantSesi.length + 7} className="p-8 text-center">
                    <Skeleton className="h-10 w-full" />
                  </TableCell>
                </TableRow>
              ) : filteredMuhafiz.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={daysInMonth.length * relevantSesi.length + 7}
                    className="p-8 text-center text-muted-foreground text-sm"
                  >
                    Tidak ada data muhafidz.
                  </TableCell>
                </TableRow>
              ) : (
                filteredMuhafiz.map((m) => {
                  const sesiListForM = m.halaqah?.sesi_halaqahs || m.halaqah?.halaqah_sesi;
                  const totals = { HADIR: 0, IZIN: 0, SAKIT: 0, TERLAMBAT: 0, ALFA: 0 };
                  daysInMonth.forEach((date) => {
                    const dateStr = format(date, "yyyy-MM-dd");
                    relevantSesi.forEach((sesi, sesiIndex) => {
                      const hasSesi =
                        sesi.id_sesi === 0 ||
                        sesiListForM?.some((s) => s.id_sesi === sesi.id_sesi) ||
                        false;
                      if (!hasSesi || !isSesiActiveOnDate(sesi, date)) return;
                      const st = getCellStatus(m.id_user, dateStr, sesi.id_sesi, sesiIndex) as
                        | keyof typeof totals
                        | undefined;
                      if (st && st in totals) totals[st]++;
                    });
                  });
                  const totalRec =
                    totals.HADIR + totals.IZIN + totals.SAKIT + totals.TERLAMBAT + totals.ALFA;
                  const pct =
                    totalRec > 0 ? Math.round(((totals.HADIR + totals.TERLAMBAT) / totalRec) * 100) : null;

                  return (
                    <TableRow key={m.id_user} className="group hover:bg-muted/20">
                      <TableCell className="sticky left-0 z-10 bg-card group-hover:bg-muted/30 border-r border-b py-2.5 text-xs font-semibold truncate align-middle">
                        <span className="truncate block w-36" title={m.name}>
                          {m.name}
                        </span>
                      </TableCell>
                      {daysInMonth.map((date) => {
                        const dateStr = format(date, "yyyy-MM-dd");
                        return relevantSesi.map((sesi, sesiIndex) => {
                          const hasSesi =
                            sesi.id_sesi === 0 ||
                            sesiListForM?.some((s) => s.id_sesi === sesi.id_sesi) ||
                            false;
                          const isDayActive = isSesiActiveOnDate(sesi, date);
                          const status =
                            hasSesi && isDayActive
                              ? getCellStatus(m.id_user, dateStr, sesi.id_sesi, sesiIndex)
                              : undefined;
                          const cellContent = !hasSesi || !isDayActive
                            ? "—"
                            : status
                            ? status.charAt(0)
                            : "·";
                          const tooltip = !hasSesi
                            ? `${m.name} - Tidak terjadwal di sesi ${sesi.nama_sesi}`
                            : !isDayActive
                            ? `${m.name} - Hari libur sesi ${sesi.nama_sesi}`
                            : `${m.name} - ${format(date, "dd MMM")} - ${sesi.nama_sesi}: ${status || "Belum diisi"}`;
                          return (
                            <TableCell
                              key={`${date.toString()}-${sesi.id_sesi}`}
                              className={cn(getStatusStyle(status, hasSesi, isDayActive), "border-b")}
                              title={tooltip}
                            >
                              <div className="flex h-9 w-full items-center justify-center">
                                {cellContent}
                              </div>
                            </TableCell>
                          );
                        });
                      })}
                      <TableCell className="text-center font-bold border-b border-r text-emerald-600 dark:text-emerald-400 text-xs">{totals.HADIR}</TableCell>
                      <TableCell className="text-center font-bold border-b border-r text-blue-600 dark:text-blue-400 text-xs">{totals.IZIN}</TableCell>
                      <TableCell className="text-center font-bold border-b border-r text-amber-600 dark:text-amber-400 text-xs">{totals.SAKIT}</TableCell>
                      <TableCell className="text-center font-bold border-b border-r text-orange-600 dark:text-orange-400 text-xs">{totals.TERLAMBAT}</TableCell>
                      <TableCell className="text-center font-bold border-b border-r text-rose-600 dark:text-rose-400 text-xs">{totals.ALFA}</TableCell>
                      <TableCell className="text-center font-bold border-b text-foreground text-xs tabular-nums">
                        {pct !== null ? `${pct}%` : "—"}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-x-5 gap-y-2 text-[11px] text-muted-foreground pt-2">
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 bg-emerald-600 rounded-sm" /> Hadir</span>
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 bg-blue-600 rounded-sm" /> Izin</span>
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 bg-amber-500 rounded-sm" /> Sakit</span>
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 bg-orange-500 rounded-sm" /> Terlambat</span>
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 bg-rose-600 rounded-sm" /> Alpa</span>
        <span className="flex items-center gap-1.5"><span className="font-mono">—</span> Libur / tidak terjadwal</span>
        <span className="flex items-center gap-1.5"><span className="font-mono">·</span> Belum diisi</span>
      </div>
    </div>
  );
};
