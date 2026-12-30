import { useState, useMemo } from "react";
import { useRiwayatAkademik } from "../api/queries/useRiwayatAkademik";
import { useNaikLevel } from "../api/mutations/useNaikLevel";
import { useTahunAjaranList } from "@/features/akademik";
import { useProgramList, useProgramLevels } from "@/features/program/api/queries/useProgramQueries";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PermissionGate } from "@/components/ui/PermissionGate";
import { Term } from "@/components/ui/Term";
import { toast } from "sonner";
import { getErrorMessage } from "@/utils/error";
import { type StatusAkademik, STATUS_AKADEMIK_LABELS } from "../types";
import {
  GraduationCap,
  Calendar,
  Layers,
  History,
  Loader2,
  UserCheck,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  AlertCircle,
  XCircle,
  Plus,
} from "lucide-react";

export interface RiwayatAkademikSectionProps {
  santriId: number;
  santriName?: string;
  currentLevelId?: number | null;
  currentLevelName?: string | null;
  currentHalaqahId?: number;
  onLevelUpdated?: () => void;
}

export function RiwayatAkademikSection({
  santriId,
  santriName,
  currentLevelId,
  currentLevelName,
  currentHalaqahId,
  onLevelUpdated,
}: RiwayatAkademikSectionProps) {
  const { data: riwayatList = [], isLoading, error } = useRiwayatAkademik(santriId);
  const { data: tahunAjaranList = [] } = useTahunAjaranList();
  const { data: programList = [] } = useProgramList();

  const [isNaikLevelOpen, setIsNaikLevelOpen] = useState(false);
  const [selectedProgramId, setSelectedProgramId] = useState<string>("");
  const [selectedLevelId, setSelectedLevelId] = useState<string>("");
  const [selectedTahunId, setSelectedTahunId] = useState<string>("");
  const [alasan, setAlasan] = useState("");

  const activeTahunId = useMemo(() => {
    const aktif = tahunAjaranList.find((t: { is_aktif?: boolean; id_tahun_ajaran: number }) => t.is_aktif);
    return aktif ? String(aktif.id_tahun_ajaran) : "";
  }, [tahunAjaranList]);

  const effectiveProgramId = selectedProgramId
    ? Number(selectedProgramId)
    : programList[0]?.id_program;

  const { data: levelList = [], isLoading: isLoadingLevels } = useProgramLevels(
    isNaikLevelOpen ? effectiveProgramId : undefined
  );

  const naikLevelMutation = useNaikLevel(() => {
    toast.success("Level akademik santri berhasil diperbarui");
    setIsNaikLevelOpen(false);
    setSelectedLevelId("");
    setAlasan("");
    onLevelUpdated?.();
  });

  const handleNaikLevelSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLevelId) {
      toast.error("Pilih level tujuan terlebih dahulu");
      return;
    }
    const targetTahun = selectedTahunId || activeTahunId;
    try {
      await naikLevelMutation.mutateAsync({
        id: santriId,
        data: {
          id_level: Number(selectedLevelId),
          ...(targetTahun ? { id_tahun_ajaran: Number(targetTahun) } : {}),
          ...(currentHalaqahId ? { id_halaqah: currentHalaqahId } : {}),
          status: "NAIK",
          ...(alasan.trim() ? { alasan: alasan.trim() } : {}),
        },
      });
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Gagal memproses kenaikan level"));
    }
  };

  const formatDate = (dateString?: string | null) => {
    if (!dateString) return "-";
    try {
      const date = new Date(dateString);
      return new Intl.DateTimeFormat("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      }).format(date);
    } catch {
      return dateString;
    }
  };

  const renderStatusBadge = (status: StatusAkademik) => {
    switch (status) {
      case "NAIK":
        return (
          <Badge
            variant="secondary"
            className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400 border-emerald-200 font-medium inline-flex items-center gap-1"
          >
            <ArrowUpRight className="h-3 w-3" />
            {STATUS_AKADEMIK_LABELS.NAIK}
          </Badge>
        );
      case "TETAP":
        return (
          <Badge
            variant="outline"
            className="bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-400 border-amber-200 font-medium inline-flex items-center gap-1"
          >
            <Clock className="h-3 w-3" />
            {STATUS_AKADEMIK_LABELS.TETAP}
          </Badge>
        );
      case "LULUS":
        return (
          <Badge
            variant="secondary"
            className="bg-blue-100 text-blue-800 dark:bg-blue-950/40 dark:text-blue-400 border-blue-200 font-medium inline-flex items-center gap-1"
          >
            <CheckCircle2 className="h-3 w-3" />
            {STATUS_AKADEMIK_LABELS.LULUS}
          </Badge>
        );
      case "KELUAR":
        return (
          <Badge
            variant="destructive"
            className="bg-rose-100 text-rose-800 dark:bg-rose-950/40 dark:text-rose-400 border-rose-200 font-medium inline-flex items-center gap-1"
          >
            <XCircle className="h-3 w-3" />
            {STATUS_AKADEMIK_LABELS.KELUAR}
          </Badge>
        );
      case "AKTIF":
      default:
        return (
          <Badge
            variant="outline"
            className="bg-teal-100 text-teal-800 dark:bg-teal-950/40 dark:text-teal-400 border-teal-200 font-medium inline-flex items-center gap-1"
          >
            <CheckCircle2 className="h-3 w-3" />
            {STATUS_AKADEMIK_LABELS.AKTIF}
          </Badge>
        );
    }
  };

  const getStatusColor = (status: StatusAkademik) => {
    switch (status) {
      case "NAIK":
        return "bg-emerald-500 ring-emerald-100 dark:ring-emerald-950/50";
      case "TETAP":
        return "bg-amber-500 ring-amber-100 dark:ring-amber-950/50";
      case "LULUS":
        return "bg-blue-500 ring-blue-100 dark:ring-blue-950/50";
      case "KELUAR":
        return "bg-rose-500 ring-rose-100 dark:ring-rose-950/50";
      case "AKTIF":
      default:
        return "bg-primary ring-primary/20";
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-3">
        <div>
          <h3 className="text-base font-semibold text-foreground flex items-center gap-2">
            <GraduationCap className="h-4 w-4 text-primary" />
            Riwayat Akademik & Kenaikan Level
          </h3>
          <p className="text-xs text-muted-foreground">
            Rekam jejak tahun ajaran, kenaikan jenjang level, dan penempatan{" "}
            {santriName ? <strong>{santriName}</strong> : "santri"}.
            {currentLevelName && (
              <>
                {" "}Level saat ini:{" "}
                <span className="font-medium text-foreground">{currentLevelName}</span>.
              </>
            )}
          </p>
        </div>

        {!isNaikLevelOpen && (
          <PermissionGate permission="santri:edit-all">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setSelectedProgramId(programList[0] ? String(programList[0].id_program) : "");
                setSelectedTahunId(activeTahunId);
                setIsNaikLevelOpen(true);
              }}
              className="gap-1.5 h-8 shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              Naik Level
            </Button>
          </PermissionGate>
        )}
      </div>

      {/* Inline Naik Level Form */}
      {isNaikLevelOpen && (
        <form
          onSubmit={handleNaikLevelSubmit}
          className="rounded-lg border bg-muted/20 p-4 space-y-3"
        >
          <div className="pb-2 border-b">
            <h4 className="text-sm font-semibold text-foreground">
              Proses Kenaikan Level
            </h4>
            <p className="text-xs text-muted-foreground">
              Pilih program, level tujuan, dan tahun ajaran untuk {santriName || "santri ini"}.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="naik-program" className="text-xs">Program</Label>
              <Select
                value={effectiveProgramId ? String(effectiveProgramId) : ""}
                onValueChange={(val) => {
                  setSelectedProgramId(val);
                  setSelectedLevelId("");
                }}
              >
                <SelectTrigger id="naik-program" className="h-9 bg-background">
                  <SelectValue placeholder="Pilih program" />
                </SelectTrigger>
                <SelectContent>
                  {programList.map((p: { id_program: number; nama_program: string }) => (
                    <SelectItem key={p.id_program} value={String(p.id_program)}>
                      {p.nama_program}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label htmlFor="naik-level" className="text-xs">
                Level Tujuan <span className="text-destructive">*</span>
              </Label>
              <Select
                value={selectedLevelId}
                onValueChange={setSelectedLevelId}
                disabled={isLoadingLevels || levelList.length === 0}
              >
                <SelectTrigger id="naik-level" className="h-9 bg-background">
                  <SelectValue
                    placeholder={
                      isLoadingLevels
                        ? "Memuat level..."
                        : levelList.length === 0
                        ? "Belum ada level"
                        : "Pilih level tujuan"
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {levelList.map((lvl: { id_level: number; nama_level: string }) => (
                    <SelectItem
                      key={lvl.id_level}
                      value={String(lvl.id_level)}
                      disabled={currentLevelId === lvl.id_level}
                    >
                      {lvl.nama_level}
                      {currentLevelId === lvl.id_level ? " (Saat ini)" : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1 sm:col-span-2">
              <Label htmlFor="naik-tahun" className="text-xs">Tahun Ajaran</Label>
              <Select
                value={selectedTahunId || activeTahunId}
                onValueChange={setSelectedTahunId}
              >
                <SelectTrigger id="naik-tahun" className="h-9 bg-background">
                  <SelectValue placeholder="Pilih tahun ajaran" />
                </SelectTrigger>
                <SelectContent>
                  {tahunAjaranList.map((ta: { id_tahun_ajaran: number; nama: string; is_aktif?: boolean }) => (
                    <SelectItem key={ta.id_tahun_ajaran} value={String(ta.id_tahun_ajaran)}>
                      {ta.nama} {ta.is_aktif ? "(Aktif)" : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1 sm:col-span-2">
              <Label htmlFor="naik-alasan" className="text-xs">Catatan / Alasan (opsional)</Label>
              <Textarea
                id="naik-alasan"
                value={alasan}
                onChange={(e) => setAlasan(e.target.value)}
                placeholder="Contoh: Lulus ujian kenaikan juz 30 dengan predikat mumtaz"
                rows={2}
                className="bg-background text-xs"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsNaikLevelOpen(false)}
              disabled={naikLevelMutation.isPending}
            >
              Batal
            </Button>
            <Button type="submit" size="sm" disabled={naikLevelMutation.isPending || !selectedLevelId}>
              {naikLevelMutation.isPending && (
                <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
              )}
              Simpan Kenaikan Level
            </Button>
          </div>
        </form>
      )}

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
          <Loader2 className="h-6 w-6 animate-spin mb-2" />
          <span className="text-xs">Memuat riwayat akademik...</span>
        </div>
      ) : error ? (
        <Card className="border-destructive/20 bg-destructive/5">
          <CardContent className="p-4 text-xs text-destructive text-center">
            {error.message || "Gagal memuat riwayat akademik"}
          </CardContent>
        </Card>
      ) : riwayatList.length === 0 ? (
        <div className="rounded-lg border border-dashed p-8 text-center bg-muted/20">
          <GraduationCap className="h-8 w-8 text-muted-foreground mx-auto mb-2 opacity-50" />
          <p className="text-sm font-medium text-foreground">
            Belum Ada Riwayat Akademik
          </p>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
            {santriName || "Santri ini"} belum memiliki catatan riwayat tahun ajaran atau kenaikan level.
          </p>
        </div>
      ) : (
        <div className="relative pl-6 space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-border">
          {riwayatList.map((item) => {
            const halaqahName =
              item.halaqah?.nama_halaqah ||
              item.halaqah?.name_halaqah ||
              (item.id_halaqah ? `Halaqah #${item.id_halaqah}` : "-");

            return (
              <div key={item.id_riwayat} className="relative group">
                {/* Timeline node */}
                <div
                  className={`absolute -left-[27px] top-1.5 h-3.5 w-3.5 rounded-full ring-4 transition-transform group-hover:scale-110 ${getStatusColor(
                    item.status
                  )}`}
                />

                <Card className="shadow-xs transition-shadow hover:shadow-sm">
                  <CardContent className="p-4 space-y-3">
                    {/* Header: Tahun Ajaran & Status */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2.5">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-primary" />
                        <span className="font-semibold text-sm text-foreground">
                          {item.tahun_ajaran?.nama || `Tahun Ajaran #${item.id_tahun_ajaran}`}
                        </span>
                        {item.tahun_ajaran?.is_aktif && (
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-emerald-300 text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900/50">
                            Aktif
                          </Badge>
                        )}
                      </div>
                      <div>{renderStatusBadge(item.status)}</div>
                    </div>

                    {/* Level & Program + Halaqah */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="space-y-1">
                        <span className="text-muted-foreground flex items-center gap-1 font-medium">
                          <Layers className="h-3 w-3 text-primary" />
                          Level & Program:
                        </span>
                        <div className="font-medium text-foreground">
                          {item.level ? (
                            <span>
                              {item.level.nama_level}
                              {item.level.program && (
                                <span className="text-muted-foreground font-normal">
                                  {" "}({item.level.program.nama_program})
                                </span>
                              )}
                              {(item.level.target_juz_min !== undefined || item.level.target_juz_max !== undefined) && (
                                <span className="text-muted-foreground block text-[11px]">
                                  Target: Juz {item.level.target_juz_min ?? 0} &ndash; {item.level.target_juz_max ?? 30}
                                </span>
                              )}
                            </span>
                          ) : (
                            <span className="text-muted-foreground italic">Belum ditentukan</span>
                          )}
                        </div>
                      </div>

                      <div className="space-y-1">
                        <span className="text-muted-foreground flex items-center gap-1 font-medium">
                          <History className="h-3 w-3 text-primary" />
                          Penempatan <Term code="HALAQAH" />:
                        </span>
                        <div className="font-medium text-foreground">
                          {halaqahName}
                        </div>
                      </div>
                    </div>

                    {/* Alasan / Catatan */}
                    {item.alasan && (
                      <div className="rounded-md bg-muted/40 p-2.5 text-xs text-muted-foreground border">
                        <div className="flex items-center gap-1 font-medium text-foreground mb-0.5">
                          <AlertCircle className="h-3 w-3 text-primary" />
                          Catatan / Alasan:
                        </div>
                        <p className="italic">"{item.alasan}"</p>
                      </div>
                    )}

                    {/* Footer: Tanggal & Approver */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t text-[11px] text-muted-foreground">
                      <div className="flex items-center gap-1.5">
                        <Clock className="h-3 w-3" />
                        <span>
                          {item.tanggal_mulai
                            ? `Mulai: ${formatDate(item.tanggal_mulai)}`
                            : `Dicatat: ${formatDate(item.created_at)}`}
                          {item.tanggal_selesai ? ` s.d. ${formatDate(item.tanggal_selesai)}` : ""}
                        </span>
                      </div>

                      {item.user?.name && (
                        <div className="flex items-center gap-1">
                          <UserCheck className="h-3 w-3" />
                          <span>Disetujui oleh: <strong className="text-foreground">{item.user.name}</strong></span>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
