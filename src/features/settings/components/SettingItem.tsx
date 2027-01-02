import * as React from "react";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SettingItemProps {
  icon: React.ReactNode;
  title: string;
  badge?: React.ReactNode;
  description?: string;
  onClick?: () => void;
  action?: React.ReactNode;
  actionLabel?: string;
  meta?: string;
  stackedActionOnMobile?: boolean;
  destructive?: boolean;
  disabled?: boolean;
  className?: string;
}

export function SettingItem({
  icon,
  title,
  badge,
  description,
  onClick,
  action,
  actionLabel,
  meta,
  stackedActionOnMobile = false,
  destructive = false,
  disabled = false,
  className,
}: SettingItemProps) {
  const isClickable = Boolean(onClick) && !action && !disabled;
  const trailingLabel = meta ?? actionLabel;

  const content = (
    <div
      className={cn(
        "flex w-full gap-3.5 p-4 sm:px-5",
        stackedActionOnMobile && action
          ? "flex-col items-stretch sm:flex-row sm:items-center sm:justify-between"
          : "items-center justify-between gap-4"
      )}
    >
      <div className="flex items-center gap-3.5 min-w-0 flex-1">
        <div
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors",
            destructive
              ? "bg-destructive/10 text-destructive border-destructive/20"
              : "bg-muted text-muted-foreground border-transparent group-hover:bg-background group-hover:border-border group-hover:text-foreground"
          )}
        >
          {icon}
        </div>

        <div className="flex flex-col min-w-0 flex-1 text-left">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                "text-sm font-medium leading-tight",
                destructive ? "text-destructive" : "text-foreground"
              )}
            >
              {title}
            </span>
            {badge}
          </div>
          {description && (
            <p className="text-xs text-muted-foreground line-clamp-2 sm:truncate w-full max-w-[65ch] mt-0.5 leading-relaxed">
              {description}
            </p>
          )}
        </div>
      </div>

      {action ? (
        <div
          className={cn(
            "shrink-0",
            stackedActionOnMobile && "w-full sm:w-auto"
          )}
          onClick={(e) => e.stopPropagation()}
        >
          {action}
        </div>
      ) : onClick ? (
        <div className="flex items-center gap-1.5 text-muted-foreground shrink-0">
          {trailingLabel && (
            <span className="text-xs hidden sm:inline">{trailingLabel}</span>
          )}
          <ChevronRight className="h-4 w-4 text-muted-foreground/70 transition-colors group-hover:text-foreground" />
        </div>
      ) : null}
    </div>
  );

  if (isClickable) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={cn(
          "group w-full text-left transition-colors hover:bg-muted/50 cursor-pointer block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary",
          className
        )}
      >
        {content}
      </button>
    );
  }

  return (
    <div
      className={cn(
        "w-full",
        disabled && "opacity-60 pointer-events-none",
        className
      )}
    >
      {content}
    </div>
  );
}
