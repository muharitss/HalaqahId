import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  CheckCircle2,
  RotateCcw,
  Layers,
  Search,
  GitCompareArrows,
  ArrowDown,
  ArrowUp,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { SURAH_PAGE_START, surahNumberToName } from "@/utils/mushafUtils";
import { usePortalMushafPage, usePortalMutasyabihat } from "../api/queries/usePortalQueries";
import type {
  LatihanMaskMode,
  LatihanSubMode,
  PortalFocusMistake,
  PortalMurajaahQueueItem,
  PortalProgressResponse,
  SelfPracticeRating,
  SelfPracticeSession,
} from "../types";
import {
  buildSambungAyatDeck,
  groupWordsByLine,
  isWordHiddenInMode,
  JUZ_START_PAGE,
  MISTAKE_TYPE_LABEL,
} from "../utils/latihanUtils";

interface PortalLatihanMandiriProps {
  initialPage?: number;
  initialSurahId?: number;
  initialSubMode?: LatihanSubMode;
  launchNonce?: number;
  focusMistakes: PortalFocusMistake[];
  murajaahQueue: PortalMurajaahQueueItem[];
  progress?: PortalProgressResponse;
  practiceSessions: SelfPracticeSession[];
  onRecordSession: (session: Omit<SelfPracticeSession, "id" | "completed_at">) => void;
}

const RATING_LABEL: Record<SelfPracticeRating, string> = {
  LANCAR: "Lancar",
  RAGU: "Ragu",
  ULANG: "Perlu Ulang",
};

const RATING_BADGE_CLASS: Record<SelfPracticeRating, string> = {
  LANCAR: "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300",
  RAGU: "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300",
  ULANG: "border-red-300 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300",
};

