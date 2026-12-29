import { useEffect, useState } from "react";
import { BookOpen, AlertTriangle, X, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { MushafViewer } from "./MushafViewer";
import {
  JENIS_KESALAHAN_LIST,
  KESALAHAN_META,
} from "../modules/form/components/TaqwimMistakesSection";
import { computeGlobalAyahId } from "../utils/workspaceHelpers";
import type {
  JenisKesalahan,
  MushafSelection,
  SetoranKesalahanAyatInput,
} from "../types";
import { cn } from "@/lib/utils";

interface MushafPanelProps {
  initialPage?: number | null;
  selection: MushafSelection | null;
  onApplySelection: (sel: MushafSelection) => void;
  interactionMode: "range" | "mistake";
  onInteractionModeChange: (mode: "range" | "mistake") => void;
  mistakes: SetoranKesalahanAyatInput[];
  onAddMistake: (mistake: SetoranKesalahanAyatInput) => void;
  onClose?: () => void;
  isDrawer?: boolean;
}

export function MushafPanel({
  initialPage,
  selection,
  onApplySelection,
  interactionMode,
  onInteractionModeChange,
  mistakes,
  onAddMistake,
  onClose,
  isDrawer = false,
}: MushafPanelProps) {
  const [currentPage, setCurrentPage] = useState<number>(
    initialPage && initialPage >= 1 && initialPage <= 604
      ? initialPage
      : selection?.startPage || 1
  );
  const [localSelection, setLocalSelection] = useState<MushafSelection | null>(selection);
  const [selectionMode, setSelectionMode] = useState<"start" | "end">("start");
  const [pendingAyah, setPendingAyah] = useState<{
    surahNumber: number;
    surahName: string;
    ayahNumber: number;
    page: number;
  } | null>(null);
  const [mistakeNote, setMistakeNote] = useState("");

  useEffect(() => {
    if (initialPage && initialPage >= 1 && initialPage <= 604) {
      setCurrentPage(initialPage);
    }
  }, [initialPage]);

  useEffect(() => {
    setLocalSelection(selection);
  }, [selection]);

  const handleConfirmMistake = (jenis: JenisKesalahan) => {
    if (!pendingAyah) return;
    const globalId = computeGlobalAyahId(pendingAyah.surahNumber, pendingAyah.ayahNumber);
    if (!globalId) return;
    onAddMistake({
      id_ayat_global: globalId,
      jenis_kesalahan: jenis,
      catatan: mistakeNote.trim() || null,
      surah_name: pendingAyah.surahName,
      nomor_ayat: pendingAyah.ayahNumber,
      halaman: pendingAyah.page,
    });
    setPendingAyah(null);
    setMistakeNote("");
  };

  return (
    <div
      className={cn(
        "flex flex-col bg-card overflow-hidden",
        isDrawer
          ? "h-full w-full"
          : "rounded-xl border border-border w-full lg:w-[430px] xl:w-[460px] shrink-0 lg:sticky lg:top-4 h-[calc(100vh-140px)] min-h-[580px]"
      )}
    >
      {/* Header */}
      <div className="px-3.5 py-2.5 border-b border-border flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <BookOpen className="h-4 w-4 text-primary shrink-0" />
          <span className="text-xs font-bold text-foreground truncate">Mushaf 15 Baris</span>
          {mistakes.length > 0 ? (
            <Badge
              variant="outline"
              className="text-[10px] px-1.5 py-0 h-4 bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20 tabular-nums"
            >
              {mistakes.length} salah
            </Badge>
          ) : null}
        </div>
        {onClose ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-muted-foreground"
            onClick={onClose}
            aria-label="Tutup panel Mushaf"
          >
            <X className="h-4 w-4" />
          </Button>
        ) : null}
      </div>

      {/* Mode Switch */}
      <div className="px-3 py-2 border-b border-border flex items-center justify-between gap-2 bg-muted/20 shrink-0">
        <div className="grid grid-cols-2 gap-1 flex-1">
          <Button
            type="button"
            variant={interactionMode === "range" ? "default" : "ghost"}
            size="sm"
            className="h-7 text-[11px] font-medium gap-1"
            onClick={() => {
              onInteractionModeChange("range");
              setPendingAyah(null);
            }}
          >
            <BookOpen className="h-3 w-3" />
            Pilih Rentang
          </Button>
          <Button
            type="button"
            variant={interactionMode === "mistake" ? "default" : "ghost"}
            size="sm"
            className="h-7 text-[11px] font-medium gap-1"
            onClick={() => onInteractionModeChange("mistake")}
          >
            <AlertTriangle className="h-3 w-3" />
            Tandai Kesalahan
          </Button>
        </div>

        {interactionMode === "range" && localSelection ? (
          <Button
            type="button"
            size="sm"
            className="h-7 text-[11px] font-semibold gap-1 shrink-0"
            onClick={() => onApplySelection(localSelection)}
          >
            <Check className="h-3 w-3" />
            Terapkan
          </Button>
        ) : null}
      </div>

      {/* Quick Tag Bar for Mistake Mode */}
      {interactionMode === "mistake" && pendingAyah ? (
        <div className="px-3 py-2.5 border-b border-amber-500/30 bg-amber-500/5 space-y-2 shrink-0">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-foreground">
              Tandai {pendingAyah.surahName} : {pendingAyah.ayahNumber}
            </span>
            <button
              type="button"
              className="text-[11px] text-muted-foreground hover:text-foreground"
              onClick={() => setPendingAyah(null)}
            >
              Batal
            </button>
          </div>
          <Input
            value={mistakeNote}
            onChange={(e) => setMistakeNote(e.target.value)}
            placeholder="Catatan singkat (opsional)..."
            maxLength={300}
            className="h-7 text-xs bg-background"
          />
          <div className="flex flex-wrap gap-1.5">
            {JENIS_KESALAHAN_LIST.map((jenis) => (
              <Button
                key={jenis}
                type="button"
                variant="outline"
                size="sm"
                className={cn(
                  "h-6 px-2 text-[10px] font-semibold",
                  KESALAHAN_META[jenis].badgeClass
                )}
                onClick={() => handleConfirmMistake(jenis)}
              >
                {KESALAHAN_META[jenis].label}
              </Button>
            ))}
          </div>
        </div>
      ) : interactionMode === "mistake" ? (
        <div className="px-3 py-1.5 border-b border-border bg-muted/10 text-[11px] text-muted-foreground shrink-0">
          Klik ayat atau kata pada mushaf untuk menandai jenis kesalahan bacaan.
        </div>
      ) : null}

      {/* Mushaf Viewer Body */}
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
        <MushafViewer
          currentPage={currentPage}
          onPageChange={setCurrentPage}
          selection={localSelection}
          onSelectionChange={(sel) => {
            setLocalSelection(sel);
            if (sel && interactionMode === "range") {
              onApplySelection(sel);
            }
          }}
          selectionMode={selectionMode}
          onSelectionModeChange={setSelectionMode}
          interactionMode={interactionMode}
          mistakes={mistakes}
          onAyahClickForMistake={(info) => setPendingAyah(info)}
        />
      </div>
    </div>
  );
}
