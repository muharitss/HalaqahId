import { Skeleton } from "@/components/ui/skeleton";
import { getDate, isSameDay, parseISO, format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { MonthSelector } from "../MonthSelector";

const STATUS_STYLE: Record<
  string,
  {
    label: string;
    symbol: string;
    cell: string;
    todayCell: string;
  }
> = {
  HADIR: {
    label: "Hadir",
    symbol: "✓",
    cell: "bg-[#E2F6D4] border-[#5EA500] text-[#336400]",
    todayCell: "bg-[#336400] border-[#336400] text-white",
  },
  IZIN: {
    label: "Izin",
    symbol: "◐",
    cell: "bg-[#FEF3C7] border-[#D97706] text-[#92400E]",
    todayCell: "bg-[#FEF3C7] border-[#92400E] text-[#92400E]",
  },
  SAKIT: {
    label: "Sakit",
    symbol: "◐",
    cell: "bg-[#FEF3C7] border-[#D97706] text-[#92400E]",
    todayCell: "bg-[#FEF3C7] border-[#92400E] text-[#92400E]",
  },
  TERLAMBAT: {
    label: "Terlambat",
    symbol: "◐",
    cell: "bg-[#FEF3C7] border-[#D97706] text-[#92400E]",
    todayCell: "bg-[#FEF3C7] border-[#92400E] text-[#92400E]",
  },
  ALFA: {
    label: "Alfa",
    symbol: "✕",
    cell: "bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]",
    todayCell: "bg-[#FEF2F2] border-[#991B1B] text-[#991B1B]",
  },
};

interface AbsensiEntry {
  id_absensi: number;
  tanggal: string;
  status: string;
  keterangan?: string;
}

interface RekapHarianProps {
  daysInMonth: Date[];
  riwayatAbsensi: AbsensiEntry[];
  isLoading: boolean;
  viewDate: Date;
  onViewDateChange: (date: Date) => void;
}

export function RekapHarian({
  daysInMonth,
  riwayatAbsensi,
  isLoading,
  viewDate,
  onViewDateChange,
}: RekapHarianProps) {
  const counts = daysInMonth.reduce(
    (acc, date) => {
      const record = riwayatAbsensi.find((r) =>
        isSameDay(parseISO(r.tanggal), date)
      );
      if (!record) {
        acc.EMPTY++;
      } else if (record.status === "HADIR") {
        acc.HADIR++;
      } else if (record.status === "ALFA") {
        acc.ALFA++;
      } else if (record.status in STATUS_STYLE) {
        acc.IZIN_SAKIT++;
      } else {
        acc.EMPTY++;
      }
      return acc;
    },
    { HADIR: 0, IZIN_SAKIT: 0, ALFA: 0, EMPTY: 0 }
  );

  // Monday-first 7-column calendar matching FigCraft
  const firstDay = daysInMonth[0];
  const startDayOfWeek = firstDay ? (firstDay.getDay() + 6) % 7 : 0;
  const dayLabels = ["Sn", "Sl", "Rb", "Km", "Jm", "Sb", "Mg"];

  return (
    <section className="rounded-xl border border-[#E4E4E7] dark:border-border bg-white dark:bg-card p-5 space-y-4 lg:col-span-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-bold text-[#09090B] dark:text-foreground truncate">
          Rekap Kehadiran · {format(viewDate, "MMM yyyy", { locale: localeId })}
        </h2>
        <MonthSelector value={viewDate} onChange={onViewDateChange} />
      </div>

      {isLoading ? (
        <div className="grid grid-cols-7 gap-1.5">
          {Array.from({ length: 35 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-full rounded-lg" />
          ))}
        </div>
      ) : (
        <>
          <div className="space-y-1.5">
            <div className="grid grid-cols-7 gap-1.5">
              {dayLabels.map((d) => (
                <div
                  key={d}
                  className="h-6 flex items-center justify-center text-[11px] font-semibold text-[#52525B] dark:text-muted-foreground"
                >
                  {d}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {Array.from({ length: startDayOfWeek }).map((_, i) => (
                <div key={`empty-${i}`} className="h-10" />
              ))}

              {daysInMonth.map((date) => {
                const record = riwayatAbsensi.find((r) =>
                  isSameDay(parseISO(r.tanggal), date)
                );
                const style = record?.status ? STATUS_STYLE[record.status] : null;
                const isToday = isSameDay(date, new Date());

                return (
                  <div
                    key={date.toISOString()}
                    className={cn(
                      "h-10 rounded-lg border flex flex-col items-center justify-center text-xs font-semibold tabular-nums transition-colors",
                      style
                        ? isToday
                          ? style.todayCell
                          : style.cell
                        : "bg-[#F4F4F5] dark:bg-muted border-transparent text-[#52525B] dark:text-muted-foreground",
                      isToday && "ring-2 ring-[#336400]/30"
                    )}
                    title={
                      style
                        ? `${format(date, "dd MMM yyyy", { locale: localeId })}: ${style.label}${record?.keterangan ? ` - ${record.keterangan}` : ""}`
                        : `${format(date, "dd MMM yyyy", { locale: localeId })}: Tanpa catatan`
                    }
                    aria-label={
                      style
                        ? `${getDate(date)} ${style.label}`
                        : `${getDate(date)} tanpa catatan`
                    }
                  >
                    <span className="leading-none">{getDate(date)}</span>
                    <span
                      aria-hidden="true"
                      className="text-[9px] leading-none mt-0.5 font-bold"
                    >
                      {style ? style.symbol : "○"}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-3 border-t border-[#E4E4E7] dark:border-border text-xs font-medium tabular-nums">
            <span className="inline-flex items-center gap-1 text-[#336400] dark:text-[#7ccf00]">
              <span aria-hidden="true">✓</span> Hadir ({counts.HADIR})
            </span>
            <span className="inline-flex items-center gap-1 text-[#92400E] dark:text-amber-300">
              <span aria-hidden="true">◐</span> Izin/Sakit ({counts.IZIN_SAKIT})
            </span>
            {counts.ALFA > 0 && (
              <span className="inline-flex items-center gap-1 text-[#991B1B] dark:text-red-300">
                <span aria-hidden="true">✕</span> Alfa ({counts.ALFA})
              </span>
            )}
            <span className="inline-flex items-center gap-1 text-[#52525B] dark:text-muted-foreground">
              <span aria-hidden="true">○</span> Tanpa Catatan ({counts.EMPTY})
            </span>
          </div>
        </>
      )}
    </section>
  );
}
