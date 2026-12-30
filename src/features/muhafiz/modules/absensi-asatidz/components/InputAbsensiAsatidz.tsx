import { useState } from "react";
import { Info, ChevronDown, ChevronUp } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { Muhafiz, AbsensiStatus } from "@/features/muhafiz/types";

interface Props {
  muhafizList: Muhafiz[];
  unscheduledMuhafiz?: Muhafiz[];
  attendanceMap: Record<number, AbsensiStatus>;
  submittedAttendance: Record<number, AbsensiStatus>;
  onStatusChange: (id: number, status: AbsensiStatus) => void;
}

const STATUS_OPTIONS: Array<{
  value: AbsensiStatus;
  short: string;
  label: string;
  activeClass: string;
}> = [
  {
    value: "HADIR",
    short: "H",
    label: "Hadir",
    activeClass: "bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700",
  },
  {
    value: "IZIN",
    short: "I",
    label: "Izin",
    activeClass: "bg-blue-600 text-white border-blue-600 hover:bg-blue-700",
  },
  {
    value: "SAKIT",
    short: "S",
    label: "Sakit",
    activeClass: "bg-amber-500 text-white border-amber-500 hover:bg-amber-600",
  },
  {
    value: "TERLAMBAT",
    short: "T",
    label: "Terlambat",
    activeClass: "bg-orange-500 text-white border-orange-500 hover:bg-orange-600",
  },
  {
    value: "ALFA",
    short: "A",
    label: "Alpa",
    activeClass: "bg-rose-600 text-white border-rose-600 hover:bg-rose-700",
  },
];

