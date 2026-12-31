import { useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Building2,
  Search,
  History,
  Info,
  AlertCircle,
  ShieldAlert,
  Users,
  UserCog,
  Download,
  RotateCcw,
  Eye,
  Loader2,
  Activity,
} from "lucide-react";
import { useKelolaAuditLog } from "../hooks/useKelolaAuditLog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { AuditSeverityFilter } from "../types";

const FALLBACK_ACTIONS = [
  "AUTH_LOGIN",
  "IMPERSONATE_START",
  "IMPERSONATE_STOP",
  "USER_UPDATE_PROFILE",
  "USER_UPDATE_AVATAR",
  "SYSTEM_SETTING_UPDATE",
  "SANTRI_PII_ERASURE_REQUEST",
  "SCHOOL_DELETE",
  "USER_DELETE",
  "SYNC_CONFLICT_OVERWRITE",
  "BATCH_PUBLISH_RAPOR",
  "EXPORT_RAPOR_CSV",
  "AUDIT_LOG_EXPORT",
];

const SENSITIVE_KEYWORDS = [
  "DELETE",
  "ERASURE",
  "IMPERSONATE",
  "ROTATE",
  "RESET",
  "SUSPEND",
  "OVERWRITE",
  "REVOKE",
  "BATCH_PUBLISH",
];

const ACTOR_ROLES = [
  "SUPERADMIN",
  "TENANT_ADMIN",
  "ADMIN",
  "KOORDINATOR_TAHFIZ",
  "MUHAFIZ",
  "SYSTEM",
];

const isSensitiveAction = (action: string) => {
  const upper = action.toUpperCase();
  return SENSITIVE_KEYWORDS.some((kw) => upper.includes(kw));
};

const formatDetailsForModal = (details: string | null): string => {
  if (!details) return "Tidak ada keterangan tambahan.";
  try {
    const parsed = JSON.parse(details);
    if (typeof parsed === "object" && parsed !== null) {
      return JSON.stringify(parsed, null, 2);
    }
  } catch {
    // Plain text details
  }
  return details;
};

