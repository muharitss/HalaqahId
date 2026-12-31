import { useState, useMemo, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { formatDateOnlyId } from "../utils/date";
import { isHolidayAlreadyRecorded } from "../utils/academic-helpers";
import type { HariLibur, NationalHolidayItem } from "../types";

// Standard Indonesian National & Islamic Holidays
export const PRESET_NATIONAL_HOLIDAYS: Record<number, NationalHolidayItem[]> = {
  2026: [
    { tanggal: "2026-01-01", keterangan: "Tahun Baru 2026 Masehi" },
    { tanggal: "2026-01-16", keterangan: "Isra Mi'raj Nabi Muhammad SAW" },
    { tanggal: "2026-02-17", keterangan: "Tahun Baru Imlek 2577 Kongzili" },
    { tanggal: "2026-03-19", keterangan: "Hari Raya Nyepi Tahun Baru Saka 1948" },
    { tanggal: "2026-03-20", keterangan: "Hari Raya Idul Fitri 1447 H (Hari ke-1)" },
    { tanggal: "2026-03-21", keterangan: "Hari Raya Idul Fitri 1447 H (Hari ke-2)" },
    { tanggal: "2026-04-03", keterangan: "Wafat Yesus Kristus" },
    { tanggal: "2026-05-01", keterangan: "Hari Buruh Internasional" },
    { tanggal: "2026-05-14", keterangan: "Kenaikan Yesus Kristus" },
    { tanggal: "2026-05-27", keterangan: "Hari Raya Idul Adha 1447 H" },
    { tanggal: "2026-05-31", keterangan: "Hari Raya Waisak 2570 BE" },
    { tanggal: "2026-06-01", keterangan: "Hari Lahir Pancasila" },
    { tanggal: "2026-06-16", keterangan: "Tahun Baru Islam 1448 Hijriah" },
    { tanggal: "2026-08-17", keterangan: "Hari Kemerdekaan Republik Indonesia" },
    { tanggal: "2026-08-25", keterangan: "Maulid Nabi Muhammad SAW" },
    { tanggal: "2026-12-25", keterangan: "Hari Raya Natal" },
  ],
  2027: [
    { tanggal: "2027-01-01", keterangan: "Tahun Baru 2027 Masehi" },
    { tanggal: "2027-01-06", keterangan: "Isra Mi'raj Nabi Muhammad SAW" },
    { tanggal: "2027-02-06", keterangan: "Tahun Baru Imlek 2578 Kongzili" },
    { tanggal: "2027-03-10", keterangan: "Hari Raya Idul Fitri 1448 H (Hari ke-1)" },
    { tanggal: "2027-03-11", keterangan: "Hari Raya Idul Fitri 1448 H (Hari ke-2)" },
    { tanggal: "2027-03-26", keterangan: "Wafat Yesus Kristus" },
    { tanggal: "2027-05-01", keterangan: "Hari Buruh Internasional" },
    { tanggal: "2027-05-06", keterangan: "Kenaikan Yesus Kristus" },
    { tanggal: "2027-05-17", keterangan: "Hari Raya Idul Adha 1448 H" },
    { tanggal: "2027-05-20", keterangan: "Hari Raya Waisak 2571 BE" },
    { tanggal: "2027-06-01", keterangan: "Hari Lahir Pancasila" },
    { tanggal: "2027-06-06", keterangan: "Tahun Baru Islam 1449 Hijriah" },
    { tanggal: "2027-08-15", keterangan: "Maulid Nabi Muhammad SAW" },
    { tanggal: "2027-08-17", keterangan: "Hari Kemerdekaan Republik Indonesia" },
    { tanggal: "2027-12-25", keterangan: "Hari Raya Natal" },
  ],
};

interface NationalHolidaysImportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImport: (items: NationalHolidayItem[]) => Promise<void>;
  isImporting?: boolean;
  inline?: boolean;
  existingHolidays?: HariLibur[];
}

