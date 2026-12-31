import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BookOpen, User, Target, CalendarCheck, FileText } from "lucide-react";
import { type TargetSekolah } from "@/types/domain/target";

interface ProfileCardProps {
  nama: string;
  halaqah: string;
  target?: string | TargetSekolah | null;
  muhafiz?: string;
  totalHadir?: number;
  totalSetoran?: number;
  tvMode?: boolean;
}

function getTargetLabel(target?: string | TargetSekolah | null): string {
  if (!target) return "Tanpa Target";
  if (typeof target === "object" && "nama_target" in target) {
    return `${target.nama_target} (${target.nilai_target} ${target.satuan.toLowerCase()}/${target.tipe.toLowerCase()})`;
  }
  const upper = target.toString().toUpperCase();
  if (upper === "INTENSE") return "Intense";
  if (upper === "SEDANG") return "Sedang";
  if (upper === "RINGAN") return "Ringan";
  return target.toString() || "—";
}

function getInitials(name: string): string {
  const parts = (name || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return `${parts[0].charAt(0)}${parts[1].charAt(0)}`.toUpperCase();
}

export function ProfileCard({
  nama,
  halaqah,
  target,
  muhafiz,
  totalHadir,
  totalSetoran,
  tvMode = false,
}: ProfileCardProps) {
  const targetLabel = getTargetLabel(target);

  return (
    <Card className="border border-border bg-card shadow-sm">
      <CardContent className={`${tvMode ? "p-6 md:p-8" : "p-5 md:p-6"} space-y-5`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div
              aria-hidden="true"
              className={`${
                tvMode ? "h-20 w-20 text-2xl" : "h-16 w-16 text-xl"
              } rounded-xl bg-muted border border-border text-foreground font-bold flex items-center justify-center shrink-0`}
            >
              {getInitials(nama)}
            </div>

            <div className="min-w-0 space-y-1.5">
              <h1
                className={`${
                  tvMode ? "text-3xl md:text-4xl" : "text-2xl md:text-3xl"
                } font-bold text-foreground tracking-tight truncate`}
              >
                {nama}
              </h1>
              <div className="flex items-center gap-2 flex-wrap">
                <Badge variant="secondary" className={tvMode ? "text-sm px-2.5 py-0.5" : "text-xs"}>
                  {halaqah}
                </Badge>
                <Badge variant="outline" className={tvMode ? "text-sm px-2.5 py-0.5" : "text-xs"}>
                  <Target className="h-3 w-3 mr-1" aria-hidden="true" />
                  {targetLabel}
                </Badge>
              </div>
            </div>
          </div>

          {(totalHadir !== undefined || totalSetoran !== undefined) && (
            <div className="flex items-center gap-3 tabular-nums shrink-0">
              {totalHadir !== undefined && (
                <div className="rounded-lg border border-border bg-background px-4 py-2.5 text-center min-w-[92px]">
                  <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                    <CalendarCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    Hadir
                  </p>
                  <p className={`${tvMode ? "text-2xl" : "text-xl"} font-bold text-foreground`}>
                    {totalHadir}
                  </p>
                </div>
              )}
              {totalSetoran !== undefined && (
                <div className="rounded-lg border border-border bg-background px-4 py-2.5 text-center min-w-[92px]">
                  <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                    <FileText className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    Setoran
                  </p>
                  <p className={`${tvMode ? "text-2xl" : "text-xl"} font-bold text-foreground`}>
                    {totalSetoran}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-border pt-4">
          {muhafiz && (
            <div className="flex items-center gap-3 rounded-lg bg-muted/50 border border-border px-3.5 py-2.5">
              <User className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">Muhafidz</p>
                <p className={`${tvMode ? "text-base" : "text-sm"} font-semibold text-foreground truncate`}>
                  {muhafiz}
                </p>
              </div>
            </div>
          )}

          <div className="flex items-center gap-3 rounded-lg bg-muted/50 border border-border px-3.5 py-2.5">
            <BookOpen className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">Halaqah</p>
              <p className={`${tvMode ? "text-base" : "text-sm"} font-semibold text-foreground truncate`}>
                {halaqah}
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
