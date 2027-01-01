import { useState, useMemo } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  ACTION_COLUMNS,
  SYSTEM_PERMISSION_DEFINITIONS,
  getGroupedPermissions,
} from "../constants/permissions";
import { cn } from "@/lib/utils";
import { Search, CheckSquare, Square, Info } from "lucide-react";

interface PermissionMatrixProps {
  selectedCodes: string[];
  onChange: (codes: string[]) => void;
  readOnly?: boolean;
}

export function PermissionMatrix({
  selectedCodes,
  onChange,
  readOnly = false,
}: PermissionMatrixProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const allGroups = useMemo(() => getGroupedPermissions(), []);

  const totalPossible = SYSTEM_PERMISSION_DEFINITIONS.length;
  const selectedSet = useMemo(() => new Set(selectedCodes), [selectedCodes]);

  const filteredGroups = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return allGroups;

    return allGroups
      .map((group) => {
        const matchingPermissions = group.permissions.filter(
          (p) =>
            p.code.toLowerCase().includes(q) ||
            p.moduleLabel.toLowerCase().includes(q) ||
            p.actionLabel.toLowerCase().includes(q) ||
            p.deskripsi.toLowerCase().includes(q)
        );

        if (matchingPermissions.length > 0) {
          return {
            ...group,
            permissions: matchingPermissions,
          };
        }
        return null;
      })
      .filter((g): g is NonNullable<typeof g> => g !== null);
  }, [allGroups, searchQuery]);

  const togglePermission = (code: string) => {
    if (readOnly) return;
    const next = new Set(selectedSet);
    if (next.has(code)) {
      next.delete(code);
    } else {
      next.add(code);
    }
    onChange(Array.from(next));
  };

  const handleSelectAll = () => {
    if (readOnly) return;
    onChange(SYSTEM_PERMISSION_DEFINITIONS.map((p) => p.code));
  };

  const handleDeselectAll = () => {
    if (readOnly) return;
    onChange([]);
  };

  const toggleModulePermissions = (
    modulePermissions: typeof SYSTEM_PERMISSION_DEFINITIONS
  ) => {
    if (readOnly) return;
    const moduleCodes = modulePermissions.map((p) => p.code);
    const allModuleSelected = moduleCodes.every((code) => selectedSet.has(code));

    const next = new Set(selectedSet);
    if (allModuleSelected) {
      moduleCodes.forEach((c) => next.delete(c));
    } else {
      moduleCodes.forEach((c) => next.add(c));
    }
    onChange(Array.from(next));
  };

  return (
    <TooltipProvider delayDuration={200}>
      <div className="space-y-0">
        {/* Controls Toolbar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 bg-muted/35 px-4 py-3 border-b border-border">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              placeholder="Cari modul atau kode izin..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 h-8 text-xs bg-card"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap justify-between sm:justify-end">
            <span className="inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold bg-[#e2f6d4] text-[#336400] dark:bg-emerald-950/60 dark:text-emerald-300 tabular-nums">
              {selectedCodes.length} / {totalPossible} izin aktif
            </span>

            {!readOnly && (
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleSelectAll}
                  className="h-8 px-2.5 text-[11px] gap-1 bg-card"
                >
                  <CheckSquare className="h-3.5 w-3.5" />
                  Pilih Semua
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleDeselectAll}
                  className="h-8 px-2.5 text-[11px] gap-1 bg-card"
                >
                  <Square className="h-3.5 w-3.5" />
                  Batal Semua
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Matrix Grid */}
        <div className="bg-card divide-y divide-border">
          {/* Header Row */}
          <div className="hidden lg:grid grid-cols-12 gap-3 px-4 py-2.5 bg-muted/35 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground border-b border-border">
            <div className="col-span-3">Modul &amp; Fitur</div>
            <div className="col-span-9 grid grid-cols-5 gap-2">
              {ACTION_COLUMNS.map((col) => (
                <div key={col.key} className="text-center">
                  {col.label.split(" / ")[0]}
                </div>
              ))}
            </div>
          </div>

          {/* Module Rows */}
          {filteredGroups.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground text-xs">
              Tidak ada hak akses yang sesuai dengan pencarian &quot;{searchQuery}&quot;.
            </div>
          ) : (
            filteredGroups.map((group) => {
              const moduleCodes = group.permissions.map((p) => p.code);
              const selectedCountInModule = moduleCodes.filter((c) =>
                selectedSet.has(c)
              ).length;
              const isAllModuleSelected =
                moduleCodes.length > 0 &&
                selectedCountInModule === moduleCodes.length;
              const isSomeModuleSelected =
                selectedCountInModule > 0 && !isAllModuleSelected;

              return (
                <div
                  key={group.module}
                  className="px-4 py-3.5 hover:bg-muted/20 transition-colors grid grid-cols-1 lg:grid-cols-12 gap-3 items-start lg:items-center"
                >
                  {/* Module Title */}
                  <div className="lg:col-span-3 flex items-center justify-between lg:justify-start gap-2.5 min-w-0">
                    <div className="flex items-center gap-2 min-w-0">
                      {!readOnly && (
                        <Checkbox
                          checked={
                            isAllModuleSelected
                              ? true
                              : isSomeModuleSelected
                              ? "indeterminate"
                              : false
                          }
                          onCheckedChange={() =>
                            toggleModulePermissions(group.permissions)
                          }
                          aria-label={`Pilih semua izin modul ${group.moduleLabel}`}
                        />
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-xs text-foreground truncate">
                            {group.moduleLabel}
                          </span>
                          <span className="text-[11px] text-muted-foreground tabular-nums">
                            ({selectedCountInModule}/{moduleCodes.length})
                          </span>
                        </div>
                        <div className="text-[11px] text-muted-foreground font-mono truncate">
                          {group.module}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Action Columns */}
                  <div className="lg:col-span-9 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2">
                    {ACTION_COLUMNS.map((col) => {
                      const permsForAction = group.permissions.filter(
                        (p) => p.action === col.key
                      );

                      if (permsForAction.length === 0) {
                        return (
                          <div
                            key={col.key}
                            className="hidden lg:flex items-center justify-center text-muted-foreground text-xs min-h-[38px]"
                          >
                            —
                          </div>
                        );
                      }

                      return (
                        <div
                          key={col.key}
                          className="flex flex-col gap-1 p-1.5 rounded-lg bg-muted/20 border border-border/70"
                        >
                          <span className="lg:hidden text-[11px] font-semibold text-muted-foreground px-1">
                            {col.label}
                          </span>

                          {permsForAction.map((perm) => {
                            const isChecked = selectedSet.has(perm.code);

                            return (
                              <Tooltip key={perm.code}>
                                <TooltipTrigger asChild>
                                  <label
                                    className={cn(
                                      "flex items-start gap-1.5 px-1.5 py-1 rounded text-[11px] leading-tight transition-colors select-none",
                                      readOnly ? "cursor-default" : "cursor-pointer",
                                      isChecked
                                        ? "bg-[#e2f6d4]/80 text-[#336400] dark:bg-emerald-950/60 dark:text-emerald-300 font-medium"
                                        : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                                    )}
                                  >
                                    <Checkbox
                                      checked={isChecked}
                                      onCheckedChange={() =>
                                        togglePermission(perm.code)
                                      }
                                      disabled={readOnly}
                                      className="mt-0.5 h-3.5 w-3.5"
                                    />
                                    <span className="flex-1 min-w-0 truncate">
                                      {perm.actionLabel}
                                    </span>
                                    <Info className="h-3 w-3 opacity-50 shrink-0 mt-0.5" />
                                  </label>
                                </TooltipTrigger>
                                <TooltipContent
                                  side="top"
                                  className="max-w-xs text-xs space-y-1"
                                >
                                  <p className="font-semibold">{perm.actionLabel}</p>
                                  <p className="opacity-85">{perm.deskripsi}</p>
                                  <p className="font-mono text-[11px] opacity-75 pt-1 border-t border-current/15">
                                    {perm.code}
                                  </p>
                                </TooltipContent>
                              </Tooltip>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </TooltipProvider>
  );
}