export function NationalHolidaysImportModal({
  open,
  onOpenChange,
  onImport,
  isImporting = false,
  inline = false,
  existingHolidays = [],
}: NationalHolidaysImportModalProps) {
  const availableYears = Object.keys(PRESET_NATIONAL_HOLIDAYS)
    .map(Number)
    .sort((a, b) => a - b);
  const currentYear = new Date().getFullYear();
  const defaultYear = PRESET_NATIONAL_HOLIDAYS[currentYear]
    ? currentYear
    : (availableYears[0] ?? 2026);
  const [selectedYear, setSelectedYear] = useState<number>(defaultYear);
  const holidayPresets = useMemo(
    () => PRESET_NATIONAL_HOLIDAYS[selectedYear] || [],
    [selectedYear]
  );

  const [selectedItems, setSelectedItems] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!open) return;
    const initial: Record<string, boolean> = {};
    holidayPresets.forEach((item) => {
      const alreadyExists = isHolidayAlreadyRecorded(item, existingHolidays);
      initial[`${item.tanggal}-${item.keterangan}`] = !alreadyExists;
    });
    setSelectedItems(initial);
  }, [open, holidayPresets, existingHolidays]);

  const handleYearChange = (yearStr: string) => {
    setSelectedYear(parseInt(yearStr, 10));
  };

  const handleToggleAll = (checked: boolean) => {
    const updated: Record<string, boolean> = {};
    holidayPresets.forEach((item) => {
      const alreadyExists = isHolidayAlreadyRecorded(item, existingHolidays);
      updated[`${item.tanggal}-${item.keterangan}`] = alreadyExists ? false : checked;
    });
    setSelectedItems(updated);
  };

  const handleToggleItem = (key: string, checked: boolean) => {
    setSelectedItems((prev) => ({ ...prev, [key]: checked }));
  };

  const importablePresets = holidayPresets.filter(
    (item) => !isHolidayAlreadyRecorded(item, existingHolidays)
  );
  const selectedCount = importablePresets.filter(
    (item) => selectedItems[`${item.tanggal}-${item.keterangan}`]
  ).length;
  const alreadyRecordedCount = holidayPresets.length - importablePresets.length;

  const handleConfirmImport = async () => {
    const toImport = importablePresets.filter(
      (item) => selectedItems[`${item.tanggal}-${item.keterangan}`]
    );
    if (toImport.length === 0) return;
    try {
      await onImport(toImport);
      onOpenChange(false);
    } catch {
      // Keep open; mutation onError shows toast
    }
  };

  const bodyContent = (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-foreground">Tahun:</span>
          <Select
            value={selectedYear.toString()}
            onValueChange={handleYearChange}
          >
            <SelectTrigger className="w-28 h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {availableYears.map((yr) => (
                <SelectItem key={yr} value={yr.toString()}>
                  {yr}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {alreadyRecordedCount > 0 && (
            <span className="text-xs text-muted-foreground">
              ({alreadyRecordedCount} sudah tercatat)
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-xs font-normal tabular-nums">
            {selectedCount} dari {importablePresets.length} dipilih
          </Badge>
          {importablePresets.length > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-xs h-8"
              onClick={() => handleToggleAll(selectedCount !== importablePresets.length)}
            >
              {selectedCount === importablePresets.length
                ? "Batal Pilih Semua"
                : "Pilih Semua"}
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-[340px] overflow-y-auto pr-1">
        {holidayPresets.map((item) => {
          const key = `${item.tanggal}-${item.keterangan}`;
          const alreadyExists = isHolidayAlreadyRecorded(item, existingHolidays);
          const isChecked = !alreadyExists && !!selectedItems[key];
          return (
            <label
              key={key}
              className={`flex items-start gap-3 p-2.5 rounded-lg border text-sm transition-colors ${
                alreadyExists
                  ? "bg-muted/30 border-border opacity-70 cursor-not-allowed"
                  : isChecked
                    ? "bg-muted/50 border-foreground/30 cursor-pointer"
                    : "bg-background border-border hover:bg-muted/20 cursor-pointer"
              }`}
            >
              <Checkbox
                checked={isChecked}
                disabled={alreadyExists}
                onCheckedChange={(c) => handleToggleItem(key, c === true)}
                className="mt-0.5"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-medium text-xs text-foreground">
                    {item.keterangan}
                  </span>
                  {alreadyExists && (
                    <Badge variant="secondary" className="text-[10px] py-0 h-4">
                      Sudah tercatat
                    </Badge>
                  )}
                </div>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  {formatDateOnlyId(item.tanggal, {
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </p>
              </div>
            </label>
          );
        })}
      </div>
    </div>
  );

  const footerActions = (
    <div className="flex items-center justify-end gap-2 pt-3 border-t">
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => onOpenChange(false)}
        disabled={isImporting}
      >
        Batal
      </Button>
      <Button
        type="button"
        size="sm"
        onClick={handleConfirmImport}
        disabled={isImporting || selectedCount === 0}
      >
        {isImporting ? "Mengimpor..." : `Import ${selectedCount} Hari Libur`}
      </Button>
    </div>
  );

  if (inline) {
    if (!open) return null;
    return (
      <Card className="shadow-sm border bg-card">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Import Hari Libur Nasional</CardTitle>
          <CardDescription className="text-xs">
            Pilih tahun dan daftar hari libur nasional Indonesia untuk diimpor sekaligus. Tanggal yang sudah tercatat dilewati otomatis.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {bodyContent}
          {footerActions}
        </CardContent>
      </Card>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Import Hari Libur Nasional</DialogTitle>
          <DialogDescription>
            Pilih tahun dan daftar hari libur nasional Indonesia untuk diimpor secara otomatis ke kalender akademik.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto py-2">{bodyContent}</div>

        <DialogFooter>{footerActions}</DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
