import {
  ArrowLeft,
  RotateCcw,
  User,
  Home,
  Loader2,
  Building2,
  AlertCircle,
  GraduationCap,
  Calendar,
  WifiOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useOnlineStatus } from "../hooks/useOnlineStatus";
import {
  TRASH_RETENTION_DAYS,
  getTrashRetentionInfo,
  useTrashSection,
} from "../hooks/useTrashSection";

function getInitials(name?: string | null): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function TrashTableSkeleton({ columns = 4 }: { columns?: number }) {
  return (
    <div className="rounded-lg border border-border overflow-hidden">
      <div
        className="bg-muted/40 px-4 py-3 border-b border-border grid gap-4"
        style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: columns }).map((_, idx) => (
          <Skeleton key={idx} className="h-3.5 w-20" />
        ))}
      </div>
      <div className="divide-y divide-border">
        {[1, 2, 3, 4].map((row) => (
          <div
            key={row}
            className="px-4 py-3.5 grid gap-4 items-center"
            style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: columns }).map((_, colIdx) => (
              <Skeleton
                key={colIdx}
                className={
                  colIdx === columns - 1
                    ? "h-8 w-24 rounded-md ml-auto"
                    : "h-4 w-3/4"
                }
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function RetentionBadge({ deletedAt }: { deletedAt?: string | null }) {
  const info = getTrashRetentionInfo(deletedAt);
  if (!info) {
    return <span className="text-xs text-muted-foreground">—</span>;
  }

  return (
    <Badge
      variant={info.daysRemaining === 0 ? "destructive" : "secondary"}
      className={`text-[11px] tabular-nums whitespace-nowrap ${
        info.daysRemaining > 0 && info.isUrgent
          ? "bg-amber-500/10 text-amber-800 dark:text-amber-300 border border-amber-500/30"
          : ""
      }`}
    >
      {info.remainingLabel}
    </Badge>
  );
}

function DeletedDateCell({ deletedAt }: { deletedAt?: string | null }) {
  const info = getTrashRetentionInfo(deletedAt);
  return (
    <span className="text-xs text-muted-foreground whitespace-nowrap tabular-nums">
      {info ? info.deletedDateLabel : "—"}
    </span>
  );
}

function EmptyTrashBox({ message }: { message: string }) {
  return (
    <div className="text-center py-14 px-4 text-sm text-muted-foreground border border-dashed border-border rounded-xl">
      {message}
    </div>
  );
}

function CountPill({ count, hidden }: { count: number; hidden?: boolean }) {
  if (hidden) return null;
  return (
    <Badge variant="secondary" className="ml-1 px-1.5 py-0 text-[11px] tabular-nums">
      {count}
    </Badge>
  );
}

export default function TrashPage() {
  const isOnline = useOnlineStatus();
  const {
    navigate,
    isSuperadmin,
    canManageUjian,
    basePath,
    activeTab,
    setActiveTab,
    loading,
    error,
    refetch,
    processingKey,
    counts,
    deletedHalaqah,
    deletedMuhafiz,
    deletedSchools,
    deletedUjianTemplates,
    deletedUjianSchedules,
    handleRestoreHalaqah,
    handleRestoreMuhafiz,
    handleRestoreSchool,
    handleRestoreUjianTemplate,
    handleRestoreUjianSchedule,
  } = useTrashSection();

  return (
    <div className="w-full space-y-6 pb-20 md:pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-5">
        <div className="flex items-start gap-3 min-w-0">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => navigate(basePath)}
            className="rounded-xl h-9 w-9 shrink-0 bg-card hover:bg-muted shadow-xs mt-0.5"
            title="Kembali ke Pengaturan"
            aria-label="Kembali ke Pengaturan"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Button>
          <div className="min-w-0 space-y-1">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              Tempat Sampah
            </h1>
            <p className="text-sm text-muted-foreground max-w-[65ch]">
              Pulihkan data entitas yang dihapus sementara sebelum melewati masa retensi {TRASH_RETENTION_DAYS} hari.
            </p>
          </div>
        </div>
      </div>

      {/* Offline Banner */}
      {!isOnline && (
        <div
          role="status"
          className="rounded-xl border border-amber-500/40 bg-amber-500/5 px-4 py-3 flex items-start gap-2.5 text-xs"
        >
          <WifiOff
            className="h-4 w-4 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="space-y-0.5">
            <p className="font-medium text-amber-900 dark:text-amber-200">
              Koneksi Internet Terputus
            </p>
            <p className="text-amber-800/90 dark:text-amber-300/90 max-w-[65ch]">
              Mode baca aktif. Pemulihan data dinonaktifkan sampai koneksi kembali tersambung.
            </p>
          </div>
        </div>
      )}

      {error && (
        <Alert variant="destructive" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <AlertDescription className="text-xs">{error}</AlertDescription>
          </div>
          <Button variant="outline" size="sm" onClick={() => void refetch()} className="shrink-0 self-start sm:self-auto">
            Coba Lagi
          </Button>
        </Alert>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full space-y-4">
        <div className="overflow-x-auto pb-1">
          <TabsList className="h-10 p-1 bg-muted/50 inline-flex w-auto min-w-full sm:min-w-0">
            {isSuperadmin ? (
              <>
                <TabsTrigger value="sekolah" className="gap-1.5 data-[state=active]:shadow-xs">
                  <Building2 className="h-4 w-4" aria-hidden="true" />
                  <span>Sekolah</span>
                  <CountPill count={counts.sekolah} hidden={loading} />
                </TabsTrigger>
                <TabsTrigger value="muhafiz" className="gap-1.5 data-[state=active]:shadow-xs">
                  <User className="h-4 w-4" aria-hidden="true" />
                  <span>Pengguna</span>
                  <CountPill count={counts.muhafiz} hidden={loading} />
                </TabsTrigger>
              </>
            ) : (
              <>
                <TabsTrigger value="muhafiz" className="gap-1.5 data-[state=active]:shadow-xs">
                  <User className="h-4 w-4" aria-hidden="true" />
                  <span>Muhafiz</span>
                  <CountPill count={counts.muhafiz} hidden={loading} />
                </TabsTrigger>
                <TabsTrigger value="halaqah" className="gap-1.5 data-[state=active]:shadow-xs">
                  <Home className="h-4 w-4" aria-hidden="true" />
                  <span>Halaqah</span>
                  <CountPill count={counts.halaqah} hidden={loading} />
                </TabsTrigger>
                {canManageUjian && (
                  <>
                    <TabsTrigger
                      value="ujian-template"
                      className="gap-1.5 data-[state=active]:shadow-xs"
                    >
                      <GraduationCap className="h-4 w-4" aria-hidden="true" />
                      <span>Templat Ujian</span>
                      <CountPill count={counts["ujian-template"]} hidden={loading} />
                    </TabsTrigger>
                    <TabsTrigger
                      value="ujian-jadwal"
                      className="gap-1.5 data-[state=active]:shadow-xs"
                    >
                      <Calendar className="h-4 w-4" aria-hidden="true" />
                      <span>Jadwal Ujian</span>
                      <CountPill count={counts["ujian-jadwal"]} hidden={loading} />
                    </TabsTrigger>
                  </>
                )}
              </>
            )}
          </TabsList>
        </div>

        {/* CONTENT: SEKOLAH (Superadmin only) */}
        {isSuperadmin && (
          <TabsContent value="sekolah" className="focus-visible:outline-none">
            <Card className="rounded-xl border border-border shadow-sm">
              <CardHeader>
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="space-y-1">
                    <CardTitle className="text-base">Sekolah Terhapus</CardTitle>
                    <CardDescription className="text-xs max-w-[65ch]">
                      Sekolah yang telah dihapus sementara beserta seluruh datanya dapat dipulihkan di sini.
                    </CardDescription>
                  </div>
                  {!loading && (
                    <Badge variant="outline" className="text-[11px] tabular-nums shrink-0">
                      {counts.sekolah} data dalam retensi
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <TrashTableSkeleton columns={5} />
                ) : deletedSchools.length === 0 ? (
                  <EmptyTrashBox message="Tidak ada data sekolah terhapus." />
                ) : (
                  <div className="rounded-lg border border-border overflow-x-auto">
                    <Table>
                      <TableHeader className="bg-muted/40">
                        <TableRow className="hover:bg-transparent">
                          <TableHead className="text-xs font-medium">Nama Sekolah</TableHead>
                          <TableHead className="text-xs font-medium hidden sm:table-cell">Kota</TableHead>
                          <TableHead className="text-xs font-medium hidden md:table-cell">Dihapus Pada</TableHead>
                          <TableHead className="text-xs font-medium">Sisa Retensi</TableHead>
                          <TableHead className="text-xs font-medium text-right">Aksi</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {deletedSchools.map((item) => {
                          const rowKey = `sekolah:${item.id_sekolah}`;
                          return (
                            <TableRow key={item.id_sekolah} className="hover:bg-muted/30">
                              <TableCell className="font-medium text-sm">{item.nama_sekolah}</TableCell>
                              <TableCell className="hidden sm:table-cell text-xs text-muted-foreground">
                                {item.kota || "—"}
                              </TableCell>
                              <TableCell className="hidden md:table-cell">
                                <DeletedDateCell deletedAt={item.deleted_at} />
                              </TableCell>
                              <TableCell>
                                <RetentionBadge deletedAt={item.deleted_at} />
                              </TableCell>
                              <TableCell className="text-right">
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  className="h-8 px-3 text-xs"
                                  disabled={processingKey === rowKey || !isOnline}
                                  onClick={() => handleRestoreSchool(item.id_sekolah)}
                                >
                                  {processingKey === rowKey ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" aria-hidden="true" />
                                  ) : (
                                    <RotateCcw className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                                  )}
                                  Pulihkan
                                </Button>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {/* CONTENT: MUHAFIZ / PENGGUNA */}
        <TabsContent value="muhafiz" className="focus-visible:outline-none">
          <Card className="rounded-xl border border-border shadow-sm">
            <CardHeader>
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div className="space-y-1">
                  <CardTitle className="text-base">
                    {isSuperadmin ? "Pengguna Terhapus" : "Muhafiz Terhapus"}
                  </CardTitle>
                  <CardDescription className="text-xs max-w-[65ch]">
                    {isSuperadmin
                      ? "Akun pengajar atau administrator yang dihapus sementara dan masih dapat dipulihkan."
                      : "Daftar akun pengajar yang dinonaktifkan sementara dan masih dapat dipulihkan beserta riwayat halaqah."}
                  </CardDescription>
                </div>
                {!loading && (
                  <Badge variant="outline" className="text-[11px] tabular-nums shrink-0">
                    {counts.muhafiz} data dalam retensi
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {loading ? (
                <TrashTableSkeleton columns={5} />
              ) : deletedMuhafiz.length === 0 ? (
                <EmptyTrashBox
                  message={
                    isSuperadmin
                      ? "Tidak ada data pengguna terhapus."
                      : "Tidak ada data muhafiz terhapus."
                  }
                />
              ) : (
                <div className="rounded-lg border border-border overflow-x-auto">
                  <Table>
                    <TableHeader className="bg-muted/40">
                      <TableRow className="hover:bg-transparent">
                        <TableHead className="text-xs font-medium">
                          {isSuperadmin ? "Nama Pengguna" : "Nama Pengajar"}
                        </TableHead>
                        <TableHead className="text-xs font-medium hidden sm:table-cell">Email</TableHead>
                        <TableHead className="text-xs font-medium hidden md:table-cell">Dihapus Pada</TableHead>
                        <TableHead className="text-xs font-medium">Sisa Retensi</TableHead>
                        <TableHead className="text-xs font-medium text-right">Aksi</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {deletedMuhafiz.map((item) => {
                        const rowKey = `muhafiz:${item.id_user}`;
                        return (
                          <TableRow key={item.id_user} className="hover:bg-muted/30">
                            <TableCell className="font-medium text-sm">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span
                                  aria-hidden="true"
                                  className="h-7 w-7 rounded-full bg-muted text-foreground text-[11px] font-medium flex items-center justify-center shrink-0"
                                >
                                  {getInitials(item.name)}
                                </span>
                                <span className="truncate">{item.name}</span>
                              </div>
                            </TableCell>
                            <TableCell className="hidden sm:table-cell text-xs text-muted-foreground">
                              {item.email}
                            </TableCell>
                            <TableCell className="hidden md:table-cell">
                              <DeletedDateCell deletedAt={item.deleted_at} />
                            </TableCell>
                            <TableCell>
                              <RetentionBadge deletedAt={item.deleted_at} />
                            </TableCell>
                            <TableCell className="text-right">
                              <Button
                                variant="secondary"
                                size="sm"
                                className="h-8 px-3 text-xs"
                                disabled={processingKey === rowKey || !isOnline}
                                onClick={() => handleRestoreMuhafiz(item.id_user)}
                              >
                                {processingKey === rowKey ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" aria-hidden="true" />
                                ) : (
                                  <RotateCcw className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                                )}
                                Pulihkan
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* CONTENT: HALAQAH (Non-Superadmin only) */}
        {!isSuperadmin && (
          <TabsContent value="halaqah" className="focus-visible:outline-none">
            <Card className="rounded-xl border border-border shadow-sm">
              <CardHeader>
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="space-y-1">
                    <CardTitle className="text-base">Halaqah Terhapus</CardTitle>
                    <CardDescription className="text-xs max-w-[65ch]">
                      Daftar kelompok halaqah yang tersedia untuk dipulihkan sebelum masa retensi berakhir.
                    </CardDescription>
                  </div>
                  {!loading && (
                    <Badge variant="outline" className="text-[11px] tabular-nums shrink-0">
                      {counts.halaqah} data dalam retensi
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <TrashTableSkeleton columns={4} />
                ) : deletedHalaqah.length === 0 ? (
                  <EmptyTrashBox message="Tidak ada data halaqah terhapus." />
                ) : (
                  <div className="rounded-lg border border-border overflow-x-auto">
                    <Table>
                      <TableHeader className="bg-muted/40">
                        <TableRow className="hover:bg-transparent">
                          <TableHead className="text-xs font-medium">Nama Halaqah</TableHead>
                          <TableHead className="text-xs font-medium hidden md:table-cell">Dihapus Pada</TableHead>
                          <TableHead className="text-xs font-medium">Sisa Retensi</TableHead>
                          <TableHead className="text-xs font-medium text-right">Aksi</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {deletedHalaqah.map((item) => {
                          const rowKey = `halaqah:${item.id_halaqah}`;
                          return (
                            <TableRow key={item.id_halaqah} className="hover:bg-muted/30">
                              <TableCell className="font-medium text-sm">{item.name_halaqah}</TableCell>
                              <TableCell className="hidden md:table-cell">
                                <DeletedDateCell deletedAt={item.deleted_at} />
                              </TableCell>
                              <TableCell>
                                <RetentionBadge deletedAt={item.deleted_at} />
                              </TableCell>
                              <TableCell className="text-right">
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  className="h-8 px-3 text-xs"
                                  disabled={processingKey === rowKey || !isOnline}
                                  onClick={() => handleRestoreHalaqah(item.id_halaqah)}
                                >
                                  {processingKey === rowKey ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" aria-hidden="true" />
                                  ) : (
                                    <RotateCcw className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                                  )}
                                  Pulihkan
                                </Button>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {canManageUjian && (
          <>
            <TabsContent value="ujian-template" className="focus-visible:outline-none">
              <Card className="rounded-xl border border-border shadow-sm">
                <CardHeader>
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div className="space-y-1">
                      <CardTitle className="text-base">Templat Ujian Terhapus</CardTitle>
                      <CardDescription className="text-xs max-w-[65ch]">
                        Pulihkan templat ujian yang sebelumnya dihapus sementara.
                      </CardDescription>
                    </div>
                    {!loading && (
                      <Badge variant="outline" className="text-[11px] tabular-nums shrink-0">
                        {counts["ujian-template"]} data dalam retensi
                      </Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  {loading ? (
                    <TrashTableSkeleton columns={5} />
                  ) : deletedUjianTemplates.length === 0 ? (
                    <EmptyTrashBox message="Tidak ada templat ujian terhapus." />
                  ) : (
                    <div className="rounded-lg border border-border overflow-x-auto">
                      <Table>
                        <TableHeader className="bg-muted/40">
                          <TableRow className="hover:bg-transparent">
                            <TableHead className="text-xs font-medium">Nama Templat</TableHead>
                            <TableHead className="text-xs font-medium hidden sm:table-cell">Metode</TableHead>
                            <TableHead className="text-xs font-medium hidden md:table-cell">Dihapus Pada</TableHead>
                            <TableHead className="text-xs font-medium">Sisa Retensi</TableHead>
                            <TableHead className="text-xs font-medium text-right">Aksi</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {deletedUjianTemplates.map((item) => {
                            const rowKey = `ujian-template:${item.id_template}`;
                            return (
                              <TableRow key={item.id_template} className="hover:bg-muted/30">
                                <TableCell className="font-medium text-sm">{item.nama_template}</TableCell>
                                <TableCell className="hidden sm:table-cell text-xs text-muted-foreground">
                                  {item.metode_penilaian || "FORMULA"}
                                </TableCell>
                                <TableCell className="hidden md:table-cell">
                                  <DeletedDateCell deletedAt={item.deleted_at} />
                                </TableCell>
                                <TableCell>
                                  <RetentionBadge deletedAt={item.deleted_at} />
                                </TableCell>
                                <TableCell className="text-right">
                                  <Button
                                    variant="secondary"
                                    size="sm"
                                    className="h-8 px-3 text-xs"
                                    disabled={processingKey === rowKey || !isOnline}
                                    onClick={() => handleRestoreUjianTemplate(item.id_template)}
                                  >
                                    {processingKey === rowKey ? (
                                      <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" aria-hidden="true" />
                                    ) : (
                                      <RotateCcw className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                                    )}
                                    Pulihkan
                                  </Button>
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="ujian-jadwal" className="focus-visible:outline-none">
              <Card className="rounded-xl border border-border shadow-sm">
                <CardHeader>
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div className="space-y-1">
                      <CardTitle className="text-base">Jadwal Ujian Terhapus</CardTitle>
                      <CardDescription className="text-xs max-w-[65ch]">
                        Pulihkan jadwal ujian yang sebelumnya dihapus sementara.
                      </CardDescription>
                    </div>
                    {!loading && (
                      <Badge variant="outline" className="text-[11px] tabular-nums shrink-0">
                        {counts["ujian-jadwal"]} data dalam retensi
                      </Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  {loading ? (
                    <TrashTableSkeleton columns={5} />
                  ) : deletedUjianSchedules.length === 0 ? (
                    <EmptyTrashBox message="Tidak ada jadwal ujian terhapus." />
                  ) : (
                    <div className="rounded-lg border border-border overflow-x-auto">
                      <Table>
                        <TableHeader className="bg-muted/40">
                          <TableRow className="hover:bg-transparent">
                            <TableHead className="text-xs font-medium">Judul Jadwal</TableHead>
                            <TableHead className="text-xs font-medium hidden sm:table-cell">Tanggal Ujian</TableHead>
                            <TableHead className="text-xs font-medium hidden md:table-cell">Dihapus Pada</TableHead>
                            <TableHead className="text-xs font-medium">Sisa Retensi</TableHead>
                            <TableHead className="text-xs font-medium text-right">Aksi</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {deletedUjianSchedules.map((item) => {
                            const rowKey = `ujian-jadwal:${item.id_jadwal}`;
                            return (
                              <TableRow key={item.id_jadwal} className="hover:bg-muted/30">
                                <TableCell className="font-medium text-sm">{item.judul_jadwal}</TableCell>
                                <TableCell className="hidden sm:table-cell text-xs text-muted-foreground tabular-nums">
                                  {item.tanggal_ujian?.slice(0, 10) || "—"}
                                </TableCell>
                                <TableCell className="hidden md:table-cell">
                                  <DeletedDateCell deletedAt={item.deleted_at} />
                                </TableCell>
                                <TableCell>
                                  <RetentionBadge deletedAt={item.deleted_at} />
                                </TableCell>
                                <TableCell className="text-right">
                                  <Button
                                    variant="secondary"
                                    size="sm"
                                    className="h-8 px-3 text-xs"
                                    disabled={processingKey === rowKey || !isOnline}
                                    onClick={() => handleRestoreUjianSchedule(item.id_jadwal)}
                                  >
                                    {processingKey === rowKey ? (
                                      <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" aria-hidden="true" />
                                    ) : (
                                      <RotateCcw className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                                    )}
                                    Pulihkan
                                  </Button>
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </>
        )}
      </Tabs>

      {/* Retention Info Banner */}
      <div className="rounded-xl border border-border bg-muted/40 px-4 py-3 flex flex-wrap items-center gap-2.5 text-xs text-muted-foreground">
        <Badge variant="secondary" className="shrink-0">
          Retensi {TRASH_RETENTION_DAYS} Hari
        </Badge>
        <p className="max-w-[65ch]">
          Entitas yang melewati masa retensi {TRASH_RETENTION_DAYS} hari akan dibersihkan otomatis secara permanen. Pemulihan mengembalikan akses dan riwayat data terkait.
        </p>
      </div>
    </div>
  );
}
