import { useMemo, useState } from "react";
import {
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Flame,
  AlertCircle,
  Target,
  Sparkles,
  ArrowRight,
  Layers,
  Award,
  Clock,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type {
  LatihanSubMode,
  PortalActivityDay,
  PortalLearningPlan,
  PortalMurajaahQueueItem,
} from "../types";
import { formatDueStatusLabel, MISTAKE_TYPE_LABEL } from "../utils/latihanUtils";

interface PortalLearningHubProps {
  learningPlan?: PortalLearningPlan;
  isLoading: boolean;
  practicedTodaySurahs: Set<number>;
  todayPracticeStats: {
    totalSessions: number;
    lancarCount: number;
    raguCount: number;
    ulangCount: number;
  };
  onStartPractice: (target: { page: number; surahId?: number; mode?: LatihanSubMode }) => void;
}

const HEATMAP_LEVEL_CLASS = (day: PortalActivityDay): string => {
  if (day.count <= 0) return "bg-muted border-border/60";
  if (day.total_baris >= 15 || day.count >= 2) {
    return "bg-primary border-primary/80";
  }
  if (day.total_baris >= 7) {
    return "bg-primary/65 border-primary/50";
  }
  return "bg-primary/35 border-primary/30";
};

const MISTAKE_BADGE_CLASS: Record<string, string> = {
  LUPA: "border-red-300 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300",
  TAJWID: "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300",
  MAKHRAJ: "border-purple-300 bg-purple-50 text-purple-700 dark:border-purple-900/60 dark:bg-purple-950/50 dark:text-purple-300",
  HARAKAT: "border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/50 dark:text-blue-300",
  WAQAF: "border-teal-300 bg-teal-50 text-teal-700 dark:border-teal-900/60 dark:bg-teal-950/50 dark:text-teal-300",
};

const DUE_BADGE_CLASS: Record<PortalMurajaahQueueItem["due_status"], string> = {
  JATUH_TEMPO: "border-red-300 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300",
  SEGERA: "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300",
  TERJAGA: "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300",
};

export function PortalLearningHub({
  learningPlan,
  isLoading,
  practicedTodaySurahs,
  todayPracticeStats,
  onStartPractice,
}: PortalLearningHubProps) {
  const [dueFilter, setDueFilter] = useState<"ALL" | "JATUH_TEMPO" | "SEGERA" | "TERJAGA">("ALL");

  const queue = learningPlan?.murajaah_queue || [];
  const filteredQueue = useMemo(() => {
    if (dueFilter === "ALL") return queue;
    return queue.filter((item) => item.due_status === dueFilter);
  }, [queue, dueFilter]);

  const heatmapWeeks = useMemo(() => {
    const days = learningPlan?.activity_heatmap || [];
    const weeks: PortalActivityDay[][] = [];
    for (let i = 0; i < days.length; i += 7) {
      weeks.push(days.slice(i, i + 7));
    }
    return weeks;
  }, [learningPlan]);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-44 w-full rounded-xl" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
        </div>
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  const summary = learningPlan?.murajaah_summary || {
    jatuh_tempo: 0,
    segera: 0,
    terjaga: 0,
    total_aktif: 0,
  };
  const consistency = learningPlan?.consistency;
  const target = learningPlan?.target_progress;
  const focusMistakes = learningPlan?.focus_mistakes || [];
  const upcomingUjian = learningPlan?.upcoming_ujian || [];
  const milestones = learningPlan?.milestones || [];
  const topRecommendation = queue[0];

  return (
    <div className="space-y-6">
      {/* 1. Fokus Belajar Hari Ini */}
      <Card className="border-border bg-card shadow-xs">
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary shrink-0" />
                <CardTitle className="text-base sm:text-lg tracking-tight">
                  Fokus Belajar Hari Ini
                </CardTitle>
              </div>
              <CardDescription className="text-xs sm:text-sm max-w-[65ch]">
                {topRecommendation
                  ? topRecommendation.due_status === "JATUH_TEMPO"
                    ? `Prioritas utama hari ini: muraja'ah Surah ${topRecommendation.nama_surat} (${formatDueStatusLabel(topRecommendation).toLowerCase()}).`
                    : `Hafalan tetap terjaga. Rekomendasi latihan berikutnya: Surah ${topRecommendation.nama_surat}.`
                  : "Belum ada hafalan aktif di antrean. Mulai latihan mandiri dari mushaf untuk membangun ritme belajar."}
              </CardDescription>
            </div>
            {summary.jatuh_tempo > 0 && (
              <Badge
                variant="outline"
                className="self-start text-xs font-medium border-red-300 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300 shrink-0"
              >
                {summary.jatuh_tempo} jatuh tempo
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              className="gap-1.5"
              onClick={() =>
                onStartPractice({
                  page: topRecommendation?.start_page || 582,
                  surahId: topRecommendation?.id_surat,
                  mode: "mushaf",
                })
              }
            >
              <BookOpen className="h-4 w-4" />
              {topRecommendation ? "Mulai Latihan Muraja'ah" : "Buka Mushaf Latihan"}
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5"
              onClick={() =>
                onStartPractice({
                  page: topRecommendation?.start_page || 582,
                  surahId: topRecommendation?.id_surat,
                  mode: "sambung-ayat",
                })
              }
            >
              <Layers className="h-4 w-4" />
              Kuis Sambung Ayat
            </Button>
          </div>

          {/* 3 Ringkasan Kunci */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-border/60">
            <div className="rounded-lg border border-border/70 bg-muted/30 p-3 space-y-1">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Flame className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                <span>Konsistensi Belajar</span>
              </div>
              <p className="text-xl font-bold tracking-tight text-foreground">
                {consistency?.current_streak_days ?? 0}{" "}
                <span className="text-xs font-normal text-muted-foreground">hari beruntun</span>
              </p>
              <p className="text-xs text-muted-foreground">
                Terbaik 12 pekan: {consistency?.longest_streak_days ?? 0} hari · {consistency?.active_days_last_7 ?? 0}/7 aktif pekan ini
              </p>
            </div>

            <div className="rounded-lg border border-border/70 bg-muted/30 p-3 space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <Target className="h-3.5 w-3.5 text-primary" />
                  <span>{target ? target.periode_label : "Target Hafalan"}</span>
                </span>
                {target && (
                  <Badge
                    variant="outline"
                    className={cn(
                      "text-[10px] px-1.5 py-0 font-medium",
                      target.status === "TERCAPAI"
                        ? "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300"
                        : target.status === "ON_TRACK"
                          ? "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300"
                          : "border-border text-muted-foreground"
                    )}
                  >
                    {target.status === "TERCAPAI"
                      ? "Tercapai"
                      : target.status === "ON_TRACK"
                        ? "Berjalan Baik"
                        : "Perlu Dikejar"}
                  </Badge>
                )}
              </div>
              {target ? (
                <>
                  <p className="text-base font-bold tracking-tight text-foreground">
                    {target.capaian} / {target.nilai_target}{" "}
                    <span className="text-xs font-normal text-muted-foreground lowercase">
                      {target.satuan}
                    </span>
                  </p>
                  <Progress value={target.persentase} className="h-2" />
                  <p className="text-xs text-muted-foreground truncate" title={target.nama_target}>
                    {target.sisa > 0 ? `Sisa ${target.sisa} ${target.satuan.toLowerCase()} · ` : ""}
                    {target.nama_target}
                  </p>
                </>
              ) : (
                <p className="text-xs text-muted-foreground pt-1">
                  Belum ada target khusus yang ditetapkan sekolah untuk santri ini.
                </p>
              )}
            </div>

            <div className="rounded-lg border border-border/70 bg-muted/30 p-3 space-y-1">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
                <span>Latihan Mandiri Hari Ini</span>
              </div>
              <p className="text-xl font-bold tracking-tight text-foreground">
                {todayPracticeStats.totalSessions}{" "}
                <span className="text-xs font-normal text-muted-foreground">sesi</span>
              </p>
              <p className="text-xs text-muted-foreground">
                {todayPracticeStats.totalSessions > 0
                  ? `${todayPracticeStats.lancarCount} lancar · ${todayPracticeStats.raguCount} ragu · ${todayPracticeStats.ulangCount} ulang`
                  : "Tercatat lokal di perangkat santri"}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 2. Antrean Muraja'ah Terjadwal (SRS) */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold tracking-tight text-foreground">
              Antrean Muraja&apos;ah Terjadwal
            </h3>
            <p className="text-xs text-muted-foreground">
              Diurutkan otomatis berdasarkan jadwal ulang SRS dan catatan koreksi muhafiz.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "ALL", label: `Semua (${summary.total_aktif})` },
                { id: "JATUH_TEMPO", label: `Jatuh Tempo (${summary.jatuh_tempo})` },
                { id: "SEGERA", label: `Segera (${summary.segera})` },
                { id: "TERJAGA", label: `Terjaga (${summary.terjaga})` },
              ] as const
            ).map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setDueFilter(pill.id)}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                  dueFilter === pill.id
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-card text-foreground border-border hover:bg-muted"
                )}
              >
                {pill.label}
              </button>
            ))}
          </div>
        </div>

        {filteredQueue.length === 0 ? (
          <Card className="p-8 text-center shadow-xs">
            <p className="text-sm text-muted-foreground">
              {queue.length === 0
                ? "Belum ada surah di antrean muraja'ah. Progres akan muncul setelah setoran tercatat."
                : "Tidak ada surah pada filter status ini."}
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredQueue.map((item) => {
              const practicedToday = practicedTodaySurahs.has(item.id_surat);
              return (
                <Card
                  key={item.id_surat}
                  className="border-border bg-card shadow-xs flex flex-col justify-between"
                >
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="h-7 w-7 rounded-full bg-muted text-foreground text-xs font-semibold flex items-center justify-center shrink-0">
                          {item.id_surat}
                        </span>
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-foreground truncate">
                            {item.nama_surat}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {item.persentase}% hafalan · Hal. {item.start_page}
                            {item.days_since_review != null
                              ? ` · ${item.days_since_review === 0 ? "Hari ini" : `${item.days_since_review}h lalu`}`
                              : ""}
                          </p>
                        </div>
                      </div>
                      <Badge
                        variant="outline"
                        className={cn(
                          "text-[11px] font-medium shrink-0",
                          DUE_BADGE_CLASS[item.due_status]
                        )}
                      >
                        {formatDueStatusLabel(item)}
                      </Badge>
                    </div>

                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {item.rekomendasi_porsi}
                    </p>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/60">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {practicedToday && (
                          <Badge
                            variant="outline"
                            className="text-[10px] border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300 gap-1"
                          >
                            <CheckCircle2 className="h-3 w-3" />
                            Dilatih Hari Ini
                          </Badge>
                        )}
                        {item.mistake_count > 0 && (
                          <Badge variant="secondary" className="text-[10px]">
                            {item.mistake_count} catatan ayat
                          </Badge>
                        )}
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 text-xs gap-1 shrink-0"
                        onClick={() =>
                          onStartPractice({
                            page: item.start_page,
                            surahId: item.id_surat,
                            mode: "mushaf",
                          })
                        }
                      >
                        Latih di Mushaf
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. Catatan Perbaikan Ayat dari Muhafiz */}
      <Card className="border-border bg-card shadow-xs">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <CardTitle className="text-base">Catatan Perbaikan Ayat</CardTitle>
          </div>
          <CardDescription className="text-xs">
            Ayat yang perlu diperhatikan berdasarkan koreksi muhafiz dalam 90 hari terakhir.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {focusMistakes.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border bg-muted/20 p-6 text-center space-y-1">
              <CheckCircle2 className="h-6 w-6 text-primary mx-auto" />
              <p className="text-sm font-medium text-foreground">
                Tidak ada catatan kesalahan ayat baru
              </p>
              <p className="text-xs text-muted-foreground">
                Pertahankan ketelitian bacaan dan rutinitas muraja&apos;ah harian.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border/70">
              {focusMistakes.map((mistake) => (
                <div
                  key={`${mistake.id_ayat_global}:${mistake.jenis_kesalahan}`}
                  className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm text-foreground">
                        {mistake.nama_surat} : {mistake.nomor_ayat}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        Hal. {mistake.halaman}
                      </span>
                      <Badge
                        variant="outline"
                        className={cn(
                          "text-[11px] font-medium",
                          MISTAKE_BADGE_CLASS[mistake.jenis_kesalahan] || "border-border"
                        )}
                      >
                        {MISTAKE_TYPE_LABEL[mistake.jenis_kesalahan] || mistake.jenis_kesalahan}
                      </Badge>
                      {mistake.occurrence_count > 1 && (
                        <Badge variant="secondary" className="text-[10px]">
                          {mistake.occurrence_count}x tercatat
                        </Badge>
                      )}
                    </div>
                    {mistake.catatan && (
                      <p className="text-xs text-muted-foreground max-w-[65ch]">
                        {mistake.catatan}
                      </p>
                    )}
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 text-xs shrink-0 self-start sm:self-center"
                    onClick={() =>
                      onStartPractice({
                        page: mistake.halaman,
                        surahId: mistake.id_surat,
                        mode: "mushaf",
                      })
                    }
                  >
                    Latih Halaman {mistake.halaman}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 4. Kalender Konsistensi 12 Pekan (84 Hari) */}
      <Card className="border-border bg-card shadow-xs">
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base">Kalender Konsistensi 12 Pekan</CardTitle>
              <CardDescription className="text-xs">
                Aktif {consistency?.active_days_last_30 ?? 0} hari dalam 30 hari terakhir ·{" "}
                {consistency?.total_baris_30d ?? 0} baris tercatat
              </CardDescription>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <span>Kosong</span>
              <span className="h-3 w-3 rounded-[3px] border bg-muted border-border/60" />
              <span className="h-3 w-3 rounded-[3px] border bg-primary/35 border-primary/30" />
              <span className="h-3 w-3 rounded-[3px] border bg-primary/65 border-primary/50" />
              <span className="h-3 w-3 rounded-[3px] border bg-primary border-primary/80" />
              <span>Padat</span>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto pb-1">
            <div
              className="grid grid-flow-col gap-1.5 min-w-[320px]"
              role="img"
              aria-label="Kalender konsistensi setoran 84 hari terakhir"
            >
              {heatmapWeeks.map((week, weekIdx) => (
                <div key={weekIdx} className="grid grid-rows-7 gap-1.5">
                  {week.map((day) => {
                    const label = `${day.date}: ${day.count} setoran, ${day.total_baris} baris`;
                    return (
                      <div
                        key={day.date}
                        title={label}
                        aria-label={label}
                        className={cn(
                          "h-4 w-4 sm:h-5 sm:w-5 rounded-[4px] border transition-colors",
                          HEATMAP_LEVEL_CLASS(day)
                        )}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 5. Jadwal Ujian Mendatang & Pencapaian (Milestones) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="border-border bg-card shadow-xs">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-primary" />
              <CardTitle className="text-base">Jadwal Ujian Mendatang</CardTitle>
            </div>
            <CardDescription className="text-xs">
              Persiapkan diri sebelum hari ujian tiba.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {upcomingUjian.length === 0 ? (
              <p className="text-xs text-muted-foreground py-4 text-center">
                Belum ada jadwal ujian aktif dalam waktu dekat.
              </p>
            ) : (
              upcomingUjian.map((ujian) => (
                <div
                  key={ujian.id_jadwal}
                  className="rounded-lg border border-border/70 bg-muted/20 p-3 flex items-center justify-between gap-3"
                >
                  <div className="space-y-0.5 min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">
                      {ujian.judul_jadwal}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {new Date(ujian.tanggal_ujian).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                      {ujian.tipe_ujian && <Badge variant="outline" className="text-[10px]">{ujian.tipe_ujian}</Badge>}
                    </div>
                  </div>
                  <div className="text-right shrink-0 space-y-1">
                    <p className="text-xs font-semibold text-foreground">
                      {ujian.days_until === 0 ? "Hari ini" : `${ujian.days_until} hari lagi`}
                    </p>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 px-2 text-xs text-primary"
                      onClick={() =>
                        onStartPractice({
                          page: topRecommendation?.start_page || 582,
                          surahId: topRecommendation?.id_surat,
                          mode: "sambung-ayat",
                        })
                      }
                    >
                      Latihan
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="border-border bg-card shadow-xs">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-primary" />
              <CardTitle className="text-base">Tonggak Pencapaian</CardTitle>
            </div>
            <CardDescription className="text-xs">
              Apresiasi sederhana atas konsistensi menghafal dan muraja&apos;ah.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {milestones.map((ms) => (
                <div
                  key={ms.code}
                  className={cn(
                    "rounded-lg border p-3 space-y-1",
                    ms.achieved
                      ? "border-primary/40 bg-primary/5"
                      : "border-border/70 bg-muted/20"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-foreground">
                      {ms.title}
                    </span>
                    {ms.achieved ? (
                      <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
                    ) : (
                      <span className="text-[11px] font-mono text-muted-foreground shrink-0">
                        {ms.current}/{ms.target}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-snug">
                    {ms.description}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
