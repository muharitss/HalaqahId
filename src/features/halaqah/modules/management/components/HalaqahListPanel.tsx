import { useState, useMemo, useEffect } from "react";
import {
  Search,
  Users,
  Clock,
  MoreVertical,
  Edit2,
  Trash2,
  UserPlus,
  ChevronRight,
  AlertCircle,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PermissionGate } from "@/components/ui/PermissionGate";
import { Term } from "@/components/ui/Term";
import { useTerminology } from "@/hooks/useTerminology";
import type { Halaqah, Santri } from "@/features/halaqah/types";
import { cn } from "@/lib/utils";

export interface HalaqahListPanelProps {
  halaqahs: Halaqah[];
  selectedHalaqahId?: number | null;
  santriMap: Record<number, Santri[]>;
  onSelectHalaqah: (halaqah: Halaqah) => void;
  onAddSantri: (halaqah: Halaqah) => void;
  onEdit: (halaqah: Halaqah) => void;
  onDelete: (halaqah: Halaqah) => void;
  onManageMuhafiz?: (halaqah: Halaqah) => void;
}

const PAGE_SIZE = 10;

const JENIS_FILTERS = [
  { value: "ALL", label: "Semua" },
  { value: "TAHFIDZ", label: "Tahfidz" },
  { value: "BACAAN", label: "Bacaan" },
  { value: "INTENSIF", label: "Intensif" },
] as const;

export function getJenisLabel(jenis?: string): string {
  switch (jenis) {
    case "BACAAN":
      return "Bacaan";
    case "INTENSIF":
      return "Intensif";
    case "TAHFIDZ":
    default:
      return "Tahfidz";
  }
}

export function getJenisBadgeClass(jenis?: string): string {
  switch (jenis) {
    case "BACAAN":
      return "bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border-blue-200 dark:border-blue-900/50";
    case "INTENSIF":
      return "bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 border-amber-200 dark:border-amber-900/50";
    case "TAHFIDZ":
    default:
      return "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900/50";
  }
}

export interface PrimaryMuhafizCandidate {
  id_user: number;
  name: string;
  peran?: "UTAMA" | "PENDAMPING" | "PENGGANTI" | string;
  is_active?: boolean;
}

export function selectPrimaryMuhafiz(
  muhafizList?: PrimaryMuhafizCandidate[] | null,
  fallback?: { id_user: number; name: string } | null
): PrimaryMuhafizCandidate | null {
  if (muhafizList && muhafizList.length > 0) {
    const active = muhafizList.filter((m) => m.is_active !== false);
    const activeUtama = active.find((m) => m.peran === "UTAMA");
    if (activeUtama) return activeUtama;
    if (active.length > 0) return active[0];
  }
  if (fallback?.name) {
    return { id_user: fallback.id_user, name: fallback.name, peran: "UTAMA", is_active: true };
  }
  return null;
}

