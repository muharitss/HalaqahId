import { useEffect, useMemo, useState } from "react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import {
  Table,
  TableHeader,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Languages, Save, RotateCcw, Loader2 } from "lucide-react";
import {
  ENTITY_CONFIGS,
  MAX_TERMINOLOGY_LENGTH,
} from "@/features/settings/modules/terminology/constants/terminology.constants";
import {
  useTenantTerminology,
  useUpdateTenantTerminology,
} from "../hooks/useTenants";

interface TenantTerminologyFormProps {
  tenantId: number;
}

export function TenantTerminologyForm({ tenantId }: TenantTerminologyFormProps) {
  const { data: terminologies, isLoading, isError, refetch } = useTenantTerminology(tenantId);
  const updateMutation = useUpdateTenantTerminology(tenantId);

  const [draftLabels, setDraftLabels] = useState<Record<string, string>>({});
  const [savingCode, setSavingCode] = useState<string | null>(null);

  useEffect(() => {
    setDraftLabels({});
  }, [tenantId]);

  const savedLabels = useMemo(() => {
    const mapping: Record<string, string> = {};
    for (const t of terminologies ?? []) {
      const code = t.kode_entity.toUpperCase();
      if (t.label_custom?.trim()) {
        mapping[code] = t.label_custom.trim();
      }
    }
    return mapping;
  }, [terminologies]);

  const isAnyPending = updateMutation.isPending || savingCode !== null;

  const handleCustomChange = (code: string, value: string) => {
    setDraftLabels((prev) => ({ ...prev, [code]: value }));
  };

  const handleSave = async (code: string, defaultLabel: string) => {
    const currentRaw =
      code in draftLabels ? draftLabels[code] : savedLabels[code] ?? "";
    const trimmed = currentRaw.trim();
    const normalizedValue =
      !trimmed || trimmed === defaultLabel ? null : trimmed;

    setSavingCode(code);
    try {
      await updateMutation.mutateAsync({
        kode_entity: code,
        label_custom: normalizedValue,
      });
      setDraftLabels((prev) => {
        const next = { ...prev };
        delete next[code];
        return next;
      });
    } catch {
      // Handled in hook toast
    } finally {
      setSavingCode(null);
    }
  };

  const handleReset = async (code: string) => {
    setSavingCode(code);
    try {
      await updateMutation.mutateAsync({
        kode_entity: code,
        label_custom: null,
      });
      setDraftLabels((prev) => {
        const next = { ...prev };
        delete next[code];
        return next;
      });
    } catch {
      // Handled in hook toast
    } finally {
      setSavingCode(null);
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader className="space-y-2">
          <Skeleton className="h-5 w-52" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </CardHeader>
        <CardContent className="space-y-3">
          {[1, 2, 3, 4].map((idx) => (
            <Skeleton key={idx} className="h-12 w-full rounded-lg" />
          ))}
        </CardContent>
      </Card>
    );
  }

  if (isError) {
    return (
      <Card>
        <CardContent className="py-12 flex flex-col justify-center items-center gap-3 text-destructive">
          <p className="text-sm font-medium">Gagal memuat konfigurasi terminologi</p>
          <Button variant="outline" size="sm" onClick={() => void refetch()}>
            Coba Lagi
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <div className="p-2 bg-primary/10 rounded-lg text-primary">
            <Languages className="w-5 h-5" />
          </div>
          <div>
            <CardTitle>Terminologi & Sebutan Lembaga</CardTitle>
            <CardDescription>
              Atur sebutan kustom untuk entitas utama sesuai budaya lembaga ini
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <div className="border rounded-lg overflow-hidden">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead className="w-[180px]">Kode Entitas</TableHead>
                <TableHead className="w-[140px]">Default</TableHead>
                <TableHead>Sebutan Kustom</TableHead>
                <TableHead className="w-[160px] text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ENTITY_CONFIGS.map((entity) => {
                const currentCustom =
                  entity.code in draftLabels
                    ? draftLabels[entity.code]
                    : savedLabels[entity.code] ?? "";
                const isSavedCustom = Boolean(savedLabels[entity.code]);
                const isRowSaving = savingCode === entity.code;
                const suggestions = entity.quickOptions ?? [];

                return (
                  <TableRow key={entity.code}>
                    <TableCell className="font-semibold text-xs text-foreground">
                      <div className="flex flex-col gap-0.5">
                        <span className="font-mono text-primary">{entity.code}</span>
                        <span className="text-[11px] text-muted-foreground font-normal">
                          {entity.description}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell>
                      <Badge variant="outline" className="font-normal text-xs">
                        {entity.defaultLabel}
                      </Badge>
                    </TableCell>

                    <TableCell>
                      <div className="space-y-1.5 max-w-sm">
                        <Input
                          placeholder={`Default: ${entity.defaultLabel}`}
                          value={currentCustom}
                          onChange={(e) =>
                            handleCustomChange(entity.code, e.target.value)
                          }
                          disabled={isAnyPending}
                          maxLength={MAX_TERMINOLOGY_LENGTH}
                          className="h-8 text-xs"
                        />
                        {suggestions.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1">
                            <span className="text-[10px] text-muted-foreground">Contoh:</span>
                            {suggestions.map((sug) => (
                              <button
                                key={sug}
                                type="button"
                                disabled={isAnyPending}
                                onClick={() =>
                                  handleCustomChange(
                                    entity.code,
                                    sug === entity.defaultLabel ? "" : sug
                                  )
                                }
                                className="text-[10px] px-1.5 py-0.5 rounded bg-muted hover:bg-muted/80 text-foreground transition-colors disabled:opacity-50"
                              >
                                {sug}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </TableCell>

                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant="default"
                          className="h-8 px-2.5 text-xs"
                          onClick={() => handleSave(entity.code, entity.defaultLabel)}
                          disabled={isAnyPending}
                        >
                          {isRowSaving ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Save className="w-3.5 h-3.5 mr-1" />
                          )}
                          Simpan
                        </Button>
                        {isSavedCustom && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-8 px-2 text-xs text-muted-foreground hover:text-destructive"
                            onClick={() => handleReset(entity.code)}
                            disabled={isAnyPending}
                            title="Reset ke default"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
