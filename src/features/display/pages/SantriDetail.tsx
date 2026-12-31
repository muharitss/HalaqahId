import { useState } from "react";
import { Helmet } from "react-helmet-async";
import { useSearchParams } from "react-router-dom";
import { useSantriDetail } from "../hooks/useSantriDetail";
import { useDisplayConnection } from "../hooks/useDisplayConnection";
import { Skeleton } from "@/components/ui/skeleton";
import { SantriDetailHeader } from "../components/santri-detail/SantriDetailHeader";
import { ProfileCard } from "../components/santri-detail/ProfileCard";
import { StatistikKehadiran } from "../components/santri-detail/StatistikKehadiran";
import { RekapHarian } from "../components/santri-detail/RekapHarian";
import { RiwayatSetoran } from "../components/santri-detail/RiwayatSetoran";
import { AlertCircle, Key, ShieldAlert } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function DetailSkeleton() {
  return (
    <div className="min-h-screen bg-background text-foreground transition-colors duration-300">
      {/* Header skeleton */}
      <div className="sticky top-0 z-50 px-4 md:px-8 py-3 bg-background/80 backdrop-blur-xl border-b border-border/50">
        <div className="mx-auto max-w-5xl flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Skeleton className="h-9 w-9 rounded-lg" />
            <Skeleton className="h-4 w-24" />
          </div>
          <Skeleton className="h-9 w-9 rounded-lg" />
        </div>
      </div>

      <main className="px-4 md:px-8 py-6 md:py-10">
        <div className="mx-auto max-w-5xl space-y-6">
          {/* Profile skeleton */}
          <Card className="border border-border/60 bg-card overflow-hidden shadow-sm">
            <div className="h-24 bg-muted/30" />
            <CardContent className="px-5 pb-5 -mt-10">
              <div className="flex flex-col sm:flex-row sm:items-end gap-4 mb-5">
                <Skeleton className="h-20 w-20 rounded-xl" />
                <div className="flex-1 space-y-2 pb-0.5">
                  <Skeleton className="h-6 w-48" />
                  <div className="flex gap-2">
                    <Skeleton className="h-5 w-24 rounded-md" />
                    <Skeleton className="h-5 w-20 rounded-md" />
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Skeleton className="h-16 rounded-lg" />
                <Skeleton className="h-16 rounded-lg" />
              </div>
            </CardContent>
          </Card>

          {/* Charts skeleton */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <Card className="border border-border/60 bg-card shadow-sm p-6">
              <Skeleton className="h-4 w-32 mb-4" />
              <Skeleton className="h-[200px] w-full rounded-lg" />
            </Card>
            <Card className="border border-border/60 bg-card shadow-sm p-6 lg:col-span-2">
              <div className="flex justify-between mb-4">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-8 w-32 rounded-md" />
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {Array.from({ length: 35 }).map((_, i) => (
                  <Skeleton key={i} className="h-9 rounded-lg" />
                ))}
              </div>
            </Card>
          </div>

          {/* Table skeleton */}
          <Card className="border border-border/60 bg-card shadow-sm p-6">
            <Skeleton className="h-4 w-40 mb-4" />
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full mb-2 rounded-md" />
            ))}
          </Card>
        </div>
      </main>
    </div>
  );
}