export function HalaqahListPanel({
  halaqahs,
  selectedHalaqahId,
  santriMap,
  onSelectHalaqah,
  onAddSantri,
  onEdit,
  onDelete,
}: HalaqahListPanelProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [jenisFilter, setJenisFilter] = useState<string>("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const labelHalaqah = useTerminology("HALAQAH");

  useEffect(() => {
    setCurrentPage(1);
  }, [halaqahs.length, searchTerm, jenisFilter]);

  const filteredHalaqahs = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    return halaqahs.filter((h) => {
      const matchesJenis = jenisFilter === "ALL" || (h.jenis || "TAHFIDZ") === jenisFilter;
      if (!matchesJenis) return false;
      if (!term) return true;
      const nameMatch = h.name_halaqah.toLowerCase().includes(term);
      const muhafizMatch =
        (h.muhafiz?.name || "").toLowerCase().includes(term) ||
        (h.muhafiz_list || []).some((m) => m.name.toLowerCase().includes(term));
      return nameMatch || muhafizMatch;
    });
  }, [halaqahs, searchTerm, jenisFilter]);

  const totalPages = Math.ceil(filteredHalaqahs.length / PAGE_SIZE);
  const displayedHalaqahs = filteredHalaqahs.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder={`Cari ${labelHalaqah.toLowerCase()} atau muhafiz...`}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-9 h-9 bg-card text-xs sm:text-sm"
        />
      </div>

      {/* Jenis filter chips */}
      <div className="flex flex-wrap items-center gap-1.5">
        {JENIS_FILTERS.map((f) => {
          const active = jenisFilter === f.value;
          return (
            <button
              key={f.value}
              type="button"
              onClick={() => setJenisFilter(f.value)}
              className={cn(
                "px-2.5 py-1 rounded-md text-xs font-medium transition-colors border",
                active
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-card text-muted-foreground border-border hover:bg-muted/50 hover:text-foreground"
              )}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
        <span>
          Total: <strong>{filteredHalaqahs.length}</strong> {labelHalaqah.toLowerCase()}
        </span>
        {totalPages > 1 && (
          <span>
            Hal {currentPage} / {totalPages}
          </span>
        )}
      </div>

      <div className="space-y-2">
        {displayedHalaqahs.length > 0 ? (
          displayedHalaqahs.map((h) => {
            const isSelected = selectedHalaqahId === h.id_halaqah;
            const santriCount = santriMap[h.id_halaqah]?.length ?? h.total_santri ?? 0;
            const sesiCount = h.sesi_halaqahs?.length ?? 0;
            const activeTeam = (h.muhafiz_list || []).filter((m) => m.is_active !== false);
            const primaryMuhafiz = selectPrimaryMuhafiz(h.muhafiz_list, h.muhafiz);
            const extraCount = Math.max(0, activeTeam.length - 1);

            return (
              <div
                key={h.id_halaqah}
                role="button"
                tabIndex={0}
                onClick={() => onSelectHalaqah(h)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectHalaqah(h);
                  }
                }}
                className={cn(
                  "group relative p-3 rounded-lg border text-left transition-all cursor-pointer flex items-start justify-between gap-2.5",
                  isSelected
                    ? "bg-primary/5 border-primary ring-1 ring-primary/30"
                    : "bg-card hover:bg-muted/40 hover:border-muted-foreground/30 border-border"
                )}
              >
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="font-semibold text-sm truncate text-foreground">
                      {h.name_halaqah}
                    </h4>
                    <Badge
                      variant="outline"
                      className={cn("text-[10px] px-1.5 py-0 font-medium", getJenisBadgeClass(h.jenis))}
                    >
                      {getJenisLabel(h.jenis)}
                    </Badge>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground truncate">
                    {primaryMuhafiz ? (
                      <>
                        <span className="truncate">{primaryMuhafiz.name}</span>
                        {extraCount > 0 && (
                          <span className="text-[10px] font-medium px-1.5 py-0 rounded bg-muted text-foreground shrink-0">
                            +{extraCount}
                          </span>
                        )}
                      </>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 font-medium">
                        <AlertCircle className="h-3 w-3 shrink-0" />
                        Belum ada muhafiz
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3 w-3" />
                      {santriCount} santri
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {sesiCount} sesi
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-0.5 shrink-0">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground hover:text-foreground"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <MoreVertical className="h-3.5 w-3.5" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                      align="end"
                      className="w-44"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <DropdownMenuLabel>Aksi {labelHalaqah}</DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      <PermissionGate permission="santri.create">
                        <DropdownMenuItem onClick={() => onAddSantri(h)} className="cursor-pointer">
                          <UserPlus className="mr-2 h-3.5 w-3.5" />
                          <span>Tambah <Term code="SANTRI" /></span>
                        </DropdownMenuItem>
                      </PermissionGate>
                      <PermissionGate permission="halaqah.update">
                        <DropdownMenuItem onClick={() => onEdit(h)} className="cursor-pointer">
                          <Edit2 className="mr-2 h-3.5 w-3.5" />
                          <span>Edit {labelHalaqah}</span>
                        </DropdownMenuItem>
                      </PermissionGate>
                      <PermissionGate permission="halaqah.delete">
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => onDelete(h)}
                          className="cursor-pointer text-destructive focus:text-destructive"
                        >
                          <Trash2 className="mr-2 h-3.5 w-3.5" />
                          <span>Hapus {labelHalaqah}</span>
                        </DropdownMenuItem>
                      </PermissionGate>
                    </DropdownMenuContent>
                  </DropdownMenu>

                  <ChevronRight
                    className={cn(
                      "h-4 w-4 transition-colors",
                      isSelected
                        ? "text-primary"
                        : "text-muted-foreground/40 group-hover:text-muted-foreground"
                    )}
                  />
                </div>
              </div>
            );
          })
        ) : (
          <div className="flex min-h-[140px] flex-col items-center justify-center rounded-lg border border-dashed p-6 text-center bg-card">
            <p className="text-xs text-muted-foreground">
              Tidak ada {labelHalaqah.toLowerCase()} yang sesuai filter.
            </p>
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <Button
            variant="outline"
            size="sm"
            className="h-8 px-2.5 text-xs"
            disabled={currentPage === 1}
            onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
          >
            Sebelumnya
          </Button>
          <span className="text-xs text-muted-foreground">
            {currentPage} dari {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            className="h-8 px-2.5 text-xs"
            disabled={currentPage === totalPages}
            onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
          >
            Selanjutnya
          </Button>
        </div>
      )}
    </div>
  );
}
