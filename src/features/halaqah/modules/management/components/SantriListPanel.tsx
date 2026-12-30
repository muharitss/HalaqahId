import { useState, useMemo, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  UserPlus,
  Search,
  ArrowRightLeft,
  ArrowLeft,
  Edit2,
  Trash2,
  Clock,
  Shield,
  ExternalLink,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PermissionGate } from "@/components/ui/PermissionGate";
import { usePermission } from "@/lib/hooks/usePermission";
import { Term } from "@/components/ui/Term";
import { useTerminology } from "@/hooks/useTerminology";
import { HalaqahMuhafizManager } from "@/features/halaqah/components";
import { sesiService } from "@/features/halaqah/api/sesiService";
import { STATUS_SANTRI_LABELS, type StatusSantri } from "@/features/santri/types";
import type { Halaqah, Santri } from "@/features/halaqah/types";
import { getJenisLabel, getJenisBadgeClass } from "./HalaqahListPanel";
import { cn } from "@/lib/utils";

const DAY_LABELS: Record<number, string> = {
  1: "Sen",
  2: "Sel",
  3: "Rab",
  4: "Kam",
  5: "Jum",
  6: "Sab",
  7: "Min",
  0: "Min",
};

export interface SantriListPanelProps {
  selectedHalaqah: Halaqah | null;
  santriList: Santri[];
  onBackMobile?: () => void;
  onAddSantri: (halaqah: Halaqah) => void;
  onEditHalaqah?: (halaqah: Halaqah) => void;
  onDeleteHalaqah?: (halaqah: Halaqah) => void;
  onManageMuhafiz?: (halaqah: Halaqah) => void;
  onMoveSantri: (santri: Santri) => void;
  onEditSantri: (santri: Santri) => void;
  onDeleteSantri: (santri: Santri) => void;
  onRefresh?: () => void;
}

const PAGE_SIZE = 10;

function renderSantriStatus(status?: StatusSantri) {
  switch (status) {
    case "LULUS":
      return (
        <Badge variant="secondary" className="bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400 text-[10px]">
          {STATUS_SANTRI_LABELS.LULUS}
        </Badge>
      );
    case "KELUAR":
      return (
        <Badge variant="destructive" className="bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400 text-[10px]">
          {STATUS_SANTRI_LABELS.KELUAR}
        </Badge>
      );
    case "CUTI":
      return (
        <Badge variant="outline" className="bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-400 text-[10px]">
          {STATUS_SANTRI_LABELS.CUTI}
        </Badge>
      );
    case "AKTIF":
    default:
      return (
        <Badge variant="secondary" className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400 text-[10px]">
          {STATUS_SANTRI_LABELS.AKTIF}
        </Badge>
      );
  }
}

