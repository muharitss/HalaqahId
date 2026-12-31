import { useState } from "react";
import { BookMarked, Pencil, Search } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Term } from "@/components/ui/Term";
import { cn } from "@/lib/utils";
import { KabarWaliSheet, type KabarWaliTarget } from "@/features/setoran/components/KabarWaliSheet";
import { useBukuMutations, useBukuWorkspace } from "../hooks/useBukuPenghubung";
import type { BukuStudentRow } from "../types";
import { formatShortWeekRange } from "../utils/bukuPenghubungUtils";
import { SevenDayMutabaahStrip } from "../components/SevenDayMutabaahStrip";
import { BukuPenghubungDrawer } from "../components/BukuPenghubungDrawer";
import { WeeklyAssignmentDialog } from "../components/WeeklyAssignmentDialog";

export default function BukuPenghubungPage() {
  const [selectedHalaqahId, setSelectedHalaqahId] = useState<number | undefined>(undefined);
  const [search, setSearch] = useState("");
  const [activeStudent, setActiveStudent] = useState<BukuStudentRow | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [assignmentOpen, setAssignmentOpen] = useState(false);
  const [kabarTarget, setKabarTarget] = useState<KabarWaliTarget | null>(null);

  const workspaceQuery = useBukuWorkspace({ id_halaqah: selectedHalaqahId, search });
  const { upsertAssignment } = useBukuMutations();

  const openStudentDrawer = (student: BukuStudentRow) => {
    setActiveStudent(student);
    setDrawerOpen(true);
  };

  const handleOpenKabarWali = (student: BukuStudentRow) => {
    const ws = workspaceQuery.data;
    setKabarTarget({
      id_santri: student.id_santri,
      nama_santri: student.nama_santri,
      name_halaqah: ws?.selected_halaqah?.name_halaqah ?? null,
      primary_wali: student.primary_wali
        ? {
            id_wali: student.primary_wali.id_wali,
            nama_wali: student.primary_wali.nama_wali,
            hubungan: student.primary_wali.hubungan,
            no_telepon: student.primary_wali.no_telepon ?? null,
            wa_opt_in: student.primary_wali.wa_opt_in,
          }
        : null,
    });
  };

  if (workspaceQuery.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (workspaceQuery.isError || !workspaceQuery.data) {
    return (
      <Card className="p-8 text-center text-sm text-muted-foreground">
        Gagal memuat workspace Buku Penghubung. Silakan coba lagi.
      </Card>
    );
  }

  const ws = workspaceQuery.data;
  const selectedHalaqah = ws.selected_halaqah;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-lg bg-[#e2f6d4] text-[#336400] flex items-center justify-center shrink-0">
            <BookMarked className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              Buku Penghubung &amp; Mutabaah Rumah
            </h1>
            <p className="text-sm text-muted-foreground">
              {selectedHalaqah
                ? `${selectedHalaqah.name_halaqah} · ${selectedHalaqah.santri_count} `
                : "Belum ada "}
              <Term code="SANTRI" fallback="Santri" />
              {" · Sinergi murajaah bersama wali"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {ws.halaqah_options.length > 1 ? (
            <Select
              value={String(selectedHalaqah?.id_halaqah ?? "")}
              onValueChange={(v) => setSelectedHalaqahId(Number(v))}
            >
              <SelectTrigger className="w-56 h-9 text-sm bg-card">
                <SelectValue placeholder="Pilih Halaqah" />
              </SelectTrigger>
              <SelectContent>
                {ws.halaqah_options.map((h) => (
                  <SelectItem key={h.id_halaqah} value={String(h.id_halaqah)}>
                    {h.name_halaqah} ({h.santri_count})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : null}
          <Badge variant="secondary" className="rounded-full px-3 py-1 text-xs">
            {ws.sekolah.timezone_label} · Pekan Aktif
          </Badge>
        </div>
      </div>

      {!selectedHalaqah ? (
        <Card className="p-10 text-center text-sm text-muted-foreground">
          Anda belum memiliki <Term code="HALAQAH" fallback="Halaqah" /> binaan aktif.
        </Card>
      ) : (
        <>
          {/* Compliance Summary Strip */}
          <Card className="border-border bg-muted/20 shadow-xs">
            <CardContent className="p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="text-sm font-semibold text-foreground tabular-nums">
                  {ws.summary.checked_this_week} dari {ws.summary.total_santri} santri sudah disimak di rumah pekan ini ({ws.summary.compliance_percent}%)
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    variant="outline"
                    className="rounded-full bg-[#fef3c7] text-[#92400e] border-[#fde68a] text-xs"
                  >
                    {ws.summary.need_reminder} perlu pengingat
                  </Badge>
                  <Badge
                    variant="outline"
                    className="rounded-full bg-[#e2f6d4] text-[#336400] border-[#cceab8] text-xs"
                  >
                    {ws.summary.new_wali_notes} catatan wali
                  </Badge>
                </div>
              </div>
              <Progress value={ws.summary.compliance_percent} className="h-2" />
            </CardContent>
          </Card>

          {/* Focus PR Card */}
          <Card className="border-border shadow-xs">
            <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="text-xs font-medium text-muted-foreground">
                  Fokus PR Murajaah Pekan Ini
                </div>
                {ws.active_assignment ? (
                  <>
                    <div className="text-base font-semibold text-foreground">
                      {ws.active_assignment.judul_materi} · target {ws.active_assignment.target_simak_pekan}x simak/pekan
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {formatShortWeekRange(ws.week.start, ws.week.end)}
                      {ws.active_assignment.instruksi_singkat
                        ? ` · ${ws.active_assignment.instruksi_singkat}`
                        : ""}
                    </p>
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Belum ada target PR murajaah untuk pekan {formatShortWeekRange(ws.week.start, ws.week.end)}.
                  </p>
                )}
              </div>
              <Button variant="outline" size="sm" onClick={() => setAssignmentOpen(true)}>
                <Pencil className="h-3.5 w-3.5 mr-1.5" />
                {ws.active_assignment ? "Ubah Target Pekan Ini" : "Tetapkan Target Pekan Ini"}
              </Button>
            </CardContent>
          </Card>

          {/* Search & Student Mutabaah Rows */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-foreground">
                Kepatuhan <Term code="SANTRI" fallback="Santri" /> ({ws.students.length})
              </h2>
              <div className="relative w-full sm:w-64">
                <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari nama santri atau wali..."
                  className="pl-9 h-9 text-sm bg-card"
                />
              </div>
            </div>

            {ws.students.length === 0 ? (
              <Card className="p-8 text-center text-sm text-muted-foreground">
                Tidak ada santri yang sesuai pencarian.
              </Card>
            ) : (
              <div className="space-y-2.5">
                {ws.students.map((student) => {
                  const isSelected = drawerOpen && activeStudent?.id_santri === student.id_santri;
                  return (
                    <Card
                      key={student.id_santri}
                      className={cn(
                        "transition-colors cursor-pointer hover:border-foreground/30",
                        isSelected
                          ? "bg-[#e2f6d4]/50 border-[#336400]/40"
                          : "bg-card border-border"
                      )}
                      onClick={() => openStudentDrawer(student)}
                    >
                      <CardContent className="p-4 space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-foreground truncate">
                              {student.nama_santri}
                            </div>
                            <div className="text-xs text-muted-foreground truncate">
                              {student.primary_wali
                                ? `Wali: ${student.primary_wali.nama_wali}`
                                : "Wali belum terdaftar"}
                              {` · ${student.checked_days_count}/${student.target_simak_pekan} hari`}
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {student.has_wali_note ? (
                              <Badge
                                variant="outline"
                                className="rounded-full bg-[#fef3c7] text-[#92400e] border-[#fde68a] text-xs"
                              >
                                Catatan wali
                              </Badge>
                            ) : null}
                            <Badge
                              variant="outline"
                              className={cn(
                                "rounded-full text-xs",
                                student.latest_kelancaran === "LANCAR"
                                  ? "bg-[#e2f6d4] text-[#336400] border-[#cceab8]"
                                  : "bg-muted text-foreground border-border"
                              )}
                            >
                              {student.latest_kelancaran_label || "Belum disimak"}
                            </Badge>
                          </div>
                        </div>
                        <SevenDayMutabaahStrip days={student.strip_7d} />
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>

          <BukuPenghubungDrawer
            open={drawerOpen}
            onOpenChange={setDrawerOpen}
            student={activeStudent}
            quickTags={ws.quick_tags}
            onOpenKabarWali={handleOpenKabarWali}
          />

          <WeeklyAssignmentDialog
            open={assignmentOpen}
            onOpenChange={setAssignmentOpen}
            halaqahName={selectedHalaqah.name_halaqah}
            idHalaqah={selectedHalaqah.id_halaqah}
            initialMateri={ws.active_assignment?.judul_materi}
            initialInstruksi={ws.active_assignment?.instruksi_singkat ?? ""}
            initialTarget={ws.active_assignment?.target_simak_pekan ?? 5}
            isSaving={upsertAssignment.isPending}
            onSave={(payload) => upsertAssignment.mutateAsync(payload)}
          />

          <KabarWaliSheet
            open={Boolean(kabarTarget)}
            onOpenChange={(open) => {
              if (!open) setKabarTarget(null);
            }}
            target={kabarTarget}
          />
        </>
      )}
    </div>
  );
}
