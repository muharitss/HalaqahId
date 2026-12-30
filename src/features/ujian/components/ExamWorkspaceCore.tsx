import { useCallback, useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpen, Lock, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { MushafPanel } from "@/features/setoran/components/MushafPanel";
import type { MushafSelection } from "@/features/setoran/types";
import {
  ujianService,
  type ExamSchedule,
  type PesertaItem,
} from "@/features/setoran/api/ujian-api";
import { PesertaQueuePanel, type QueueStatusFilter } from "./PesertaQueuePanel";
import { ExamGradingCard } from "./ExamGradingCard";
import { cn } from "@/lib/utils";

interface ExamWorkspaceCoreProps {
  initialJadwalId?: number | null;
  initialSantriId?: number | null;
  initialMode?: "normal" | "remedial" | "revisi";
  canManage: boolean;
  roleBasePath: string;
  onScheduleChange?: (idJadwal: number) => void;
}

export function ExamWorkspaceCore({
  initialJadwalId,
  initialSantriId,
  initialMode = "normal",
  canManage,
  roleBasePath,
  onScheduleChange,
}: ExamWorkspaceCoreProps) {
  const queryClient = useQueryClient();
  const [selectedJadwalId, setSelectedJadwalId] = useState<number | null>(initialJadwalId ?? null);
  const [selectedSantriId, setSelectedSantriId] = useState<number | null>(initialSantriId ?? null);
  const [modeOverride, setModeOverride] = useState<"normal" | "remedial" | "revisi">(initialMode);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<QueueStatusFilter>("ALL");
  const [showMushaf, setShowMushaf] = useState(false);
  const [mobileQueueOpen, setMobileQueueOpen] = useState(false);
  const [mobileMushafOpen, setMobileMushafOpen] = useState(false);
  const [mushafSelection, setMushafSelection] = useState<MushafSelection | null>(null);
  const [pendingMushafApply, setPendingMushafApply] = useState<MushafSelection | null>(null);

  useEffect(() => {
    if (initialJadwalId) setSelectedJadwalId(initialJadwalId);
  }, [initialJadwalId]);

  useEffect(() => {
    if (initialSantriId) setSelectedSantriId(initialSantriId);
  }, [initialSantriId]);

  useEffect(() => {
    setModeOverride(initialMode);
  }, [initialMode]);

  const schedulesQuery = useQuery({
    queryKey: ["ujian-schedules-workspace"],
    queryFn: async () => {
      const res = await ujianService.getExamSchedules({ include_summary: true });
      return res.data || [];
    },
  });

  const schedules = useMemo(() => {
    const all = schedulesQuery.data || [];
    return all.filter((s) => s.status === "AKTIF" || s.status === "SELESAI");
  }, [schedulesQuery.data]);

  useEffect(() => {
    if (!selectedJadwalId && schedules.length > 0) {
      const firstActive = schedules.find((s) => s.status === "AKTIF") || schedules[0];
      setSelectedJadwalId(firstActive.id_jadwal);
    }
  }, [selectedJadwalId, schedules]);

  const selectedSchedule: ExamSchedule | null = useMemo(
    () => schedules.find((s) => s.id_jadwal === selectedJadwalId) || null,
    [schedules, selectedJadwalId],
  );

  const pesertaQuery = useQuery({
    queryKey: ["ujian-peserta", selectedJadwalId, statusFilter, search],
    queryFn: async () => {
      const res = await ujianService.getJadwalPeserta(selectedJadwalId!, {
        status: statusFilter,
        search: search.trim() || undefined,
        limit: 200,
      });
      return res.data;
    },
    enabled: Boolean(selectedJadwalId),
  });

  const pesertaItems = useMemo(() => pesertaQuery.data?.items || [], [pesertaQuery.data?.items]);
  const summary = pesertaQuery.data?.summary || {
    total_target: 0,
    belum_diuji: 0,
    lulus: 0,
    perlu_remedial: 0,
    susulan: 0,
    sudah_dinilai: 0,
    persentase_selesai: 0,
  };

  useEffect(() => {
    if (pesertaItems.length === 0) return;
    if (selectedSantriId && pesertaItems.some((p) => p.id_santri === selectedSantriId)) {
      return;
    }
    const nextCandidate =
      pesertaItems.find((p) => p.status_peserta === "BELUM_DIUJI") || pesertaItems[0];
    if (nextCandidate) {
      setSelectedSantriId(nextCandidate.id_santri);
    }
  }, [pesertaItems, selectedSantriId]);

  const selectedPeserta: PesertaItem | null = useMemo(
    () => pesertaItems.find((p) => p.id_santri === selectedSantriId) || null,
    [pesertaItems, selectedSantriId],
  );

  const autoRangeQuery = useQuery({
    queryKey: [
      "ujian-autorange",
      selectedJadwalId,
      selectedPeserta?.id_santri,
      selectedSchedule?.periode_start,
      selectedSchedule?.periode_end,
    ],
    queryFn: async () => {
      const res = await ujianService.getAutoRange(
        selectedPeserta!.id_santri,
        selectedSchedule!.id_jadwal,
        {
          periode_start: selectedSchedule!.periode_start.slice(0, 10),
          periode_end: selectedSchedule!.periode_end.slice(0, 10),
        },
      );
      return res.data || null;
    },
    enabled: Boolean(selectedJadwalId && selectedPeserta?.id_santri && selectedSchedule),
  });

  const handleSaved = useCallback(
    async ({ advanceNext }: { advanceNext: boolean }) => {
      setModeOverride("normal");
      await queryClient.invalidateQueries({ queryKey: ["ujian-peserta", selectedJadwalId] });
      await queryClient.invalidateQueries({ queryKey: ["ujian-schedules-workspace"] });
      await queryClient.invalidateQueries({ queryKey: ["ujian-laporan"] });
      if (advanceNext && selectedSantriId) {
        const currentIdx = pesertaItems.findIndex((p) => p.id_santri === selectedSantriId);
        const remaining = [
          ...pesertaItems.slice(currentIdx + 1),
          ...pesertaItems.slice(0, Math.max(0, currentIdx)),
        ];
        const nextItem =
          remaining.find((p) =>
            statusFilter === "PERLU_REMEDIAL"
              ? p.status_peserta === "PERLU_REMEDIAL"
              : p.status_peserta === "BELUM_DIUJI",
          ) || remaining[0];
        if (nextItem) {
          setSelectedSantriId(nextItem.id_santri);
        }
      }
    },
    [queryClient, selectedJadwalId, selectedSantriId, pesertaItems, statusFilter],
  );

  const handleApplyMushaf = useCallback((sel: MushafSelection) => {
    setMushafSelection(sel);
    setPendingMushafApply(sel);
    setMobileMushafOpen(false);
  }, []);

  if (schedulesQuery.isLoading) {
    return <Skeleton className="h-96 w-full rounded-xl" />;
  }

  if (schedules.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center space-y-2">
        <Users className="h-8 w-8 text-muted-foreground/50 mx-auto" />
        <p className="text-sm font-medium text-foreground">Belum ada jadwal ujian aktif</p>
        <p className="text-xs text-muted-foreground">
          Aktifkan jadwal ujian terlebih dahulu pada tab Jadwal &amp; Peserta.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Schedule selector bar */}
      <div className="rounded-xl border border-border bg-card p-3 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 min-w-0 flex-1">
          <Select
            value={selectedJadwalId ? String(selectedJadwalId) : ""}
            onValueChange={(v) => {
              const id = Number(v);
              setSelectedJadwalId(id);
              setSelectedSantriId(null);
              setModeOverride("normal");
              onScheduleChange?.(id);
            }}
          >
            <SelectTrigger className="h-9 w-full sm:w-80 text-xs font-medium">
              <SelectValue placeholder="Pilih jadwal ujian..." />
            </SelectTrigger>
            <SelectContent>
              {schedules.map((s) => (
                <SelectItem key={s.id_jadwal} value={String(s.id_jadwal)}>
                  {s.judul_jadwal} ({s.status})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {selectedSchedule && (
            <>
              <Badge
                variant="outline"
                className={cn(
                  "text-[11px]",
                  selectedSchedule.status === "AKTIF"
                    ? "bg-primary/10 text-primary border-primary/30"
                    : "text-muted-foreground",
                )}
              >
                {selectedSchedule.status === "AKTIF" ? "Aktif" : "Selesai"}
              </Badge>
              {selectedSchedule.is_snapshot_locked && (
                <Badge variant="outline" className="text-[11px] gap-1 text-muted-foreground">
                  <Lock className="h-3 w-3" /> Snapshot terkunci
                </Badge>
              )}
              <Badge variant="secondary" className="text-[11px]">
                {selectedSchedule.template?.metode_penilaian === "RUBRIK" ? "Rubrik" : "Formula"} ·{" "}
                {selectedSchedule.template?.jenis_ujian === "MULTI_SOAL"
                  ? "Multi-soal"
                  : "Single pass"}
              </Badge>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 text-xs lg:hidden gap-1.5"
            onClick={() => setMobileQueueOpen(true)}
          >
            <Users className="h-3.5 w-3.5" />
            Antrean ({summary.sudah_dinilai}/{summary.total_target})
          </Button>
          <Button
            type="button"
            variant={showMushaf ? "default" : "outline"}
            size="sm"
            className="hidden lg:inline-flex h-8 text-xs gap-1.5"
            onClick={() => setShowMushaf((p) => !p)}
          >
            <BookOpen className="h-3.5 w-3.5" />
            {showMushaf ? "Sembunyikan Mushaf" : "Mushaf 15 baris"}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="lg:hidden h-8 text-xs gap-1.5"
            onClick={() => setMobileMushafOpen(true)}
          >
            <BookOpen className="h-3.5 w-3.5" />
            Mushaf
          </Button>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="flex flex-col lg:flex-row gap-4 items-start">
        <div className="hidden lg:block w-72 shrink-0 lg:sticky lg:top-4">
          <PesertaQueuePanel
            items={pesertaItems}
            summary={summary}
            isLoading={pesertaQuery.isLoading}
            selectedSantriId={selectedSantriId}
            onSelectSantri={(item) => {
              setSelectedSantriId(item.id_santri);
              setModeOverride("normal");
            }}
            search={search}
            onSearchChange={setSearch}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            className="max-h-[calc(100vh-190px)]"
          />
        </div>

        <div className="flex-1 min-w-0 w-full">
          {selectedSchedule && selectedPeserta ? (
            <ExamGradingCard
              schedule={selectedSchedule}
              peserta={selectedPeserta}
              autoRange={autoRangeQuery.data ?? null}
              loadingRange={autoRangeQuery.isLoading}
              modeOverride={modeOverride}
              canManage={canManage}
              roleBasePath={roleBasePath}
              pendingMushafSelection={pendingMushafApply}
              onMushafSelectionConsumed={() => setPendingMushafApply(null)}
              onSaved={handleSaved}
            />
          ) : (
            <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center text-xs text-muted-foreground">
              Pilih santri dari antrean peserta untuk mulai menilai.
            </div>
          )}
        </div>

        {showMushaf && (
          <div className="hidden lg:block shrink-0">
            <MushafPanel
              initialPage={autoRangeQuery.data?.start_page ?? selectedPeserta?.snapshot?.start_page ?? 1}
              selection={mushafSelection}
              onApplySelection={handleApplyMushaf}
              interactionMode="range"
              onInteractionModeChange={() => {}}
              mistakes={[]}
              onAddMistake={() => {}}
              onClose={() => setShowMushaf(false)}
            />
          </div>
        )}
      </div>

      {/* Mobile Queue Drawer */}
      <Sheet open={mobileQueueOpen} onOpenChange={setMobileQueueOpen}>
        <SheetContent side="left" className="w-[320px] p-3 flex flex-col">
          <SheetHeader className="pb-2">
            <SheetTitle className="text-sm">Antrean Peserta</SheetTitle>
          </SheetHeader>
          <PesertaQueuePanel
            items={pesertaItems}
            summary={summary}
            isLoading={pesertaQuery.isLoading}
            selectedSantriId={selectedSantriId}
            onSelectSantri={(item) => {
              setSelectedSantriId(item.id_santri);
              setModeOverride("normal");
              setMobileQueueOpen(false);
            }}
            search={search}
            onSearchChange={setSearch}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            className="flex-1 min-h-0"
          />
        </SheetContent>
      </Sheet>

      {/* Mobile Mushaf Drawer */}
      <Sheet open={mobileMushafOpen} onOpenChange={setMobileMushafOpen}>
        <SheetContent side="right" className="w-full sm:w-[440px] p-0">
          <MushafPanel
            initialPage={autoRangeQuery.data?.start_page ?? selectedPeserta?.snapshot?.start_page ?? 1}
            selection={mushafSelection}
            onApplySelection={handleApplyMushaf}
            interactionMode="range"
            onInteractionModeChange={() => {}}
            mistakes={[]}
            onAddMistake={() => {}}
            onClose={() => setMobileMushafOpen(false)}
            isDrawer
          />
        </SheetContent>
      </Sheet>
    </div>
  );
}
