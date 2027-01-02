import { Loader2, RotateCcw } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { MAX_TERMINOLOGY_LENGTH } from "../constants/terminology.constants";
import type { TerminologyConfigItem } from "../types";

interface TerminologyItemCardProps {
  config: TerminologyConfigItem;
  value: string;
  hasSavedCustom?: boolean;
  isSaving?: boolean;
  disabled?: boolean;
  onChange: (value: string) => void;
  onReset: () => void;
}

export function TerminologyItemCard({
  config,
  value,
  hasSavedCustom = false,
  isSaving = false,
  disabled = false,
  onChange,
  onReset,
}: TerminologyItemCardProps) {
  const isLocked = disabled || isSaving;
  const effectiveLabel = value.trim() || config.defaultLabel;

  return (
    <div className="rounded-xl border border-border bg-card p-4 sm:p-5 space-y-2.5 shadow-sm">
      {/* ── Header ── */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <label
            htmlFor={`input-${config.code.toLowerCase()}`}
            className="font-semibold text-sm text-foreground cursor-pointer"
          >
            {config.defaultLabel}
          </label>
          <span className="text-[11px] font-mono text-muted-foreground">
            {config.code}
          </span>
        </div>

        {(hasSavedCustom || value.trim().length > 0) && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onReset}
            disabled={isLocked}
            aria-label={`Reset ${config.defaultLabel} ke default`}
            title={`Reset ${config.defaultLabel} ke default`}
            className="h-7 px-2 text-xs text-muted-foreground hover:text-destructive gap-1"
          >
            {isSaving ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <RotateCcw className="h-3 w-3" />
            )}
            <span>Reset</span>
          </Button>
        )}
      </div>

      <p className="text-xs text-muted-foreground leading-relaxed">
        {config.description}
      </p>

      {/* ── Input ── */}
      <Input
        id={`input-${config.code.toLowerCase()}`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={config.placeholder || `Default: ${config.defaultLabel}`}
        disabled={isLocked}
        maxLength={MAX_TERMINOLOGY_LENGTH}
        className="h-10 text-sm"
      />

      {/* ── Quick options & length counter ── */}
      <div className="flex items-center justify-between gap-2 flex-wrap pt-0.5">
        {config.quickOptions && config.quickOptions.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5">
            {config.quickOptions.map((opt) => {
              const isSelected = effectiveLabel.toLowerCase() === opt.toLowerCase();
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={isLocked}
                  onClick={() => onChange(opt === config.defaultLabel ? "" : opt)}
                  className={cn(
                    "text-xs px-2.5 py-1 rounded-full transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed",
                    isSelected
                      ? "bg-sidebar-accent text-sidebar-accent-foreground font-semibold"
                      : "bg-muted text-muted-foreground hover:text-foreground"
                  )}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        ) : (
          <span />
        )}
        {value.length >= 80 && (
          <span className="text-xs text-muted-foreground tabular-nums">
            {value.length}/{MAX_TERMINOLOGY_LENGTH}
          </span>
        )}
      </div>
    </div>
  );
}
