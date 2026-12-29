import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Edit3,
  Search,
  Upload,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  MANUAL_TAG_LABELS,
  formatPassageLabel,
  type AlignedWord,
  type Ayah,
  type ManualWordTag,
  type MatchedPassage,
  type TahfidzAiMode,
  type TahfidzAiViewStyle,
  type TranscriptionEngine,
  type WordEvaluationSummary,
} from "../types";

const ARABIC_FONT_STYLE = { fontFamily: "'Scheherazade New', 'Amiri', serif" };

function toArabicIndic(n: number): string {
  return String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]);
}

const ENGINE_LABELS: Record<TranscriptionEngine, string> = {
  whisper: "Groq Whisper v3",
  gemini: "Gemini Audio",
  manual: "Input Manual",
};

const TAG_ORDER: ManualWordTag[] = ["tajwid", "makhraj", "kurang_lancar", "lupa"];

export interface MushafEvaluationCanvasProps {
  mode: TahfidzAiMode;
  status: "idle" | "recording";
  isProcessing: boolean;
  isDataLoaded: boolean;
  notFound: boolean;
  hideText: boolean;
  viewStyle: TahfidzAiViewStyle;
  onChangeViewStyle: (style: TahfidzAiViewStyle) => void;
  activePassage: MatchedPassage | null;
  evaluation: WordEvaluationSummary | null;
  manualTags: Record<string, ManualWordTag>;
  onToggleWordTag: (wordKey: string, tag: ManualWordTag | null) => void;
  contextAyahs: { prev: Ayah | null; next: Ayah | null };
  transcript: string;
  liveTranscript: string;
  engineUsed: TranscriptionEngine | null;
  onRematchTranscript: (text: string) => void;
  onTriggerUpload: () => void;
  onOpenFullMushaf: (page: number) => void;
  forceTranscriptOpen?: boolean;
}

