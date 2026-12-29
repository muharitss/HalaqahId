import { useMemo, useState } from "react";
import {
  Search,
  CheckCircle2,
  Circle,
  PanelLeftClose,
  PanelLeftOpen,
  Users,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import type { WorkspaceSantriItem } from "../types";

type QueueFilter = "ALL" | "BELUM" | "SUDAH";

const ABSENSI_STYLE: Record<string, { label: string; className: string }> = {
  HADIR: {
    label: "Hadir",
    className: "bg-primary/10 text-primary border-primary/20",
  },
  TERLAMBAT: {
    label: "Telat",
    className: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20",
  },
  IZIN: {
    label: "Izin",
    className: "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20",
  },
  SAKIT: {
    label: "Sakit",
    className: "bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/20",
  },
  ALFA: {
    label: "Alfa",
    className: "bg-destructive/10 text-destructive border-destructive/20",
  },
};

interface SantriQueuePanelProps {
  items: WorkspaceSantriItem[];
  summary?: {
    total_santri: number;
    sudah_setor: number;
    belum_setor: number;
  };
  selectedSantriId: number | null;
  onSelectSantri: (item: WorkspaceSantriItem) => void;
  isLoading?: boolean;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  isSheetMode?: boolean;
}

export function SantriQueuePanel({
  items,
  summary,
  selectedSantriId,
  onSelectSantri,
  isLoading = false,
  collapsed = false,
  onToggleCollapse,
  isSheetMode = false,
}: SantriQueuePanelProps) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<QueueFilter>("ALL");

  const total = summary?.total_santri ?? items.length;
  const sudah = summary?.sudah_setor ?? items.filter((i) => i.sudah_setor).length;
  const progressPct = total > 0 ? Math.round((sudah / total) * 100) : 0;

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (filter === "BELUM" && item.sudah_setor) return false;
      if (filter === "SUDAH" && !item.sudah_setor) return false;
      if (!q) return true;
      const nis = (item.nomor_induk_santri ?? item.nis ?? "").toLowerCase();
      return (
        item.nama_santri.toLowerCase().includes(q) ||
        nis.includes(q) ||
        (item.name_halaqah ?? "").toLowerCase().includes(q)
      );
    });
  }, [items, search, filter]);

  if (collapsed && !isSheetMode) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-border bg-card py-3 px-1.5 w-12 shrink-0 h-fit">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={onToggleCollapse}
          title="Buka Antrean Santri"
        >
          <PanelLeftOpen className="h-4 w-4" />
        </Button>
        <div className="flex flex-col items-center gap-1 text-[10px] font-semibold text-muted-foreground tabular-nums">
          <Users className="h-3.5 w-3.5 text-primary" />
          <span>
            {sudah}/{total}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex flex-col bg-card",
        isSheetMode
          ? "h-full"
          : "rounded-xl border border-border w-full lg:w-[268px] shrink-0 lg:sticky lg:top-4 max-h-[calc(100vh-140px)]"
      )}
    >
      {/* Header */}
      <div className="p-3.5 border-b border-border space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Users className="h-4 w-4 text-primary shrink-0" />
            <span className="text-xs font-bold text-foreground truncate">
              Antrean Santri
            </span>
            <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4 tabular-nums">
              {sudah}/{total}
            </Badge>
          </div>
          {!isSheetMode && onToggleCollapse ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-muted-foreground"
              onClick={onToggleCollapse}
              title="Lipat panel antrean"
            >
              <PanelLeftClose className="h-4 w-4" />
            </Button>
          ) : null}
        </div>

        {/* Progress Bar */}
        <div className="space-y-1">
          <Progress value={progressPct} className="h-1.5" />
          <div className="flex items-center justify-between text-[10px] text-muted-foreground tabular-nums">
            <span>{progressPct}% selesai</span>
            <span>{Math.max(0, total - sudah)} belum setor</span>
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama / NIS..."
            className="h-8 pl-8 text-xs"
          />
        </div>

        {/* Filter Chips */}
        <div className="grid grid-cols-3 gap-1">
          {(
            [
              { key: "ALL", label: "Semua" },
              { key: "BELUM", label: "Belum" },
              { key: "SUDAH", label: "Sudah" },
            ] as const
          ).map((f) => (
            <Button
              key={f.key}
              type="button"
              variant={filter === f.key ? "default" : "ghost"}
              size="sm"
              className="h-7 text-[11px] font-medium px-2"
              onClick={() => setFilter(f.key)}
            >
              {f.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Queue List */}
      <ScrollArea className="flex-1 min-h-0">
        <div className="p-2 space-y-1">
          {isLoading && items.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground">
              Memuat antrean santri...
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground">
              Tidak ada santri yang sesuai filter.
            </div>
          ) : (
            filteredItems.map((item) => {
              const isSelected = item.id_santri === selectedSantriId;
              const absensi = item.absensi_status
                ? ABSENSI_STYLE[item.absensi_status]
                : null;
              return (
                <button
                  key={item.id_santri}
                  type="button"
                  onClick={() => onSelectSantri(item)}
                  className={cn(
                    "w-full text-left rounded-lg px-2.5 py-2 transition-colors border flex items-center gap-2.5",
                    isSelected
                      ? "bg-primary/10 border-primary/30 text-foreground"
                      : "border-transparent hover:bg-muted/50 text-foreground"
                  )}
                >
                  {item.sudah_setor ? (
                    <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
                  ) : (
                    <Circle
                      className={cn(
                        "h-4 w-4 shrink-0",
                        isSelected ? "text-primary" : "text-muted-foreground/50"
                      )}
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold truncate">
                      {item.nama_santri}
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className="text-[10px] text-muted-foreground truncate">
                        {item.sudah_setor ? "Sudah setor" : "Belum setor"}
                      </span>
                      {item.name_halaqah ? (
                        <span className="text-[10px] text-muted-foreground/60 truncate">
                          · {item.name_halaqah}
                        </span>
                      ) : null}
                    </div>
                  </div>
                  {absensi ? (
                    <Badge
                      variant="outline"
                      className={cn(
                        "text-[9px] px-1.5 py-0 h-4 shrink-0 font-medium",
                        absensi.className
                      )}
                    >
                      {absensi.label}
                    </Badge>
                  ) : null}
                </button>
              );
            })
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
