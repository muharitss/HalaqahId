import { useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  Circle,
  ArrowRight,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useSetupReadiness } from "../hooks/useSetupReadiness";
import { getReadinessStepStatus } from "../utils/readiness";

interface SetupReadinessChecklistProps {
  /** Sembunyikan otomatis ketika semua 6 langkah sudah selesai. */
  hideWhenReady?: boolean;
  /** Mulai dalam kondisi ringkas pada halaman operasional. */
  defaultCollapsed?: boolean;
}

export function SetupReadinessChecklist({
  hideWhenReady = true,
  defaultCollapsed = false,
}: SetupReadinessChecklistProps) {
  const { data, isLoading, isError } = useSetupReadiness();
  const [manualCollapsed, setManualCollapsed] = useState<boolean | null>(null);

  if (isLoading) {
    return (
      <Card className="shadow-sm border">
        <CardContent className="p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-4">
            <Skeleton className="h-4 w-48" />
            <Skeleton className="h-4 w-24" />
          </div>
          <Skeleton className="h-2 w-full rounded-full" />
        </CardContent>
      </Card>
    );
  }

  if (isError || !data) {
    return null;
  }

  if (hideWhenReady && data.is_ready) {
    return null;
  }

  const storageKey = `halaqah_readiness_collapsed_${data.id_sekolah}`;
  const storedCollapsed =
    typeof window !== "undefined"
      ? window.sessionStorage.getItem(storageKey) === "1"
      : defaultCollapsed;
  const isCollapsed = manualCollapsed ?? (typeof window !== "undefined" && window.sessionStorage.getItem(storageKey) !== null ? storedCollapsed : defaultCollapsed);

  const toggleCollapsed = () => {
    const next = !isCollapsed;
    setManualCollapsed(next);
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem(storageKey, next ? "1" : "0");
    }
  };

  const nextStep = data.steps.find((s) => s.key === data.next_step_key) ?? null;

  return (
    <Card className="shadow-sm border bg-card">
      <CardHeader className="p-4 sm:p-5 pb-3 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 flex-wrap">
              <CardTitle className="text-base font-semibold text-foreground">
                Kesiapan Aktivasi Lembaga
              </CardTitle>
              <Badge variant={data.is_ready ? "default" : "secondary"} className="text-[11px] font-medium">
                {data.completed_steps}/{data.total_steps} langkah
              </Badge>
            </div>
            <CardDescription className="text-xs max-w-[65ch]">
              {data.is_ready
                ? `Seluruh tahapan awal untuk ${data.nama_sekolah} telah selesai.`
                : nextStep
                  ? `Langkah berikutnya: ${nextStep.title}.`
                  : `Lengkapi tahapan awal agar ${data.nama_sekolah} siap beroperasi.`}
            </CardDescription>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-center">
            {isCollapsed && nextStep && (
              <Button asChild size="sm" className="h-8 text-xs gap-1.5">
                <Link to={nextStep.action_path}>
                  {nextStep.action_label}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </Button>
            )}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 text-xs gap-1 text-muted-foreground hover:text-foreground"
              onClick={toggleCollapsed}
              aria-expanded={!isCollapsed}
            >
              {isCollapsed ? (
                <>
                  Lihat Checklist
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                </>
              ) : (
                <>
                  Ringkas
                  <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                </>
              )}
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Progress
            value={data.progress_percent}
            className="h-2 flex-1"
            aria-label={`Progres aktivasi lembaga ${data.progress_percent} persen`}
          />
          <span className="text-xs font-medium text-foreground tabular-nums w-10 text-right">
            {data.progress_percent}%
          </span>
        </div>
      </CardHeader>

      {!isCollapsed && (
        <CardContent className="px-4 sm:px-5 pb-4 sm:pb-5 pt-0">
          <ol className="divide-y divide-border rounded-lg border border-border overflow-hidden">
            {data.steps.map((step) => {
              const status = getReadinessStepStatus(
                step.completed,
                data.is_ready,
                data.next_step_key,
                step.key
              );
              const isNext = status.state === "next";

              return (
                <li
                  key={step.key}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 transition-colors ${
                    isNext ? "bg-muted/50" : "bg-background"
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    {step.completed ? (
                      <CheckCircle2
                        className="h-4 w-4 text-primary shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                    ) : (
                      <Circle
                        className={`h-4 w-4 shrink-0 mt-0.5 ${
                          isNext ? "text-foreground" : "text-muted-foreground"
                        }`}
                        aria-hidden="true"
                      />
                    )}
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`text-sm font-medium ${
                            step.completed ? "text-muted-foreground line-through" : "text-foreground"
                          }`}
                        >
                          {step.title}
                        </span>
                        <Badge
                          variant={
                            status.state === "done"
                              ? "secondary"
                              : status.state === "next"
                                ? "default"
                                : "outline"
                          }
                          className="text-[11px] px-2 py-0 h-5"
                        >
                          {status.label}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground max-w-[65ch]">
                        {step.description}
                      </p>
                    </div>
                  </div>

                  {!step.completed && (
                    <Button
                      asChild
                      size="sm"
                      variant={isNext ? "default" : "outline"}
                      className="h-8 text-xs gap-1.5 shrink-0 self-start sm:self-center"
                    >
                      <Link to={step.action_path}>
                        {step.action_label}
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </Button>
                  )}
                </li>
              );
            })}
          </ol>
        </CardContent>
      )}
    </Card>
  );
}
