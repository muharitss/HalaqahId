import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  BookOpen,
  CalendarOff,
  ClipboardCheck,
  Clock,
  MessageCircle,
  Play,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { Term } from "@/components/ui/Term";
import {
  KabarWaliSheet,
  type KabarWaliTarget,
} from "@/features/setoran/components/KabarWaliSheet";
import type { MuhafizAgendaResponse } from "../api/services/dashboardService";

const SESI_STATUS_META: Record<
  "BERLANGSUNG" | "AKAN_DATANG" | "SELESAI",
  { label: string; className: string }
> = {
  BERLANGSUNG: {
    label: "Sedang Berlangsung",
    className: "bg-primary/10 text-primary border-primary/20",
  },
  AKAN_DATANG: {
    label: "Akan Datang",
    className: "bg-muted text-foreground border-border",
  },
  SELESAI: {
    label: "Selesai",
    className: "bg-muted/60 text-muted-foreground border-border",
  },
};

const PERAN_LABEL: Record<string, string> = {
  UTAMA: "Utama",
  PENDAMPING: "Pendamping",
  PENGGANTI: "Pengganti",
  KOORDINATOR: "Koordinator",
};

interface MuhafizAgendaSectionProps {
  agenda?: MuhafizAgendaResponse;
  isLoading: boolean;
  isError: boolean;
}