const SantriDetail = () => {
  const {
    id,
    data,
    loading,
    isFetching,
    dataUpdatedAt,
    isError,
    error,
    isAuthError,
    setToken,
    viewDate,
    setViewDate,
    daysInMonth,
    chartData,
    refetch,
  } = useSantriDetail();
  const [searchParams, setSearchParams] = useSearchParams();
  const tvMode = searchParams.get("mode") === "tv";
  const [inputToken, setInputToken] = useState("");
  const { connectionState } = useDisplayConnection({
    isFetching: Boolean(isFetching),
    isError: Boolean(isError),
    hasData: Boolean(data),
  });

  const toggleTvMode = () => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (tvMode) next.delete("mode");
      else next.set("mode", "tv");
      return next;
    });
  };

  if (loading) {
    return <DetailSkeleton />;
  }

  if (isAuthError) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4">
        <Helmet>
          <meta name="robots" content="noindex, nofollow" />
        </Helmet>
        <Card className="max-w-md w-full border border-border/60 shadow-md">
          <CardHeader className="text-center pb-2">
            <div className="h-12 w-12 rounded-full bg-destructive/10 text-destructive mx-auto flex items-center justify-center mb-2">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <CardTitle className="text-lg">Token Layar Kelas Diperlukan / Tidak Valid</CardTitle>
            <CardDescription className="text-xs">
              Akses detail santri dilindungi token keamanan. Masukkan token layar kelas untuk melihat data.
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
              <div className="space-y-1.5">
                <Input
                  placeholder="Masukkan display token..."
                  value={inputToken}
                  onChange={(e) => setInputToken(e.target.value)}
                  className="font-mono text-center text-sm"
                />
              </div>
              <Button type="submit" className="w-full" disabled={!inputToken.trim()}>
                <Key className="w-4 h-4 mr-2" /> Terapkan Token
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4">
        <Helmet>
          <meta name="robots" content="noindex, nofollow" />
        </Helmet>
        <Card className="max-w-sm w-full border border-border/60 shadow-sm">
          <CardContent className="pt-6 flex flex-col items-center text-center space-y-4">
            <div className="h-14 w-14 rounded-2xl bg-destructive/10 flex items-center justify-center">
              <AlertCircle className="h-7 w-7 text-destructive" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground mb-1">Terjadi Kesalahan</h3>
              <p className="text-sm text-muted-foreground">{error}</p>
            </div>
            <Button onClick={() => refetch()} variant="outline" size="sm">
              Coba Lagi
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4">
        <Helmet>
          <meta name="robots" content="noindex, nofollow" />
        </Helmet>
        <Card className="max-w-sm w-full border border-border/60 shadow-sm">
          <CardContent className="pt-6 flex flex-col items-center text-center space-y-3">
            <div className="h-14 w-14 rounded-2xl bg-muted/60 flex items-center justify-center">
              <AlertCircle className="h-7 w-7 text-muted-foreground/50" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground mb-1">Data Tidak Ditemukan</h3>
              <p className="text-sm text-muted-foreground">Santri dengan ID {id} tidak ditemukan.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] dark:bg-background text-[#09090B] dark:text-foreground transition-colors">
      <Helmet>
        <meta name="robots" content="noindex, nofollow" />
        <title>{data.profil.nama_santri} — Layar Tahfidz | HalaqahId</title>
      </Helmet>
      <SantriDetailHeader
        santriName={data.profil.nama_santri}
        tvMode={tvMode}
        onToggleTvMode={toggleTvMode}
        connectionState={connectionState}
        lastUpdatedAt={dataUpdatedAt}
        onRefresh={() => void refetch()}
      />

      <main className="px-4 md:px-8 py-6">
        <div className={`mx-auto ${tvMode ? "max-w-7xl" : "max-w-6xl"} space-y-5`}>
          <ProfileCard
            nama={data.profil.nama_santri}
            halaqah={data.profil.nama_halaqah}
            target={data.profil.target}
            muhafiz={data.profil.nama_muhafiz}
            totalHadir={data.statistik_bulanan?.total_hadir}
            totalSetoran={data.statistik_bulanan?.total_setoran}
            tvMode={tvMode}
          />

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
            <RekapHarian
              daysInMonth={daysInMonth}
              riwayatAbsensi={data.riwayat_absensi}
              isLoading={false}
              viewDate={viewDate}
              onViewDateChange={setViewDate}
            />
            <RiwayatSetoran data={data.riwayat_setoran} tvMode={tvMode} />
          </div>

          <StatistikKehadiran data={chartData} />
        </div>
      </main>
    </div>
  );
};

export default SantriDetail;
