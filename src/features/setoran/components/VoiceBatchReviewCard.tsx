import { CheckCircle2, Clock, Loader2, Mic, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type {
  VoiceBatchQueueItem,
  VoiceParseResponseData,
} from "../types/voice.types";

export interface VoiceBatchReviewCardProps {
  result: VoiceParseResponseData | null;
  santriName: string | null;
  absensiStatus: string | null;
  kategoriName: string | null;
  isSubmitting: boolean;
  hasAmbiguity: boolean;
  queue: VoiceBatchQueueItem[];
  onSaveAndRecordNext: () => void;
  onQueueForLater: () => void;
  onLoadQueuedItem: (id: string) => void;
  onRemoveQueuedItem: (id: string) => void;
}

export function VoiceBatchReviewCard({
  result,
  santriName,
  absensiStatus,
  kategoriName,
  isSubmitting,
  hasAmbiguity,
  queue,
  onSaveAndRecordNext,
  onQueueForLater,
  onLoadQueuedItem,
  onRemoveQueuedItem,
}: VoiceBatchReviewCardProps) {
  if (!result && queue.length === 0) return null;

  const fields = result?.fields;
  const rangeLabel =
    fields?.surat_mulai && fields.ayat_mulai
      ? fields.surat_selesai && fields.surat_selesai !== fields.surat_mulai
        ? `${fields.surat_mulai} ${fields.ayat_mulai} – ${fields.surat_selesai} ${fields.ayat_selesai ?? ""}`
        : `${fields.surat_mulai} ${fields.ayat_mulai}–${fields.ayat_selesai ?? fields.ayat_mulai}`
      : "Rentang belum lengkap";

  return (
    <div className="space-y-2">
      {result ? (
        <Card className="border-primary/40 bg-primary/5 shadow-none">
          <CardContent className="p-3 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-sm font-semibold text-foreground">
                    {santriName ?? "Pilih santri terlebih dahulu"}
                  </span>
                  {absensiStatus ? (
                    <Badge variant="outline" className="text-[10px] h-5">
                      {absensiStatus}
                    </Badge>
                  ) : null}
                  {kategoriName ? (
                    <Badge variant="secondary" className="text-[10px] h-5">
                      {kategoriName}
                    </Badge>
                  ) : null}
                </div>
                <p className="text-xs text-muted-foreground mt-0.5 tabular-nums">
                  {rangeLabel}
                  {fields?.juz ? ` · Juz ${fields.juz}` : ""}
                  {typeof fields?.taqwim === "number"
                    ? ` · ${fields.taqwim === 0 ? "Lancar" : `${fields.taqwim} kesalahan`}`
                    : ""}
                </p>
                {fields?.keterangan ? (
                  <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                    {fields.keterangan}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <Button
                type="button"
                disabled={isSubmitting || hasAmbiguity || !fields?.id_santri}
                onClick={onSaveAndRecordNext}
                className="h-12 flex-1 text-sm font-semibold gap-2 bg-primary text-primary-foreground"
              >
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Mic className="h-4 w-4" />
                )}
                Simpan &amp; Rekam Berikutnya
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={isSubmitting}
                onClick={onQueueForLater}
                className="h-12 text-xs gap-1.5 bg-background shrink-0"
              >
                <Clock className="h-3.5 w-3.5" />
                Simpan Nanti ke Daftar
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {queue.length > 0 ? (
        <div className="rounded-xl border border-border bg-card p-2.5 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground px-1">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-amber-500" />
              Antrean Tunda ({queue.length})
            </span>
            <span>Ketuk untuk tinjau</span>
          </div>
          <div className="space-y-1">
            {queue.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-border bg-muted/30 px-2.5 py-1.5"
              >
                <button
                  type="button"
                  onClick={() => onLoadQueuedItem(item.id)}
                  className="text-left min-w-0 flex-1"
                >
                  <p className="text-xs font-medium text-foreground truncate">{item.santriName}</p>
                  <p className="text-[10px] text-muted-foreground truncate">
                    {item.result.raw_transcript}
                  </p>
                </button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-muted-foreground hover:text-destructive shrink-0"
                  onClick={() => onRemoveQueuedItem(item.id)}
                  aria-label="Hapus dari daftar tunda"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
