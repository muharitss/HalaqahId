import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { format, isSameMonth, isSameDay, parseISO, subMonths, addMonths } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import type { ExamSchedule } from "@/features/setoran/api/ujian-api";

interface ExamCalendarProps {
  currentMonth: Date;
  setCurrentMonth: (val: Date | ((prev: Date) => Date)) => void;
  isLoadingSchedules: boolean;
  schedules: ExamSchedule[];
  calendarDays: Date[];
  handleDayClick: (day: Date) => void;
  handleScheduleClick: (schedule: ExamSchedule, e: React.MouseEvent) => void;
}

export function ExamCalendar({
  currentMonth,
  setCurrentMonth,
  isLoadingSchedules,
  schedules,
  calendarDays,
  handleDayClick,
  handleScheduleClick,
}: ExamCalendarProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Bulan sebelumnya"
            onClick={() => setCurrentMonth((prev) => subMonths(prev, 1))}
            className="h-8 w-8"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </Button>
          <h2 className="text-base font-bold text-foreground min-w-[140px] text-center capitalize">
            {format(currentMonth, "MMMM yyyy", { locale: idLocale })}
          </h2>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Bulan berikutnya"
            onClick={() => setCurrentMonth((prev) => addMonths(prev, 1))}
            className="h-8 w-8"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
        <span className="text-xs text-muted-foreground">
          Klik sel tanggal di kalender untuk menjadwalkan ujian baru.
        </span>
      </div>

      <div className="overflow-x-auto pb-1">
        <div className="min-w-[640px] space-y-2">
          <div className="grid grid-cols-7 gap-1 text-center font-semibold text-xs text-muted-foreground pb-2 border-b border-border">
            <div>Senin</div>
            <div>Selasa</div>
            <div>Rabu</div>
            <div>Kamis</div>
            <div>Jumat</div>
            <div>Sabtu</div>
            <div>Minggu</div>
          </div>

          {isLoadingSchedules ? (
            <div
              className="grid grid-cols-7 gap-1.5"
              aria-busy="true"
              aria-label="Memuat jadwal ujian"
            >
              {Array.from({ length: 35 }).map((_, idx) => (
                <Skeleton key={idx} className="h-[88px] w-full rounded-lg" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-7 gap-1.5 min-h-[480px]">
              {calendarDays.map((day, idx) => {
                const isCurrentMonth = isSameMonth(day, currentMonth);
                const isToday = isSameDay(day, new Date());
                const daySchedules = schedules.filter((s) => {
                  const sDate = parseISO(s.tanggal_ujian);
                  return isSameDay(day, sDate);
                });

                return (
                  <div
                    key={idx}
                    role="button"
                    tabIndex={0}
                    aria-label={`Jadwalkan ujian tanggal ${format(day, "d MMMM yyyy", { locale: idLocale })}`}
                    onClick={() => handleDayClick(day)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleDayClick(day);
                      }
                    }}
                    className={`border rounded-lg p-2 flex flex-col justify-between cursor-pointer transition-colors hover:bg-muted/30 min-h-[88px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      isCurrentMonth
                        ? "bg-card"
                        : "bg-muted/20 text-muted-foreground opacity-60"
                    } ${isToday ? "ring-1 ring-primary border-primary" : "border-border"}`}
                  >
                    <div className="flex justify-between items-center">
                      <span
                        className={`text-xs font-semibold tabular-nums ${isToday ? "text-primary font-bold" : ""}`}
                      >
                        {format(day, "d")}
                      </span>
                      {daySchedules.length > 0 && (
                        <span
                          className="h-1.5 w-1.5 rounded-full bg-primary"
                          aria-hidden="true"
                        />
                      )}
                    </div>

                    <div className="space-y-1 mt-1.5 overflow-hidden flex-1 flex flex-col justify-end">
                      {daySchedules.slice(0, 2).map((sched) => {
                        let statusBadge =
                          "bg-amber-500/10 text-amber-800 dark:text-amber-300 border-amber-500/25";
                        if (sched.status === "AKTIF")
                          statusBadge =
                            "bg-sidebar-accent text-sidebar-accent-foreground border-primary/25";
                        if (sched.status === "SELESAI")
                          statusBadge =
                            "bg-blue-500/10 text-blue-800 dark:text-blue-300 border-blue-500/25";
                        if (sched.status === "DIBATALKAN")
                          statusBadge =
                            "bg-destructive/10 text-destructive border-destructive/25";

                        return (
                          <button
                            key={sched.id_jadwal}
                            type="button"
                            onClick={(e) => handleScheduleClick(sched, e)}
                            className={`w-full text-[11px] font-medium px-1.5 py-0.5 rounded border leading-tight truncate text-left cursor-pointer hover:opacity-85 ${statusBadge}`}
                            title={`${sched.judul_jadwal} (${sched.status})`}
                          >
                            {sched.judul_jadwal}
                          </button>
                        );
                      })}
                      {daySchedules.length > 2 && (
                        <div className="text-[11px] text-muted-foreground text-center font-medium tabular-nums">
                          +{daySchedules.length - 2} Lainnya
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
