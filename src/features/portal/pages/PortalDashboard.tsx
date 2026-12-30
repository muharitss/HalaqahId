import { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  BookOpen,
  History,
  CalendarCheck,
  Award,
  Target,
  Users,
  Sparkles,
  FileText,
  Megaphone,
  ShieldCheck,
  ScrollText,
  GraduationCap,
  Repeat,
} from "lucide-react";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import { usePortal } from "../hooks/usePortal";
import {
  PortalLayout,
  PortalProgressView,
  PortalSetoranHistory,
  PortalAbsensiView,
  PortalUjianView,
  PortalLearningHub,
  PortalLatihanMandiri,
} from "../components";
import type { LatihanSubMode, PracticeLaunchTarget, SelfPracticeSession } from "../types";
import {
  getPracticedSurahIdsToday,
  getTodayPracticeStats,
  loadPracticeSessions,
  recordPracticeSession,
} from "../utils/selfPracticeStorage";

export function PortalDashboard() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("belajar");
  const [practiceTarget, setPracticeTarget] = useState<PracticeLaunchTarget>({
    page: 582,
    mode: "mushaf",
    nonce: 0,
  });
  const [practiceSessions, setPracticeSessions] = useState<SelfPracticeSession[]>([]);

  const {
    session,
    isAuthenticated,
    isLoadingSession,
    santri,
    isLoadingSantri,
    progress,
    isLoadingProgress,
    setoran,
    isLoadingSetoran,
    setoranPage,
    setSetoranPage,
    absensi,
    isLoadingAbsensi,
    absensiPage,
    setAbsensiPage,
    ujian,
    isLoadingUjian,
    rapor = [],
    isLoadingRapor,
    ijazah = [],
    isLoadingIjazah,
    pengumuman = [],
    isLoadingPengumuman,
    learningPlan,
    isLoadingLearningPlan,
  } = usePortal();

  const currentSantriName = santri?.nama_santri || session?.santri.nama_santri;
  const currentNis = santri?.nomor_induk_santri || session?.santri.nomor_induk_santri;
  const schoolSlug = slug || session?.sekolah.slug || "default";
  const practiceScopeKey = `${schoolSlug}:${currentNis || session?.santri.id_santri || "anon"}`;

  useEffect(() => {
    setPracticeSessions(loadPracticeSessions(practiceScopeKey));
  }, [practiceScopeKey]);

  const practicedTodaySurahs = useMemo(
    () => getPracticedSurahIdsToday(practiceSessions),
    [practiceSessions]
  );
  const todayPracticeStats = useMemo(
    () => getTodayPracticeStats(practiceSessions),
    [practiceSessions]
  );

  const handleRecordPractice = (
    entry: Omit<SelfPracticeSession, "id" | "completed_at">
  ) => {
    const updated = recordPracticeSession(practiceScopeKey, entry);
    setPracticeSessions(updated);
  };

  const handleStartPractice = (target: {
    page: number;
    surahId?: number;
    mode?: LatihanSubMode;
  }) => {
    setPracticeTarget((prev) => ({
      page: target.page,
      surahId: target.surahId,
      mode: target.mode || "mushaf",
      nonce: prev.nonce + 1,
    }));
    setActiveTab("latihan");
  };

  // Guard: if unauthenticated, redirect to portal login
  useEffect(() => {
    if (!isLoadingSession && !isAuthenticated) {
      const redirectSlug = slug || "demo";
      navigate(`/${redirectSlug}/portal`, { replace: true });
    }
  }, [isLoadingSession, isAuthenticated, slug, navigate]);

  if (isLoadingSession) {
    return (
      <div className="min-h-screen bg-muted/30 flex items-center justify-center p-4">
        <div className="space-y-3 w-full max-w-md text-center">
          <Skeleton className="h-10 w-10 rounded-full mx-auto" />
          <Skeleton className="h-6 w-48 mx-auto" />
          <Skeleton className="h-4 w-64 mx-auto" />
        </div>
      </div>
    );
  }

  const halaqahName = santri?.halaqah?.name_halaqah || santri?.halaqah?.nama_halaqah;
  const targetHafalan = santri?.target?.nama_target;
  const waliName = session?.wali.nama_wali;
  const hubunganWali = session?.wali.hubungan;

  return (
    <PortalLayout
      schoolSlug={slug || session?.sekolah.slug}
      santriName={currentSantriName}
      nis={currentNis}
    >
      <div className="space-y-6">
        {/* Student Profile Overview Banner */}
        <Card className="bg-card border-border/80 shadow-2xs overflow-hidden">
          <CardContent className="p-4 sm:p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-bold tracking-tight text-foreground">
                    {isLoadingSantri ? <Skeleton className="h-6 w-40 inline-block" /> : currentSantriName}
                  </h2>
                  <Badge variant="outline" className="text-xs font-semibold">
                    NIS: {currentNis}
                  </Badge>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground pt-1">
                  {halaqahName && (
                    <div className="flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-primary" />
                      <span>Halaqah: <strong className="text-foreground">{halaqahName}</strong></span>
                    </div>
                  )}

                  {targetHafalan && (
                    <div className="flex items-center gap-1.5">
                      <Target className="h-3.5 w-3.5 text-emerald-600" />
                      <span>Target: <strong className="text-foreground">{targetHafalan}</strong></span>
                    </div>
                  )}

                  {waliName && (
                    <div className="flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                      <span>
                        Wali: <strong className="text-foreground">{waliName}</strong> ({hubunganWali})
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tab Navigation & Content */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full space-y-4">
          <TabsList className="flex w-full overflow-x-auto sm:flex-wrap h-auto p-1 bg-muted rounded-xl gap-1 justify-start">
            <TabsTrigger
              value="belajar"
              className="py-2 text-xs font-semibold data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-xs rounded-lg flex items-center gap-1.5 shrink-0"
            >
              <GraduationCap className="h-3.5 w-3.5" />
              <span>Belajar</span>
            </TabsTrigger>

            <TabsTrigger
              value="latihan"
              className="py-2 text-xs font-semibold data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-xs rounded-lg flex items-center gap-1.5 shrink-0"
            >
              <Repeat className="h-3.5 w-3.5" />
              <span>Latihan</span>
            </TabsTrigger>

            <TabsTrigger
              value="progress"
              className="py-2 text-xs font-semibold data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-xs rounded-lg flex items-center gap-1.5 shrink-0"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Progress</span>
            </TabsTrigger>

            <TabsTrigger
              value="setoran"
              className="py-2 text-xs font-semibold data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-xs rounded-lg flex items-center gap-1.5 shrink-0"
            >
              <History className="h-3.5 w-3.5" />
              <span>Setoran</span>
            </TabsTrigger>

            <TabsTrigger
              value="absensi"
              className="py-2 text-xs font-semibold data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-xs rounded-lg flex items-center gap-1.5 shrink-0"
            >
              <CalendarCheck className="h-3.5 w-3.5" />
              <span>Absensi</span>
            </TabsTrigger>

            <TabsTrigger
              value="ujian"
              className="py-2 text-xs font-semibold data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-xs rounded-lg flex items-center gap-1.5 shrink-0"
            >
              <Award className="h-3.5 w-3.5" />
              <span>Ujian</span>
            </TabsTrigger>

            <TabsTrigger
              value="rapor"
              className="py-2 text-xs font-semibold data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-xs rounded-lg flex items-center gap-1.5 shrink-0"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Rapor</span>
            </TabsTrigger>

            <TabsTrigger
              value="ijazah"
              className="py-2 text-xs font-semibold data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-xs rounded-lg flex items-center gap-1.5 shrink-0"
            >
              <ScrollText className="h-3.5 w-3.5" />
              <span>Ijazah</span>
            </TabsTrigger>

            <TabsTrigger
              value="pengumuman"
              className="py-2 text-xs font-semibold data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-xs rounded-lg flex items-center gap-1.5 shrink-0"
            >
              <Megaphone className="h-3.5 w-3.5" />
              <span>Info</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="belajar" className="mt-0 focus-visible:outline-hidden">
            <PortalLearningHub
              learningPlan={learningPlan}
              isLoading={isLoadingLearningPlan}
              practicedTodaySurahs={practicedTodaySurahs}
              todayPracticeStats={todayPracticeStats}
              onStartPractice={handleStartPractice}
            />
          </TabsContent>

          <TabsContent value="latihan" className="mt-0 focus-visible:outline-hidden">
            <PortalLatihanMandiri
              initialPage={practiceTarget.page}
              initialSurahId={practiceTarget.surahId}
              initialSubMode={practiceTarget.mode}
              launchNonce={practiceTarget.nonce}
              focusMistakes={learningPlan?.focus_mistakes || []}
              murajaahQueue={learningPlan?.murajaah_queue || []}
              progress={progress}
              practiceSessions={practiceSessions}
              onRecordSession={handleRecordPractice}
            />
          </TabsContent>

          <TabsContent value="progress" className="mt-0 focus-visible:outline-hidden">
            <PortalProgressView
              progress={progress}
              isLoading={isLoadingProgress}
              onPracticeSurah={(surahId, page) =>
                handleStartPractice({ page, surahId, mode: "mushaf" })
              }
            />
          </TabsContent>

          <TabsContent value="setoran" className="mt-0 focus-visible:outline-hidden">
            <PortalSetoranHistory
              data={setoran}
              isLoading={isLoadingSetoran}
              page={setoranPage}
              onPageChange={setSetoranPage}
              onPracticePage={(page, surahId) =>
                handleStartPractice({ page, surahId, mode: "mushaf" })
              }
            />
          </TabsContent>

          <TabsContent value="absensi" className="mt-0 focus-visible:outline-hidden">
            <PortalAbsensiView
              data={absensi}
              isLoading={isLoadingAbsensi}
              page={absensiPage}
              onPageChange={setAbsensiPage}
            />
          </TabsContent>

          <TabsContent value="ujian" className="mt-0 focus-visible:outline-hidden">
            <PortalUjianView
              data={ujian}
              isLoading={isLoadingUjian}
            />
          </TabsContent>

          <TabsContent value="rapor" className="mt-0 focus-visible:outline-hidden space-y-3">
            {isLoadingRapor ? (
              <Skeleton className="h-28 w-full rounded-xl" />
            ) : rapor.length === 0 ? (
              <Card className="p-10 text-center text-xs text-muted-foreground">
                Belum ada rapor yang dipublikasikan.
              </Card>
            ) : (
              rapor.map((item) => (
                <Card key={item.id_rapor}>
                  <CardContent className="p-4 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <h4 className="font-semibold text-sm">{item.judul}</h4>
                      {item.semester?.nama && <Badge variant="secondary">{item.semester.nama}</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Periode: {new Date(item.periode_awal).toLocaleDateString("id-ID")} –{" "}
                      {new Date(item.periode_akhir).toLocaleDateString("id-ID")}
                    </p>
                    {item.catatan_muhafiz && (
                      <p className="text-xs pt-1">Catatan Muhafiz: {item.catatan_muhafiz}</p>
                    )}
                    {item.catatan_wali && (
                      <p className="text-xs text-muted-foreground">Catatan Wali: {item.catatan_wali}</p>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          <TabsContent value="ijazah" className="mt-0 focus-visible:outline-hidden space-y-3">
            {isLoadingIjazah ? (
              <Skeleton className="h-28 w-full rounded-xl" />
            ) : ijazah.length === 0 ? (
              <Card className="p-10 text-center text-xs text-muted-foreground">
                Belum ada ijazah tahfidz yang diterbitkan.
              </Card>
            ) : (
              ijazah.map((item) => (
                <Card key={item.id_ijazah}>
                  <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-semibold text-sm">{item.nomor_ijazah}</span>
                        <Badge>{item.total_juz} Juz</Badge>
                        <Badge variant="outline">{item.predikat}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Diterbitkan {new Date(item.tanggal_diterbitkan).toLocaleDateString("id-ID")}
                        {item.penandatangan?.name ? ` · ${item.penandatangan.name}` : ""}
                      </p>
                    </div>
                    <Button asChild size="sm" variant="outline" className="shrink-0">
                      <Link to={`/ijazah/verify?nomor=${encodeURIComponent(item.nomor_ijazah)}`}>
                        <ShieldCheck className="h-3.5 w-3.5 mr-1.5" />
                        Verifikasi
                      </Link>
                    </Button>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          <TabsContent value="pengumuman" className="mt-0 focus-visible:outline-hidden space-y-3">
            {isLoadingPengumuman ? (
              <Skeleton className="h-28 w-full rounded-xl" />
            ) : pengumuman.length === 0 ? (
              <Card className="p-10 text-center text-xs text-muted-foreground">
                Belum ada pengumuman aktif dari lembaga.
              </Card>
            ) : (
              pengumuman.map((item) => (
                <Card key={item.id_pengumuman}>
                  <CardContent className="p-4 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <h4 className="font-semibold text-sm">{item.judul}</h4>
                      <Badge variant={item.prioritas === "URGENT" ? "destructive" : "secondary"}>
                        {item.prioritas}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground whitespace-pre-wrap">{item.isi}</p>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>
        </Tabs>
      </div>
    </PortalLayout>
  );
}

export default PortalDashboard;
