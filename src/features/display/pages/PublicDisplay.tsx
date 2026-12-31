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
import { Badge } from "@/components/ui/badge";
import {
  Users,
  BookOpen,
  GraduationCap,
  Key,
  ShieldAlert,
  AlertCircle,
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  Award,
  Flame,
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
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {Array.from({ length: 9 }).map((_, i) => (
        <div
          key={i}
          className="rounded-xl border border-border bg-card p-4 flex items-center gap-3.5"
        >
          <Skeleton className="h-10 w-10 rounded-lg shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}

function SlideContent({ slide }: { slide: DisplaySlide }) {
  if (slide.type === "highlights") {
    const { highlights } = slide;
    const bulanLabel =
      MONTH_NAMES[(highlights.periode.bulan || 1) - 1] || "";

    return (
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border pb-4">
          <div>
            <p className="text-sm font-medium text-muted-foreground">
              Sorotan Bulan {bulanLabel} {highlights.periode.tahun}
            </p>
            <h2 className="text-3xl lg:text-5xl font-bold tracking-tight text-foreground mt-1">
              Apresiasi &amp; Capaian Tahfidz
            </h2>
          </div>
          <div className="flex flex-wrap gap-4 tabular-nums">
            <div className="rounded-lg border border-border bg-card px-4 py-2.5 shadow-sm">
              <p className="text-xs text-muted-foreground">Total Setoran</p>
              <p className="text-2xl lg:text-3xl font-bold text-foreground">
                {highlights.ringkasan_bulan_ini.total_setoran_bulan_ini}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-card px-4 py-2.5 shadow-sm">
              <p className="text-xs text-muted-foreground">Santri Aktif Setor</p>
              <p className="text-2xl lg:text-3xl font-bold text-foreground">
                {highlights.ringkasan_bulan_ini.total_santri_aktif_setor}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-card px-4 py-2.5 shadow-sm">
              <p className="text-xs text-muted-foreground">Capaian Juz Baru</p>
              <p className="text-2xl lg:text-3xl font-bold text-foreground">
                {highlights.ringkasan_bulan_ini.total_juz_baru_bulan_ini}
              </p>
            </div>
          </div>
        </div>

        {/* Asymmetric 2-column layout (Quiet Classroom) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-7 border-border bg-card shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-xl lg:text-2xl flex items-center gap-2">
                <Flame className="h-5 w-5 text-primary" aria-hidden="true" />
                Santri Paling Konsisten
              </CardTitle>
              <CardDescription className="text-sm">
                Berdasarkan jumlah hari aktif setoran bulan ini
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {highlights.santri_paling_konsisten.length === 0 ? (
                <p className="text-base text-muted-foreground py-8 text-center">
                  Belum ada catatan setoran pada bulan ini.
                </p>
              ) : (
                highlights.santri_paling_konsisten.map((s, idx) => (
                  <div
                    key={s.id_santri}
                    className="flex items-center justify-between gap-4 rounded-lg border border-border bg-background px-4 py-3.5"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <span
                        className={`h-10 w-10 rounded-full flex items-center justify-center text-base font-bold tabular-nums shrink-0 ${
                          idx === 0
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-foreground border border-border"
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xl lg:text-2xl font-semibold text-foreground truncate">
                          {s.nama_santri}
                        </p>
                        <p className="text-sm text-muted-foreground truncate">
                          {s.nama_halaqah}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0 tabular-nums">
                      <p className="text-xl lg:text-2xl font-bold text-foreground">
                        {s.hari_aktif} hari
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {s.total_setoran} setoran
                      </p>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card className="lg:col-span-5 border-border bg-card shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-xl lg:text-2xl flex items-center gap-2">
                <Award className="h-5 w-5 text-primary" aria-hidden="true" />
                Pencapaian Juz Baru
              </CardTitle>
              <CardDescription className="text-sm">
                Santri yang mulai memasuki juz hafalan baru
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {highlights.capaian_juz_baru.length === 0 ? (
                <p className="text-base text-muted-foreground py-8 text-center">
                  Belum ada pencapaian juz baru bulan ini.
                </p>
              ) : (
                highlights.capaian_juz_baru.map((item) => (
                  <div
                    key={`${item.id_santri}-${item.juz}`}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="text-lg lg:text-xl font-semibold text-foreground truncate">
                        {item.nama_santri}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {item.nama_halaqah} ·{" "}
                        {format(parseISO(item.tanggal_tercapai), "dd MMM yyyy", {
                          locale: idLocale,
                        })}
                      </p>
                    </div>
                    <Badge className="text-sm font-semibold px-3 py-1 tabular-nums shrink-0">
                      Juz {item.juz}
                    </Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (slide.type === "halaqah") {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-border pb-4">
          <div>
            <p className="text-sm font-medium text-muted-foreground">
              Kelompok Halaqah{" "}
              {slide.totalPages > 1 ? `· Halaman ${slide.page} dari ${slide.totalPages}` : ""}
            </p>
            <h2 className="text-3xl lg:text-5xl font-bold tracking-tight text-foreground mt-1">
              {slide.title}
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-sm lg:text-base">
            {slide.muhafiz && (
              <span className="rounded-md border border-border bg-card px-3 py-1.5 font-medium text-foreground">
                Muhafidz: {slide.muhafiz}
              </span>
            )}
            <Badge variant="secondary" className="text-sm lg:text-base px-3 py-1.5 tabular-nums">
              {slide.totalSantri} Santri
            </Badge>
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
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-4">
        <p className="text-sm font-medium text-muted-foreground">Aktivitas Terkini</p>
        <h2 className="text-3xl lg:text-5xl font-bold tracking-tight text-foreground mt-1">
          Setoran Hafalan Terbaru
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {slide.setoran.map((s) => (
          <Card key={s.id_setoran} className="border-border bg-card shadow-sm">
            <CardContent className="p-4 lg:p-5 flex items-center justify-between gap-4">
              <div className="min-w-0 space-y-1">
                <p className="text-xl lg:text-2xl font-semibold text-foreground truncate">
                  {s.nama_santri}
                </p>
                <p className="text-sm lg:text-base text-muted-foreground truncate">
                  {s.nama_halaqah} ·{" "}
                  {s.tanggal
                    ? format(parseISO(s.tanggal), "dd MMM yyyy", { locale: idLocale })
                    : "—"}
                </p>
              </div>
              <div className="text-right shrink-0 space-y-1">
                <p className="text-lg lg:text-xl font-semibold text-foreground">
                  {s.surat} {s.ayat}
                </p>
                <div className="flex items-center justify-end gap-1.5">
                  {s.juz != null && (
                    <Badge variant="secondary" className="text-xs font-medium tabular-nums">
                      Juz {s.juz}
                    </Badge>
                  )}
                  <Badge variant="outline" className="text-xs font-medium">
                    {String(s.kategori || "Setoran")}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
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

  const filteredSantri = useMemo(() => {
    return (santriList || []).filter((s) => {
      if (halaqahFilter !== "ALL" && s.nama_halaqah !== halaqahFilter) return false;
      if (!search.trim()) return true;
      return s?.nama_santri?.toLowerCase().includes(search.toLowerCase());
    });
  }, [santriList, search, halaqahFilter]);

  const currentSlide = slides[slideIndex];

  return (
    <div className="min-h-screen bg-background text-foreground transition-colors flex flex-col">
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

      <main className="flex-1 px-4 md:px-8 py-6 md:py-8">
        <div className={`mx-auto ${mode === "tv" ? "max-w-7xl" : "max-w-5xl"} space-y-6`}>
          {isAuthError && !isLoading ? (
            <Card className="max-w-md mx-auto border border-border shadow-sm mt-8">
              <CardHeader className="text-center pb-2">
                <div className="h-12 w-12 rounded-full bg-destructive/10 text-destructive mx-auto flex items-center justify-center mb-2">
                  <ShieldAlert className="h-6 w-6" aria-hidden="true" />
                </div>
                <CardTitle className="text-lg">Token Layar Kelas Diperlukan</CardTitle>
                <CardDescription className="text-xs">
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
                    className="font-mono text-center text-sm"
                    aria-label="Token layar kelas"
                  />
                  <Button type="submit" className="w-full" disabled={!inputToken.trim()}>
                    <Key className="w-4 h-4 mr-2" aria-hidden="true" /> Terapkan Token
                  </Button>
                </form>
              </CardContent>
            </Card>
          ) : isLoading && !hasAnyData ? (
            <SantriGridSkeleton />
          ) : error && !hasAnyData ? (
            <Card className="max-w-md mx-auto border border-destructive/40 shadow-sm mt-8">
              <CardContent className="pt-6 text-center space-y-3">
                <AlertCircle className="h-8 w-8 text-destructive mx-auto" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-sm">Gagal Memuat Data Layar</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {getErrorMessage(error, "Periksa koneksi jaringan pesantren lalu coba lagi.")}
                  </p>
                </div>
                <Button variant="outline" size="sm" onClick={handleRefreshAll}>
                  <RefreshCw className="h-3.5 w-3.5 mr-1.5" /> Coba Lagi
                </Button>
              </CardContent>
            </Card>
          ) : mode === "tv" ? (
            <div className="space-y-6">
              {currentSlide ? (
                <SlideContent slide={currentSlide} />
              ) : (
                <EmptyState searchQuery="" />
              )}

              {/* TV Controls Footer */}
              {slides.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-4">
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setIsPaused((p) => !p)}
                      aria-label={isPaused ? "Lanjutkan rotasi otomatis" : "Jeda rotasi otomatis"}
                    >
                      {isPaused ? (
                        <>
                          <Play className="h-4 w-4 mr-1.5" /> Putar
                        </>
                      ) : (
                        <>
                          <Pause className="h-4 w-4 mr-1.5" /> Jeda
                        </>
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-9 w-9"
                      onClick={() =>
                        setSlideIndex((prev) => getNextSlideIndex(prev, slides.length, -1))
                      }
                      aria-label="Slide sebelumnya"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-9 w-9"
                      onClick={() =>
                        setSlideIndex((prev) => getNextSlideIndex(prev, slides.length, 1))
                      }
                      aria-label="Slide berikutnya"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                    <span className="text-xs text-muted-foreground tabular-nums ml-1">
                      {slideIndex + 1} / {slides.length}
                      {!isPaused ? " · Otomatis" : " · Dijeda"}
                    </span>
                  </div>

                  {/* Slide dots */}
                  <div className="flex items-center gap-1.5" role="tablist" aria-label="Pilih slide">
                    {slides.map((s, idx) => (
                      <button
                        key={s.id}
                        type="button"
                        role="tab"
                        aria-selected={idx === slideIndex}
                        aria-label={`Tampilkan slide ${idx + 1}: ${s.title}`}
                        onClick={() => setSlideIndex(idx)}
                        className={`h-2.5 rounded-full transition-all cursor-pointer ${
                          idx === slideIndex
                            ? "w-7 bg-primary"
                            : "w-2.5 bg-muted-foreground/30 hover:bg-muted-foreground/50"
                        }`}
                      />
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleRefreshAll}
                      aria-label="Segarkan data sekarang"
                    >
                      <RefreshCw
                        className={`h-4 w-4 mr-1.5 ${anyFetching ? "animate-spin" : ""}`}
                      />
                      Segarkan
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void toggleFullscreen()}
                      aria-label={isFullscreen ? "Keluar layar penuh" : "Mode layar penuh"}
                    >
                      {isFullscreen ? (
                        <>
                          <Minimize2 className="h-4 w-4 mr-1.5" /> Keluar
                        </>
                      ) : (
                        <>
                          <Maximize2 className="h-4 w-4 mr-1.5" /> Layar Penuh
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-4">
                <div>
                  <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground">
                    Direktori Santri
                  </h1>
                  <p className="text-sm text-muted-foreground mt-1">
                    Cari dan buka profil progres hafalan serta riwayat kehadiran santri.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3 tabular-nums">
                  <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs">
                    <Users className="h-4 w-4 text-primary" aria-hidden="true" />
                    <span className="font-semibold">{santriList.length}</span>
                    <span className="text-muted-foreground">Santri</span>
                  </div>
                  <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs">
                    <BookOpen className="h-4 w-4 text-primary" aria-hidden="true" />
                    <span className="font-semibold">{uniqueHalaqahNames.length}</span>
                    <span className="text-muted-foreground">Halaqah</span>
                  </div>
                </div>
              </div>

              {/* Compact Monthly Highlight Strip */}
              {highlightsQuery.data &&
                (highlightsQuery.data.santri_paling_konsisten.length > 0 ||
                  highlightsQuery.data.capaian_juz_baru.length > 0) && (
                  <Card className="border-border bg-card shadow-sm">
                    <CardContent className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <p className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                          <GraduationCap className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                          Sorotan Bulan Ini
                        </p>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                          {highlightsQuery.data.santri_paling_konsisten[0] && (
                            <span>
                              Paling konsisten:{" "}
                              <strong className="text-foreground">
                                {highlightsQuery.data.santri_paling_konsisten[0].nama_santri}
                              </strong>{" "}
                              <span className="text-muted-foreground tabular-nums">
                                ({highlightsQuery.data.santri_paling_konsisten[0].hari_aktif} hari)
                              </span>
                            </span>
                          )}
                          {highlightsQuery.data.capaian_juz_baru[0] && (
                            <span>
                              Juz baru:{" "}
                              <strong className="text-foreground">
                                {highlightsQuery.data.capaian_juz_baru[0].nama_santri}
                              </strong>{" "}
                              <Badge variant="secondary" className="ml-1 text-xs">
                                Juz {highlightsQuery.data.capaian_juz_baru[0].juz}
                              </Badge>
                            </span>
                          )}
                        </div>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleModeChange("tv")}
                        className="shrink-0"
                      >
                        Buka Mode TV
                      </Button>
                    </CardContent>
                  </Card>
                )}

              <div className="space-y-3">
                <SearchBar
                  value={search}
                  onChange={setSearch}
                  resultCount={search || halaqahFilter !== "ALL" ? filteredSantri.length : undefined}
                  totalCount={santriList?.length || 0}
                />

                {uniqueHalaqahNames.length > 1 && (
                  <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter halaqah">
                    <Button
                      variant={halaqahFilter === "ALL" ? "default" : "outline"}
                      size="sm"
                      className="h-7 text-xs"
                      onClick={() => setHalaqahFilter("ALL")}
                    >
                      Semua Halaqah
                    </Button>
                    {uniqueHalaqahNames.map((name) => (
                      <Button
                        key={name}
                        variant={halaqahFilter === name ? "default" : "outline"}
                        size="sm"
                        className="h-7 text-xs"
                        onClick={() => setHalaqahFilter(name)}
                      >
                        {name}
                      </Button>
                    ))}
                  </div>
                )}
              </div>

              {filteredSantri.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {filteredSantri.map((santri) => (
                    <SantriCard
                      key={santri.id_santri}
                      id={santri.id_santri}
                      nama={santri.nama_santri}
                      halaqah={santri.nama_halaqah}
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