export function PortalLatihanMandiri({
  initialPage = 582,
  initialSurahId,
  initialSubMode = "mushaf",
  launchNonce = 0,
  focusMistakes,
  murajaahQueue,
  practiceSessions,
  onRecordSession,
}: PortalLatihanMandiriProps) {
  const [subMode, setSubMode] = useState<LatihanSubMode>(initialSubMode);
  const [pageNumber, setPageNumber] = useState<number>(Math.max(1, Math.min(604, initialPage)));
  const [pageInput, setPageInput] = useState<string>(String(Math.max(1, Math.min(604, initialPage))));
  const [mushafCode, setMushafCode] = useState<"madinah-15" | "indonesia-kemenag">("madinah-15");
  const [selectedSurahId, setSelectedSurahId] = useState<number | undefined>(initialSurahId);

  // Masking state (Mushaf Uji Hafalan)
  const [maskMode, setMaskMode] = useState<LatihanMaskMode>("sembunyi");
  const [revealedLineLimit, setRevealedLineLimit] = useState<number>(1);
  const [revealedWords, setRevealedWords] = useState<Set<string>>(new Set());
  const [revealAll, setRevealAll] = useState<boolean>(false);

  // Sambung Ayat state
  const [quizIndex, setQuizIndex] = useState<number>(0);
  const [showAnswer, setShowAnswer] = useState<boolean>(false);
  const [retryCardIds, setRetryCardIds] = useState<string[] | null>(null);
  const [quizResults, setQuizResults] = useState<Record<string, SelfPracticeRating>>({});
  const [quizDone, setQuizDone] = useState<boolean>(false);

  // Mutasyabihat state
  const [mutasyabihatInput, setMutasyabihatInput] = useState<string>("");
  const [debouncedQuery, setDebouncedQuery] = useState<string>("");

  // Sync launch target when triggered from Hub / Progress / Setoran
  useEffect(() => {
    if (launchNonce === 0) return;
    const clamped = Math.max(1, Math.min(604, initialPage));
    setPageNumber(clamped);
    setPageInput(String(clamped));
    setSelectedSurahId(initialSurahId);
    setSubMode(initialSubMode);
    setRevealedWords(new Set());
    setRevealAll(false);
    setRevealedLineLimit(1);
    setQuizIndex(0);
    setShowAnswer(false);
    setRetryCardIds(null);
    setQuizResults({});
    setQuizDone(false);
  }, [launchNonce, initialPage, initialSurahId, initialSubMode]);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(mutasyabihatInput.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [mutasyabihatInput]);

  // Reset per-page reveal & quiz state when page changes
  const jumpToPage = (nextPage: number, surahId?: number) => {
    const clamped = Math.max(1, Math.min(604, nextPage));
    setPageNumber(clamped);
    setPageInput(String(clamped));
    setSelectedSurahId(surahId);
    setRevealedWords(new Set());
    setRevealAll(false);
    setRevealedLineLimit(1);
    setQuizIndex(0);
    setShowAnswer(false);
    setRetryCardIds(null);
    setQuizResults({});
    setQuizDone(false);
  };

  // Keyboard support for line-by-line recall mode
  useEffect(() => {
    if (subMode !== "mushaf" || maskMode !== "baris") return;
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT")) {
        return;
      }
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setRevealedLineLimit((prev) => Math.min(15, prev + 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setRevealedLineLimit((prev) => Math.max(1, prev - 1));
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [subMode, maskMode]);

  const {
    data: mushafPage,
    isLoading: isLoadingPage,
    isError: isPageError,
    error: pageError,
  } = usePortalMushafPage(pageNumber, mushafCode, subMode !== "mutasyabihat");

  const {
    data: mutasyabihatPairs = [],
    isLoading: isLoadingMutasyabihat,
  } = usePortalMutasyabihat(debouncedQuery, subMode === "mutasyabihat");

  const words = mushafPage?.words || [];
  const linesPerPage = mushafPage?.lines_per_page || 15;
  const linesMap = useMemo(() => groupWordsByLine(words, linesPerPage), [words, linesPerPage]);

  // Build ayah word index map for "awal_ayat" mode
  const wordIndexInAyahMap = useMemo(() => {
    const counts = new Map<string, number>();
    const indexMap = new Map<string, number>();
    for (const w of words) {
      if (w.char_type_name === "end") continue;
      const vKey = w.verse_key || `${w.surah_number}:${w.ayah_number}`;
      const idx = counts.get(vKey) || 0;
      indexMap.set(`${vKey}:${w.position}`, idx);
      counts.set(vKey, idx + 1);
    }
    return indexMap;
  }, [words]);

  const pageSurahIds = useMemo(() => {
    const ids = new Set<number>();
    for (const w of words) {
      if (w.surah_number) ids.add(w.surah_number);
    }
    return Array.from(ids);
  }, [words]);

  const pageMistakes = useMemo(() => {
    return focusMistakes.filter((m) => m.halaman === pageNumber);
  }, [focusMistakes, pageNumber]);

  const mistakeVerseKeySet = useMemo(() => {
    return new Set(pageMistakes.map((m) => `${m.id_surat}:${m.nomor_ayat}`));
  }, [pageMistakes]);

  // Active surah metadata for recording practice sessions
  const activeSurahId = selectedSurahId || pageSurahIds[0];
  const activeSurahName = activeSurahId ? surahNumberToName(activeSurahId) : undefined;

  const fullDeck = useMemo(() => buildSambungAyatDeck(words), [words]);
  const activeDeck = useMemo(() => {
    if (!retryCardIds) return fullDeck;
    const set = new Set(retryCardIds);
    return fullDeck.filter((c) => set.has(c.id));
  }, [fullDeck, retryCardIds]);

  const currentCard = activeDeck[quizIndex];

  const handleToggleWordReveal = (key: string) => {
    if (maskMode === "normal" || revealAll) return;
    setRevealedWords((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const handleSaveMushafRating = (rating: SelfPracticeRating) => {
    onRecordSession({
      mode: "mushaf",
      page: pageNumber,
      surah_id: activeSurahId,
      surah_name: activeSurahName,
      rating,
    });
    toast.success(`Latihan halaman ${pageNumber} dicatat: ${RATING_LABEL[rating]}`);
  };

  const handleAnswerQuiz = (rating: SelfPracticeRating) => {
    if (!currentCard) return;
    const nextResults = { ...quizResults, [currentCard.id]: rating };
    setQuizResults(nextResults);

    if (quizIndex + 1 < activeDeck.length) {
      setQuizIndex((prev) => prev + 1);
      setShowAnswer(false);
    } else {
      const lancarCount = Object.values(nextResults).filter((r) => r === "LANCAR").length;
      const total = activeDeck.length;
      const ratio = total > 0 ? lancarCount / total : 0;
      const overallRating: SelfPracticeRating =
        ratio >= 0.8 ? "LANCAR" : ratio >= 0.5 ? "RAGU" : "ULANG";
      setQuizDone(true);
      onRecordSession({
        mode: "sambung-ayat",
        page: pageNumber,
        surah_id: activeSurahId,
        surah_name: activeSurahName,
        rating: overallRating,
        total_items: total,
        lancar_count: lancarCount,
      });
      toast.success(`Kuis sambung ayat selesai: ${lancarCount}/${total} lancar`);
    }
  };

  const handleRetryWeakCards = () => {
    const weakIds = activeDeck
      .filter((c) => quizResults[c.id] !== "LANCAR")
      .map((c) => c.id);
    setRetryCardIds(weakIds.length > 0 ? weakIds : null);
    setQuizIndex(0);
    setShowAnswer(false);
    setQuizResults({});
    setQuizDone(false);
  };

  const dueSurahs = useMemo(
    () => murajaahQueue.filter((q) => q.due_status === "JATUH_TEMPO" || q.due_status === "SEGERA"),
    [murajaahQueue]
  );

  const quizLancarCount = Object.values(quizResults).filter((r) => r === "LANCAR").length;
  const quizWeakCount = activeDeck.length - quizLancarCount;

  const renderPageToolbar = () => (
    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border/70">
      <div className="flex flex-wrap items-center gap-2">
        {/* Navigasi Halaman */}
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-8 w-8"
            disabled={pageNumber <= 1}
            aria-label="Halaman sebelumnya"
            onClick={() => jumpToPage(pageNumber - 1)}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
          <form
            className="flex items-center gap-1"
            onSubmit={(e) => {
              e.preventDefault();
              const parsed = parseInt(pageInput, 10);
              if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 604) {
                jumpToPage(parsed);
              } else {
                setPageInput(String(pageNumber));
              }
            }}
          >
            <Input
              type="number"
              min={1}
              max={604}
              inputMode="numeric"
              aria-label="Nomor halaman mushaf"
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value)}
              onBlur={() => {
                const parsed = parseInt(pageInput, 10);
                if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 604 && parsed !== pageNumber) {
                  jumpToPage(parsed);
                } else {
                  setPageInput(String(pageNumber));
                }
              }}
              className="w-16 h-8 text-center text-xs font-mono px-1.5"
            />
            <span className="text-xs text-muted-foreground">/ 604</span>
          </form>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-8 w-8"
            disabled={pageNumber >= 604}
            aria-label="Halaman berikutnya"
            onClick={() => jumpToPage(pageNumber + 1)}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
        </div>

        {/* Lompat Surah */}
        <select
          aria-label="Pilih surah"
          value={selectedSurahId ?? ""}
          onChange={(e) => {
            const val = Number(e.target.value);
            if (!val) return;
            const queueItem = murajaahQueue.find((q) => q.id_surat === val);
            jumpToPage(queueItem?.start_page || SURAH_PAGE_START[val] || 1, val);
          }}
          className="h-8 rounded-md border border-input bg-background px-2 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring max-w-[180px]"
        >
          <option value="">Pilih Surah...</option>
          {dueSurahs.length > 0 && (
            <optgroup label="Perlu Muraja'ah">
              {dueSurahs.map((q) => (
                <option key={`due-${q.id_surat}`} value={q.id_surat}>
                  {q.id_surat}. {q.nama_surat} (Hal. {q.start_page})
                </option>
              ))}
            </optgroup>
          )}
          <optgroup label="Semua Surah">
            {Array.from({ length: 114 }, (_, i) => i + 1).map((num) => (
              <option key={num} value={num}>
                {num}. {surahNumberToName(num)} (Hal. {SURAH_PAGE_START[num] || 1})
              </option>
            ))}
          </optgroup>
        </select>

        {/* Lompat Juz */}
        <select
          aria-label="Pilih juz"
          value=""
          onChange={(e) => {
            const juz = Number(e.target.value);
            if (juz >= 1 && juz <= 30) {
              jumpToPage(JUZ_START_PAGE[juz] || 1);
            }
          }}
          className="h-8 rounded-md border border-input bg-background px-2 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="">Juz...</option>
          {Array.from({ length: 30 }, (_, i) => i + 1).map((j) => (
            <option key={j} value={j}>
              Juz {j} (Hal. {JUZ_START_PAGE[j]})
            </option>
          ))}
        </select>
      </div>

      {/* Pilihan Mushaf */}
      <select
        aria-label="Pilih edisi mushaf"
        value={mushafCode}
        onChange={(e) => setMushafCode(e.target.value as "madinah-15" | "indonesia-kemenag")}
        className="h-8 rounded-md border border-input bg-background px-2 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <option value="madinah-15">Madinah 15 Baris</option>
        <option value="indonesia-kemenag">Indonesia Kemenag</option>
      </select>
    </div>
  );

  return (
    <div className="space-y-4">
      <Tabs value={subMode} onValueChange={(v) => setSubMode(v as LatihanSubMode)} className="space-y-4">
        <TabsList className="grid grid-cols-3 w-full h-auto p-1 bg-muted rounded-xl gap-1">
          <TabsTrigger
            value="mushaf"
            className="py-2 text-xs font-semibold data-[state=active]:bg-card data-[state=active]:shadow-xs rounded-lg flex items-center gap-1.5"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Mushaf Uji</span>
          </TabsTrigger>
          <TabsTrigger
            value="sambung-ayat"
            className="py-2 text-xs font-semibold data-[state=active]:bg-card data-[state=active]:shadow-xs rounded-lg flex items-center gap-1.5"
          >
            <Layers className="h-3.5 w-3.5" />
            <span>Sambung Ayat</span>
          </TabsTrigger>
          <TabsTrigger
            value="mutasyabihat"
            className="py-2 text-xs font-semibold data-[state=active]:bg-card data-[state=active]:shadow-xs rounded-lg flex items-center gap-1.5"
          >
            <GitCompareArrows className="h-3.5 w-3.5" />
            <span>Mutasyabihat</span>
          </TabsTrigger>
        </TabsList>

        {/* Sub-tab 1: Mushaf Uji Hafalan */}
        <TabsContent value="mushaf" className="mt-0 space-y-4">
          <Card className="border-border bg-card shadow-xs">
            <CardContent className="p-4 space-y-4">
              {renderPageToolbar()}

              {/* Mode Uji Memori */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs text-muted-foreground mr-1">Mode Uji:</span>
                  {(
                    [
                      { id: "normal", label: "Normal" },
                      { id: "sembunyi", label: "Tutup Semua" },
                      { id: "awal_ayat", label: "Awal Ayat" },
                      { id: "baris", label: "Per Baris" },
                    ] as const
                  ).map((modeOption) => (
                    <button
                      key={modeOption.id}
                      type="button"
                      onClick={() => {
                        setMaskMode(modeOption.id);
                        setRevealAll(false);
                        setRevealedWords(new Set());
                        if (modeOption.id === "baris") setRevealedLineLimit(1);
                      }}
                      className={cn(
                        "rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                        maskMode === modeOption.id
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-background text-foreground border-border hover:bg-muted"
                      )}
                    >
                      {modeOption.label}
                    </button>
                  ))}
                </div>

                {maskMode === "baris" ? (
                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 px-2 text-xs gap-1"
                      disabled={revealedLineLimit <= 1}
                      onClick={() => setRevealedLineLimit((p) => Math.max(1, p - 1))}
                    >
                      <ArrowUp className="h-3 w-3" />
                      Tutup
                    </Button>
                    <span className="text-xs font-mono text-muted-foreground px-1">
                      {revealedLineLimit}/{linesPerPage} baris
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 px-2 text-xs gap-1"
                      disabled={revealedLineLimit >= linesPerPage}
                      onClick={() => setRevealedLineLimit((p) => Math.min(linesPerPage, p + 1))}
                    >
                      <ArrowDown className="h-3 w-3" />
                      Buka
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 px-2 text-xs"
                      onClick={() => setRevealedLineLimit(1)}
                    >
                      Reset
                    </Button>
                  </div>
                ) : (
                  maskMode !== "normal" && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 px-2.5 text-xs gap-1.5 self-start sm:self-center"
                      onClick={() => {
                        setRevealAll((prev) => !prev);
                        setRevealedWords(new Set());
                      }}
                    >
                      {revealAll ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5" />
                          Tutup Lagi
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5" />
                          Buka Semua
                        </>
                      )}
                    </Button>
                  )
                )}
              </div>

              {/* Kanvas Mushaf 15 Baris */}
              {isLoadingPage ? (
                <div className="py-16 flex flex-col items-center justify-center gap-2 text-muted-foreground">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  <span className="text-xs">Memuat halaman mushaf {pageNumber}...</span>
                </div>
              ) : isPageError ? (
                <div className="py-12 text-center space-y-2">
                  <AlertCircle className="h-6 w-6 text-destructive mx-auto" />
                  <p className="text-sm font-medium text-foreground">
                    Gagal memuat halaman mushaf {pageNumber}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {pageError instanceof Error ? pageError.message : "Periksa koneksi lalu coba lagi."}
                  </p>
                </div>
              ) : (
                <div className="rounded-xl border border-border bg-muted/20 p-3 sm:p-5 space-y-2">
                  <div className="flex items-center justify-between text-xs text-muted-foreground pb-2 border-b border-border/60">
                    <span>
                      {pageSurahIds.map((id) => surahNumberToName(id)).join(" · ")}
                    </span>
                    <span className="font-mono">Hal. {pageNumber}</span>
                  </div>

                  <div
                    dir="rtl"
                    className="space-y-1.5 py-2"
                    style={{ fontFamily: "'Scheherazade New', 'Amiri', serif" }}
                  >
                    {Array.from({ length: linesPerPage }, (_, idx) => idx + 1).map((lineNum) => {
                      const lineWords = linesMap.get(lineNum) || [];
                      if (lineWords.length === 0) {
                        return <div key={lineNum} className="h-3" aria-hidden="true" />;
                      }

                      return (
                        <div
                          key={lineNum}
                          className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 leading-[2.1] text-xl sm:text-2xl text-foreground border-b border-border/30 last:border-b-0 pb-0.5"
                        >
                          {lineWords.map((word) => {
                            const isEnd = word.char_type_name === "end";
                            const vKey = word.verse_key || `${word.surah_number}:${word.ayah_number}`;
                            const wKey = `${vKey}:${word.position}`;
                            const wordIdx = wordIndexInAyahMap.get(wKey) ?? 0;
                            const isMistakeAyah = mistakeVerseKeySet.has(vKey);
                            const isHidden =
                              !isEnd &&
                              isWordHiddenInMode(
                                maskMode,
                                wordIdx,
                                lineNum,
                                revealedLineLimit,
                                revealAll || revealedWords.has(wKey)
                              );

                            if (isEnd) {
                              return (
                                <span
                                  key={wKey}
                                  className={cn(
                                    "text-sm sm:text-base font-sans px-1 text-primary/90",
                                    isMistakeAyah && "text-amber-700 dark:text-amber-400 font-semibold"
                                  )}
                                  title={`Akhir ayat ${vKey}`}
                                >
                                  {word.text_uthmani}
                                </span>
                              );
                            }

                            return (
                              <button
                                key={wKey}
                                type="button"
                                onClick={() => handleToggleWordReveal(wKey)}
                                className={cn(
                                  "rounded px-1 transition-colors",
                                  maskMode !== "normal" && !revealAll
                                    ? "cursor-pointer hover:bg-muted"
                                    : "cursor-default",
                                  isHidden
                                    ? "bg-muted-foreground/20 text-transparent select-none hover:bg-muted-foreground/30"
                                    : "text-foreground",
                                  isMistakeAyah &&
                                    !isHidden &&
                                    "underline decoration-amber-500 decoration-2 underline-offset-8 bg-amber-500/10"
                                )}
                                title={
                                  isHidden
                                    ? "Klik untuk membuka kata ini"
                                    : isMistakeAyah
                                      ? `Ayat ${vKey} memiliki catatan perbaikan muhafiz`
                                      : undefined
                                }
                                aria-label={isHidden ? `Kata tersembunyi pada ayat ${vKey}` : undefined}
                              >
                                {word.text_uthmani}
                              </button>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>

                  {maskMode !== "normal" && (
                    <p className="text-[11px] text-center text-muted-foreground pt-1">
                      Klik kata yang tertutup untuk mengintip satu per satu.
                      {maskMode === "baris" ? " Bisa juga memakai tombol panah ↑ / ↓." : ""}
                    </p>
                  )}
                </div>
              )}

              {/* Catatan Koreksi Muhafiz pada Halaman Ini */}
              {pageMistakes.length > 0 && (
                <div className="rounded-lg border border-amber-300/70 bg-amber-50/70 dark:border-amber-900/60 dark:bg-amber-950/30 p-3 space-y-1.5">
                  <p className="text-xs font-semibold text-amber-900 dark:text-amber-300">
                    Catatan Muhafiz pada Halaman {pageNumber}:
                  </p>
                  <div className="space-y-1">
                    {pageMistakes.map((m) => (
                      <p key={`${m.id_ayat_global}:${m.jenis_kesalahan}`} className="text-xs text-amber-900/90 dark:text-amber-200/90">
                        • <strong>{m.nama_surat} : {m.nomor_ayat}</strong> ({MISTAKE_TYPE_LABEL[m.jenis_kesalahan] || m.jenis_kesalahan})
                        {m.catatan ? ` — ${m.catatan}` : ""}
                      </p>
                    ))}
                  </div>
                </div>
              )}

              {/* Panel Evaluasi Diri */}
              <div className="rounded-lg border border-border/80 bg-muted/20 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-foreground">
                    Evaluasi Diri Halaman {pageNumber}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Catat seberapa lancar hafalan halaman ini untuk jurnal latihan mandiri.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    onClick={() => handleSaveMushafRating("LANCAR")}
                    className="gap-1.5"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Lancar
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleSaveMushafRating("RAGU")}
                  >
                    Masih Ragu
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleSaveMushafRating("ULANG")}
                    className="text-destructive hover:text-destructive"
                  >
                    Perlu Ulang
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Riwayat Singkat Latihan Mandiri */}
          {practiceSessions.length > 0 && (
            <Card className="border-border bg-card shadow-xs">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold">Riwayat Latihan Terakhir</CardTitle>
              </CardHeader>
              <CardContent className="divide-y divide-border/60">
                {practiceSessions.slice(0, 5).map((s) => (
                  <div key={s.id} className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <span className="font-medium text-foreground">
                        {s.surah_name ? `${s.surah_name} · ` : ""}Hal. {s.page}
                      </span>
                      <span className="text-muted-foreground ml-2">
                        ({s.mode === "sambung-ayat" ? "Sambung Ayat" : "Mushaf Uji"})
                        {s.total_items ? ` · ${s.lancar_count}/${s.total_items}` : ""}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant="outline" className={cn("text-[10px]", RATING_BADGE_CLASS[s.rating])}>
                        {RATING_LABEL[s.rating]}
                      </Badge>
                      <span className="text-[11px] text-muted-foreground hidden sm:inline">
                        {new Date(s.completed_at).toLocaleTimeString("id-ID", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Sub-tab 2: Kuis Sambung Ayat */}
        <TabsContent value="sambung-ayat" className="mt-0 space-y-4">
          <Card className="border-border bg-card shadow-xs">
            <CardContent className="p-4 space-y-4">
              {renderPageToolbar()}

              {isLoadingPage ? (
                <div className="py-12 flex items-center justify-center gap-2 text-xs text-muted-foreground">
                  <Loader2 className="h-5 w-5 animate-spin text-primary" />
                  Menyiapkan soal sambung ayat halaman {pageNumber}...
                </div>
              ) : activeDeck.length === 0 ? (
                <div className="py-10 text-center space-y-2">
                  <p className="text-sm font-medium text-foreground">
                    Halaman {pageNumber} hanya memiliki kurang dari 2 ayat lengkap.
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Pindah ke halaman lain (mis. Juz 30, halaman 582+) untuk berlatih sambung ayat.
                  </p>
                  <Button size="sm" variant="outline" onClick={() => jumpToPage(582)}>
                    Buka Juz 30 (Hal. 582)
                  </Button>
                </div>
              ) : quizDone ? (
                <div className="py-8 text-center space-y-4">
                  <CheckCircle2 className="h-10 w-10 text-primary mx-auto" />
                  <div className="space-y-1">
                    <h3 className="text-lg font-bold text-foreground">Sesi Latihan Selesai</h3>
                    <p className="text-sm text-muted-foreground">
                      {quizLancarCount} dari {activeDeck.length} soal dinilai lancar (
                      {Math.round((quizLancarCount / Math.max(1, activeDeck.length)) * 100)}%).
                    </p>
                  </div>
                  <div className="flex flex-wrap justify-center gap-2">
                    {quizWeakCount > 0 && (
                      <Button size="sm" onClick={handleRetryWeakCards} className="gap-1.5">
                        <RotateCcw className="h-3.5 w-3.5" />
                        Ulangi {quizWeakCount} Ayat Belum Lancar
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setRetryCardIds(null);
                        setQuizIndex(0);
                        setShowAnswer(false);
                        setQuizResults({});
                        setQuizDone(false);
                      }}
                    >
                      Mulai Ulang Halaman Ini
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={pageNumber >= 604}
                      onClick={() => jumpToPage(pageNumber + 1)}
                    >
                      Lanjut Halaman {pageNumber + 1}
                    </Button>
                  </div>
                </div>
              ) : (
                currentCard && (
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>
                          Soal {quizIndex + 1} dari {activeDeck.length}
                          {retryCardIds ? " (Mode Pengulangan)" : ""}
                        </span>
                        <span>
                          {currentCard.promptSurahName} : {currentCard.promptAyahNumber} →{" "}
                          {currentCard.answerSurahName} : {currentCard.answerAyahNumber}
                        </span>
                      </div>
                      <Progress
                        value={Math.round(((quizIndex + 1) / activeDeck.length) * 100)}
                        className="h-2"
                      />
                    </div>

                    {/* Ayat Pemicu */}
                    <div className="rounded-xl border border-border bg-muted/20 p-5 space-y-2 text-center">
                      <p className="text-xs font-medium text-muted-foreground">
                        Lanjutkan setelah ayat ini ({currentCard.promptSurahName} : {currentCard.promptAyahNumber})
                      </p>
                      <p
                        dir="rtl"
                        className="text-2xl sm:text-3xl leading-[2] text-foreground"
                        style={{ fontFamily: "'Scheherazade New', 'Amiri', serif" }}
                      >
                        {currentCard.promptText}
                      </p>
                    </div>

                    {/* Ayat Jawaban */}
                    {showAnswer ? (
                      <div className="rounded-xl border border-primary/40 bg-primary/5 p-5 space-y-3 text-center">
                        <p className="text-xs font-medium text-primary">
                          Ayat Lanjutan ({currentCard.answerSurahName} : {currentCard.answerAyahNumber})
                        </p>
                        <p
                          dir="rtl"
                          className="text-2xl sm:text-3xl leading-[2] text-foreground"
                          style={{ fontFamily: "'Scheherazade New', 'Amiri', serif" }}
                        >
                          {currentCard.answerText}
                        </p>
                        <div className="pt-2 flex flex-wrap justify-center gap-2">
                          <Button size="sm" onClick={() => handleAnswerQuiz("LANCAR")}>
                            Lancar
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleAnswerQuiz("RAGU")}
                          >
                            Ragu
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-destructive hover:text-destructive"
                            onClick={() => handleAnswerQuiz("ULANG")}
                          >
                            Perlu Ulang
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-2">
                        <Button onClick={() => setShowAnswer(true)} className="gap-1.5">
                          <Eye className="h-4 w-4" />
                          Lihat Ayat Lanjutan
                        </Button>
                      </div>
                    )}
                  </div>
                )
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Sub-tab 3: Ayat Mutasyabihat */}
        <TabsContent value="mutasyabihat" className="mt-0 space-y-4">
          <Card className="border-border bg-card shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Ayat Mutasyabihat Terkurasi</CardTitle>
              <CardDescription className="text-xs">
                Bandingkan pasangan ayat yang mirip agar tidak tertukar saat setoran atau ujian. Surah dalam hafalan ditampilkan paling atas.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Cari nama surah (mis. Al-Baqarah, Al-Kafirun) atau potongan ayat Arab..."
                  value={mutasyabihatInput}
                  onChange={(e) => setMutasyabihatInput(e.target.value)}
                  className="pl-9 text-xs h-9"
                />
              </div>

              {isLoadingMutasyabihat ? (
                <div className="py-10 flex items-center justify-center gap-2 text-xs text-muted-foreground">
                  <Loader2 className="h-5 w-5 animate-spin text-primary" />
                  Memuat ayat mutasyabihat...
                </div>
              ) : mutasyabihatPairs.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted-foreground">
                  Tidak ada pasangan ayat mutasyabihat yang cocok dengan kata kunci tersebut.
                </div>
              ) : (
                <div className="space-y-3">
                  {mutasyabihatPairs.map((pair) => (
                    <div
                      key={pair.id}
                      className="rounded-xl border border-border bg-card p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-foreground">
                          {pair.surah1} : {pair.ayat1} ↔ {pair.surah2} : {pair.ayat2}
                        </span>
                        {pair.is_in_hafalan && (
                          <Badge
                            variant="outline"
                            className="text-[10px] border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300"
                          >
                            Dalam Hafalan
                          </Badge>
                        )}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="rounded-lg border border-border/70 bg-muted/20 p-3 space-y-1">
                          <p className="text-[11px] font-medium text-muted-foreground">
                            {pair.surah1} : {pair.ayat1}
                          </p>
                          <p
                            dir="rtl"
                            className="text-lg sm:text-xl leading-[2] text-foreground"
                            style={{ fontFamily: "'Scheherazade New', 'Amiri', serif" }}
                          >
                            {pair.text1}
                          </p>
                        </div>
                        <div className="rounded-lg border border-border/70 bg-muted/20 p-3 space-y-1">
                          <p className="text-[11px] font-medium text-muted-foreground">
                            {pair.surah2} : {pair.ayat2}
                          </p>
                          <p
                            dir="rtl"
                            className="text-lg sm:text-xl leading-[2] text-foreground"
                            style={{ fontFamily: "'Scheherazade New', 'Amiri', serif" }}
                          >
                            {pair.text2}
                          </p>
                        </div>
                      </div>

                      <div className="rounded-lg border border-border/60 bg-muted/30 p-3 text-xs text-muted-foreground leading-relaxed">
                        <strong className="text-foreground">Perbedaan: </strong>
                        {pair.catatanPerbedaan}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
