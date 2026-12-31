import { useState } from "react";
import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import {
  CheckCircle2,
  Clock,
  XCircle,
  Calendar,
  CalendarCheck2,
  Send,
  UserCheck,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { portalAjukanIzinSchema } from "../validation/portal.schema";
import {
  computeIzinDurationDays,
  formatPortalAbsensiSyncLabel,
} from "../utils/parentDigestUtils";
import type {
  PortalCreateIzinPayload,
  PortalIzinJenis,
  PortalIzinListResponse,
} from "../types";

interface PortalIzinViewProps {
  izin?: PortalIzinListResponse;
  isLoading: boolean;
  isSubmitting: boolean;
  onSubmitIzin: (payload: PortalCreateIzinPayload) => Promise<unknown>;
}

const JENIS_OPTIONS: Array<{ value: PortalIzinJenis; label: string }> = [
  { value: "SAKIT", label: "Sakit" },
  { value: "IZIN", label: "Izin Urusan" },
  { value: "KELUARGA", label: "Keperluan Keluarga" },
  { value: "LAINNYA", label: "Lainnya" },
];

const formatDateId = (dateStr: string) => {
  try {
    return format(new Date(`${dateStr.slice(0, 10)}T00:00:00`), "dd MMM yyyy", {
      locale: idLocale,
    });
  } catch {
    return dateStr;
  }
};

export function PortalIzinView({
  izin,
  isLoading,
  isSubmitting,
  onSubmitIzin,
}: PortalIzinViewProps) {
  const today = format(new Date(), "yyyy-MM-dd");
  const [jenis, setJenis] = useState<PortalIzinJenis>("SAKIT");
  const [tanggalMulai, setTanggalMulai] = useState(today);
  const [tanggalSelesai, setTanggalSelesai] = useState(today);
  const [alasan, setAlasan] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const duration = computeIzinDurationDays(tanggalMulai, tanggalSelesai);

  const handleStartChange = (nextStart: string) => {
    setTanggalMulai(nextStart);
    if (tanggalSelesai < nextStart) {
      setTanggalSelesai(nextStart);
    }
    if (errors.tanggal_mulai || errors.tanggal_selesai) {
      setErrors((prev) => ({ ...prev, tanggal_mulai: "", tanggal_selesai: "" }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = portalAjukanIzinSchema.safeParse({
      jenis,
      alasan,
      tanggal_mulai: tanggalMulai,
      tanggal_selesai: tanggalSelesai,
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || "form");
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    try {
      await onSubmitIzin(parsed.data);
      setAlasan("");
      setTanggalMulai(today);
      setTanggalSelesai(today);
    } catch {
      // Error toast already handled by mutation
    }
  };

  const records = izin?.data || [];
  const summary = izin?.summary || {
    total: 0,
    pending: 0,
    disetujui: 0,
    ditolak: 0,
  };

  return (
    <div className="space-y-5">
      {/* Inline Form */}
      <Card className="shadow-xs border-border">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold text-foreground">
            Ajukan Izin Ananda
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            Pengajuan akan langsung diteruskan ke ustadz/koordinator. Setelah disetujui, absensi halaqah diperbarui otomatis.
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Jenis Izin</Label>
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Pilih jenis izin">
                {JENIS_OPTIONS.map((opt) => {
                  const active = jenis === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setJenis(opt.value)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring ${
                        active
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-background text-foreground border-border hover:bg-muted"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              {errors.jenis && (
                <p className="text-xs text-destructive">{errors.jenis}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="portal_tanggal_mulai" className="text-xs font-medium">
                  Tanggal Mulai
                </Label>
                <Input
                  id="portal_tanggal_mulai"
                  type="date"
                  value={tanggalMulai}
                  onChange={(e) => handleStartChange(e.target.value)}
                  className="h-9"
                />
                {errors.tanggal_mulai && (
                  <p className="text-xs text-destructive">{errors.tanggal_mulai}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="portal_tanggal_selesai" className="text-xs font-medium">
                    Tanggal Selesai
                  </Label>
                  <span className="text-[11px] text-muted-foreground tabular-nums">
                    Durasi: {duration} hari
                  </span>
                </div>
                <Input
                  id="portal_tanggal_selesai"
                  type="date"
                  value={tanggalSelesai}
                  min={tanggalMulai}
                  onChange={(e) => {
                    setTanggalSelesai(e.target.value);
                    if (errors.tanggal_selesai) {
                      setErrors((prev) => ({ ...prev, tanggal_selesai: "" }));
                    }
                  }}
                  className="h-9"
                />
                {errors.tanggal_selesai && (
                  <p className="text-xs text-destructive">{errors.tanggal_selesai}</p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="portal_alasan" className="text-xs font-medium">
                  Alasan Izin <span className="text-destructive">*</span>
                </Label>
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  {alasan.length}/500
                </span>
              </div>
              <Textarea
                id="portal_alasan"
                rows={3}
                maxLength={500}
                value={alasan}
                onChange={(e) => {
                  setAlasan(e.target.value);
                  if (errors.alasan) {
                    setErrors((prev) => ({ ...prev, alasan: "" }));
                  }
                }}
                placeholder="Contoh: Ananda sedang demam dan perlu istirahat di rumah."
                className="text-sm resize-none"
              />
              {errors.alasan && (
                <p className="text-xs text-destructive">{errors.alasan}</p>
              )}
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                size="sm"
                disabled={isSubmitting}
                className="gap-1.5"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{isSubmitting ? "Mengirim..." : "Kirim Pengajuan Izin"}</span>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Status Summary Strip */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-lg border border-border bg-card px-4 py-3 text-sm shadow-xs tabular-nums">
        <div className="flex items-center gap-1.5">
          <Clock className="h-4 w-4 text-muted-foreground" />
          <span className="text-muted-foreground">Menunggu:</span>
          <strong className="text-foreground">{summary.pending}</strong>
        </div>
        <div className="flex items-center gap-1.5">
          <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
          <span className="text-muted-foreground">Disetujui:</span>
          <strong className="text-foreground">{summary.disetujui}</strong>
        </div>
        <div className="flex items-center gap-1.5">
          <XCircle className="h-4 w-4 text-muted-foreground" />
          <span className="text-muted-foreground">Ditolak:</span>
          <strong className="text-foreground">{summary.ditolak}</strong>
        </div>
      </div>

      {/* History List */}
      {isLoading ? (
        <div className="space-y-2.5">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))}
        </div>
      ) : records.length === 0 ? (
        <Card className="p-8 text-center text-sm text-muted-foreground shadow-xs">
          Belum ada riwayat pengajuan izin untuk ananda.
        </Card>
      ) : (
        <div className="space-y-2.5">
          {records.map((item) => {
            const Icon =
              item.status === "DISETUJUI"
                ? CheckCircle2
                : item.status === "DITOLAK"
                ? XCircle
                : Clock;
            const statusLabel =
              item.status === "DISETUJUI"
                ? "Disetujui"
                : item.status === "DITOLAK"
                ? "Ditolak"
                : "Menunggu Persetujuan";
            const itemDuration = computeIzinDurationDays(
              item.tanggal_mulai,
              item.tanggal_selesai
            );

            return (
              <Card key={item.id_izin} className="shadow-xs border-border">
                <CardContent className="p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                      <Calendar className="h-4 w-4 text-muted-foreground shrink-0" />
                      <span>
                        {formatDateId(item.tanggal_mulai)}
                        {item.tanggal_mulai.slice(0, 10) !==
                          item.tanggal_selesai.slice(0, 10) &&
                          ` – ${formatDateId(item.tanggal_selesai)}`}
                      </span>
                      <Badge variant="secondary" className="text-[11px] font-normal">
                        {item.jenis} · {itemDuration} hari
                      </Badge>
                    </div>

                    <Badge
                      variant={item.status === "DITOLAK" ? "destructive" : "outline"}
                      className="text-xs gap-1 font-medium"
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{statusLabel}</span>
                    </Badge>
                  </div>

                  <p className="text-sm text-foreground/90 leading-relaxed">
                    {item.alasan}
                  </p>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs text-muted-foreground border-t">
                    <span className="inline-flex items-center gap-1">
                      <CalendarCheck2 className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        {formatPortalAbsensiSyncLabel(item.absensi_sync_status)}
                      </span>
                    </span>
                    {item.approver?.name && (
                      <span className="inline-flex items-center gap-1">
                        <UserCheck className="h-3.5 w-3.5 shrink-0" />
                        <span>Diverifikasi oleh {item.approver.name}</span>
                      </span>
                    )}
                  </div>

                  {item.catatan_approval && (
                    <div className="rounded-md bg-muted/40 border border-border px-3 py-2 text-xs text-foreground">
                      <span className="font-medium">Catatan Ustadz: </span>
                      {item.catatan_approval}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
