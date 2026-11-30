import React, { useState, useEffect, useCallback } from "react";
import { Link, useParams } from "react-router-dom";
import axiosClient from "@/lib/axiosClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ThemeToggle } from "@/components/custom/theme/ThemeToggle";
import {
  BookOpen,
  CalendarCheck,
  GraduationCap,
  Award,
  Megaphone,
  FileText,
  LogOut,
  CheckCircle2,
  ArrowLeft,
  Loader2,
  Pin,
} from "lucide-react";

const formatDate = (val?: string | null) => {
  if (!val) return "-";
  try {
    return new Date(val).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return val;
  }
};

export const PortalWaliPage: React.FC = () => {
  const { slug: routeSlug } = useParams<{ slug?: string }>();
  const [step, setStep] = useState<"CHECKING" | "REQUEST" | "VERIFY" | "DASHBOARD">("CHECKING");
  const [slug, setSlug] = useState(routeSlug || "");
  const [nis, setNis] = useState("");
  const [nomorTelepon, setNomorTelepon] = useState("");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Dashboard data
  const [santriProfile, setSantriProfile] = useState<any>(null);
  const [waliInfo, setWaliInfo] = useState<any>(null);
  const [progressData, setProgressData] = useState<any>(null);
  const [setoranList, setSetoranList] = useState<any[]>([]);
  const [setoranPage, setSetoranPage] = useState(1);
  const [setoranPagination, setSetoranPagination] = useState<any>(null);
  const [absensiData, setAbsensiData] = useState<{ data: any[]; summary: any }>({ data: [], summary: {} });
  const [ujianList, setUjianList] = useState<any[]>([]);
  const [raporList, setRaporList] = useState<any[]>([]);
  const [selectedRapor, setSelectedRapor] = useState<any>(null);
  const [ijazahList, setIjazahList] = useState<any[]>([]);
  const [pengumumanList, setPengumumanList] = useState<any[]>([]);
  const [loadingTab, setLoadingTab] = useState(false);

  useEffect(() => {
    if (routeSlug) setSlug(routeSlug);
  }, [routeSlug]);

  const loadAllDashboardData = useCallback(async (page = 1) => {
    setLoadingTab(true);
    try {
      const [progRes, setRes, absRes, ujiRes, rapRes, ijzRes, pengRes] = await Promise.allSettled([
        axiosClient.get("/portal/progress"),
        axiosClient.get("/portal/setoran", { params: { page, limit: 15 } }),
        axiosClient.get("/portal/absensi", { params: { page: 1, limit: 30 } }),
        axiosClient.get("/portal/ujian"),
        axiosClient.get("/portal/rapor"),
        axiosClient.get("/portal/ijazah"),
        axiosClient.get("/portal/pengumuman"),
      ]);

      if (progRes.status === "fulfilled") setProgressData(progRes.value.data?.data);
      if (setRes.status === "fulfilled") {
        setSetoranList(setRes.value.data?.data || []);
        setSetoranPagination(setRes.value.data?.pagination || null);
      }
      if (absRes.status === "fulfilled") {
        setAbsensiData(absRes.value.data?.data || { data: [], summary: {} });
      }
      if (ujiRes.status === "fulfilled") setUjianList(ujiRes.value.data?.data || []);
      if (rapRes.status === "fulfilled") setRaporList(rapRes.value.data?.data || []);
      if (ijzRes.status === "fulfilled") setIjazahList(ijzRes.value.data?.data || []);
      if (pengRes.status === "fulfilled") setPengumumanList(pengRes.value.data?.data || []);
    } finally {
      setLoadingTab(false);
    }
  }, []);

  // Silent session restoration via HttpOnly portal_session cookie on refresh
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await axiosClient.get("/portal/santri");
        if (!mounted) return;
        const santri = res.data?.data;
        if (santri) {
          setSantriProfile(santri);
          if (Array.isArray(santri.wali) && santri.wali[0]) {
            setWaliInfo(santri.wali[0]);
          }
          setStep("DASHBOARD");
          await loadAllDashboardData(1);
          return;
        }
      } catch {
        // No active cookie session
      }
      if (mounted) setStep("REQUEST");
    })();
    return () => {
      mounted = false;
    };
  }, [loadAllDashboardData]);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await axiosClient.post("/portal/otp/request", {
        slug: slug.trim(),
        nis: nis.trim(),
        nomor_telepon: nomorTelepon.trim(),
      });
      setStep("VERIFY");
    } catch (err: any) {
      setError(err?.response?.data?.message || "Gagal mengirim OTP");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await axiosClient.post("/portal/otp/verify", {
        slug: slug.trim(),
        nis: nis.trim(),
        otp: otp.trim(),
      });
      const verified = res.data?.data || res.data;
      setWaliInfo(verified?.wali || null);
      const profileRes = await axiosClient.get("/portal/santri");
      setSantriProfile(profileRes.data?.data || verified?.santri);
      setStep("DASHBOARD");
      await loadAllDashboardData(1);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Kode OTP tidak valid");
    } finally {
      setLoading(false);
    }
  };

  const handlePageSetoran = async (nextPage: number) => {
    setSetoranPage(nextPage);
    try {
      const res = await axiosClient.get("/portal/setoran", { params: { page: nextPage, limit: 15 } });
      setSetoranList(res.data?.data || []);
      setSetoranPagination(res.data?.pagination || null);
    } catch {}
  };

  const handleViewDetailRapor = async (idRapor: number) => {
    try {
      const res = await axiosClient.get(`/portal/rapor/${idRapor}`);
      setSelectedRapor(res.data?.data || null);
    } catch {}
  };

  const handleLogout = async () => {
    try {
      await axiosClient.post("/portal/logout");
    } catch {}
    setSantriProfile(null);
    setWaliInfo(null);
    setOtp("");
    setStep("REQUEST");
  };

  if (step === "CHECKING") {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm">Memeriksa sesi Portal Wali...</p>
        </div>
      </div>
    );
  }

  if (step !== "DASHBOARD") {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-4 relative">
        <div className="absolute top-4 left-4 right-4 flex items-center justify-between max-w-5xl mx-auto">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-4 w-4" /> Beranda
          </Link>
          <ThemeToggle />
        </div>

        <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-sm space-y-6">
          <div className="space-y-1 text-center">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary mb-2">
              <GraduationCap className="h-6 w-6" />
            </div>
            <h1 className="text-2xl font-bold">Portal Wali Santri</h1>
            <p className="text-sm text-muted-foreground">
              Pantau perkembangan hafalan, kehadiran, dan rapor putra/putri Anda secara aman via OTP WhatsApp.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg bg-destructive/10 border border-destructive/30 p-3 text-sm text-destructive"
            >
              {error}
            </div>
          )}

          {step === "REQUEST" && (
            <form onSubmit={handleRequestOtp} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Slug Sekolah / Pesantren</label>
                <Input
                  name="slug"
                  placeholder="contoh: al-hikmah"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Nomor Induk Santri (NIS)</label>
                <Input
                  name="nis"
                  placeholder="contoh: 20260001"
                  value={nis}
                  onChange={(e) => setNis(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Nomor WhatsApp Wali</label>
                <Input
                  name="nomor_telepon"
                  placeholder="contoh: 081234567890"
                  value={nomorTelepon}
                  onChange={(e) => setNomorTelepon(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Mengirim OTP..." : "Kirim Kode OTP WhatsApp"}
              </Button>
            </form>
          )}

          {step === "VERIFY" && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="rounded-lg bg-muted/40 p-3 text-xs text-muted-foreground">
                Kode OTP 6 digit telah dikirimkan ke nomor WhatsApp terdaftar untuk NIS <strong>{nis}</strong>.
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Kode OTP 6 Digit</label>
                <Input
                  name="otp"
                  placeholder="123456"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  required
                  className="text-center font-mono text-lg tracking-widest"
                />
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setError(null);
                    setStep("REQUEST");
                  }}
                  disabled={loading}
                >
                  Kembali
                </Button>
                <Button type="submit" className="flex-1" disabled={loading}>
                  {loading ? "Memverifikasi..." : "Verifikasi & Masuk Portal"}
                </Button>
              </div>
            </form>
          )}
        </div>
      </div>
    );
  }

  const summary = progressData?.summary || {};
  const daftarProgress = progressData?.daftar_progress || [];
  const absSummary = absensiData?.summary || {};

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {santriProfile?.sekolah?.logo_url ? (
              <img
                src={santriProfile.sekolah.logo_url}
                alt={santriProfile.sekolah.nama_sekolah}
                className="h-9 w-9 rounded-lg object-contain bg-white border p-0.5 shrink-0"
              />
            ) : (
              <div className="h-9 w-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <BookOpen className="h-5 w-5" />
              </div>
            )}
            <div className="min-w-0">
              <h1 className="font-bold text-sm sm:text-base truncate">
                {santriProfile?.sekolah?.nama_sekolah || "Portal Wali Santri"}
              </h1>
              <p className="text-xs text-muted-foreground truncate">
                Wali: {waliInfo?.nama_wali || "-"} ({waliInfo?.hubungan || "Wali"})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggle />
            <Button variant="outline" size="sm" onClick={handleLogout} className="text-destructive">
              <LogOut className="h-4 w-4 sm:mr-1.5" />
              <span className="hidden sm:inline">Keluar</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-4 md:p-6 space-y-6">
        {/* Santri Identity Banner */}
        <Card className="border bg-card shadow-sm">
          <CardContent className="pt-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl md:text-2xl font-bold">{santriProfile?.nama_santri}</h2>
                {santriProfile?.nomor_induk_santri && (
                  <Badge variant="outline" className="font-mono">
                    NIS: {santriProfile.nomor_induk_santri}
                  </Badge>
                )}
              </div>
              <p className="text-sm text-muted-foreground">
                Halaqah: <strong>{santriProfile?.halaqah?.name_halaqah || santriProfile?.halaqah?.nama_halaqah || "-"}</strong>
                {santriProfile?.target && (
                  <>
                    {" • "}Target: <strong>{santriProfile.target.nama_target}</strong>
                  </>
                )}
              </p>
            </div>

            <div className="w-full md:w-64 space-y-1.5">
              <div className="flex justify-between text-xs font-medium">
                <span>Capaian Al-Qur'an</span>
                <span className="font-bold text-primary">{summary.persentase_keseluruhan ?? 0}%</span>
              </div>
              <Progress value={summary.persentase_keseluruhan ?? 0} className="h-2.5" />
            </div>
          </CardContent>
        </Card>

        {/* Tabs Navigation */}
        <Tabs defaultValue="progres" className="w-full space-y-4">
          <TabsList className="flex w-full overflow-x-auto justify-start h-auto p-1 bg-muted/50">
            <TabsTrigger value="progres" className="gap-1.5 text-xs sm:text-sm">
              <BookOpen className="h-4 w-4" /> Progres
            </TabsTrigger>
            <TabsTrigger value="setoran" className="gap-1.5 text-xs sm:text-sm">
              <CheckCircle2 className="h-4 w-4" /> Setoran
            </TabsTrigger>
            <TabsTrigger value="absensi" className="gap-1.5 text-xs sm:text-sm">
              <CalendarCheck className="h-4 w-4" /> Absensi
            </TabsTrigger>
            <TabsTrigger value="ujian" className="gap-1.5 text-xs sm:text-sm">
              <GraduationCap className="h-4 w-4" /> Ujian
            </TabsTrigger>
            <TabsTrigger value="rapor" className="gap-1.5 text-xs sm:text-sm">
              <FileText className="h-4 w-4" /> Rapor
            </TabsTrigger>
            <TabsTrigger value="ijazah" className="gap-1.5 text-xs sm:text-sm">
              <Award className="h-4 w-4" /> Ijazah
            </TabsTrigger>
            <TabsTrigger value="pengumuman" className="gap-1.5 text-xs sm:text-sm">
              <Megaphone className="h-4 w-4" /> Pengumuman
              {pengumumanList.length > 0 && (
                <Badge variant="secondary" className="ml-1 h-4 px-1.5 text-[10px]">
                  {pengumumanList.length}
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>

          {loadingTab && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground py-2">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Memuat data portal...
            </div>
          )}

          {/* TAB 1: PROGRES */}
          <TabsContent value="progres" className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Card><CardContent className="pt-4"><p className="text-xs text-muted-foreground">Juz Selesai</p><p className="text-2xl font-bold">{summary.total_juz_selesai ?? 0}</p></CardContent></Card>
              <Card><CardContent className="pt-4"><p className="text-xs text-muted-foreground">Halaman Selesai</p><p className="text-2xl font-bold">{summary.total_halaman_selesai ?? 0}</p></CardContent></Card>
              <Card><CardContent className="pt-4"><p className="text-xs text-muted-foreground">Surat Lancar/Selesai</p><p className="text-2xl font-bold">{summary.total_surat_selesai ?? 0}</p></CardContent></Card>
              <Card><CardContent className="pt-4"><p className="text-xs text-muted-foreground">Total Ayat Ziyadah</p><p className="text-2xl font-bold">{summary.total_ayat_selesai ?? 0}</p></CardContent></Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Rincian Progres per Surah</CardTitle>
                <CardDescription>Daftar surah yang sedang atau telah disetorkan</CardDescription>
              </CardHeader>
              <CardContent>
                {daftarProgress.length === 0 ? (
                  <p className="text-sm text-muted-foreground italic">Belum ada catatan progres surah.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                    {daftarProgress.map((p: any) => (
                      <div key={p.id_progress} className="rounded-lg border p-3 flex items-center justify-between gap-2">
                        <div>
                          <p className="font-semibold text-sm">{p.surat?.nama_latin || p.surah?.nama_latin || `Surah ${p.id_surah}`}</p>
                          <p className="text-xs text-muted-foreground">
                            Ayat terakhir: {p.ayat_terakhir ?? 0} • Setoran: {formatDate(p.last_setoran)}
                          </p>
                        </div>
                        <Badge variant={p.status === "LANCAR" || p.status === "SELESAI" ? "default" : "secondary"}>
                          {p.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 2: SETORAN */}
          <TabsContent value="setoran" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Riwayat Setoran Hafalan</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {setoranList.length === 0 ? (
                  <p className="text-sm text-muted-foreground italic">Belum ada riwayat setoran.</p>
                ) : (
                  <div className="space-y-2.5">
                    {setoranList.map((s: any) => (
                      <div key={s.id_setoran} className="rounded-lg border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-sm">
                              {s.start_surat_nama || `Surah ${s.start_surat_id}`} : {s.start_ayat}
                              {(s.end_surat_id !== s.start_surat_id || s.end_ayat !== s.start_ayat) && (
                                <> s/d {s.end_surat_nama || `Surah ${s.end_surat_id}`} : {s.end_ayat}</>
                              )}
                            </span>
                            <Badge variant="outline" className="text-[11px]">
                              {s.kategori?.nama_kategori || s.kategori_setoran || "Setoran"}
                            </Badge>
                            {s.predikat && <Badge>{s.predikat}</Badge>}
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {formatDate(s.tanggal_setoran)} • Juz {s.start_juz || "-"} • Muhafiz: {s.muhafiz?.name || "-"}
                          </p>
                          {s.catatan && <p className="text-xs italic text-muted-foreground">"{s.catatan}"</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {setoranPagination && setoranPagination.total_pages > 1 && (
                  <div className="flex justify-between items-center pt-2">
                    <span className="text-xs text-muted-foreground">
                      Halaman {setoranPage} dari {setoranPagination.total_pages}
                    </span>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" disabled={setoranPage <= 1} onClick={() => handlePageSetoran(setoranPage - 1)}>
                        Sebelumnya
                      </Button>
                      <Button variant="outline" size="sm" disabled={setoranPage >= setoranPagination.total_pages} onClick={() => handlePageSetoran(setoranPage + 1)}>
                        Selanjutnya
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 3: ABSENSI */}
          <TabsContent value="absensi" className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Card><CardContent className="pt-4"><p className="text-xs text-muted-foreground">Hadir</p><p className="text-2xl font-bold text-emerald-600">{absSummary.hadir ?? 0}</p></CardContent></Card>
              <Card><CardContent className="pt-4"><p className="text-xs text-muted-foreground">Izin</p><p className="text-2xl font-bold text-blue-600">{absSummary.izin ?? 0}</p></CardContent></Card>
              <Card><CardContent className="pt-4"><p className="text-xs text-muted-foreground">Sakit</p><p className="text-2xl font-bold text-amber-600">{absSummary.sakit ?? 0}</p></CardContent></Card>
              <Card><CardContent className="pt-4"><p className="text-xs text-muted-foreground">Alfa</p><p className="text-2xl font-bold text-destructive">{absSummary.alfa ?? 0}</p></CardContent></Card>
            </div>
            <Card>
              <CardHeader><CardTitle className="text-base">Catatan Kehadiran Terbaru</CardTitle></CardHeader>
              <CardContent>
                {absensiData.data?.length === 0 ? (
                  <p className="text-sm text-muted-foreground italic">Belum ada data kehadiran.</p>
                ) : (
                  <div className="space-y-2">
                    {absensiData.data.map((a: any) => (
                      <div key={a.id_absensi} className="rounded-lg border p-3 flex items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-medium">{formatDate(a.tanggal)}</p>
                          <p className="text-xs text-muted-foreground">
                            {a.sesi?.nama_sesi || "Sesi Reguler"} {a.keterangan ? `• ${a.keterangan}` : ""}
                          </p>
                        </div>
                        <Badge variant={a.status === "HADIR" ? "default" : a.status === "ALFA" ? "destructive" : "secondary"}>
                          {a.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 4: UJIAN */}
          <TabsContent value="ujian" className="space-y-4">
            <Card>
              <CardHeader><CardTitle className="text-base">Hasil Evaluasi & Ujian</CardTitle></CardHeader>
              <CardContent>
                {ujianList.length === 0 ? (
                  <p className="text-sm text-muted-foreground italic">Belum ada hasil ujian tercatat.</p>
                ) : (
                  <div className="space-y-3">
                    {ujianList.map((u: any) => (
                      <div key={u.id_hasil} className="rounded-lg border p-4 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h4 className="font-semibold text-sm">{u.jadwal?.judul_jadwal || "Ujian Tahfidz"}</h4>
                            <p className="text-xs text-muted-foreground">
                              {formatDate(u.jadwal?.tanggal_ujian || u.created_at)} • Penguji: {u.muhafiz?.name || "-"}
                            </p>
                          </div>
                          <div className="text-right">
                            <span className="text-lg font-bold text-primary">{u.nilai_akhir}</span>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <Badge variant={u.is_lulus ? "default" : "destructive"}>
                                {u.is_lulus ? "LULUS" : "REMEDIAL"}
                              </Badge>
                              <Badge variant="outline">{u.predikat}</Badge>
                            </div>
                          </div>
                        </div>
                        {u.catatan && <p className="text-xs text-muted-foreground italic">{u.catatan}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 5: RAPOR */}
          <TabsContent value="rapor" className="space-y-4">
            <Card>
              <CardHeader><CardTitle className="text-base">Rapor Resmi Santri</CardTitle></CardHeader>
              <CardContent>
                {raporList.length === 0 ? (
                  <p className="text-sm text-muted-foreground italic">Belum ada rapor yang dipublikasikan.</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {raporList.map((r: any) => {
                      const snapshot = r.data_snapshot || {};
                      const avgScore =
                        snapshot.rata_rata_nilai?.nilai_keseluruhan ??
                        snapshot.rata_rata_nilai?.nilai_setoran ??
                        snapshot.rata_rata_nilai?.rata_taqwim ??
                        r.rata_rata_nilai;
                      return (
                        <div key={r.id_rapor} className="rounded-lg border p-4 flex items-center justify-between gap-3">
                          <div>
                            <h4 className="font-semibold text-sm">
                              {r.judul || `${r.tahun_ajaran?.nama || "Tahun Ajaran"} — ${r.semester?.nama || "Rapor"}`}
                            </h4>
                            <p className="text-xs text-muted-foreground">
                              {formatDate(r.periode_awal)} s/d {formatDate(r.periode_akhir)} • Rata-rata: {avgScore ?? "-"}
                              {snapshot.rata_rata_nilai?.predikat ? ` (${snapshot.rata_rata_nilai.predikat})` : ""}
                            </p>
                          </div>
                          <Button size="sm" variant="outline" onClick={() => handleViewDetailRapor(r.id_rapor)}>
                            Lihat Rapor
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 6: IJAZAH */}
          <TabsContent value="ijazah" className="space-y-4">
            <Card>
              <CardHeader><CardTitle className="text-base">Sertifikat & Ijazah Hafalan</CardTitle></CardHeader>
              <CardContent>
                {ijazahList.length === 0 ? (
                  <p className="text-sm text-muted-foreground italic">Belum ada ijazah hafalan yang diterbitkan.</p>
                ) : (
                  <div className="space-y-3">
                    {ijazahList.map((ij: any) => (
                      <div key={ij.id_ijazah} className="rounded-lg border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm">
                              {ij.predikat ? `Syahadah / Ijazah Tahfidz (${ij.predikat})` : "Syahadah / Ijazah Tahfidz"}
                            </span>
                            <Badge variant="outline" className="font-mono text-xs">{ij.nomor_ijazah}</Badge>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            Diterbitkan: {formatDate(ij.tanggal_diterbitkan)} • Penandatangan: {ij.penandatangan?.name || "-"} • Juz: {ij.total_juz ?? ij.jumlah_juz ?? "-"}
                          </p>
                        </div>
                        <Button size="sm" variant="secondary" asChild>
                          <Link to={`/ijazah/verify/${encodeURIComponent(ij.nomor_ijazah)}`}>
                            Verifikasi Keaslian
                          </Link>
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 7: PENGUMUMAN */}
          <TabsContent value="pengumuman" className="space-y-4">
            <Card>
              <CardHeader><CardTitle className="text-base">Pengumuman Sekolah & Halaqah</CardTitle></CardHeader>
              <CardContent>
                {pengumumanList.length === 0 ? (
                  <p className="text-sm text-muted-foreground italic">Belum ada pengumuman aktif saat ini.</p>
                ) : (
                  <div className="space-y-3">
                    {pengumumanList.map((p: any) => (
                      <div key={p.id_pengumuman} className="rounded-lg border p-4 space-y-1.5">
                        <div className="flex items-center gap-2">
                          {p.is_pinned && <Pin className="h-3.5 w-3.5 text-primary" />}
                          <h4 className="font-semibold text-sm">{p.judul}</h4>
                          <Badge variant="outline" className="text-[10px] ml-auto">{p.prioritas || "NORMAL"}</Badge>
                        </div>
                        <p className="text-sm text-muted-foreground whitespace-pre-line">{p.isi}</p>
                        <p className="text-[11px] text-muted-foreground pt-1">
                          Oleh {p.creator?.name || "Admin Sekolah"} • {formatDate(p.created_at)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      {/* Dialog Detail Rapor */}
      <Dialog open={!!selectedRapor} onOpenChange={(open) => !open && setSelectedRapor(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{selectedRapor?.judul || "Detail Rapor Hafalan"}</DialogTitle>
          </DialogHeader>
          {selectedRapor && (() => {
            const snap = selectedRapor.data_snapshot || {};
            const totalSetoran = snap.total_setoran_periode?.jumlah_setoran ?? selectedRapor.total_setoran ?? 0;
            const totalHalaman = snap.total_setoran_periode?.total_halaman ?? selectedRapor.total_halaman ?? 0;
            const kehadiranPct = snap.kehadiran?.persentase_kehadiran ?? selectedRapor.persentase_kehadiran ?? 0;
            const nilaiRata =
              snap.rata_rata_nilai?.nilai_keseluruhan ??
              snap.rata_rata_nilai?.nilai_setoran ??
              snap.rata_rata_nilai?.rata_taqwim ??
              selectedRapor.rata_rata_nilai ??
              "-";
            const predikat = snap.rata_rata_nilai?.predikat;
            return (
              <div className="space-y-3 text-sm">
                <div className="grid grid-cols-2 gap-2 rounded-lg bg-muted/40 p-3 text-xs">
                  <div><span className="text-muted-foreground">Santri:</span> <strong>{selectedRapor.santri?.nama_santri}</strong></div>
                  <div><span className="text-muted-foreground">NIS:</span> <strong className="font-mono">{selectedRapor.santri?.nomor_induk_santri}</strong></div>
                  <div><span className="text-muted-foreground">Total Setoran:</span> <strong>{totalSetoran}</strong></div>
                  <div><span className="text-muted-foreground">Total Halaman:</span> <strong>{totalHalaman}</strong></div>
                  <div><span className="text-muted-foreground">Kehadiran:</span> <strong>{kehadiranPct}%</strong></div>
                  <div>
                    <span className="text-muted-foreground">Nilai Rata-rata:</span>{" "}
                    <strong>{nilaiRata}{predikat ? ` (${predikat})` : ""}</strong>
                  </div>
                </div>
                {selectedRapor.catatan_muhafiz && (
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground mb-1">Catatan Muhafiz / Kepala:</p>
                    <p className="rounded-md border p-3 text-xs leading-relaxed whitespace-pre-line">{selectedRapor.catatan_muhafiz}</p>
                  </div>
                )}
              </div>
            );
          })()}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PortalWaliPage;