export default function KelolaAuditLogPage() {
  const {
    search,
    setSearch,
    actionFilter,
    setActionFilter,
    actorRoleFilter,
    setActorRoleFilter,
    severityFilter,
    setSeverityFilter,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    schoolFilter,
    setSchoolFilter,
    canFilterSchool,
    hasActiveFilters,
    resetFilters,
    selectedLog,
    setSelectedLog,
    isExporting,
    handleExportCsv,
    page,
    setPage,
    schools,
    logs,
    summary,
    isLoading,
    isSummaryLoading,
    isError,
    error,
    refetch,
    totalPages,
  } = useKelolaAuditLog();

  const availableActions = useMemo(() => {
    const merged = new Set<string>([
      ...FALLBACK_ACTIONS,
      ...(summary?.available_actions || []),
    ]);
    return Array.from(merged).sort((a, b) => a.localeCompare(b));
  }, [summary?.available_actions]);

  const getActionBadge = (action: string) => {
    let classes = "bg-slate-500/10 text-slate-600 border-slate-500/20";
    if (action.includes("CREATE")) {
      classes = "bg-emerald-500/10 text-emerald-600 border-emerald-500/20";
    } else if (action.includes("UPDATE") || action.includes("RESET") || action.includes("OVERWRITE")) {
      classes = "bg-blue-500/10 text-blue-600 border-blue-500/20";
    } else if (action.includes("DELETE") || action.includes("ERASURE") || action.includes("REVOKE")) {
      classes = "bg-red-500/10 text-red-600 border-red-500/20";
    } else if (action.includes("LOGIN")) {
      classes = "bg-green-500/10 text-green-600 border-green-500/20";
    } else if (action.includes("IMPERSONATE") || action.includes("ROTATE")) {
      classes = "bg-amber-500/10 text-amber-600 border-amber-500/20";
    } else if (action.includes("EXPORT")) {
      classes = "bg-indigo-500/10 text-indigo-600 border-indigo-500/20";
    }

    const sensitive = isSensitiveAction(action);

    return (
      <div className="flex flex-wrap items-center gap-1">
        <Badge variant="outline" className={`font-bold tracking-wide uppercase text-[10px] ${classes}`}>
          {action.replace(/_/g, " ")}
        </Badge>
        {sensitive && (
          <Badge
            variant="outline"
            className="text-[9px] px-1 py-0 bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30"
          >
            Sensitif
          </Badge>
        )}
      </div>
    );
  };

  const formatBrowser = (userAgent: string | null) => {
    if (!userAgent) return "Unknown Client";
    if (userAgent.includes("Edg/") || userAgent.includes("Edge")) return "Edge Browser";
    if (userAgent.includes("OPR/") || userAgent.includes("Opera")) return "Opera Browser";
    if (userAgent.includes("Firefox")) return "Firefox Browser";
    if (userAgent.includes("Chrome")) return "Chrome Browser";
    if (userAgent.includes("Safari")) return "Safari Browser";
    if (userAgent.includes("Postman")) return "Postman client";
    return "HTTP Client";
  };

  const sensitiveCount = summary?.sensitive_count ?? 0;

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground mb-0">
            Audit Logs &amp; Forensik Sistem
          </h3>
          <p className="text-sm text-muted-foreground mt-1 mb-0">
            Lacak riwayat tindakan, pantau aktivitas sensitif, dan ekspor laporan kepatuhan CSV.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {hasActiveFilters && (
            <Button variant="outline" size="sm" onClick={resetFilters}>
              <RotateCcw className="h-4 w-4 mr-1.5" />
              Reset Filter
            </Button>
          )}
          <Button
            size="sm"
            variant="outline"
            disabled={isExporting}
            onClick={() => void handleExportCsv()}
          >
            {isExporting ? (
              <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
            ) : (
              <Download className="h-4 w-4 mr-1.5" />
            )}
            Ekspor CSV
          </Button>
        </div>
      </div>

      {/* SECURITY KPI SUMMARY */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Total Aktivitas</span>
              <Activity className="h-4 w-4 text-primary" />
            </div>
            <div className="text-2xl font-bold tabular-nums">
              {isSummaryLoading ? "..." : (summary?.total_logs ?? 0).toLocaleString("id-ID")}
            </div>
            <p className="text-[11px] text-muted-foreground">Sesuai cakupan &amp; filter aktif</p>
          </CardContent>
        </Card>

        <Card className={sensitiveCount > 0 ? "border-amber-500/40 bg-amber-500/5" : undefined}>
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Aktivitas Sensitif</span>
              <ShieldAlert
                className={`h-4 w-4 ${sensitiveCount > 0 ? "text-amber-600 dark:text-amber-400" : "text-muted-foreground"}`}
              />
            </div>
            <div
              className={`text-2xl font-bold tabular-nums ${
                sensitiveCount > 0 ? "text-amber-700 dark:text-amber-400" : ""
              }`}
            >
              {isSummaryLoading ? "..." : sensitiveCount.toLocaleString("id-ID")}
            </div>
            <p className="text-[11px] text-muted-foreground">Hapus, reset, rotasi, impersonasi, dll.</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Aktor Unik</span>
              <Users className="h-4 w-4 text-blue-500" />
            </div>
            <div className="text-2xl font-bold tabular-nums">
              {isSummaryLoading ? "..." : (summary?.unique_actors ?? 0).toLocaleString("id-ID")}
            </div>
            <p className="text-[11px] text-muted-foreground">Pengguna aktif tercatat</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Sesi Impersonasi</span>
              <UserCog className="h-4 w-4 text-red-500" />
            </div>
            <div className="text-2xl font-bold tabular-nums">
              {isSummaryLoading ? "..." : (summary?.impersonation_count ?? 0).toLocaleString("id-ID")}
            </div>
            <p className="text-[11px] text-muted-foreground">Mulai &amp; hentikan impersonasi akun</p>
          </CardContent>
        </Card>
      </div>

      {/* FILTER PANEL */}
      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="grid gap-4 md:grid-cols-4 items-end">
            <div className="md:col-span-2 space-y-2">
              <Label htmlFor="search">Cari Aktor atau Perubahan</Label>
              <div className="relative">
                <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="search"
                  placeholder="Cari aktor, email, atau detail..."
                  className="pl-9"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="action">Filter Tindakan</Label>
              <Select value={actionFilter} onValueChange={setActionFilter}>
                <SelectTrigger id="action">
                  <SelectValue placeholder="Semua Tindakan" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Semua Tindakan</SelectItem>
                  {availableActions.map((act) => (
                    <SelectItem key={act} value={act}>
                      {act.replace(/_/g, " ")}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="severity">Tingkat Risiko</Label>
              <Select
                value={severityFilter}
                onValueChange={(v) => setSeverityFilter(v as AuditSeverityFilter)}
              >
                <SelectTrigger id="severity">
                  <SelectValue placeholder="Semua Risiko" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Semua Aktivitas</SelectItem>
                  <SelectItem value="SENSITIVE">Sensitif Saja</SelectItem>
                  <SelectItem value="NORMAL">Normal</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className={`grid gap-4 items-end ${canFilterSchool ? "md:grid-cols-4" : "md:grid-cols-3"}`}>
            <div className="space-y-2">
              <Label htmlFor="actor-role">Role Aktor</Label>
              <Select value={actorRoleFilter} onValueChange={setActorRoleFilter}>
                <SelectTrigger id="actor-role">
                  <SelectValue placeholder="Semua Role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Semua Role</SelectItem>
                  {ACTOR_ROLES.map((r) => (
                    <SelectItem key={r} value={r}>
                      {r.replace(/_/g, " ")}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="start-date">Dari Tanggal</Label>
              <Input
                id="start-date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="end-date">Sampai Tanggal</Label>
              <Input
                id="end-date"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>

            {canFilterSchool && (
              <div className="space-y-2">
                <Label htmlFor="school">Filter Sekolah</Label>
                <Select value={schoolFilter} onValueChange={setSchoolFilter}>
                  <SelectTrigger id="school">
                    <SelectValue placeholder="Semua Sekolah" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">Semua Sekolah</SelectItem>
                    {schools.map((s) => (
                      <SelectItem key={s.id_sekolah} value={s.id_sekolah.toString()}>
                        {s.nama_sekolah}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* AUDIT LOG TABLE */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Riwayat Aktivitas</CardTitle>
              <CardDescription>Menampilkan log aktivitas keamanan sistem terbaru</CardDescription>
            </div>
            <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground">
              <History className="h-4 w-4" />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[170px]">Waktu</TableHead>
                  <TableHead className="w-[210px]">Tindakan</TableHead>
                  <TableHead className="w-[190px]">Aktor</TableHead>
                  <TableHead>Keterangan / Detail Perubahan</TableHead>
                  <TableHead className="w-[190px]">IP &amp; Perangkat</TableHead>
                  <TableHead className="w-[80px] text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-12 text-muted-foreground">
                      Memuat data log audit...
                    </TableCell>
                  </TableRow>
                ) : isError ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-12">
                      <div className="flex flex-col items-center gap-3 text-destructive">
                        <AlertCircle className="h-5 w-5" />
                        <p className="text-xs font-medium">
                          {error?.message || "Gagal memuat log audit"}
                        </p>
                        <Button variant="outline" size="sm" onClick={() => void refetch()}>
                          Coba Lagi
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : logs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-12 text-muted-foreground">
                      Tidak ditemukan catatan aktivitas audit yang cocok
                    </TableCell>
                  </TableRow>
                ) : (
                  logs.map((log) => (
                    <TableRow key={log.id_log} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/10">
                      <TableCell className="text-xs text-slate-500 font-mono whitespace-nowrap">
                        {new Date(log.created_at).toLocaleString("id-ID", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </TableCell>
                      <TableCell>{getActionBadge(log.action)}</TableCell>
                      <TableCell>
                        <div className="text-xs font-semibold">{log.actor_name}</div>
                        <div className="text-[10px] text-slate-500 truncate max-w-[170px]" title={log.actor_email}>
                          {log.actor_email}
                        </div>
                        <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                          {log.actor_role.replace(/_/g, " ")}
                        </span>
                      </TableCell>
                      <TableCell className="text-xs">
                        <div className="font-medium text-slate-700 dark:text-slate-300 line-clamp-2 max-w-[360px]">
                          {log.details}
                        </div>
                        {log.id_sekolah && (
                          <span className="inline-flex items-center gap-1 mt-1 text-[10px] text-slate-500">
                            <Building2 className="h-3 w-3" />
                            Sekolah ID: {log.id_sekolah}
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-[11px] text-slate-500">
                        <div className="flex items-center gap-1 font-mono">
                          <span className="h-1.5 w-1.5 rounded-full bg-slate-400"></span>
                          {log.ip_address || "No IP Address"}
                        </div>
                        <div className="flex items-center gap-1 mt-0.5" title={log.user_agent || ""}>
                          <Info className="h-3 w-3 text-slate-400" />
                          <span className="truncate max-w-[160px]">{formatBrowser(log.user_agent)}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-xs"
                          onClick={() => setSelectedLog(log)}
                        >
                          <Eye className="h-3.5 w-3.5 mr-1" />
                          Detail
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* PAGINATION */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-6 border-t mt-4">
              <div className="text-xs text-muted-foreground">
                Halaman {page} dari {totalPages}
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page === 1}
                  onClick={() => setPage(page - 1)}
                >
                  Sebelumnya
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page === totalPages}
                  onClick={() => setPage(page + 1)}
                >
                  Selanjutnya
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* FORENSIC DETAIL DIALOG */}
      <Dialog open={Boolean(selectedLog)} onOpenChange={(open) => !open && setSelectedLog(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <History className="h-5 w-5 text-primary" />
              Detail Forensik Audit #{selectedLog?.id_log}
            </DialogTitle>
            <DialogDescription>
              Informasi lengkap peristiwa keamanan dan metadata permintaan.
            </DialogDescription>
          </DialogHeader>
          {selectedLog && (
            <div className="space-y-4 text-xs">
              <div className="flex items-center justify-between gap-2 pb-2 border-b">
                {getActionBadge(selectedLog.action)}
                <div className="text-right font-mono text-[11px] text-muted-foreground">
                  <div>
                    {new Date(selectedLog.created_at).toLocaleString("id-ID", {
                      dateStyle: "full",
                      timeStyle: "medium",
                    })}
                  </div>
                  <div>{new Date(selectedLog.created_at).toISOString()}</div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg border p-3 bg-muted/20">
                <div>
                  <div className="text-muted-foreground">Nama Aktor</div>
                  <div className="font-semibold text-foreground mt-0.5">{selectedLog.actor_name}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">Email Aktor</div>
                  <div className="font-medium text-foreground mt-0.5 break-all">{selectedLog.actor_email}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">Role</div>
                  <div className="font-medium text-foreground mt-0.5">
                    {selectedLog.actor_role.replace(/_/g, " ")}
                  </div>
                </div>
                <div>
                  <div className="text-muted-foreground">ID Sekolah</div>
                  <div className="font-medium text-foreground mt-0.5">
                    {selectedLog.id_sekolah ?? "Platform / Global"}
                  </div>
                </div>
                <div>
                  <div className="text-muted-foreground">IP Address</div>
                  <div className="font-mono text-foreground mt-0.5">
                    {selectedLog.ip_address || "-"}
                  </div>
                </div>
                <div>
                  <div className="text-muted-foreground">ID Aktor</div>
                  <div className="font-mono text-foreground mt-0.5">
                    {selectedLog.actor_id ?? "SYSTEM"}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="font-semibold text-foreground">User Agent Lengkap</div>
                <div className="rounded-md border bg-muted/30 p-2.5 font-mono text-[11px] break-words whitespace-pre-wrap text-muted-foreground">
                  {selectedLog.user_agent || "-"}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="font-semibold text-foreground">Keterangan / Payload Detail</div>
                <pre className="rounded-md border bg-muted/30 p-3 font-mono text-[11px] whitespace-pre-wrap break-words overflow-x-auto text-foreground">
                  {formatDetailsForModal(selectedLog.details)}
                </pre>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
