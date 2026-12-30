import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ClipboardCopy,
  MessageCircle,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { buildSessionWrapUpSummaryText } from "../utils/ustadzWorkflowHelpers";
import type { WorkspaceContextResponse, WorkspaceSantriItem } from "../types";

interface SessionWrapUpSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspace: WorkspaceContextResponse | undefined;
  sesiName?: string;
  halaqahLabel?: string;
  onSelectSantri: (item: WorkspaceSantriItem) => void;
  onOpenKabarWali: (item: WorkspaceSantriItem) => void;
}

export function SessionWrapUpSheet({
  open,
  onOpenChange,
  workspace,
  sesiName,
  halaqahLabel,
  onSelectSantri,
  onOpenKabarWali,
}: SessionWrapUpSheetProps) {
  const [handoverNote, setHandoverNote] = useState("");

  const items = useMemo(() => workspace?.items ?? [], [workspace?.items]);
  const summary = workspace?.summary ?? {
    total_santri: 0,
    sudah_setor: 0,
    belum_setor: 0,
    hadir: 0,
    izin: 0,
    sakit: 0,
    alfa: 0,
    terlambat: 0,
    perlu_perhatian: 0,
    setoran_lancar: 0,
    rata_rata_taqwim: 0,
  };

  const belumAbsenCount = Math.max(
    0,
    summary.total_santri -
      (summary.hadir + summary.terlambat + summary.izin + summary.sakit + summary.alfa)
  );

  const belumSetorItems = useMemo(
    () =>
      items.filter(
        (i) => !i.sudah_setor && i.absensi_status !== "IZIN" && i.absensi_status !== "SAKIT"
      ),
    [items]
  );

  const perhatianItems = useMemo(
    () => items.filter((i) => i.needs_attention),
    [items]
  );

  const handleCopySummary = async () => {
    const text = buildSessionWrapUpSummaryText({
      tanggal: workspace?.tanggal ?? "",
      sesiName,
      halaqahLabel,
      summary,
      items,
      catatanHandover: handoverNote,
    });
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Rekap sesi disalin & siap dikirim ke grup / ustadz badal");
    } catch {
      toast.error("Gagal menyalin rekap sesi");
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-lg p-0 flex flex-col">
        <SheetHeader className="px-5 pt-5 pb-3 border-b border-border">
          <SheetTitle className="flex items-center gap-2 text-base">
            <UserCheck className="h-4 w-4 text-primary" />
            Ringkasan &amp; Tutup Sesi
          </SheetTitle>
          <SheetDescription className="text-xs">
            {sesiName ? `${sesiName} · ` : ""}
            {workspace?.tanggal || "Hari ini"}
            {halaqahLabel ? ` · ${halaqahLabel}` : ""}
          </SheetDescription>
        </SheetHeader>

        <ScrollArea className="flex-1">
          <div className="p-5 space-y-5">
            {/* Key metrics strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="rounded-lg border border-border bg-card p-2.5">
                <div className="text-[10px] text-muted-foreground">Hadir / Telat</div>
                <div className="text-lg font-bold tabular-nums">
                  {summary.hadir + summary.terlambat}
                </div>
                <div className="text-[10px] text-muted-foreground">
                  {belumAbsenCount > 0 ? `${belumAbsenCount} belum absen` : "Semua terabsen"}
                </div>
              </div>
              <div className="rounded-lg border border-border bg-card p-2.5">
                <div className="text-[10px] text-muted-foreground">Sudah Setor</div>
                <div className="text-lg font-bold tabular-nums">
                  {summary.sudah_setor}/{summary.total_santri}
                </div>
                <div className="text-[10px] text-muted-foreground">
                  {summary.belum_setor} belum setor
                </div>
              </div>
              <div className="rounded-lg border border-border bg-card p-2.5">
                <div className="text-[10px] text-muted-foreground">Lancar (0 Taqwim)</div>
                <div className="text-lg font-bold tabular-nums">
                  {summary.setoran_lancar ?? 0}
                </div>
                <div className="text-[10px] text-muted-foreground">
                  Rata-rata: {summary.rata_rata_taqwim ?? 0}
                </div>
              </div>
              <div className="rounded-lg border border-border bg-card p-2.5">
                <div className="text-[10px] text-muted-foreground">Perlu Perhatian</div>
                <div className="text-lg font-bold tabular-nums">
                  {summary.perlu_perhatian ?? perhatianItems.length}
                </div>
                <div className="text-[10px] text-muted-foreground">
                  Izin {summary.izin} · Sakit {summary.sakit} · Alfa {summary.alfa}
                </div>
              </div>
            </div>

            {/* Perlu Perhatian */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
                Perlu Tindak Lanjut ({perhatianItems.length})
              </div>
              {perhatianItems.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border p-3 text-xs text-muted-foreground text-center">
                  Tidak ada santri dengan tanda perhatian pada sesi ini.
                </div>
              ) : (
                <div className="divide-y divide-border rounded-lg border border-border bg-card">
                  {perhatianItems.map((item) => (
                    <div
                      key={item.id_santri}
                      className="p-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">
                          {item.nama_santri}
                        </div>
                        <div className="text-[10px] text-muted-foreground truncate">
                          {(item.attention_reasons ?? []).join(" · ")}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-[11px]"
                          onClick={() => {
                            onSelectSantri(item);
                            onOpenChange(false);
                          }}
                        >
                          Simak
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => onOpenKabarWali(item)}
                          title={`Kabar wali ${item.nama_santri}`}
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Belum Setor */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-foreground">
                <span>Belum Setor ({belumSetorItems.length})</span>
                {belumSetorItems.length === 0 ? (
                  <Badge variant="outline" className="text-[10px] bg-primary/10 text-primary border-primary/20">
                    Tuntas
                  </Badge>
                ) : null}
              </div>
              {belumSetorItems.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {belumSetorItems.map((item) => (
                    <button
                      key={item.id_santri}
                      type="button"
                      onClick={() => {
                        onSelectSantri(item);
                        onOpenChange(false);
                      }}
                      className="rounded-full border border-border bg-muted/40 hover:bg-muted px-2.5 py-1 text-[11px] font-medium transition-colors"
                    >
                      {item.nama_santri}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            {/* Handover note */}
            <div className="space-y-1.5 pt-2 border-t border-border">
              <label className="text-xs font-semibold text-foreground block">
                Catatan Serah Terima / Handover (Opsional)
              </label>
              <Textarea
                rows={3}
                value={handoverNote}
                onChange={(e) => setHandoverNote(e.target.value)}
                placeholder="Mis. Besok fokus murajaah Juz 29 bersama ustadz badal; Fulan perlu perhatian khusus di halaman 12..."
                className="text-xs resize-none"
              />
              <Button
                type="button"
                className="w-full h-9 text-xs font-semibold gap-1.5 mt-2"
                onClick={handleCopySummary}
              >
                <ClipboardCopy className="h-3.5 w-3.5" />
                Salin Rekap Sesi untuk Grup / Badal
              </Button>
            </div>
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}
