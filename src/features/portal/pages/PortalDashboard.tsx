import { useEffect, useState } from "react";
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
} from "../components";

export function PortalDashboard() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("progress");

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
  } = usePortal();

  // Guard: if unauthenticated, redirect to portal login
  useEffect(() => {
    if (!isLoadingSession && !isAuthenticated) {
      const redirectSlug = slug || "demo";
      navigate(`/${redirectSlug}/portal`, { replace: true });
    }
  }, [isLoadingSession, isAuthenticated, slug, navigate]);

  if (isLoadingSession) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="space-y-3 w-full max-w-md text-center">
          <Skeleton className="h-10 w-10 rounded-full mx-auto" />
          <Skeleton className="h-6 w-48 mx-auto" />
          <Skeleton className="h-4 w-64 mx-auto" />
        </div>
      </div>
    );
  }

  const currentSantriName = santri?.nama_santri || session?.santri.nama_santri;
  const currentNis = santri?.nomor_induk_santri || session?.santri.nomor_induk_santri;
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
          <TabsList className="flex flex-wrap sm:grid sm:grid-cols-7 w-full h-auto p-1 bg-muted rounded-xl gap-1">
            <TabsTrigger
              value="progress"
              className="py-2 text-xs font-semibold data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-xs rounded-lg flex items-center gap-1.5"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Progress</span>
            </TabsTrigger>

            <TabsTrigger
              value="setoran"
              className="py-2 text-xs font-semibold data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-xs rounded-lg flex items-center gap-1.5"
            >
              <History className="h-3.5 w-3.5" />
              <span>Setoran</span>
            </TabsTrigger>

            <TabsTrigger
              value="absensi"
              className="py-2 text-xs font-semibold data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-xs rounded-lg flex items-center gap-1.5"
            >
              <CalendarCheck className="h-3.5 w-3.5" />
              <span>Absensi</span>
            </TabsTrigger>

            <TabsTrigger
              value="ujian"
              className="py-2 text-xs font-semibold data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-xs rounded-lg flex items-center gap-1.5"
            >
              <Award className="h-3.5 w-3.5" />
              <span>Ujian</span>
            </TabsTrigger>

            <TabsTrigger
              value="rapor"
              className="py-2 text-xs font-semibold data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-xs rounded-lg flex items-center gap-1.5"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Rapor</span>
            </TabsTrigger>

            <TabsTrigger
              value="ijazah"
              className="py-2 text-xs font-semibold data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-xs rounded-lg flex items-center gap-1.5"
            >
              <ScrollText className="h-3.5 w-3.5" />
              <span>Ijazah</span>
            </TabsTrigger>

            <TabsTrigger
              value="pengumuman"
              className="py-2 text-xs font-semibold data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-xs rounded-lg flex items-center gap-1.5"
            >
              <Megaphone className="h-3.5 w-3.5" />
              <span>Info</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="progress" className="mt-0 focus-visible:outline-hidden">
            <PortalProgressView
              progress={progress}
              isLoading={isLoadingProgress}
            />
          </TabsContent>

          <TabsContent value="setoran" className="mt-0 focus-visible:outline-hidden">
            <PortalSetoranHistory
              data={setoran}
              isLoading={isLoadingSetoran}
              page={setoranPage}
              onPageChange={setSetoranPage}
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
