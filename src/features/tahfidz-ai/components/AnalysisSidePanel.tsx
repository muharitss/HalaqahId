import { useState } from "react";
import { ArrowRight, Check, Copy, Edit3, History, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  MANUAL_TAG_LABELS,
  formatPassageLabel,
  type MatchedPassage,
  type MutasyabihatMatch,
  type SessionHistoryItem,
  type TahfidzAiErrorState,
  type WordEvaluationSummary,
} from "../types";

const ARABIC_FONT_STYLE = { fontFamily: "'Scheherazade New', 'Amiri', serif" };

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export interface AnalysisSidePanelProps {
  activePassage: MatchedPassage | null;
  alternatives: MatchedPassage[];
  evaluation: WordEvaluationSummary | null;
  mutasyabihat: MutasyabihatMatch[];
  isMutasyabihatLoading: boolean;
  sessionHistory: SessionHistoryItem[];
  error: TahfidzAiErrorState | null;
  selectedSantriName?: string;
  hasRetryAudio: boolean;
  onSendToSetoran: () => void;
  onSelectCandidate: (passage: MatchedPassage) => void;
  onRetryAudio: () => void;
  onOpenManualEdit: () => void;
  onLoadHistoryItem: (item: SessionHistoryItem) => void;
}

export function AnalysisSidePanel({
  activePassage,
  alternatives,
  evaluation,
  mutasyabihat,
  isMutasyabihatLoading,
  sessionHistory,
  error,
  selectedSantriName,
  hasRetryAudio,
  onSendToSetoran,
  onSelectCandidate,
  onRetryAudio,
  onOpenManualEdit,
  onLoadHistoryItem,
}: AnalysisSidePanelProps) {
  const [copied, setCopied] = useState(false);
  const [mobileTab, setMobileTab] = useState<"summary" | "mutasyabihat" | "candidates">("summary");

  const handleCopyReference = async () => {
    if (!activePassage) return;
    const text = activePassage.ayahs.map((a) => `${a.text} (${a.numberInSurah})`).join(" ");
    const content = `${formatPassageLabel(activePassage)}\n${text}`;
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      toast.success("Rujukan ayat berhasil disalin");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Gagal menyalin rujukan");
    }
  };

  const renderErrorCard = () =>
    error ? (
      <div className="space-y-2.5 rounded-[10px] border border-red-200 bg-red-50 p-4 text-red-900 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">
        <div className="flex items-center gap-2 text-[13px] font-semibold">
          <span className="h-2 w-2 rounded-full bg-destructive" />
          <span>{error.status ? `Kendala (${error.status})` : "Perhatian"}</span>
        </div>
        <p className="text-xs leading-relaxed">{error.message}</p>
        <div className="flex flex-wrap gap-2 pt-1">
          {error.canRetryAudio && hasRetryAudio && (
            <Button
              type="button"
              size="sm"
              variant="destructive"
              className="h-8 gap-1.5 text-xs font-semibold"
              onClick={onRetryAudio}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Coba Proses Ulang</span>
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-8 gap-1.5 border-red-200 bg-background text-xs font-medium text-red-800 hover:bg-red-100/60 dark:border-red-900 dark:text-red-200"
            onClick={onOpenManualEdit}
          >
            <Edit3 className="h-3.5 w-3.5" />
            <span>Edit Transkrip Manual</span>
          </Button>
        </div>
      </div>
    ) : null;

  const renderSummaryCard = () => {
    if (!activePassage) return null;
    const ctaLabel = selectedSantriName
      ? `Simpan ke Setoran ${selectedSantriName}`
      : "Gunakan ke Input Setoran";

    return (
      <div className="space-y-3 rounded-[10px] border border-border bg-card p-4 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[15px] font-semibold text-foreground">
            Ringkasan Evaluasi
          </h3>
          <span className="text-[11px] font-medium text-muted-foreground">
            {activePassage.ayahs.length} ayat
            {evaluation ? ` · ${evaluation.totalWords} kata` : ""}
          </span>
        </div>

        {evaluation ? (
          <>
            <div className="grid grid-cols-4 gap-2 rounded-lg border border-border bg-muted/40 p-2.5 text-center">
              <div>
                <p className="text-lg font-bold tabular-nums text-[#336400] dark:text-primary">
                  {evaluation.accuracyPercent}%
                </p>
                <p className="text-[11px] font-medium text-muted-foreground">Akurasi</p>
              </div>
              <div>
                <p className="text-lg font-bold tabular-nums text-foreground">
                  {evaluation.matchedCount}
                </p>
                <p className="text-[11px] font-medium text-muted-foreground">Tepat</p>
              </div>
              <div>
                <p className="text-lg font-bold tabular-nums text-red-700 dark:text-red-400">
                  {evaluation.substitutedCount}
                </p>
                <p className="text-[11px] font-medium text-muted-foreground">Keliru</p>
              </div>
              <div>
                <p className="text-lg font-bold tabular-nums text-amber-800 dark:text-amber-400">
                  {evaluation.omittedCount}
                </p>
                <p className="text-[11px] font-medium text-muted-foreground">
                  {evaluation.omittedCount === 0 && evaluation.manualTagCount > 0
                    ? "Tag"
                    : "Terlewat"}
                </p>
              </div>
            </div>

            {evaluation.findings.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Temuan Bacaan ({evaluation.findings.length})
                </p>
                <div className="max-h-40 space-y-1.5 overflow-y-auto pr-0.5">
                  {evaluation.findings.slice(0, 6).map((w) => {
                    const isSub = w.status === "substituted";
                    const isOm = w.status === "omitted";
                    return (
                      <div
                        key={w.key}
                        className={cn(
                          "flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-xs",
                          isSub
                            ? "border-red-200 bg-red-50 text-red-900 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
                            : isOm
                              ? "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
                              : "border-transparent bg-[#e2f6d4] text-[#336400] dark:bg-primary/20 dark:text-primary"
                        )}
                      >
                        <span className="truncate font-medium">
                          Ayat {w.ayahRef.numberInSurah} ·{" "}
                          {isSub
                            ? "Tertukar"
                            : isOm
                              ? "Terlewat"
                              : w.manualTag
                                ? MANUAL_TAG_LABELS[w.manualTag]
                                : "Catatan"}
                        </span>
                        <span dir="rtl" style={ARABIC_FONT_STYLE} className="shrink-0 text-sm">
                          {w.canonical}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        ) : (
          <p className="text-xs leading-relaxed text-muted-foreground">
            Rekam atau ketik bacaan untuk melihat akurasi kata-per-kata, atau langsung kirim rentang ini ke Input Setoran.
          </p>
        )}

        <div className="flex items-center gap-2 pt-0.5">
          <Button
            type="button"
            size="sm"
            className="h-9 flex-1 gap-1.5 text-xs font-semibold"
            onClick={onSendToSetoran}
          >
            <span className="truncate">{ctaLabel}</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" />
          </Button>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            className="h-9 shrink-0 gap-1 px-3 text-xs font-medium"
            onClick={() => void handleCopyReference()}
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            <span>Salin</span>
          </Button>
        </div>
      </div>
    );
  };

  const renderMutasyabihatCard = () => {
    if (!activePassage) return null;
    if (isMutasyabihatLoading) {
      return (
        <div className="rounded-[10px] border border-border bg-card p-4 text-xs text-muted-foreground shadow-xs">
          Memeriksa database ayat mutasyabihat...
        </div>
      );
    }
    if (mutasyabihat.length === 0) return null;

    return (
      <div className="space-y-3 rounded-[10px] border border-border bg-card p-4 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <Badge
            variant="outline"
            className="border-amber-200 bg-amber-50 text-[11px] font-semibold text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
          >
            Ayat Mutasyabihat ({mutasyabihat.length})
          </Badge>
          <span className="text-[11px] font-medium text-muted-foreground">
            Kurasi · Exact Match
          </span>
        </div>

        <div className="space-y-2.5">
          {mutasyabihat.slice(0, 3).map((item) => (
            <div
              key={`${item.surahId}:${item.ayat}`}
              className="space-y-1.5 rounded-lg border border-border bg-muted/30 p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-foreground">
                  QS. {item.surah} : {item.ayat}
                </span>
                <span className="text-[11px] text-muted-foreground">
                  {Math.round(item.similarity * 100)}% mirip
                </span>
              </div>
              <p
                dir="rtl"
                style={ARABIC_FONT_STYLE}
                className="text-right text-base leading-[1.9] text-foreground"
              >
                {item.text}
              </p>
              {item.catatanPerbedaan && (
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  {item.catatanPerbedaan}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderCandidatesCard = () => {
    if (alternatives.length === 0) return null;
    return (
      <div className="space-y-2.5 rounded-[10px] border border-border bg-card p-4 shadow-xs">
        <h3 className="text-[13px] font-semibold text-foreground">
          Kandidat Ayat Lain ({alternatives.length})
        </h3>
        <div className="space-y-2">
          {alternatives.map((cand) => (
            <button
              key={cand.id}
              type="button"
              onClick={() => onSelectCandidate(cand)}
              className="flex w-full items-center justify-between gap-3 rounded-lg border border-border bg-muted/30 px-3 py-2.5 text-left transition-colors hover:bg-muted/70"
            >
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-foreground">
                  {formatPassageLabel(cand)}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {cand.confidence}% cocok · klik untuk ganti
                </p>
              </div>
              <p
                dir="rtl"
                style={ARABIC_FONT_STYLE}
                className="max-w-[125px] shrink-0 truncate text-right text-sm text-muted-foreground"
              >
                {cand.ayahs[0]?.text}
              </p>
            </button>
          ))}
        </div>
      </div>
    );
  };

  const renderHistoryCard = () => {
    if (sessionHistory.length === 0) return null;
    return (
      <div className="space-y-2.5 rounded-[10px] border border-border bg-card p-4 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[13px] font-semibold text-foreground">
            <History className="h-3.5 w-3.5 text-muted-foreground" />
            <span>Riwayat Sesi Hari Ini</span>
          </div>
          <span className="text-[11px] font-medium text-muted-foreground">
            {sessionHistory.length} dari 10
          </span>
        </div>
        <div className="space-y-1.5">
          {sessionHistory.slice(0, 5).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onLoadHistoryItem(item)}
              className="flex w-full items-center justify-between gap-2 rounded-lg border border-border bg-muted/30 px-3 py-2 text-left transition-colors hover:bg-muted/70"
            >
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-foreground">
                  {formatPassageLabel(item.passage)}
                </p>
                <p className="text-[11px] tabular-nums text-muted-foreground">
                  {formatTime(item.timestamp)}
                  {item.durationSec ? ` · ${item.durationSec}d` : ""}
                  {item.mode === "target" ? " · Target" : ""}
                </p>
              </div>
              <Badge
                variant="secondary"
                className="shrink-0 bg-[#e2f6d4] text-[11px] text-[#336400] hover:bg-[#e2f6d4] dark:bg-primary/20 dark:text-primary"
              >
                {item.accuracyPercent}%
              </Badge>
            </button>
          ))}
        </div>
      </div>
    );
  };

  return (
    <aside className="space-y-3.5">
      {renderErrorCard()}

      {/* Mobile compact pill tabs to avoid long vertical scroll */}
      {activePassage && (
        <div className="flex items-center gap-1.5 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileTab("summary")}
            className={cn(
              "h-8 rounded-full px-3 text-xs font-semibold transition-colors",
              mobileTab === "summary"
                ? "bg-foreground text-background"
                : "border border-border bg-card text-muted-foreground"
            )}
          >
            Ringkasan
          </button>
          {mutasyabihat.length > 0 && (
            <button
              type="button"
              onClick={() => setMobileTab("mutasyabihat")}
              className={cn(
                "h-8 rounded-full px-3 text-xs font-medium transition-colors",
                mobileTab === "mutasyabihat"
                  ? "bg-foreground text-background"
                  : "border border-border bg-card text-muted-foreground"
              )}
            >
              Mutasyabihat ({mutasyabihat.length})
            </button>
          )}
          {alternatives.length > 0 && (
            <button
              type="button"
              onClick={() => setMobileTab("candidates")}
              className={cn(
                "h-8 rounded-full px-3 text-xs font-medium transition-colors",
                mobileTab === "candidates"
                  ? "bg-foreground text-background"
                  : "border border-border bg-card text-muted-foreground"
              )}
            >
              Kandidat ({alternatives.length})
            </button>
          )}
        </div>
      )}

      {/* Mobile active tab */}
      <div className="space-y-3.5 lg:hidden">
        {activePassage ? (
          <>
            {mobileTab === "summary" && renderSummaryCard()}
            {mobileTab === "mutasyabihat" && renderMutasyabihatCard()}
            {mobileTab === "candidates" && renderCandidatesCard()}
          </>
        ) : (
          renderHistoryCard()
        )}
      </div>

      {/* Desktop stacked analysis panel */}
      <div className="hidden space-y-3.5 lg:block">
        {activePassage ? (
          <>
            {renderSummaryCard()}
            {renderMutasyabihatCard()}
            {renderCandidatesCard()}
          </>
        ) : (
          !error && (
            <div className="rounded-[10px] border border-border bg-card p-4 shadow-xs">
              <h3 className="text-[15px] font-semibold text-foreground">
                Menunggu Bacaan
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                Setelah rekaman selesai atau teks dimasukkan, sistem akan menampilkan akurasi kata-per-kata, peringatan mutasyabihat, dan kandidat ayat pembanding di panel ini.
              </p>
            </div>
          )
        )}
        {renderHistoryCard()}
      </div>
    </aside>
  );
}