export const InputAbsensiAsatidz = ({
  muhafizList,
  unscheduledMuhafiz = [],
  attendanceMap,
  submittedAttendance,
  onStatusChange,
}: Props) => {
  const [showUnscheduled, setShowUnscheduled] = useState(false);

  return (
    <div className="space-y-3">
      {/* ── DESKTOP: 1-Click Segmented Pills Table ──────────────────────── */}
      <div className="hidden md:block border rounded-lg overflow-hidden bg-card">
        <Table>
          <TableHeader className="bg-muted/40">
            <TableRow className="hover:bg-muted/40">
              <TableHead className="text-xs font-semibold h-11">Nama Pengampu</TableHead>
              <TableHead className="text-xs font-semibold h-11">Halaqah</TableHead>
              <TableHead className="text-right pr-5 text-xs font-semibold h-11 w-[360px]">
                Status Kehadiran (1-Klik)
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {muhafizList.length === 0 ? (
              <TableRow>
                <TableCell colSpan={3} className="text-center h-24 text-sm text-muted-foreground">
                  Tidak ada muhafidz yang terjadwal pada sesi ini.
                </TableCell>
              </TableRow>
            ) : (
              muhafizList.map((m) => {
                const dbStatus = submittedAttendance[m.id_user];
                const draftStatus = attendanceMap[m.id_user];
                const activeStatus = draftStatus || dbStatus;
                const isDirty = draftStatus !== undefined && draftStatus !== dbStatus;

                return (
                  <TableRow
                    key={m.id_user}
                    className={cn(
                      "transition-colors",
                      isDirty && "bg-amber-50/40 dark:bg-amber-950/15"
                    )}
                  >
                    <TableCell className="py-3">
                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            "h-2 w-2 rounded-full shrink-0 transition-opacity",
                            isDirty ? "bg-amber-500 opacity-100" : "opacity-0"
                          )}
                          title="Perubahan belum disimpan"
                        />
                        <div className="min-w-0">
                          <div className="font-semibold text-sm text-foreground">{m.name}</div>
                          <div className="text-xs text-muted-foreground">{m.email}</div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="py-3 text-xs text-muted-foreground">
                      {m.halaqah?.name_halaqah || "-"}
                    </TableCell>
                    <TableCell className="text-right py-3 pr-4">
                      <div className="inline-flex items-center gap-1">
                        {STATUS_OPTIONS.map((opt) => {
                          const isSelected = activeStatus === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => onStatusChange(m.id_user, opt.value)}
                              className={cn(
                                "h-8 px-2.5 rounded-md text-xs font-semibold border transition-colors",
                                isSelected
                                  ? opt.activeClass
                                  : "bg-background text-muted-foreground border-border hover:bg-muted hover:text-foreground"
                              )}
                              title={opt.label}
                            >
                              {opt.short}
                            </button>
                          );
                        })}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* ── MOBILE: Simple Flat Hairline List + Joined 5-Segment Bar ────── */}
      <div className="md:hidden">
        {muhafizList.length === 0 ? (
          <div className="rounded-xl border border-dashed bg-card p-8 text-center text-sm text-muted-foreground">
            Tidak ada muhafidz yang terjadwal pada sesi ini.
          </div>
        ) : (
          <div className="rounded-xl border bg-card divide-y divide-border overflow-hidden">
            {muhafizList.map((m) => {
              const dbStatus = submittedAttendance[m.id_user];
              const draftStatus = attendanceMap[m.id_user];
              const activeStatus = draftStatus || dbStatus;
              const isDirty = draftStatus !== undefined && draftStatus !== dbStatus;

              return (
                <div key={m.id_user} className="p-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-sm text-foreground truncate">
                          {m.name}
                        </span>
                        {isDirty && (
                          <span
                            className="h-2 w-2 rounded-full bg-amber-500 shrink-0"
                            aria-label="Draft belum disimpan"
                          />
                        )}
                      </div>
                      {m.halaqah?.name_halaqah && (
                        <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                          {m.halaqah.name_halaqah}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Unified 5-Segment Control Track */}
                  <div className="grid grid-cols-5 rounded-lg border border-border overflow-hidden divide-x divide-border bg-muted/30">
                    {STATUS_OPTIONS.map((opt) => {
                      const isSelected = activeStatus === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => onStatusChange(m.id_user, opt.value)}
                          aria-label={`${m.name}: ${opt.label}`}
                          aria-pressed={isSelected}
                          className={cn(
                            "h-10 text-xs font-bold transition-colors flex items-center justify-center",
                            isSelected
                              ? opt.activeClass.replace(/border-\S+/g, "")
                              : "bg-transparent text-muted-foreground active:bg-muted"
                          )}
                        >
                          {opt.short}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Compact Legend */}
      <p className="text-[11px] text-muted-foreground px-1">
        H Hadir · I Izin · S Sakit · T Terlambat · A Alpa
        <span className="ml-2 inline-flex items-center gap-1">
          · <span className="inline-block h-1.5 w-1.5 rounded-full bg-amber-500" /> belum disimpan
        </span>
      </p>

      {/* Transparent Unscheduled Muhafidz Info Notice */}
      {unscheduledMuhafiz.length > 0 && (
        <div className="rounded-lg border border-border bg-muted/30 px-3.5 py-2.5 text-xs text-muted-foreground">
          <button
            type="button"
            onClick={() => setShowUnscheduled((prev) => !prev)}
            className="w-full flex items-center justify-between gap-2 text-left"
          >
            <span className="inline-flex items-center gap-2">
              <Info className="h-3.5 w-3.5 shrink-0 text-primary" />
              <span>
                <strong className="text-foreground">{unscheduledMuhafiz.length}</strong> muhafidz tidak terjadwal pada sesi ini
              </span>
            </span>
            {showUnscheduled ? (
              <ChevronUp className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 shrink-0" />
            )}
          </button>
          {showUnscheduled && (
            <div className="mt-2 pt-2 border-t border-border flex flex-wrap gap-1.5">
              {unscheduledMuhafiz.map((m) => (
                <span
                  key={m.id_user}
                  className="px-2 py-0.5 rounded bg-background border text-[11px] text-foreground"
                >
                  {m.name}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
