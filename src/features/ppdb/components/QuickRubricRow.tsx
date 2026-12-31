import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const SCORE_OPTIONS = [
  { value: 1, label: "1 · Dasar" },
  { value: 2, label: "2 · Cukup" },
  { value: 3, label: "3 · Baik" },
  { value: 4, label: "4 · Lancar" },
];

export function QuickRubricRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (next: number) => void;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-4 rounded-lg border border-border bg-card px-4 py-3">
      <span className="text-sm font-medium text-foreground sm:w-28 shrink-0">{label}</span>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 flex-1">
        {SCORE_OPTIONS.map((opt) => {
          const active = value === opt.value;
          return (
            <Button
              key={opt.value}
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onChange(opt.value)}
              className={cn(
                "h-9 text-xs font-medium",
                active
                  ? "bg-[#e2f6d4] text-[#336400] border-[#5ea500] hover:bg-[#e2f6d4]/90 hover:text-[#336400] font-semibold dark:bg-primary/20 dark:text-primary dark:border-primary"
                  : "bg-muted/40 text-muted-foreground hover:text-foreground"
              )}
            >
              {opt.label}
            </Button>
          );
        })}
      </div>
    </div>
  );
}
