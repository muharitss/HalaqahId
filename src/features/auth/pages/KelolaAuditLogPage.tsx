import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Building2, Search, History, Info, AlertCircle } from "lucide-react";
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

export default function KelolaAuditLogPage() {
  const {
    search,
    setSearch,
    actionFilter,
    setActionFilter,
    schoolFilter,
    setSchoolFilter,
    page,
    setPage,
    schools,
    logs,
    isLoading,
    isError,
    error,
    refetch,
    totalPages,
  } = useKelolaAuditLog();

  const getActionBadge = (action: string) => {
    let classes = "bg-slate-500/10 text-slate-600 border-slate-500/20";
    if (action.includes("CREATE")) {
      classes = "bg-emerald-500/10 text-emerald-600 border-emerald-500/20";
    } else if (action.includes("UPDATE") || action.includes("RESET") || action.includes("OVERWRITE")) {
      classes = "bg-blue-500/10 text-blue-600 border-blue-500/20";
    } else if (action.includes("DELETE") || action.includes("ERASURE")) {
      classes = "bg-red-500/10 text-red-600 border-red-500/20";
    } else if (action.includes("LOGIN")) {
      classes = "bg-green-500/10 text-green-600 border-green-500/20";
    } else if (action.includes("IMPERSONATE")) {
      classes = "bg-amber-500/10 text-amber-600 border-amber-500/20";
    }

    return (
      <Badge variant="outline" className={`font-bold tracking-wide uppercase text-[10px] ${classes}`}>
        {action.replace(/_/g, " ")}
      </Badge>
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

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground mb-0">
            Audit Logs & Aktivitas Sistem
          </h3>
          <p className="text-sm text-muted-foreground mt-1 mb-0">
            Lacak riwayat tindakan dan audit perubahan aktivitas sistem secara real-time.
          </p>
        </div>
      </div>

      {/* FILTER PANEL */}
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
              <SelectItem value="AUTH_LOGIN">AUTH LOGIN</SelectItem>
              <SelectItem value="IMPERSONATE_START">IMPERSONATE START</SelectItem>
              <SelectItem value="IMPERSONATE_STOP">IMPERSONATE STOP</SelectItem>
              <SelectItem value="USER_UPDATE_PROFILE">USER UPDATE PROFILE</SelectItem>
              <SelectItem value="USER_UPDATE_AVATAR">USER UPDATE AVATAR</SelectItem>
              <SelectItem value="SYSTEM_SETTING_UPDATE">SYSTEM SETTING UPDATE</SelectItem>
              <SelectItem value="SANTRI_PII_ERASURE_REQUEST">SANTRI PII ERASURE</SelectItem>
              <SelectItem value="SCHOOL_DELETE">SCHOOL DELETE</SelectItem>
              <SelectItem value="USER_DELETE">USER DELETE</SelectItem>
              <SelectItem value="SYNC_CONFLICT_OVERWRITE">SYNC CONFLICT OVERWRITE</SelectItem>
            </SelectContent>
          </Select>
        </div>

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
      </div>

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
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[180px]">Waktu</TableHead>
                <TableHead className="w-[180px]">Tindakan</TableHead>
                <TableHead className="w-[200px]">Aktor</TableHead>
                <TableHead>Keterangan / Detail Perubahan</TableHead>
                <TableHead className="w-[220px]">IP & Perangkat</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-12 text-muted-foreground">
                    Memuat data log audit...
                  </TableCell>
                </TableRow>
              ) : isError ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-12">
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
                  <TableCell colSpan={5} className="text-center py-12 text-muted-foreground">
                    Tidak ditemukan catatan aktivitas audit yang cocok
                  </TableCell>
                </TableRow>
              ) : (
                logs.map((log) => (
                  <TableRow key={log.id_log} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/10">
                    <TableCell className="text-xs text-slate-500 font-mono">
                      {new Date(log.created_at).toLocaleString("id-ID", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </TableCell>
                    <TableCell>{getActionBadge(log.action)}</TableCell>
                    <TableCell>
                      <div className="text-xs font-semibold">{log.actor_name}</div>
                      <div className="text-[10px] text-slate-500 truncate" title={log.actor_email}>
                        {log.actor_email}
                      </div>
                      <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                        {log.actor_role.replace(/_/g, " ")}
                      </span>
                    </TableCell>
                    <TableCell className="text-xs">
                      <div className="font-medium text-slate-700 dark:text-slate-300">{log.details}</div>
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
                        <span className="truncate max-w-[180px]">{formatBrowser(log.user_agent)}</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>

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
    </div>
  );
}