export function MuhafizAgendaSection({
  agenda,
  isLoading,
  isError,
}: MuhafizAgendaSectionProps) {
  const navigate = useNavigate();
  const [kabarTarget, setKabarTarget] = useState<KabarWaliTarget | null>(null);

  if (isLoading) {
    return (
      <div className="grid gap-6 lg:grid-cols-12">
        <Skeleton className="lg:col-span-7 h-56 rounded-xl" />
        <Skeleton className="lg:col-span-5 h-56 rounded-xl" />
      </div>
    );
  }

  if (isError || !agenda) {
    return null;
  }

  const sesiList = agenda.sesi_hari_ini ?? [];
  const izinList = agenda.izin_hari_ini ?? [];
  const perhatianList = agenda.perlu_perhatian ?? [];
  const halaqahList = agenda.halaqahs ?? [];

  return (
    <>
      <div className="grid gap-6 lg:grid-cols-12 items-stretch">
        {/* Left: Agenda Mengajar Hari Ini */}
        <Card className="lg:col-span-7 flex flex-col">
          <CardHeader className="pb-3 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="space-y-1">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <Clock className="h-4 w-4 text-primary" />
                Agenda Mengajar Hari Ini
              </CardTitle>
              <CardDescription className="text-xs">
                Jadwal sesi aktif &amp; pintasan langsung ke kelas
              </CardDescription>
            </div>
            {halaqahList.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {halaqahList.slice(0, 3).map((h) => (
                  <Badge
                    key={h.id_halaqah}
                    variant="outline"
                    className="text-[10px] font-medium"
                  >
                    {h.name_halaqah}
                    {PERAN_LABEL[h.peran] ? ` · ${PERAN_LABEL[h.peran]}` : ""}
                  </Badge>
                ))}
                {halaqahList.length > 3 ? (
                  <Badge variant="secondary" className="text-[10px]">
                    +{halaqahList.length - 3} lainnya
                  </Badge>
                ) : null}
              </div>
            ) : null}
          </CardHeader>

          <CardContent className="p-0 flex-1">
            {sesiList.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 px-4 text-center gap-3">
                <Clock className="h-8 w-8 text-muted-foreground/30" />
                <div className="space-y-0.5">
                  <p className="text-sm font-medium text-foreground">
                    Tidak ada sesi terjadwal hari ini
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Anda tetap dapat membuka ruang kerja setoran untuk pencatatan susulan.
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => navigate("/muhafidz/setoran")}
                  className="h-8 text-xs gap-1.5"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  Buka Ruang Kerja Setoran
                </Button>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {sesiList.map((sesi) => {
                  const statusMeta = SESI_STATUS_META[sesi.status] ?? SESI_STATUS_META.AKAN_DATANG;
                  return (
                    <div
                      key={sesi.id_sesi}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-muted/20 transition-colors"
                    >
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-foreground">
                            {sesi.nama_sesi}
                          </span>
                          <Badge
                            variant="outline"
                            className={cn("text-[10px] font-medium", statusMeta.className)}
                          >
                            {statusMeta.label}
                          </Badge>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground tabular-nums">
                          <span>
                            {sesi.jam_mulai} – {sesi.jam_selesai}
                          </span>
                          <span>
                            Absen {sesi.sudah_absen}/{sesi.total_santri}
                          </span>
                          <span>
                            Setor {sesi.sudah_setor}/{sesi.total_santri}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 text-xs gap-1.5"
                          onClick={() => navigate(`/muhafidz/absensi?sesi=${sesi.id_sesi}`)}
                        >
                          <ClipboardCheck className="h-3.5 w-3.5" />
                          Absen
                        </Button>
                        <Button
                          size="sm"
                          className="h-8 text-xs font-semibold gap-1.5"
                          onClick={() => navigate(`/muhafidz/setoran?sesi=${sesi.id_sesi}`)}
                        >
                          <Play className="h-3 w-3" />
                          Mulai Sesi
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Right: Radar Perhatian & Izin Hari Ini */}
        <Card className="lg:col-span-5 flex flex-col">
          <CardHeader className="pb-3 border-b">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              Radar Perhatian <Term code="SANTRI" />
            </CardTitle>
            <CardDescription className="text-xs">
              Izin aktif hari ini &amp; tindak lanjut cepat ke wali
            </CardDescription>
          </CardHeader>

          <CardContent className="p-0 flex-1 flex flex-col">
            {izinList.length > 0 ? (
              <div className="px-4 py-2.5 border-b border-border bg-muted/20 flex items-start gap-2 text-xs">
                <CalendarOff className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400 mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <span className="font-semibold text-foreground">
                    {izinList.length} izin aktif hari ini:{" "}
                  </span>
                  <span className="text-muted-foreground">
                    {izinList
                      .slice(0, 3)
                      .map((iz) => `${iz.nama_santri} (${iz.jenis})`)
                      .join(", ")}
                    {izinList.length > 3 ? ` +${izinList.length - 3} lainnya` : ""}
                  </span>
                </div>
              </div>
            ) : null}

            {perhatianList.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center py-8 px-4 text-center text-xs text-muted-foreground">
                Semua santri dalam ritme setoran dan kehadiran yang baik.
              </div>
            ) : (
              <div className="divide-y divide-border max-h-[260px] overflow-y-auto scrollbar-thin">
                {perhatianList.slice(0, 8).map((item) => (
                  <div
                    key={item.id_santri}
                    className="px-4 py-2.5 flex items-center justify-between gap-2 hover:bg-muted/20 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-foreground truncate">
                        {item.nama_santri}
                      </p>
                      <p className="text-[10px] text-muted-foreground truncate">
                        {item.attention_reasons.join(" · ")}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-[11px]"
                        onClick={() => navigate(`/muhafidz/setoran?santri=${item.id_santri}`)}
                      >
                        Setor
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-7 w-7"
                        title={`Kabar wali ${item.nama_santri}`}
                        onClick={() =>
                          setKabarTarget({
                            id_santri: item.id_santri,
                            nama_santri: item.nama_santri,
                            name_halaqah: item.name_halaqah,
                            absensi_status: item.alfa_7_hari > 0 ? "ALFA" : null,
                            days_since_last_setoran: item.days_since_last_setoran,
                            last_taqwim: item.last_taqwim,
                            primary_wali: item.primary_wali,
                          })
                        }
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <KabarWaliSheet
        open={Boolean(kabarTarget)}
        onOpenChange={(open) => {
          if (!open) setKabarTarget(null);
        }}
        target={kabarTarget}
      />
    </>
  );
}
