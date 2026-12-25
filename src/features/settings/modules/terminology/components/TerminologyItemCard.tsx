import { Loader2, RotateCcw } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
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

  return (
    <div className="space-y-1.5">
      {/* ── Header ── */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <label
            htmlFor={`input-${config.code.toLowerCase()}`}
            className="font-medium text-xs text-foreground cursor-pointer"
          >
            {config.defaultLabel}
          </label>
          <span className="text-[10px] font-mono text-muted-foreground">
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
            title={`Reset ${config.defaultLabel} ke default`}
            className="h-6 px-1.5 text-[11px] text-muted-foreground hover:text-destructive gap-1"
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

      <p className="text-[11px] text-muted-foreground leading-tight">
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
        className="h-9 text-xs"
      />

      {/* ── Quick options & length counter ── */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        {config.quickOptions && config.quickOptions.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1">
            <span className="text-[10px] text-muted-foreground">Contoh:</span>
            {config.quickOptions.map((opt) => (
              <button
                key={opt}
                type="button"
                disabled={isLocked}
                onClick={() => onChange(opt === config.defaultLabel ? "" : opt)}
                className="text-[10px] px-1.5 py-0.5 rounded bg-muted hover:bg-muted/80 text-foreground transition-colors disabled:opacity-50"
              >
                {opt}
              </button>
            ))}
          </div>
        ) : (
          <span />
        )}
        {value.length >= 80 && (
          <span className="text-[10px] text-muted-foreground">
            {value.length}/{MAX_TERMINOLOGY_LENGTH}
          </span>
        )}
      </div>
    </div>
  );
}
