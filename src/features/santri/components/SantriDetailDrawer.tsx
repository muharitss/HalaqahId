import { useEffect, useState, useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { PermissionGate } from "@/components/ui/PermissionGate";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Term } from "@/components/ui/Term";
import { useTargetList } from "@/features/settings";
import { useProgramList, useProgramLevels } from "@/features/program/api/queries/useProgramQueries";
import { TIPE_TARGET_LABELS, SATUAN_TARGET_LABELS, type TargetSekolah } from "@/types/domain/target";
import { toast } from "sonner";
import { getErrorMessage } from "@/utils/error";
import {
  User,
  Users,
  History,
  Phone,
  Target,
  Bookmark,
  Calendar,
  Pencil,
  ArrowRightLeft,
  GraduationCap,
  MapPin,
  Globe,
  FileText,
  Layers,
  Loader2,
  X,
  Check,
} from "lucide-react";
import {
  type Santri,
  type UpdateSantriData,
  type JenisKelamin,
  STATUS_SANTRI_LABELS,
  JENIS_KELAMIN_LABELS,
  type StatusSantri,
} from "../types";
import { useUpdateSantri } from "../api";
import { SantriWaliSection } from "./SantriWaliSection";
import { RiwayatHalaqahSection } from "./RiwayatHalaqahSection";
import { RiwayatAkademikSection } from "./RiwayatAkademikSection";

interface HalaqahOption {
  id_halaqah: number;
  name_halaqah?: string;
  nama_halaqah?: string;
}

export interface SantriDetailDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  santri: Santri | null;
  halaqahList: HalaqahOption[];
  initialTab?: "profil" | "wali" | "riwayat" | "akademik";
  onEditClick?: (santri: Santri) => void;
  onPindahHalaqahClick?: (santri: Santri) => void;
  onUpdated?: (updated: Santri) => void;
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

function formatDateId(dateString?: string | null): string {
  if (!dateString) return "-";
  try {
    const d = new Date(dateString);
    if (Number.isNaN(d.getTime())) return dateString;
    return d.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  } catch {
    return dateString;
  }
}

const EMPTY_PROGRAMS: Array<{ id_program: number; nama_program: string }> = [];

