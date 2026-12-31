import { useState, useMemo, useEffect, useCallback } from "react";
import { Helmet } from "react-helmet-async";
import { useSearchParams } from "react-router-dom";
import { useDisplay } from "../components/display-provider";
import {
  useDisplayHighlights,
  useHalaqahList,
  useSetoranAll,
} from "../api/queries";
import { useDisplayConnection } from "../hooks/useDisplayConnection";
import { DisplayHeader } from "../components/DisplayHeader";
import { SantriCard } from "../components/SantriCard";
import { EmptyState } from "../components/EmptyState";
import { SearchBar } from "../components/SearchBar";
import {
  buildDisplaySlides,
  getNextSlideIndex,
  getRelativeBarPercent,
  type DisplaySlide,
} from "../utils/displayRotation";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Key,
  ShieldAlert,
  AlertCircle,
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  RefreshCw,
} from "lucide-react";
import { format, parseISO } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import { getErrorMessage } from "@/utils/error";

const ROTATION_INTERVAL_MS = 12_000;
const MONTH_NAMES = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

function SantriGridSkeleton() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
      {Array.from({ length: 9 }).map((_, i) => (
        <div
          key={i}
          className="rounded-xl border border-[#E4E4E7] dark:border-border bg-white dark:bg-card p-4 flex items-center gap-3.5"
        >
          <Skeleton className="h-10 w-10 rounded-full shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}

function SlidePill({ current, total }: { current: number; total: number }) {
  return (
    <span className="inline-flex items-center rounded-full border border-[#E4E4E7] dark:border-border bg-[#F4F4F5] dark:bg-muted px-3 py-1 font-mono text-xs font-medium text-[#52525B] dark:text-muted-foreground tabular-nums shrink-0">
      Slide {current} / {total}
    </span>
  );
}

function SlideContent({
  slide,
  slideIndex,
  totalSlides,
}: {
  slide: DisplaySlide;
  slideIndex: number;
  totalSlides: number;
}) {
  if (slide.type === "highlights") {
    const { highlights } = slide;
    const bulanLabel =
      MONTH_NAMES[(highlights.periode.bulan || 1) - 1] || "";
    const topFive = highlights.santri_paling_konsisten.slice(0, 5);
    const maxSetoran = Math.max(
      1,
      ...topFive.map((s) => s.total_setoran || 0)
    );

    return (
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,62fr)_minmax(0,38fr)] gap-5">
        {/* Left 62% Spotlight Column */}
        <section className="rounded-xl border border-[#E4E4E7] dark:border-border bg-white dark:bg-card p-5 sm:p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#336400] dark:text-[#7ccf00]">
                Sorotan Bulan Ini
              </p>
              <h2 className="text-2xl lg:text-3xl font-bold tracking-tight text-[#09090B] dark:text-foreground mt-1">
                Santri Paling Konsisten · {bulanLabel} {highlights.periode.tahun}
              </h2>
            </div>
            <SlidePill current={slideIndex + 1} total={totalSlides} />
          </div>

          {topFive.length === 0 ? (
            <p className="text-base text-[#52525B] dark:text-muted-foreground py-10 text-center">
              Belum ada catatan setoran pada bulan ini.
            </p>
          ) : (
            <div className="space-y-3">
              {topFive.map((s, idx) => {
                const isFirst = idx === 0;
                const barPct = getRelativeBarPercent(s.total_setoran, maxSetoran);

                if (isFirst) {
                  return (
                    <div
                      key={s.id_santri}
                      className="rounded-xl bg-[#E2F6D4] border border-[#5EA500] px-5 py-4 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <span className="h-11 w-11 rounded-lg bg-[#336400] text-white flex items-center justify-center text-base font-bold tabular-nums shrink-0">
                          #1
                        </span>
                        <div className="min-w-0">
                          <p className="text-xl lg:text-2xl font-bold text-[#09090B] truncate">
                            {s.nama_santri}
                          </p>
                          <p className="text-sm font-medium text-[#336400] truncate">
                            {s.nama_halaqah} · {s.hari_aktif} hari aktif
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0 tabular-nums">
                        <p className="text-xl lg:text-2xl font-bold text-[#336400]">
                          {s.total_setoran} setoran
                        </p>
                        <p className="text-xs font-medium text-[#336400]">
                          {s.hari_aktif} hari konsisten
                        </p>
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={s.id_santri}
                    className="rounded-xl border border-[#E4E4E7] dark:border-border bg-white dark:bg-card px-5 py-3.5 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <span className="h-9 w-9 rounded-lg bg-[#F4F4F5] dark:bg-muted text-[#09090B] dark:text-foreground flex items-center justify-center text-sm font-bold tabular-nums shrink-0">
                        #{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-base lg:text-lg font-bold text-[#09090B] dark:text-foreground truncate">
                          {s.nama_santri}
                        </p>
                        <p className="text-xs text-[#52525B] dark:text-muted-foreground truncate">
                          {s.nama_halaqah} · {s.hari_aktif} hari aktif
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1.5 shrink-0 tabular-nums">
                      <p className="text-base font-bold text-[#09090B] dark:text-foreground">
                        {s.total_setoran} setoran
                      </p>
                      <div
                        className="w-28 sm:w-40 h-1.5 rounded-full bg-[#F4F4F5] dark:bg-muted overflow-hidden"
                        aria-hidden="true"
                      >
                        <div
                          className="h-full rounded-full bg-[#5EA500]"
                          style={{ width: `${barPct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right 38% Column */}
        <div className="flex flex-col gap-5">
          <section className="rounded-xl border border-[#E4E4E7] dark:border-border bg-white dark:bg-card p-5 sm:p-6 flex-1 flex flex-col">
            <div className="flex items-center justify-between gap-3 mb-4">
              <h3 className="text-lg font-bold text-[#09090B] dark:text-foreground">
                Capaian Juz Baru
              </h3>
              <span className="inline-flex items-center rounded-full bg-[#E2F6D4] px-2.5 py-0.5 text-xs font-semibold text-[#336400] tabular-nums">
                {highlights.capaian_juz_baru.length} Santri
              </span>
            </div>

            {highlights.capaian_juz_baru.length === 0 ? (
              <p className="text-sm text-[#52525B] dark:text-muted-foreground py-8 text-center my-auto">
                Belum ada pencapaian juz baru bulan ini.
              </p>
            ) : (
              <div className="divide-y divide-[#E4E4E7] dark:divide-border">
                {highlights.capaian_juz_baru.slice(0, 6).map((item) => (
                  <div
                    key={`${item.id_santri}-${item.juz}`}
                    className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm lg:text-base font-bold text-[#09090B] dark:text-foreground truncate">
                        {item.nama_santri}
                      </p>
                      <p className="text-xs text-[#52525B] dark:text-muted-foreground truncate tabular-nums">
                        {item.nama_halaqah} ·{" "}
                        {format(parseISO(item.tanggal_tercapai), "dd MMM", {
                          locale: idLocale,
                        })}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#E2F6D4] px-2.5 py-1 text-xs font-semibold text-[#336400] tabular-nums shrink-0">
                      <span aria-hidden="true">✓</span> Juz {item.juz}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-xl border border-[#E4E4E7] dark:border-border bg-white dark:bg-card p-5 sm:p-6">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#52525B] dark:text-muted-foreground mb-4">
              Ringkasan {bulanLabel} {highlights.periode.tahun}
            </p>
            <div className="grid grid-cols-3 divide-x divide-[#E4E4E7] dark:divide-border tabular-nums">
              <div className="pr-3">
                <p className="text-2xl sm:text-3xl font-bold text-[#09090B] dark:text-foreground">
                  {highlights.ringkasan_bulan_ini.total_setoran_bulan_ini}
                </p>
                <p className="text-xs text-[#52525B] dark:text-muted-foreground mt-1">
                  Total Setoran
                </p>
              </div>
              <div className="px-3">
                <p className="text-2xl sm:text-3xl font-bold text-[#336400] dark:text-[#7ccf00]">
                  {highlights.ringkasan_bulan_ini.total_santri_aktif_setor}
                </p>
                <p className="text-xs text-[#52525B] dark:text-muted-foreground mt-1">
                  Santri Aktif
                </p>
              </div>
              <div className="pl-3">
                <p className="text-2xl sm:text-3xl font-bold text-[#09090B] dark:text-foreground">
                  {highlights.ringkasan_bulan_ini.total_juz_baru_bulan_ini}
                </p>
                <p className="text-xs text-[#52525B] dark:text-muted-foreground mt-1">
                  Juz Baru
                </p>
              </div>
            </div>
          </section>
        </div>
      </div>
    );
  }

  if (slide.type === "halaqah") {
    return (
      <section className="rounded-xl border border-[#E4E4E7] dark:border-border bg-white dark:bg-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-[#E4E4E7] dark:border-border pb-4">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#336400] dark:text-[#7ccf00]">
              Kelompok Halaqah
              {slide.totalPages > 1
                ? ` · Halaman ${slide.page} dari ${slide.totalPages}`
                : ""}
            </p>
            <h2 className="text-2xl lg:text-3xl font-bold tracking-tight text-[#09090B] dark:text-foreground mt-1">
              {slide.title}
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {slide.muhafiz && (
              <span className="rounded-full border border-[#E4E4E7] dark:border-border bg-[#F4F4F5] dark:bg-muted px-3 py-1 text-xs font-medium text-[#09090B] dark:text-foreground">
                Muhafidz: {slide.muhafiz}
              </span>
            )}
            <span className="rounded-full bg-[#E2F6D4] px-3 py-1 text-xs font-semibold text-[#336400] tabular-nums">
              {slide.totalSantri} Santri
            </span>
            <SlidePill current={slideIndex + 1} total={totalSlides} />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {slide.santri.map((s) => (
            <SantriCard
              key={s.id_santri}
              id={s.id_santri}
              nama={s.nama_santri}
              halaqah={s.nama_halaqah}
              large
            />
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-xl border border-[#E4E4E7] dark:border-border bg-white dark:bg-card p-5 sm:p-6 space-y-5">
      <div className="flex items-start justify-between gap-4 border-b border-[#E4E4E7] dark:border-border pb-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#336400] dark:text-[#7ccf00]">
            Aktivitas Terkini
          </p>
          <h2 className="text-2xl lg:text-3xl font-bold tracking-tight text-[#09090B] dark:text-foreground mt-1">
            Setoran Hafalan Terbaru
          </h2>
        </div>
        <SlidePill current={slideIndex + 1} total={totalSlides} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {slide.setoran.map((s) => (
          <div
            key={s.id_setoran}
            className="rounded-xl border border-[#E4E4E7] dark:border-border bg-[#FAFAFA] dark:bg-muted/30 p-4 flex items-center justify-between gap-4"
          >
            <div className="min-w-0 space-y-1">
              <p className="text-base lg:text-lg font-bold text-[#09090B] dark:text-foreground truncate">
                {s.nama_santri}
              </p>
              <p className="text-xs text-[#52525B] dark:text-muted-foreground truncate tabular-nums">
                {s.nama_halaqah} ·{" "}
                {s.tanggal
                  ? format(parseISO(s.tanggal), "dd MMM yyyy", { locale: idLocale })
                  : "—"}
              </p>
            </div>
            <div className="text-right shrink-0 space-y-1.5">
              <p className="text-sm lg:text-base font-bold text-[#09090B] dark:text-foreground">
                {s.surat} {s.ayat}
              </p>
              <div className="flex items-center justify-end gap-1.5">
                {s.juz != null && (
                  <span className="inline-flex items-center rounded-full bg-[#E2F6D4] px-2.5 py-0.5 text-xs font-semibold text-[#336400] tabular-nums">
                    Juz {s.juz}
                  </span>
                )}
                <span className="inline-flex items-center rounded-full border border-[#E4E4E7] dark:border-border bg-white dark:bg-card px-2.5 py-0.5 text-xs font-medium text-[#52525B] dark:text-muted-foreground">
                  {String(s.kategori || "Setoran")}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

const PublicDisplay = () => {
  const {
    slug,
    token,
    setToken,
    santriList,
    isLoading,
    isFetching: santriFetching,
    dataUpdatedAt: santriUpdatedAt,
    error,
    refreshSantri,
  } = useDisplay();

  const [searchParams, setSearchParams] = useSearchParams();
  const modeParam = searchParams.get("mode") === "tv" ? "tv" : "directory";
  const [mode, setMode] = useState<"tv" | "directory">(modeParam);
  const [search, setSearch] = useState("");
  const [halaqahFilter, setHalaqahFilter] = useState<string>("ALL");
  const [inputToken, setInputToken] = useState("");
  const [slideIndex, setSlideIndex] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const highlightsQuery = useDisplayHighlights(slug, token || undefined);
  const halaqahQuery = useHalaqahList(slug, token || undefined);
  const setoranQuery = useSetoranAll(slug, token || undefined);

  const hasAnyData =
    santriList.length > 0 ||
    (halaqahQuery.data?.length ?? 0) > 0 ||
    Boolean(highlightsQuery.data);

  const lastUpdatedAt = Math.max(
    santriUpdatedAt || 0,
    highlightsQuery.dataUpdatedAt || 0,
    halaqahQuery.dataUpdatedAt || 0,
    setoranQuery.dataUpdatedAt || 0
  );

  const anyError = Boolean(
    error || highlightsQuery.isError || halaqahQuery.isError || setoranQuery.isError
  );
  const anyFetching = Boolean(
    santriFetching ||
      highlightsQuery.isFetching ||
      halaqahQuery.isFetching ||
      setoranQuery.isFetching
  );

  const { connectionState, prefersReducedMotion } = useDisplayConnection({
    isFetching: anyFetching,
    isError: anyError,
    hasData: hasAnyData,
  });

  const [isPaused, setIsPaused] = useState(prefersReducedMotion);

  useEffect(() => {
    setMode(modeParam);
  }, [modeParam]);

  useEffect(() => {
    if (prefersReducedMotion) {
      setIsPaused(true);
    }
  }, [prefersReducedMotion]);

  const handleModeChange = (nextMode: "tv" | "directory") => {
    setMode(nextMode);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (nextMode === "tv") {
        next.set("mode", "tv");
      } else {
        next.delete("mode");
      }
      return next;
    });
  };

  const errStatus = (error as { response?: { status?: number } } | undefined)?.response?.status;
  const isAuthError = !token || errStatus === 401 || errStatus === 403;

  const slides = useMemo(
    () =>
      buildDisplaySlides({
        highlights: highlightsQuery.data,
        halaqahList: halaqahQuery.data || [],
        santriList,
        setoranList: setoranQuery.data || [],
      }),
    [highlightsQuery.data, halaqahQuery.data, santriList, setoranQuery.data]
  );

  useEffect(() => {
    if (slideIndex >= slides.length && slides.length > 0) {
      setSlideIndex(0);
    }
  }, [slideIndex, slides.length]);

  useEffect(() => {
    if (mode !== "tv" || isPaused || slides.length <= 1 || isAuthError) return;
    const timer = window.setInterval(() => {
      setSlideIndex((prev) => getNextSlideIndex(prev, slides.length, 1));
    }, ROTATION_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [mode, isPaused, slides.length, isAuthError]);

  const handleRefreshAll = useCallback(() => {
    void Promise.allSettled([
      refreshSantri(),
      highlightsQuery.refetch(),
      halaqahQuery.refetch(),
      setoranQuery.refetch(),
    ]);
  }, [refreshSantri, highlightsQuery, halaqahQuery, setoranQuery]);

  useEffect(() => {
    if (mode !== "tv" || isAuthError) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.code === "Space") {
        e.preventDefault();
        setIsPaused((p) => !p);
      } else if (e.key === "ArrowRight") {
        setSlideIndex((prev) => getNextSlideIndex(prev, slides.length, 1));
      } else if (e.key === "ArrowLeft") {
        setSlideIndex((prev) => getNextSlideIndex(prev, slides.length, -1));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mode, isAuthError, slides.length]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen?.();
      } else {
        await document.exitFullscreen?.();
      }
    } catch {
      // Fullscreen may be blocked by browser policy
    }
  };

  const uniqueHalaqahNames = useMemo(() => {
    return Array.from(
      new Set((santriList || []).map((s) => s.nama_halaqah).filter(Boolean))
    ).sort();
  }, [santriList]);

  const latestSetoranBySantri = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of setoranQuery.data || []) {
      const key = `${s.nama_santri}::${s.nama_halaqah}`;
      if (!map.has(key)) {
        const kategori = String(s.kategori || "Setoran");
        map.set(key, `${s.surat} · ${kategori}`);
      }
    }
    return map;
  }, [setoranQuery.data]);

  const filteredSantri = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (santriList || []).filter((s) => {
      if (halaqahFilter !== "ALL" && s.nama_halaqah !== halaqahFilter) return false;
      if (!q) return true;
      return (
        s?.nama_santri?.toLowerCase().includes(q) ||
        s?.nama_halaqah?.toLowerCase().includes(q)
      );
    });
  }, [santriList, search, halaqahFilter]);

  const currentSlide = slides[slideIndex];
  const nextSlide = slides.length > 1 ? slides[getNextSlideIndex(slideIndex, slides.length, 1)] : null;
  const dockProgress = slides.length > 0 ? ((slideIndex + 1) / slides.length) * 100 : 0;

  return (
    <div className="min-h-screen bg-[#FAFAFA] dark:bg-background text-[#09090B] dark:text-foreground transition-colors flex flex-col">
      <Helmet>
        <meta name="robots" content="noindex, nofollow" />
        <title>
          {highlightsQuery.data?.sekolah.nama_sekolah
            ? `Display — ${highlightsQuery.data.sekolah.nama_sekolah} | HalaqahId`
            : "Layar Informasi Tahfidz | HalaqahId"}
        </title>
      </Helmet>

      <DisplayHeader
        schoolName={highlightsQuery.data?.sekolah.nama_sekolah}
        mode={mode}
        onModeChange={!isAuthError ? handleModeChange : undefined}
        connectionState={connectionState}
        lastUpdatedAt={lastUpdatedAt}
        onRefresh={handleRefreshAll}
      />

      <main className="flex-1 px-4 md:px-8 py-6">
        <div className="mx-auto max-w-7xl space-y-5">
          {isAuthError && !isLoading ? (
            <Card className="max-w-md mx-auto border border-[#E4E4E7] dark:border-border bg-white dark:bg-card shadow-none mt-8">
              <CardHeader className="text-center pb-2">
                <div className="h-12 w-12 rounded-full bg-[#FEF2F2] text-[#991B1B] mx-auto flex items-center justify-center mb-2 border border-[#FECACA]">
                  <ShieldAlert className="h-6 w-6" aria-hidden="true" />
                </div>
                <CardTitle className="text-lg">Token Layar Kelas Diperlukan</CardTitle>
                <CardDescription className="text-xs text-[#52525B] dark:text-muted-foreground">
                  {error
                    ? "Token layar kelas tidak valid atau telah dirotasi oleh admin sekolah."
                    : "Halaman display publik ini dilindungi token keamanan. Masukkan token untuk melanjutkan."}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (inputToken.trim()) {
                      setToken(inputToken.trim());
                    }
                  }}
                  className="space-y-4"
                >
                  <Input
                    placeholder="Masukkan display token..."
                    value={inputToken}
                    onChange={(e) => setInputToken(e.target.value)}
                    className="font-mono text-center text-sm bg-white dark:bg-card border-[#E4E4E7] dark:border-border"
                    aria-label="Token layar kelas"
                  />
                  <Button
                    type="submit"
                    className="w-full bg-[#336400] hover:bg-[#285000] text-white"
                    disabled={!inputToken.trim()}
                  >
                    <Key className="w-4 h-4 mr-2" aria-hidden="true" /> Terapkan Token
                  </Button>
                </form>
              </CardContent>
            </Card>
          ) : isLoading && !hasAnyData ? (
            <SantriGridSkeleton />
          ) : error && !hasAnyData ? (
            <Card className="max-w-md mx-auto border border-[#FECACA] bg-[#FEF2F2] shadow-none mt-8">
              <CardContent className="pt-6 text-center space-y-3">
                <AlertCircle className="h-8 w-8 text-[#991B1B] mx-auto" aria-hidden="true" />
                <div>
                  <p className="font-bold text-sm text-[#991B1B]">Gagal Memuat Data Layar</p>
                  <p className="text-xs text-[#52525B] mt-1">
                    {getErrorMessage(error, "Periksa koneksi jaringan pesantren lalu coba lagi.")}
                  </p>
                </div>
                <Button variant="outline" size="sm" onClick={handleRefreshAll} className="bg-white border-[#E4E4E7]">
                  <RefreshCw className="h-3.5 w-3.5 mr-1.5" /> Coba Lagi
                </Button>
              </CardContent>
            </Card>
          ) : mode === "tv" ? (
            <div className="space-y-5">
              {currentSlide ? (
                <SlideContent
                  slide={currentSlide}
                  slideIndex={slideIndex}
                  totalSlides={slides.length}
                />
              ) : (
                <EmptyState searchQuery="" />
              )}

              {/* Bottom Ambient Control Dock */}
              {slides.length > 0 && (
                <div className="rounded-xl border border-[#E4E4E7] dark:border-border bg-white dark:bg-card px-5 py-3.5 space-y-2.5">
                  <div
                    className="h-1 w-full rounded-full bg-[#F4F4F5] dark:bg-muted overflow-hidden"
                    aria-hidden="true"
                  >
                    <div
                      className="h-full rounded-full bg-[#5EA500] transition-all duration-300"
                      style={{ width: `${dockProgress}%` }}
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-[#52525B] dark:text-muted-foreground tabular-nums truncate max-w-md">
                      Menampilkan:{" "}
                      <span className="font-medium text-[#09090B] dark:text-foreground">
                        {currentSlide?.title}
                      </span>
                      {nextSlide && (
                        <>
                          {" "}
                          · Berikutnya: {nextSlide.title} (
                          {ROTATION_INTERVAL_MS / 1000} dtk)
                        </>
                      )}
                      {isPaused ? " · Dijeda" : ""}
                    </p>

                    <div
                      className="flex items-center gap-1.5"
                      role="tablist"
                      aria-label="Pilih slide"
                    >
                      {slides.map((s, idx) => (
                        <button
                          key={s.id}
                          type="button"
                          role="tab"
                          aria-selected={idx === slideIndex}
                          aria-label={`Tampilkan slide ${idx + 1}: ${s.title}`}
                          onClick={() => setSlideIndex(idx)}
                          className={`h-2 rounded-full transition-all cursor-pointer ${
                            idx === slideIndex
                              ? "w-6 bg-[#5EA500]"
                              : "w-2 bg-[#E4E4E7] dark:bg-muted hover:bg-[#52525B]"
                          }`}
                        />
                      ))}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 rounded-lg border-[#E4E4E7] dark:border-border bg-white dark:bg-card text-xs"
                        onClick={() => setIsPaused((p) => !p)}
                        aria-label={
                          isPaused
                            ? "Lanjutkan rotasi otomatis"
                            : "Jeda rotasi otomatis"
                        }
                      >
                        {isPaused ? (
                          <>
                            <Play className="h-3.5 w-3.5 mr-1.5" /> Putar
                          </>
                        ) : (
                          <>
                            <Pause className="h-3.5 w-3.5 mr-1.5" /> Jeda
                          </>
                        )}
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-8 w-8 rounded-lg border-[#E4E4E7] dark:border-border bg-white dark:bg-card"
                        onClick={() =>
                          setSlideIndex((prev) =>
                            getNextSlideIndex(prev, slides.length, -1)
                          )
                        }
                        aria-label="Slide sebelumnya"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-8 w-8 rounded-lg border-[#E4E4E7] dark:border-border bg-white dark:bg-card"
                        onClick={() =>
                          setSlideIndex((prev) =>
                            getNextSlideIndex(prev, slides.length, 1)
                          )
                        }
                        aria-label="Slide berikutnya"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-8 w-8 rounded-lg border-[#E4E4E7] dark:border-border bg-white dark:bg-card"
                        onClick={handleRefreshAll}
                        aria-label="Segarkan data sekarang"
                      >
                        <RefreshCw
                          className={`h-3.5 w-3.5 ${anyFetching ? "animate-spin" : ""}`}
                        />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 rounded-lg border-[#E4E4E7] dark:border-border bg-white dark:bg-card text-xs"
                        onClick={() => void toggleFullscreen()}
                        aria-label={
                          isFullscreen ? "Keluar layar penuh" : "Mode layar penuh"
                        }
                      >
                        {isFullscreen ? (
                          <>
                            <Minimize2 className="h-3.5 w-3.5 mr-1.5" /> Keluar
                          </>
                        ) : (
                          <>
                            <Maximize2 className="h-3.5 w-3.5 mr-1.5" /> Layar Penuh
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {/* Compact Spotlight Strip */}
              {highlightsQuery.data && (
                <div className="rounded-xl border border-[#E4E4E7] dark:border-border bg-white dark:bg-card px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs sm:text-sm text-[#52525B] dark:text-muted-foreground tabular-nums">
                    <span className="font-semibold text-[#09090B] dark:text-foreground">
                      Bulan Ini:
                    </span>{" "}
                    {highlightsQuery.data.santri_paling_konsisten[0] && (
                      <>
                        <span className="font-semibold text-[#09090B] dark:text-foreground">
                          {highlightsQuery.data.santri_paling_konsisten[0].nama_santri}
                        </span>{" "}
                        ({highlightsQuery.data.santri_paling_konsisten[0].total_setoran} setoran)
                        {" · "}
                      </>
                    )}
                    {highlightsQuery.data.ringkasan_bulan_ini.total_juz_baru_bulan_ini} Juz Baru Selesai
                    {" · "}
                    {highlightsQuery.data.ringkasan_bulan_ini.total_setoran_bulan_ini} Total Setoran
                  </p>
                  <button
                    type="button"
                    onClick={() => handleModeChange("tv")}
                    className="text-xs font-semibold text-[#336400] dark:text-[#7ccf00] hover:underline cursor-pointer shrink-0"
                  >
                    Lihat di Mode TV →
                  </button>
                </div>
              )}

              {/* Search & Halaqah Filter Bar */}
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                <SearchBar
                  value={search}
                  onChange={setSearch}
                  resultCount={
                    search || halaqahFilter !== "ALL"
                      ? filteredSantri.length
                      : undefined
                  }
                  totalCount={santriList?.length || 0}
                />

                {uniqueHalaqahNames.length > 1 && (
                  <div
                    className="flex flex-wrap gap-1.5"
                    role="group"
                    aria-label="Filter halaqah"
                  >
                    <button
                      type="button"
                      onClick={() => setHalaqahFilter("ALL")}
                      aria-pressed={halaqahFilter === "ALL"}
                      className={`h-9 px-3.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                        halaqahFilter === "ALL"
                          ? "bg-[#09090B] text-white border-[#09090B] dark:bg-foreground dark:text-background"
                          : "bg-white dark:bg-card text-[#52525B] dark:text-muted-foreground border-[#E4E4E7] dark:border-border hover:text-[#09090B]"
                      }`}
                    >
                      Semua Halaqah
                    </button>
                    {uniqueHalaqahNames.map((name) => (
                      <button
                        key={name}
                        type="button"
                        onClick={() => setHalaqahFilter(name)}
                        aria-pressed={halaqahFilter === name}
                        className={`h-9 px-3.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                          halaqahFilter === name
                            ? "bg-[#09090B] text-white border-[#09090B] dark:bg-foreground dark:text-background font-semibold"
                            : "bg-white dark:bg-card text-[#52525B] dark:text-muted-foreground border-[#E4E4E7] dark:border-border hover:text-[#09090B]"
                        }`}
                      >
                        {name}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {filteredSantri.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {filteredSantri.map((santri) => (
                    <SantriCard
                      key={santri.id_santri}
                      id={santri.id_santri}
                      nama={santri.nama_santri}
                      halaqah={santri.nama_halaqah}
                      latestSetoranLabel={latestSetoranBySantri.get(
                        `${santri.nama_santri}::${santri.nama_halaqah}`
                      )}
                    />
                  ))}
                </div>
              ) : (
                <EmptyState searchQuery={search} />
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default PublicDisplay;