export function MushafEvaluationCanvas({
  mode,
  status,
  isProcessing,
  isDataLoaded,
  notFound,
  hideText,
  viewStyle,
  onChangeViewStyle,
  activePassage,
  evaluation,
  manualTags,
  onToggleWordTag,
  contextAyahs,
  transcript,
  liveTranscript,
  engineUsed,
  onRematchTranscript,
  onTriggerUpload,
  onOpenFullMushaf,
  forceTranscriptOpen = false,
}: MushafEvaluationCanvasProps) {
  const [transcriptExpanded, setTranscriptExpanded] = useState(false);
  const [isEditingTranscript, setIsEditingTranscript] = useState(false);
  const [draftTranscript, setDraftTranscript] = useState(transcript);

  useEffect(() => {
    setDraftTranscript(transcript);
  }, [transcript]);

  useEffect(() => {
    if (notFound || forceTranscriptOpen) {
      setTranscriptExpanded(true);
      setIsEditingTranscript(true);
    }
  }, [forceTranscriptOpen, notFound]);

  // Group aligned words by ayah so ayah end ornaments sit naturally in RTL flow
  const groupedWordsByAyah = useMemo(() => {
    if (!evaluation) return null;
    const groups = new Map<string, AlignedWord[]>();
    for (const w of evaluation.words) {
      const k = `${w.ayahRef.surahNumber}:${w.ayahRef.numberInSurah}`;
      const list = groups.get(k);
      if (list) list.push(w);
      else groups.set(k, [w]);
    }
    return groups;
  }, [evaluation]);

  const handleOpenManualSearch = () => {
    setTranscriptExpanded(true);
    setIsEditingTranscript(true);
  };

  const handleSubmitTranscript = () => {
    const cleaned = draftTranscript.trim();
    if (!cleaned) return;
    setIsEditingTranscript(false);
    onRematchTranscript(cleaned);
  };

  const isRecording = status === "recording";

  // ── 1. RECORDING STATE ───────────────────────────────────────────────────
  if (isRecording) {
    return (
      <div
        data-tour="tahfidzai-live-box"
        className="space-y-4 rounded-[10px] border border-red-200 bg-card p-5 shadow-xs dark:border-red-900/70"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3.5">
          <div className="inline-flex items-center gap-2 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
            <span className="h-2 w-2 animate-pulse rounded-full bg-destructive" />
            Mendengarkan bacaan...
          </div>
          <span className="text-xs text-muted-foreground">
            Transkrip sementara · Akurasi final via server AI
          </span>
        </div>

        <div className="space-y-5 rounded-lg bg-muted/40 px-5 py-7">
          <p className="text-right text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            Transkrip Langsung (ar-SA)
          </p>
          <p
            dir="rtl"
            style={ARABIC_FONT_STYLE}
            className="min-h-[60px] text-right text-2xl sm:text-3xl leading-[2] text-foreground"
          >
            {liveTranscript || "Silakan mulai membaca ayat..."}
          </p>
          <div className="flex flex-col items-end gap-2.5 pt-2">
            <Skeleton className="h-3.5 w-3/4 rounded-md" />
            <Skeleton className="h-3.5 w-1/2 rounded-md" />
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          Teruskan membaca 1–5 ayat dengan jelas, lalu tekan <strong>Hentikan</strong> di bawah untuk verifikasi mushaf & mutasyabihat.
        </p>
      </div>
    );
  }

  // ── 2. PROCESSING STATE (without active target shown) ───────────────────
  if (isProcessing && !activePassage) {
    return (
      <div className="space-y-5 rounded-[10px] border border-border bg-card p-6 shadow-xs">
        <div className="flex items-center justify-between">
          <Skeleton className="h-5 w-44" />
          <Skeleton className="h-6 w-24 rounded-full" />
        </div>
        <div className="space-y-3 rounded-lg bg-muted/40 p-6">
          <Skeleton className="ml-auto h-6 w-full" />
          <Skeleton className="ml-auto h-6 w-4/5" />
          <Skeleton className="ml-auto h-6 w-3/5" />
        </div>
      </div>
    );
  }

  // ── 3. RESULT / TARGET MUSHAF CANVAS ────────────────────────────────────
  const showMushaf = Boolean(activePassage);
  const scoreBadge = evaluation
    ? `${evaluation.accuracyPercent}% Akurasi`
    : activePassage
      ? `${activePassage.confidence}% Cocok`
      : null;

  return (
    <div className="space-y-3.5">
      {showMushaf && activePassage ? (
        <div
          data-tour="tahfidzai-mushaf-result"
          className="space-y-4 rounded-[10px] border border-border bg-card p-4 sm:p-5 shadow-xs"
        >
          {/* Meta Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-sm sm:text-[15px] font-semibold text-foreground">
                {formatPassageLabel(activePassage)}
              </h2>
              {(activePassage.juz || activePassage.page) && (
                <span className="text-xs text-muted-foreground">
                  {activePassage.juz ? `Juz ${activePassage.juz}` : ""}
                  {activePassage.juz && activePassage.page ? " · " : ""}
                  {activePassage.page ? `Hal. ${activePassage.page}` : ""}
                </span>
              )}
              {scoreBadge && (
                <Badge
                  variant="secondary"
                  className="bg-[#e2f6d4] text-[#336400] hover:bg-[#e2f6d4] dark:bg-primary/20 dark:text-primary"
                >
                  {scoreBadge}
                </Badge>
              )}
              {mode === "target" && !evaluation && (
                <Badge variant="secondary" className="text-[11px]">
                  Target Terkunci
                </Badge>
              )}
            </div>

            {evaluation && (
              <div className="inline-flex h-8 items-center rounded-md bg-muted p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => onChangeViewStyle("highlight")}
                  className={cn(
                    "h-7 rounded-[5px] px-2.5 font-medium transition-colors",
                    viewStyle === "highlight"
                      ? "border border-border bg-card text-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  Sorot Kata
                </button>
                <button
                  type="button"
                  onClick={() => onChangeViewStyle("clean")}
                  className={cn(
                    "h-7 rounded-[5px] px-2.5 font-medium transition-colors",
                    viewStyle === "clean"
                      ? "border border-border bg-card text-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  Mushaf Bersih
                </button>
              </div>
            )}
          </div>

          {/* Mushaf Reading Surface */}
          <div className="space-y-4 rounded-lg bg-muted/40 px-4 sm:px-6 py-5 sm:py-6">
            {contextAyahs.prev && (
              <p
                dir="rtl"
                style={ARABIC_FONT_STYLE}
                className="truncate text-right text-sm text-muted-foreground/60"
              >
                {contextAyahs.prev.text} ۝{toArabicIndic(contextAyahs.prev.numberInSurah)}
              </p>
            )}

            <div
              dir="rtl"
              style={ARABIC_FONT_STYLE}
              className={cn(
                "text-right text-[22px] sm:text-[28px] leading-[2.1] text-foreground transition-all duration-200",
                hideText && "select-none blur-md hover:blur-none focus-within:blur-none"
              )}
            >
              {evaluation && viewStyle === "highlight" && groupedWordsByAyah
                ? activePassage.ayahs.map((ayah) => {
                    const key = `${ayah.surahNumber}:${ayah.numberInSurah}`;
                    const words = groupedWordsByAyah.get(key) ?? [];
                    return (
                      <span key={key} className="inline">
                        {words.map((word) => {
                          const activeTag = manualTags[word.key] ?? word.manualTag;
                          return (
                            <Popover key={word.key}>
                              <PopoverTrigger asChild>
                                <button
                                  type="button"
                                  className={cn(
                                    "mx-[2px] inline rounded px-1 py-0.5 transition-colors hover:bg-muted focus:outline-none focus:ring-2 focus:ring-ring",
                                    word.status === "substituted" &&
                                      "border-b border-red-500 bg-red-50 text-red-900 dark:bg-red-950/40 dark:text-red-200",
                                    word.status === "omitted" &&
                                      "border-b border-dashed border-amber-600 bg-amber-50 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200",
                                    activeTag &&
                                      word.status === "matched" &&
                                      "border-b-2 border-primary bg-[#e2f6d4]/70 text-[#336400] dark:bg-primary/20 dark:text-primary"
                                  )}
                                >
                                  {word.canonical}
                                </button>
                              </PopoverTrigger>
                              <PopoverContent
                                dir="ltr"
                                align="center"
                                className="w-60 space-y-2.5 p-3"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[11px] font-semibold text-muted-foreground">
                                    Tag Kata · Ayat {word.ayahRef.numberInSurah}
                                  </span>
                                  <span
                                    dir="rtl"
                                    style={ARABIC_FONT_STYLE}
                                    className="text-lg font-bold text-foreground"
                                  >
                                    {word.canonical}
                                  </span>
                                </div>
                                {word.status === "substituted" && word.spoken && (
                                  <div className="flex items-center justify-between rounded-md bg-red-50 px-2 py-1 text-[11px] text-red-800 dark:bg-red-950/40 dark:text-red-200">
                                    <span>Terbaca:</span>
                                    <span dir="rtl" style={ARABIC_FONT_STYLE} className="text-sm">
                                      {word.spoken}
                                    </span>
                                  </div>
                                )}
                                {word.status === "omitted" && (
                                  <p className="rounded-md bg-amber-50 px-2 py-1 text-[11px] text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                                    Kata ini tidak terdengar dalam rekaman.
                                  </p>
                                )}
                                <div className="flex flex-wrap gap-1.5">
                                  {TAG_ORDER.map((tag) => (
                                    <button
                                      key={tag}
                                      type="button"
                                      onClick={() => onToggleWordTag(word.key, tag)}
                                      className={cn(
                                        "rounded-md px-2 py-1 text-[11px] font-medium transition-colors",
                                        activeTag === tag
                                          ? "bg-[#e2f6d4] text-[#336400] dark:bg-primary/25 dark:text-primary"
                                          : tag === "lupa"
                                            ? "bg-red-50 text-red-800 hover:bg-red-100 dark:bg-red-950/40 dark:text-red-200"
                                            : "bg-muted text-foreground hover:bg-muted/80"
                                      )}
                                    >
                                      {MANUAL_TAG_LABELS[tag]}
                                      {activeTag === tag ? " ✓" : ""}
                                    </button>
                                  ))}
                                </div>
                                {activeTag && (
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="ghost"
                                    className="h-7 w-full text-[11px] text-muted-foreground"
                                    onClick={() => onToggleWordTag(word.key, null)}
                                  >
                                    Hapus tag
                                  </Button>
                                )}
                              </PopoverContent>
                            </Popover>
                          );
                        })}
                        <span className="mx-1.5 inline-block text-[0.78em] text-muted-foreground">
                          ۝{toArabicIndic(ayah.numberInSurah)}
                        </span>
                      </span>
                    );
                  })
                : activePassage.ayahs.map((ayah) => (
                    <span key={`${ayah.surahNumber}:${ayah.numberInSurah}`} className="inline">
                      {ayah.text}{" "}
                      <span className="mx-1 inline-block text-[0.78em] text-muted-foreground">
                        ۝{toArabicIndic(ayah.numberInSurah)}
                      </span>{" "}
                    </span>
                  ))}
            </div>

            {evaluation && viewStyle === "highlight" && (
              <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px]">
                {evaluation.substitutedCount > 0 && (
                  <span className="rounded-md border border-red-200 bg-red-50 px-2 py-0.5 font-semibold text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">
                    {evaluation.substitutedCount} Keliru
                  </span>
                )}
                {evaluation.omittedCount > 0 && (
                  <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 font-semibold text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
                    {evaluation.omittedCount} Terlewat
                  </span>
                )}
                <span className="text-muted-foreground">
                  Klik kata pada mushaf untuk tag manual muhafiz
                </span>
              </div>
            )}
          </div>

          {/* Context Footer */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <Button
              type="button"
              variant="link"
              size="sm"
              className="h-auto p-0 text-xs font-semibold text-primary"
              onClick={() => onOpenFullMushaf(activePassage.page ?? 1)}
            >
              Buka Mushaf Penuh <ArrowRight className="ml-1 h-3.5 w-3.5" />
            </Button>

            {contextAyahs.next && (
              <p
                dir="rtl"
                style={ARABIC_FONT_STYLE}
                className="max-w-[380px] truncate text-right text-sm text-muted-foreground/60"
              >
                {contextAyahs.next.text}
              </p>
            )}
          </div>
        </div>
      ) : (
        /* Serene Ready / Idle State (NO dashed box, NO giant mic!) */
        <div
          data-tour="tahfidzai-mushaf-result"
          className="flex flex-col items-center justify-center space-y-5 rounded-[10px] border border-border bg-card px-6 py-12 sm:py-14 text-center shadow-xs"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-[10px] border border-border bg-muted">
            {notFound ? (
              <Search className="h-5 w-5 text-muted-foreground" />
            ) : (
              <span
                style={ARABIC_FONT_STYLE}
                className="text-xl font-bold text-[#336400] dark:text-primary"
              >
                ق
              </span>
            )}
          </div>

          <div className="max-w-md space-y-1.5">
            <h2 className="text-lg font-semibold text-foreground">
              {notFound
                ? "Ayat belum ditemukan"
                : isDataLoaded
                  ? "Siap menyimak bacaan Al-Qur’an"
                  : "Memuat korpus Al-Qur’an..."}
            </h2>
            <p className="text-[13px] leading-relaxed text-muted-foreground">
              {notFound
                ? "Coba baca lebih jelas, atau koreksi teks transkrip Arab di bawah lalu klik Cocokkan Ulang."
                : "Langsung tekan Mulai Dengarkan di bawah untuk mencari letak ayat dari suara — tanpa perlu memilih santri atau target lebih dulu."}
            </p>
          </div>

          {!notFound && (
            <div className="grid w-full max-w-2xl grid-cols-1 gap-3 text-left sm:grid-cols-3">
              <div className="rounded-lg border border-border bg-muted/40 p-3">
                <p className="text-xs font-semibold text-foreground">1. Baca 1–5 ayat jelas</p>
                <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                  Deteksi otomatis multi-ayat hingga 10 ayat berurutan.
                </p>
              </div>
              <div className="rounded-lg border border-border bg-muted/40 p-3">
                <p className="text-xs font-semibold text-foreground">2. Unggah rekaman suara</p>
                <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                  Dukung WebM, MP3, M4A, WAV, OGG maks. 3,8 MB.
                </p>
              </div>
              <div className="rounded-lg border border-border bg-muted/40 p-3">
                <p className="text-xs font-semibold text-foreground">3. Ketik potongan ayat</p>
                <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                  Pencarian teks tetap aktif meski sedang offline.
                </p>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9 gap-1.5"
              onClick={onTriggerUpload}
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Unggah File Audio</span>
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="h-9 gap-1.5"
              onClick={handleOpenManualSearch}
            >
              <Search className="h-3.5 w-3.5" />
              <span>Cari via Teks Arab</span>
            </Button>
          </div>
        </div>
      )}

      {/* Collapsible Transcript & Manual Correction Card */}
      {(transcript || transcriptExpanded || notFound) && (
        <div
          data-tour="tahfidzai-live-box"
          className="rounded-[10px] border border-border bg-card px-4 py-3 shadow-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setTranscriptExpanded((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground hover:text-primary"
            >
              {transcriptExpanded ? (
                <ChevronUp className="h-3.5 w-3.5 text-muted-foreground" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
              )}
              <span>
                Transkrip Suara
                {engineUsed ? ` (${ENGINE_LABELS[engineUsed]})` : ""}
              </span>
            </button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 gap-1 px-2 text-xs font-semibold text-primary"
              onClick={() => {
                setTranscriptExpanded(true);
                setIsEditingTranscript((v) => !v);
              }}
            >
              <Edit3 className="h-3 w-3" />
              <span>{isEditingTranscript ? "Batal Edit" : "Edit & Cocokkan Ulang"}</span>
            </Button>
          </div>

          {(transcriptExpanded || (!isEditingTranscript && Boolean(transcript))) && (
            <div className="mt-2.5">
              {isEditingTranscript ? (
                <div className="space-y-2.5">
                  <Textarea
                    dir="rtl"
                    style={ARABIC_FONT_STYLE}
                    value={draftTranscript}
                    onChange={(e) => setDraftTranscript(e.target.value)}
                    placeholder="Ketik atau perbaiki lafal Arab di sini..."
                    className="min-h-[84px] text-right text-lg leading-[1.9]"
                  />
                  <div className="flex justify-end gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setDraftTranscript(transcript);
                        setIsEditingTranscript(false);
                      }}
                    >
                      Batal
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      disabled={!draftTranscript.trim() || !isDataLoaded}
                      onClick={handleSubmitTranscript}
                    >
                      Cocokkan Ulang
                    </Button>
                  </div>
                </div>
              ) : (
                <p
                  dir="rtl"
                  style={ARABIC_FONT_STYLE}
                  className={cn(
                    "text-right text-base sm:text-[17px] leading-[1.9] text-muted-foreground",
                    !transcriptExpanded && "line-clamp-1"
                  )}
                >
                  {transcript}
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
