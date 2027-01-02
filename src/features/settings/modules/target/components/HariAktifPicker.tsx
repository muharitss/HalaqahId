import { cn } from "@/lib/utils";

const HARI_OPTIONS = [
  { value: 1, short: "Sen", full: "Senin" },
  { value: 2, short: "Sel", full: "Selasa" },
  { value: 3, short: "Rab", full: "Rabu" },
  { value: 4, short: "Kam", full: "Kamis" },
  { value: 5, short: "Jum", full: "Jumat" },
  { value: 6, short: "Sab", full: "Sabtu" },
  { value: 7, short: "Ahd", full: "Ahad" },
] as const;

const PRESET_HARI = [
  { label: "Senin–Jumat", days: [1, 2, 3, 4, 5], desc: "5 hari" },
  { label: "Senin–Sabtu", days: [1, 2, 3, 4, 5, 6], desc: "6 hari" },
] as const;

interface HariAktifPickerProps {
  value: number[] | null | undefined;
  onChange: (val: number[]) => void;
}

export function HariAktifPicker({ value, onChange }: HariAktifPickerProps) {
  const selected = value ?? [];

  const toggleDay = (day: number) => {
    if (selected.includes(day)) {
      onChange(selected.filter((d) => d !== day));
    } else {
      onChange([...selected, day].sort((a, b) => a - b));
    }
  };

  const applyPreset = (days: readonly number[]) => {
    onChange([...days].sort((a, b) => a - b));
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-foreground">
          Hari Aktif <span className="text-destructive">*</span>
        </span>
        <div className="flex gap-1.5 flex-wrap">
          {PRESET_HARI.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => applyPreset(preset.days)}
              className="text-[11px] px-2 py-0.5 rounded-full border border-border bg-muted/40 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              {preset.label} ({preset.desc})
            </button>
          ))}
        </div>
      </div>

      <div
        role="group"
        aria-label="Pilih hari setoran aktif"
        className="grid grid-cols-7 gap-1.5"
      >
        {HARI_OPTIONS.map((h) => {
          const isSelected = selected.includes(h.value);
          return (
            <button
              key={h.value}
              type="button"
              aria-pressed={isSelected}
              aria-label={h.full}
              onClick={() => toggleDay(h.value)}
              className={cn(
                "h-9 rounded-md border text-xs transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isSelected
                  ? "bg-sidebar-accent text-sidebar-accent-foreground border-primary/50 font-semibold"
                  : "bg-background text-muted-foreground border-border hover:bg-muted/50 hover:text-foreground font-medium"
              )}
            >
              {h.short}
            </button>
          );
        })}
      </div>
    </div>
  );
}