export function SantriDetailDrawer({
  isOpen,
  onClose,
  santri,
  halaqahList,
  initialTab = "profil",
  onPindahHalaqahClick,
  onUpdated,
}: SantriDetailDrawerProps) {
  const [activeTab, setActiveTab] = useState<string>(initialTab);
  const [isEditing, setIsEditing] = useState(false);

  // Edit form state
  const [namaSantri, setNamaSantri] = useState("");
  const [nis, setNis] = useState("");
  const [status, setStatus] = useState<StatusSantri>("AKTIF");
  const [nomorTelepon, setNomorTelepon] = useState("");
  const [targetId, setTargetId] = useState("__none__");
  const [programId, setProgramId] = useState("");
  const [levelId, setLevelId] = useState("__none__");
  const [jenisKelamin, setJenisKelamin] = useState("__none__");
  const [tempatLahir, setTempatLahir] = useState("");
  const [tanggalLahir, setTanggalLahir] = useState("");
  const [negaraAsal, setNegaraAsal] = useState("");
  const [alamat, setAlamat] = useState("");
  const [catatanKhusus, setCatatanKhusus] = useState("");

  const { data: targetList = [] as TargetSekolah[] } = useTargetList();
  const { data: programListData } = useProgramList();
  const programList = programListData ?? EMPTY_PROGRAMS;
  const activeProgramId = useMemo(() => {
    if (programId) return Number(programId);
    if (santri?.level?.id_program) return santri.level.id_program;
    return programList[0]?.id_program;
  }, [programId, santri?.level?.id_program, programList]);

  const { data: levelList = [] } = useProgramLevels(
    isEditing ? activeProgramId : undefined
  );

  const queryClient = useQueryClient();
  const updateMutation = useUpdateSantri(() => {
    queryClient.invalidateQueries({ queryKey: ["santri"] });
    queryClient.invalidateQueries({ queryKey: ["halaqah"] });
    queryClient.invalidateQueries({ queryKey: ["halaqah-management"] });
    toast.success("Profil santri berhasil diperbarui");
    setIsEditing(false);
  });

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setIsEditing(false);
    }
  }, [isOpen, santri?.id_santri, initialTab]);

  useEffect(() => {
    if (santri && isEditing) {
      setNamaSantri(santri.nama_santri ?? "");
      setNis(santri.nomor_induk_santri ?? "");
      setStatus(santri.status ?? "AKTIF");
      setNomorTelepon(santri.nomor_telepon ?? "");
      setTargetId(santri.id_target ? String(santri.id_target) : "__none__");
      setProgramId(
        santri.level?.id_program
          ? String(santri.level.id_program)
          : ""
      );
      setLevelId(santri.id_level ? String(santri.id_level) : "__none__");
      setJenisKelamin(santri.jenis_kelamin ?? "__none__");
      setTempatLahir(santri.tempat_lahir ?? "");
      setTanggalLahir(
        santri.tanggal_lahir ? String(santri.tanggal_lahir).slice(0, 10) : ""
      );
      setNegaraAsal(santri.negara_asal ?? "");
      setAlamat(santri.alamat ?? "");
      setCatatanKhusus(santri.catatan_khusus ?? "");
    }
  }, [santri, isEditing]);

  useEffect(() => {
    if (isEditing && !programId && programList.length > 0) {
      setProgramId(String(programList[0].id_program));
    }
  }, [isEditing, programId, programList]);

  const todayIso = new Date().toISOString().slice(0, 10);

  if (!santri) return null;

  const halaqahName =
    halaqahList.find((h) => h.id_halaqah === santri.id_halaqah)?.nama_halaqah ||
    halaqahList.find((h) => h.id_halaqah === santri.id_halaqah)?.name_halaqah ||
    santri.halaqah?.name_halaqah ||
    `Halaqah #${santri.id_halaqah}`;

  const renderStatusBadge = (s?: StatusSantri) => {
    switch (s) {
      case "LULUS":
        return (
          <Badge variant="secondary" className="bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400 border-blue-200 dark:border-blue-900/50">
            {STATUS_SANTRI_LABELS.LULUS}
          </Badge>
        );
      case "KELUAR":
        return (
          <Badge variant="destructive" className="bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400 border-rose-200 dark:border-rose-900/50">
            {STATUS_SANTRI_LABELS.KELUAR}
          </Badge>
        );
      case "CUTI":
        return (
          <Badge variant="outline" className="bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-400 border-amber-200 dark:border-amber-900/50">
            {STATUS_SANTRI_LABELS.CUTI}
          </Badge>
        );
      case "AKTIF":
      default:
        return (
          <Badge variant="secondary" className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/50">
            {STATUS_SANTRI_LABELS.AKTIF}
          </Badge>
        );
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaSantri.trim()) {
      toast.error("Nama santri wajib diisi");
      return;
    }
    const payload: UpdateSantriData = {
      nama_santri: namaSantri.trim(),
      nomor_induk_santri: nis.trim() || null,
      status,
      nomor_telepon: nomorTelepon.trim() || null,
      id_target: targetId === "__none__" ? null : Number(targetId),
      id_level: levelId === "__none__" ? null : Number(levelId),
      jenis_kelamin: jenisKelamin === "__none__" ? null : (jenisKelamin as JenisKelamin),
      tempat_lahir: tempatLahir.trim() || null,
      tanggal_lahir: tanggalLahir || null,
      negara_asal: negaraAsal.trim() || null,
      alamat: alamat.trim() || null,
      catatan_khusus: catatanKhusus.trim() || null,
    };
    try {
      const updated = await updateMutation.mutateAsync({ id: santri.id_santri, data: payload });
      if (updated) onUpdated?.(updated as Santri);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Gagal memperbarui profil santri"));
    }
  };

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-[540px] p-0 flex flex-col gap-0 overflow-hidden"
      >
        {/* Sticky Header */}
        <SheetHeader className="p-5 pb-4 border-b bg-card shrink-0 pr-12">
          <div className="flex items-start gap-3">
            <div className="h-11 w-11 rounded-full bg-primary/10 text-primary flex items-center justify-center font-semibold text-sm shrink-0">
              {getInitials(santri.nama_santri) || <User className="h-5 w-5" />}
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <SheetTitle className="text-base sm:text-lg font-bold leading-tight text-left">
                  {santri.nama_santri}
                </SheetTitle>
                {renderStatusBadge(santri.status)}
              </div>
              <SheetDescription className="text-xs text-left flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="font-mono">
                  {santri.nomor_induk_santri ? `NIS ${santri.nomor_induk_santri}` : "NIS belum diatur"}
                </span>
                <span>•</span>
                <span className="font-medium text-foreground">{halaqahName}</span>
                {santri.level?.nama_level && (
                  <>
                    <span>•</span>
                    <span>{santri.level.nama_level}</span>
                  </>
                )}
              </SheetDescription>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2">
            {onPindahHalaqahClick && (!santri.status || santri.status === "AKTIF") && (
              <PermissionGate permission="santri:edit-all">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onPindahHalaqahClick(santri)}
                  className="gap-1.5 h-8 text-xs"
                >
                  <ArrowRightLeft className="h-3.5 w-3.5" />
                  Pindah <Term code="HALAQAH" />
                </Button>
              </PermissionGate>
            )}
            {activeTab === "profil" && !isEditing && (
              <PermissionGate permission="santri.update">
                <Button
                  size="sm"
                  variant="default"
                  onClick={() => setIsEditing(true)}
                  className="gap-1.5 h-8 text-xs"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit Profil
                </Button>
              </PermissionGate>
            )}
          </div>
        </SheetHeader>

        {/* Tabs Body */}
        <Tabs
          value={activeTab}
          onValueChange={(val) => {
            setActiveTab(val);
            if (val !== "profil") setIsEditing(false);
          }}
          className="flex-1 flex flex-col min-h-0"
        >
          <div className="px-5 pt-3 pb-2 border-b bg-background shrink-0">
            <TabsList className="grid w-full grid-cols-4 h-auto p-1 gap-1">
              <TabsTrigger value="profil" className="gap-1.5 text-xs py-1.5 px-2">
                <User className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Profil</span>
              </TabsTrigger>
              <TabsTrigger value="wali" className="gap-1.5 text-xs py-1.5 px-2">
                <Users className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Wali</span>
              </TabsTrigger>
              <TabsTrigger value="riwayat" className="gap-1.5 text-xs py-1.5 px-2">
                <History className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Halaqah</span>
              </TabsTrigger>
              <TabsTrigger value="akademik" className="gap-1.5 text-xs py-1.5 px-2">
                <GraduationCap className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Akademik</span>
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="flex-1 overflow-y-auto p-5">
            {/* Tab 1: Profil & Biodata */}
            <TabsContent value="profil" className="mt-0 space-y-4">
              {isEditing ? (
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1 sm:col-span-2">
                      <Label htmlFor="edit-nama" className="text-xs">Nama Lengkap *</Label>
                      <Input
                        id="edit-nama"
                        value={namaSantri}
                        onChange={(e) => setNamaSantri(e.target.value)}
                        required
                        className="h-9"
                      />
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor="edit-nis" className="text-xs">NIS</Label>
                      <Input
                        id="edit-nis"
                        value={nis}
                        onChange={(e) => setNis(e.target.value)}
                        placeholder="Auto-generate jika kosong"
                        className="h-9 font-mono"
                      />
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor="edit-status" className="text-xs">Status</Label>
                      <Select value={status} onValueChange={(v: StatusSantri) => setStatus(v)}>
                        <SelectTrigger id="edit-status" className="h-9">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="AKTIF">{STATUS_SANTRI_LABELS.AKTIF}</SelectItem>
                          <SelectItem value="CUTI">{STATUS_SANTRI_LABELS.CUTI}</SelectItem>
                          <SelectItem value="LULUS">{STATUS_SANTRI_LABELS.LULUS}</SelectItem>
                          <SelectItem value="KELUAR">{STATUS_SANTRI_LABELS.KELUAR}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor="edit-jk" className="text-xs">Jenis Kelamin</Label>
                      <Select value={jenisKelamin} onValueChange={setJenisKelamin}>
                        <SelectTrigger id="edit-jk" className="h-9">
                          <SelectValue placeholder="Pilih" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="__none__">Belum diisi</SelectItem>
                          <SelectItem value="LAKI_LAKI">{JENIS_KELAMIN_LABELS.LAKI_LAKI}</SelectItem>
                          <SelectItem value="PEREMPUAN">{JENIS_KELAMIN_LABELS.PEREMPUAN}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor="edit-phone" className="text-xs">Nomor Telepon</Label>
                      <Input
                        id="edit-phone"
                        type="tel"
                        value={nomorTelepon}
                        onChange={(e) => setNomorTelepon(e.target.value)}
                        placeholder="08123456789"
                        className="h-9"
                      />
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor="edit-tempat-lahir" className="text-xs">Tempat Lahir</Label>
                      <Input
                        id="edit-tempat-lahir"
                        value={tempatLahir}
                        onChange={(e) => setTempatLahir(e.target.value)}
                        className="h-9"
                      />
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor="edit-tanggal-lahir" className="text-xs">Tanggal Lahir</Label>
                      <Input
                        id="edit-tanggal-lahir"
                        type="date"
                        max={todayIso}
                        value={tanggalLahir}
                        onChange={(e) => setTanggalLahir(e.target.value)}
                        className="h-9"
                      />
                    </div>

                    <div className="space-y-1 sm:col-span-2">
                      <Label htmlFor="edit-negara" className="text-xs">Negara Asal</Label>
                      <Input
                        id="edit-negara"
                        value={negaraAsal}
                        onChange={(e) => setNegaraAsal(e.target.value)}
                        placeholder="Indonesia"
                        className="h-9"
                      />
                    </div>

                    <div className="space-y-1 sm:col-span-2">
                      <Label htmlFor="edit-target" className="text-xs">Target Setoran</Label>
                      <Select value={targetId} onValueChange={setTargetId}>
                        <SelectTrigger id="edit-target" className="h-9">
                          <SelectValue placeholder="Pilih target" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="__none__">Bebas (Tanpa Target)</SelectItem>
                          {targetList.map((t) => (
                            <SelectItem key={t.id_target} value={String(t.id_target)}>
                              {t.nama_target} ({t.nilai_target} {SATUAN_TARGET_LABELS[t.satuan]}/
                              {TIPE_TARGET_LABELS[t.tipe].toLowerCase()})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {programList.length > 0 && (
                      <>
                        <div className="space-y-1">
                          <Label htmlFor="edit-program" className="text-xs">Program</Label>
                          <Select
                            value={activeProgramId ? String(activeProgramId) : ""}
                            onValueChange={(v) => {
                              setProgramId(v);
                              setLevelId("__none__");
                            }}
                          >
                            <SelectTrigger id="edit-program" className="h-9">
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
                          <Label htmlFor="edit-level" className="text-xs">Level Hafalan</Label>
                          <Select value={levelId} onValueChange={setLevelId}>
                            <SelectTrigger id="edit-level" className="h-9">
                              <SelectValue placeholder="Pilih level" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="__none__">Belum ditentukan</SelectItem>
                              {levelList.map((lvl: { id_level: number; nama_level: string }) => (
                                <SelectItem key={lvl.id_level} value={String(lvl.id_level)}>
                                  {lvl.nama_level}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </>
                    )}

                    <div className="space-y-1 sm:col-span-2">
                      <Label htmlFor="edit-alamat" className="text-xs">Alamat</Label>
                      <Textarea
                        id="edit-alamat"
                        value={alamat}
                        onChange={(e) => setAlamat(e.target.value)}
                        rows={2}
                        className="text-sm"
                      />
                    </div>

                    <div className="space-y-1 sm:col-span-2">
                      <Label htmlFor="edit-catatan" className="text-xs">Catatan Khusus</Label>
                      <Textarea
                        id="edit-catatan"
                        value={catatanKhusus}
                        onChange={(e) => setCatatanKhusus(e.target.value)}
                        rows={2}
                        placeholder="Catatan kesehatan, pembelajaran, atau informasi penting lain"
                        className="text-sm"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-3 border-t">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setIsEditing(false)}
                      disabled={updateMutation.isPending}
                      className="gap-1.5"
                    >
                      <X className="h-3.5 w-3.5" />
                      Batal
                    </Button>
                    <Button
                      type="submit"
                      size="sm"
                      disabled={updateMutation.isPending}
                      className="gap-1.5"
                    >
                      {updateMutation.isPending ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Check className="h-3.5 w-3.5" />
                      )}
                      Simpan Perubahan
                    </Button>
                  </div>
                </form>
              ) : (
                <div className="space-y-4">
                  {/* Academic Summary */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-3.5 rounded-lg border bg-card space-y-1">
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Bookmark className="h-3.5 w-3.5 text-primary" />
                        Nomor Induk Santri
                      </div>
                      <p className="font-semibold font-mono text-sm text-foreground">
                        {santri.nomor_induk_santri || (
                          <span className="font-normal italic text-muted-foreground">Belum diatur</span>
                        )}
                      </p>
                    </div>

                    <div className="p-3.5 rounded-lg border bg-card space-y-1">
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Layers className="h-3.5 w-3.5 text-primary" />
                        Level Hafalan
                      </div>
                      <p className="font-semibold text-sm text-foreground">
                        {santri.level ? (
                          <span>
                            {santri.level.nama_level}
                            {santri.level.program?.nama_program && (
                              <span className="text-xs font-normal text-muted-foreground ml-1">
                                ({santri.level.program.nama_program})
                              </span>
                            )}
                          </span>
                        ) : (
                          <span className="font-normal italic text-muted-foreground">Belum ditentukan</span>
                        )}
                      </p>
                    </div>

                    <div className="p-3.5 rounded-lg border bg-card space-y-1">
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Target className="h-3.5 w-3.5 text-primary" />
                        Target Hafalan
                      </div>
                      <p className="font-semibold text-sm text-foreground">
                        {santri.target ? santri.target.nama_target : (
                          <span className="font-normal italic text-muted-foreground">Bebas (Tanpa Target)</span>
                        )}
                      </p>
                    </div>

                    <div className="p-3.5 rounded-lg border bg-card space-y-1">
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Phone className="h-3.5 w-3.5 text-primary" />
                        Nomor Telepon
                      </div>
                      <p className="font-semibold text-sm text-foreground">
                        {santri.nomor_telepon ? (
                          <a
                            href={`https://wa.me/${santri.nomor_telepon.replace(/\D/g, "").replace(/^0/, "62")}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-primary hover:underline"
                          >
                            {santri.nomor_telepon}
                          </a>
                        ) : (
                          <span className="font-normal italic text-muted-foreground">Tidak ada</span>
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Biodata section */}
                  <div className="rounded-lg border bg-card divide-y">
                    <div className="px-4 py-2.5 bg-muted/30">
                      <h4 className="text-xs font-semibold text-foreground uppercase tracking-wide">
                        Biodata Pribadi
                      </h4>
                    </div>
                    <div className="px-4 py-2.5 flex items-center justify-between gap-4 text-sm">
                      <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                        <User className="h-3.5 w-3.5" /> Jenis Kelamin
                      </span>
                      <span className="font-medium text-foreground text-right">
                        {santri.jenis_kelamin
                          ? JENIS_KELAMIN_LABELS[santri.jenis_kelamin] ?? "-"
                          : "-"}
                      </span>
                    </div>
                    <div className="px-4 py-2.5 flex items-center justify-between gap-4 text-sm">
                      <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5" /> Tempat, Tgl Lahir
                      </span>
                      <span className="font-medium text-foreground text-right">
                        {santri.tempat_lahir || santri.tanggal_lahir
                          ? `${santri.tempat_lahir || "-"}${santri.tanggal_lahir ? `, ${formatDateId(santri.tanggal_lahir)}` : ""}`
                          : "-"}
                      </span>
                    </div>
                    <div className="px-4 py-2.5 flex items-center justify-between gap-4 text-sm">
                      <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                        <Globe className="h-3.5 w-3.5" /> Negara Asal
                      </span>
                      <span className="font-medium text-foreground text-right">
                        {santri.negara_asal || "-"}
                      </span>
                    </div>
                    <div className="px-4 py-2.5 flex items-start justify-between gap-4 text-sm">
                      <span className="text-xs text-muted-foreground flex items-center gap-1.5 shrink-0">
                        <MapPin className="h-3.5 w-3.5" /> Alamat
                      </span>
                      <span className="font-medium text-foreground text-right">
                        {santri.alamat || "-"}
                      </span>
                    </div>
                    <div className="px-4 py-2.5 flex items-center justify-between gap-4 text-sm">
                      <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5" /> Terdaftar
                      </span>
                      <span className="font-medium text-foreground text-right">
                        {formatDateId(santri.created_at)}
                      </span>
                    </div>
                  </div>

                  {santri.catatan_khusus && (
                    <div className="rounded-lg border border-amber-200 dark:border-amber-900/50 bg-amber-50/60 dark:bg-amber-950/20 p-3.5 space-y-1">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-400">
                        <FileText className="h-3.5 w-3.5" />
                        Catatan Khusus
                      </div>
                      <p className="text-xs text-foreground/90 leading-relaxed">
                        {santri.catatan_khusus}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </TabsContent>

            {/* Tab 2: Data Wali (Inline Form) */}
            <TabsContent value="wali" className="mt-0">
              <SantriWaliSection
                santriId={santri.id_santri}
                santriName={santri.nama_santri}
              />
            </TabsContent>

            {/* Tab 3: Riwayat Halaqah */}
            <TabsContent value="riwayat" className="mt-0">
              <RiwayatHalaqahSection
                santriId={santri.id_santri}
                santriName={santri.nama_santri}
                onPindahHalaqahClick={
                  onPindahHalaqahClick
                    ? () => onPindahHalaqahClick(santri)
                    : undefined
                }
              />
            </TabsContent>

            {/* Tab 4: Riwayat Akademik + Inline Naik Level */}
            <TabsContent value="akademik" className="mt-0">
              <RiwayatAkademikSection
                santriId={santri.id_santri}
                santriName={santri.nama_santri}
                currentLevelId={santri.id_level}
                currentLevelName={santri.level?.nama_level}
                currentHalaqahId={santri.id_halaqah}
              />
            </TabsContent>
          </div>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
}
