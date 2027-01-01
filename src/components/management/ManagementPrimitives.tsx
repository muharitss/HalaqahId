import type { ComponentType } from "react";
import { RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { TableCell, TableRow } from "@/components/ui/table";

export type KpiTone = "default" | "positive" | "warning" | "danger";

export interface ManagementKpiItem {
  label: string;
  value: string | number;
  hint?: string;
  tone?: KpiTone;
}

const KPI_VALUE_TONE: Record<KpiTone, string> = {
  default: "text-foreground",
  positive: "text-[#336400] dark:text-emerald-400",
  warning: "text-foreground",
  danger: "text-foreground",
};

const KPI_HINT_TONE: Record<KpiTone, string> = {
  default: "text-muted-foreground",
  positive: "text-muted-foreground",
  warning: "text-amber-700 dark:text-amber-400 font-medium",
  danger: "text-destructive font-medium",
};

export function ManagementKpiStrip({
  items,
  isLoading = false,
  className,
}: {
  items: ManagementKpiItem[];
  isLoading?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border border-border bg-muted/30 dark:bg-card/60 grid grid-cols-2 lg:grid-cols-4 overflow-hidden",
        className
      )}
    >
      {items.map((item, idx) => {
        const tone = item.tone ?? "default";
        return (
          <div
            key={item.label}
            className={cn(
              "px-5 py-4 flex flex-col gap-1 min-w-0",
              idx % 2 === 1 && "border-l border-border lg:border-l-0",
              idx >= 2 && "border-t border-border lg:border-t-0",
              idx > 0 && "lg:border-l lg:border-border"
            )}
          >
            <span className="text-xs font-medium text-muted-foreground truncate">
              {item.label}
            </span>
            {isLoading ? (
              <>
                <Skeleton className="h-7 w-24 mt-0.5" />
                <Skeleton className="h-3.5 w-32 mt-0.5" />
              </>
            ) : (
              <>
                <span
                  className={cn(
                    "text-xl sm:text-2xl font-bold tracking-tight leading-tight tabular-nums",
                    KPI_VALUE_TONE[tone]
                  )}
                >
                  {item.value}
                </span>
                {item.hint && (
                  <span className={cn("text-xs truncate", KPI_HINT_TONE[tone])}>
                    {item.hint}
                  </span>
                )}
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}

export type SegmentedTone = "default" | "warning" | "danger";

export interface ManagementSegmentedItem<T extends string = string> {
  value: T;
  label: string;
  count?: number;
  tone?: SegmentedTone;
}

export function ManagementSegmentedBar<T extends string = string>({
  items,
  value,
  onChange,
  className,
  ariaLabel,
}: {
  items: ManagementSegmentedItem<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
  ariaLabel?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        "rounded-lg border border-border bg-card p-1.5 flex flex-wrap items-center gap-1.5",
        className
      )}
    >
      {items.map((item) => {
        const isActive = item.value === value;
        const inactiveTone =
          item.tone === "warning"
            ? "text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30"
            : item.tone === "danger"
            ? "text-destructive hover:bg-destructive/10"
            : "text-muted-foreground hover:bg-muted/70 hover:text-foreground";

        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(item.value)}
            className={cn(
              "inline-flex items-center gap-1.5 h-8 px-3 rounded-md text-xs transition-colors cursor-pointer whitespace-nowrap",
              isActive
                ? "bg-sidebar-accent text-sidebar-accent-foreground font-semibold"
                : cn("font-medium", inactiveTone)
            )}
          >
            <span>{item.label}</span>
            {typeof item.count === "number" && (
              <span className="tabular-nums opacity-85">({item.count})</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export type StatusPillVariant =
  | "active"
  | "trial"
  | "warning"
  | "suspended"
  | "inactive"
  | "neutral";

const STATUS_PILL_STYLES: Record<
  StatusPillVariant,
  { container: string; dot: string }
> = {
  active: {
    container:
      "bg-[#e2f6d4] text-[#336400] dark:bg-emerald-950/60 dark:text-emerald-300",
    dot: "bg-[#336400] dark:bg-emerald-400",
  },
  trial: {
    container:
      "bg-amber-100/80 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
    dot: "bg-amber-700 dark:bg-amber-400",
  },
  warning: {
    container:
      "bg-amber-100/80 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
    dot: "bg-amber-700 dark:bg-amber-400",
  },
  suspended: {
    container:
      "bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300",
    dot: "bg-red-700 dark:bg-red-400",
  },
  inactive: {
    container:
      "bg-muted text-muted-foreground border border-border",
    dot: "bg-muted-foreground/70",
  },
  neutral: {
    container:
      "bg-muted text-foreground border border-border",
    dot: "bg-foreground/60",
  },
};

export function StatusPill({
  variant,
  label,
  className,
}: {
  variant: StatusPillVariant;
  label: string;
  className?: string;
}) {
  const styles = STATUS_PILL_STYLES[variant];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap",
        styles.container,
        className
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", styles.dot)} />
      <span>{label}</span>
    </span>
  );
}

export function TableSkeletonRows({
  rows = 5,
  columns,
}: {
  rows?: number;
  columns: number;
}) {
  return (
    <>
      {Array.from({ length: rows }).map((_, rowIdx) => (
        <TableRow key={rowIdx} className="hover:bg-transparent">
          {Array.from({ length: columns }).map((__, colIdx) => (
            <TableCell key={colIdx} className="py-4">
              {colIdx === 0 ? (
                <div className="flex items-center gap-3">
                  <Skeleton className="h-9 w-9 rounded-lg shrink-0" />
                  <div className="space-y-1.5 flex-1">
                    <Skeleton className="h-3.5 w-36 max-w-full" />
                    <Skeleton className="h-3 w-24 max-w-full" />
                  </div>
                </div>
              ) : (
                <Skeleton className="h-4 w-full max-w-[140px]" />
              )}
            </TableCell>
          ))}
        </TableRow>
      ))}
    </>
  );
}

export function TableEmptyState({
  colSpan,
  icon: Icon,
  title,
  description,
  onReset,
  resetLabel = "Reset Filter",
}: {
  colSpan: number;
  icon: ComponentType<{ className?: string }>;
  title: string;
  description: string;
  onReset?: () => void;
  resetLabel?: string;
}) {
  return (
    <TableRow className="hover:bg-transparent">
      <TableCell colSpan={colSpan} className="py-12">
        <div className="flex flex-col items-center justify-center text-center gap-2">
          <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center text-muted-foreground mb-1">
            <Icon className="h-5 w-5" />
          </div>
          <p className="text-sm font-semibold text-foreground">{title}</p>
          <p className="text-xs text-muted-foreground max-w-sm">{description}</p>
          {onReset && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onReset}
              className="mt-2 h-8 gap-1.5 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {resetLabel}
            </Button>
          )}
        </div>
      </TableCell>
    </TableRow>
  );
}