export function SantriListPanel({
  selectedHalaqah,
  santriList,
  onBackMobile,
  onAddSantri,
  onEditHalaqah,
  onDeleteHalaqah,
  onMoveSantri,
  onEditSantri,
  onRefresh,
}: SantriListPanelProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [activeTab, setActiveTab] = useState("santri");

  const labelSantri = useTerminology("SANTRI");
  const labelHalaqah = useTerminology("HALAQAH");
  const canUpdateHalaqah = usePermission("halaqah.update");

  const { data: allSesi = [] } = useQuery({
    queryKey: ["sesi-halaqah"],
    queryFn: async () => {
      const res = await sesiService.getSesiHalaqah();
      return res.data || [];
    },
  });

  useEffect(() => {
    setCurrentPage(1);
    setSearchTerm("");
  }, [selectedHalaqah?.id_halaqah]);

  const linkedSesi = useMemo(() => {
    if (!selectedHalaqah) return [];
    const sesiIds = new Set((selectedHalaqah.sesi_halaqahs || []).map((s) => s.id_sesi));
    return allSesi.filter(
      (s) =>
        sesiIds.has(s.id_sesi) ||
        (s.halaqahs || []).some((h) => h.id_halaqah === selectedHalaqah.id_halaqah)
    );
  }, [allSesi, selectedHalaqah]);

  const filteredSantri = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    if (!term) return santriList;
    return santriList.filter((s) => {
      const nameMatch = s.nama_santri.toLowerCase().includes(term);
      const nisMatch = (s.nomor_induk_santri || "").toLowerCase().includes(term);
      const levelMatch = (s.level?.nama_level || "").toLowerCase().includes(term);
      const targetMatch = (s.target?.nama_target || "").toLowerCase().includes(term);
      return nameMatch || nisMatch || levelMatch || targetMatch;
    });
  }, [santriList, searchTerm]);

  const totalPages = Math.max(1, Math.ceil(filteredSantri.length / PAGE_SIZE));
  const displayedSantri = filteredSantri.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  if (!selectedHalaqah) {
    return (
      <Card className="flex min-h-[380px] flex-col items-center justify-center border-dashed text-center p-8">
        <Users className="h-10 w-10 text-muted-foreground/40 mb-3" />
        <h4 className="font-semibold text-base">Pilih {labelHalaqah}</h4>
        <p className="text-xs text-muted-foreground mt-1 max-w-sm">
          Pilih salah satu {labelHalaqah.toLowerCase()} di sebelah kiri untuk mengelola anggota {labelSantri.toLowerCase()}, tim muhafidz, dan jadwal sesi.
        </p>
      </Card>
    );
  }

  const teamCount =
    selectedHalaqah.muhafiz_list?.filter((m) => m.is_active !== false).length ||
    (selectedHalaqah.muhafiz?.name ? 1 : 0);

  return (
    <Card className="overflow-hidden">
      {/* Detail Header */}
      <div className="p-4 sm:p-5 border-b space-y-3">
        {onBackMobile && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onBackMobile}
            className="lg:hidden -ml-2 h-8 text-xs gap-1.5 text-muted-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Daftar {labelHalaqah}
          </Button>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-lg font-bold text-foreground truncate">
                {selectedHalaqah.name_halaqah}
              </h3>
              <Badge
                variant="outline"
                className={cn("text-[11px] font-medium", getJenisBadgeClass(selectedHalaqah.jenis))}
              >
                {getJenisLabel(selectedHalaqah.jenis)}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {santriList.length} {labelSantri.toLowerCase()} • {teamCount} pengampu • {linkedSesi.length} sesi terjadwal
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {onEditHalaqah && (
              <PermissionGate permission="halaqah.update">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 text-xs gap-1.5"
                  onClick={() => onEditHalaqah(selectedHalaqah)}
                >
                  <Edit2 className="h-3.5 w-3.5" />
                  Edit
                </Button>
              </PermissionGate>
            )}
            {onDeleteHalaqah && (
              <PermissionGate permission="halaqah.delete">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                  onClick={() => onDeleteHalaqah(selectedHalaqah)}
                  title={`Hapus ${labelHalaqah}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </PermissionGate>
            )}
          </div>
        </div>
      </div>

      {/* Inline Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <div className="px-4 sm:px-5 pt-3 pb-2 border-b bg-muted/15">
          <TabsList className="grid w-full grid-cols-3 h-auto p-1 gap-1 sm:max-w-md">
            <TabsTrigger value="santri" className="text-xs py-1.5 gap-1.5">
              <Users className="h-3.5 w-3.5" />
              <span className="truncate">Anggota ({santriList.length})</span>
            </TabsTrigger>
            <TabsTrigger value="muhafiz" className="text-xs py-1.5 gap-1.5">
              <Shield className="h-3.5 w-3.5" />
              <span className="truncate">Tim ({teamCount})</span>
            </TabsTrigger>
            <TabsTrigger value="sesi" className="text-xs py-1.5 gap-1.5">
              <Clock className="h-3.5 w-3.5" />
              <span className="truncate">Sesi ({linkedSesi.length})</span>
            </TabsTrigger>
          </TabsList>
        </div>

        {/* Tab 1: Anggota Santri */}
        <TabsContent value="santri" className="mt-0">
          <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b">
            <div className="relative flex-1 sm:max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                placeholder={`Cari nama, NIS, atau level...`}
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                className="pl-8 h-8 text-xs"
              />
            </div>
            <PermissionGate permission="santri.create">
              <Button
                size="sm"
                onClick={() => onAddSantri(selectedHalaqah)}
                className="h-8 text-xs gap-1.5 shrink-0"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Tambah <Term code="SANTRI" />
              </Button>
            </PermissionGate>
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30 hover:bg-muted/30">
                  <TableHead className="text-xs font-semibold">Nama & NIS</TableHead>
                  <TableHead className="text-xs font-semibold hidden sm:table-cell">Level & Target</TableHead>
                  <TableHead className="text-xs font-semibold w-24">Status</TableHead>
                  <TableHead className="text-right text-xs font-semibold w-36">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {displayedSantri.length > 0 ? (
                  displayedSantri.map((s) => (
                    <TableRow
                      key={s.id_santri}
                      onClick={() => onEditSantri(s)}
                      className="cursor-pointer hover:bg-muted/30"
                    >
                      <TableCell className="py-2.5">
                        <div className="font-medium text-sm text-foreground">{s.nama_santri}</div>
                        <div className="font-mono text-[11px] text-muted-foreground">
                          {s.nomor_induk_santri || "NIS belum diatur"}
                        </div>
                      </TableCell>
                      <TableCell className="py-2.5 hidden sm:table-cell">
                        <div className="flex flex-col items-start gap-0.5">
                          <span className="text-xs font-medium text-foreground">
                            {s.level?.nama_level || (
                              <span className="italic font-normal text-muted-foreground">Level belum diatur</span>
                            )}
                          </span>
                          <span className="text-[11px] text-muted-foreground">
                            {s.target?.nama_target || "Bebas"}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="py-2.5">{renderSantriStatus(s.status)}</TableCell>
                      <TableCell className="py-2.5 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-xs"
                            onClick={() => onEditSantri(s)}
                          >
                            Detail
                          </Button>
                          <PermissionGate permission="santri:edit-all">
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 px-2 text-xs gap-1"
                              onClick={() => onMoveSantri(s)}
                            >
                              <ArrowRightLeft className="h-3 w-3" />
                              Pindah
                            </Button>
                          </PermissionGate>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-10 text-xs text-muted-foreground">
                      {searchTerm
                        ? `Tidak ada ${labelSantri.toLowerCase()} yang sesuai "${searchTerm}".`
                        : `Belum ada ${labelSantri.toLowerCase()} di ${labelHalaqah.toLowerCase()} ini.`}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          {filteredSantri.length > PAGE_SIZE && (
            <div className="p-3 border-t flex items-center justify-between text-xs text-muted-foreground bg-muted/10">
              <span>
                Hal {currentPage} dari {totalPages} ({filteredSantri.length} {labelSantri.toLowerCase()})
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 px-2 text-xs"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                >
                  Sebelumnya
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 px-2 text-xs"
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                >
                  Selanjutnya
                </Button>
              </div>
            </div>
          )}
        </TabsContent>

        {/* Tab 2: Tim Muhafidz (Inline) */}
        <TabsContent value="muhafiz" className="mt-0 p-4 sm:p-5">
          <HalaqahMuhafizManager
            key={selectedHalaqah.id_halaqah}
            idHalaqah={selectedHalaqah.id_halaqah}
            initialMuhafiz={selectedHalaqah.muhafiz_list}
            fallbackMuhafiz={selectedHalaqah.muhafiz}
            readOnly={!canUpdateHalaqah}
            onUpdated={onRefresh}
          />
        </TabsContent>

        {/* Tab 3: Jadwal Sesi */}
        <TabsContent value="sesi" className="mt-0 p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-muted-foreground">
              Sesi waktu pertemuan yang terhubung ke {selectedHalaqah.name_halaqah}.
            </p>
            <Button variant="outline" size="sm" asChild className="h-8 text-xs gap-1.5 shrink-0">
              <Link to="/kepala-muhafidz/sesi">
                <ExternalLink className="h-3.5 w-3.5" />
                Kelola Sesi
              </Link>
            </Button>
          </div>

          {linkedSesi.length === 0 ? (
            <div className="rounded-lg border border-dashed p-6 text-center text-xs text-muted-foreground space-y-2">
              <p>Belum ada sesi yang terhubung ke {labelHalaqah.toLowerCase()} ini.</p>
              {onEditHalaqah && canUpdateHalaqah && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 text-xs"
                  onClick={() => onEditHalaqah(selectedHalaqah)}
                >
                  Atur Sesi via Edit {labelHalaqah}
                </Button>
              )}
            </div>
          ) : (
            <div className="divide-y rounded-lg border bg-card">
              {linkedSesi.map((sesi) => {
                const days = Array.isArray(sesi.hari) ? sesi.hari : [];
                return (
                  <div key={sesi.id_sesi} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-foreground">{sesi.nama_sesi}</p>
                      <p className="text-xs text-muted-foreground inline-flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5" />
                        {sesi.jam_mulai} &ndash; {sesi.jam_selesai}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {days.length === 0 || days.length === 7 ? (
                        <Badge variant="secondary" className="text-[11px] font-normal">
                          Setiap Hari
                        </Badge>
                      ) : (
                        days.map((d) => (
                          <Badge key={d} variant="outline" className="text-[10px] px-1.5 py-0 font-normal">
                            {DAY_LABELS[d] ?? d}
                          </Badge>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </Card>
  );
}
