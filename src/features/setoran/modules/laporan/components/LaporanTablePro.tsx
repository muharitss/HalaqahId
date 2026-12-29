import React, { useState, useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Search,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ChevronRight,
  Edit,
  Trash2,
  MoreVertical,
  AlertTriangle,
  Volume2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { GroupedData, GroupedSantriItem, JenisKontenSetoran, SetoranItem, SetoranRecord } from "@/features/setoran/types";
import { formatSetoranMateri } from "@/features/setoran/utils/formatSetoranMateri";
import { cn } from "@/lib/utils";
import { EditSetoranModal } from "../../form/components/EditSetoranModal";
import { useUpdateSetoran } from "../../../api/mutations/useUpdateSetoran";
import { useDeleteSetoran } from "../../../api/mutations/useDeleteSetoran";
import { useAnyPermission } from "@/lib/hooks/usePermission";
import { useQuery } from "@tanstack/react-query";
import { sekolahService } from "@/features/sekolah";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface SetoranRow {
  id_setoran: number;
  id_santri: number;
  tanggal_setoran: string;
  nama_santri: string;
  nama_halaqah: string;
  nama_muhafiz?: string;
  juz: number;
  surat: string;
  ayat: string;
  nama_kitab?: string | null;
  nomor_hadits?: string | null;
  judul_materi?: string | null;
  jenis_konten?: JenisKontenSetoran;
  mistakesCount: number;
  audioCount: number;
  id_kategori: number;
  kategori: string;
  taqwim: number | null;
  nilai?: number | null;
  nilai_kriteria?: import("../../../types").SetoranNilaiKriteriaItem[];
  keterangan?: string;
  custom_values?: Record<string, any> | null;
}

interface LaporanTableProProps {
  groupedData: GroupedData;
  activeHalaqah: string;
  filterComponent?: React.ReactNode;
  isFilterActive?: boolean;
}

type SortKey = "tanggal_setoran" | "nama_santri" | "juz" | "kategori" | "taqwim";
type SortDir = "asc" | "desc";

export function LaporanTablePro({
  groupedData,
  activeHalaqah,
  filterComponent,
}: LaporanTableProProps) {
  const [search, setSearch] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("tanggal_setoran");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [currentPage, setCurrentPage] = useState(1);
  const [showAll, setShowAll] = useState(false);

  const { updateSetoran } = useUpdateSetoran();
  const { deleteSetoran } = useDeleteSetoran();
  const canEditSetoran = useAnyPermission(["setoran:create-all", "setoran:create-own"]);
  const [editingSetoran, setEditingSetoran] = useState<SetoranRecord | null>(null);
  const [deletingSetoranId, setDeletingSetoranId] = useState<number | null>(null);

  const { data: profileData } = useQuery({
    queryKey: ["schoolProfile"],
    queryFn: () => sekolahService.getProfile(),
  });
  const schoolTz = profileData?.data?.timezone || "Asia/Jakarta";
  const formatDateInSchoolTz = (raw: string) => {
    const d = new Date(raw);
    if (isNaN(d.getTime())) return raw;
    return new Intl.DateTimeFormat("id-ID", {
      timeZone: schoolTz,
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(d);
  };

  const customFields = useMemo(() => {
    return (profileData?.data?.form_setoran_config as any[]) || [];
  }, [profileData]);

  const toggleGroup = (groupName: string) => {
    setCollapsedGroups((prev) => ({
      ...prev,
      [groupName]: !prev[groupName],
    }));
  };

  const allRows = useMemo<SetoranRow[]>(() => {
    const rows: SetoranRow[] = [];
    Object.entries(groupedData).forEach(([halaqahName, group]) => {
      if (activeHalaqah !== "all" && activeHalaqah !== "" && halaqahName !== activeHalaqah) return;
      Object.values(group.santriGroup).forEach((santri: GroupedSantriItem) => {
        santri.setoran.forEach((s: SetoranItem) => {
          const kategoriName = s.kategori?.nama_kategori || (typeof s.kategori === "string" ? s.kategori : "Setoran");
          rows.push({
            id_setoran: s.id_setoran,
            id_santri: s.id_santri,
            tanggal_setoran: s.tanggal_setoran,
            nama_santri: santri.nama,
            nama_halaqah: halaqahName,
            nama_muhafiz: group.muhafizName,
            juz: s.juz,
            surat: s.surat,
            ayat: s.ayat,
            nama_kitab: s.nama_kitab ?? null,
            nomor_hadits: s.nomor_hadits ?? null,
            judul_materi: s.judul_materi ?? null,
            jenis_konten: s.kategori?.jenis_konten,
            mistakesCount: s._count?.kesalahan_ayat ?? s.kesalahan_ayat?.length ?? 0,
            audioCount: s._count?.audio_records ?? s.audio_records?.length ?? 0,
            id_kategori: s.id_kategori,
            kategori: kategoriName,
            taqwim: s.taqwim !== undefined ? s.taqwim : null,
            nilai: s.nilai,
            nilai_kriteria: s.nilai_kriteria,
            keterangan: s.keterangan || undefined,
            custom_values: s.custom_values || null,
          });
        });
      });
    });
    return rows;
  }, [groupedData, activeHalaqah]);

  const hasHistoricalTaqwim = useMemo(() => {
    return allRows.some((row) => row.taqwim !== null && row.taqwim !== undefined && row.taqwim !== 0);
  }, [allRows]);

  const hasRubrikScore = useMemo(() => {
    return allRows.some((row) => row.nilai_kriteria && row.nilai_kriteria.length > 0);
  }, [allRows]);

  const showEvaluasiColumn = customFields.length > 0 || hasHistoricalTaqwim || hasRubrikScore;

  const filteredRows = useMemo(() => {
    const q = search.toLowerCase();
    if (!q) return allRows;
    return allRows.filter(
      (r) =>
        (r.nama_santri ?? "").toLowerCase().includes(q) ||
        (r.surat ?? "").toLowerCase().includes(q) ||
        (r.nama_kitab ?? "").toLowerCase().includes(q) ||
        (r.nomor_hadits ?? "").toLowerCase().includes(q) ||
        (r.judul_materi ?? "").toLowerCase().includes(q) ||
        (r.nama_halaqah ?? "").toLowerCase().includes(q) ||
        (r.kategori ?? "").toLowerCase().includes(q)
    );
  }, [allRows, search]);

  const sortedRows = useMemo(() => {
    return [...filteredRows].sort((a, b) => {
      let av: string | number = a[sortKey] ?? "";
      let bv: string | number = b[sortKey] ?? "";
      if (sortKey === "tanggal_setoran") {
        av = new Date(av as string).getTime();
        bv = new Date(bv as string).getTime();
      }
      if (typeof av === "string" && typeof bv === "string") {
        return sortDir === "asc" ? av.localeCompare(bv) : bv.localeCompare(av);
      }
      return sortDir === "asc"
        ? (av as number) - (bv as number)
        : (bv as number) - (av as number);
    });
  }, [filteredRows, sortKey, sortDir]);

  React.useEffect(() => {
    setCurrentPage(1);
  }, [sortedRows.length]);

  const totalPages = Math.ceil(sortedRows.length / 10);
  const displayedRows = useMemo(() => {
    return showAll
      ? sortedRows
      : sortedRows.slice((currentPage - 1) * 10, currentPage * 10);
  }, [sortedRows, showAll, currentPage]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  const renderSortIcon = (col: SortKey) => {
    if (sortKey !== col) return <ArrowUpDown className="h-3 w-3 ml-1.5 opacity-30" />;
    return sortDir === "asc" ? (
      <ArrowUp className="h-3 w-3 ml-1.5 text-primary" />
    ) : (
      <ArrowDown className="h-3 w-3 ml-1.5 text-primary" />
    );
  };

  const groupTotalCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    sortedRows.forEach((row) => {
      const gName = row.nama_halaqah || "Tanpa Halaqah";
      counts[gName] = (counts[gName] ?? 0) + 1;
    });
    return counts;
  }, [sortedRows]);

  const groupedRows = useMemo(() => {
    const groups: Record<string, SetoranRow[]> = {};
    displayedRows.forEach((row) => {
      const gName = row.nama_halaqah || "Tanpa Halaqah";
      if (!groups[gName]) {
        groups[gName] = [];
      }
      groups[gName].push(row);
    });
    return groups;
  }, [displayedRows]);

  return (
    <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
      <div className="p-4 border-b flex flex-col lg:flex-row justify-between items-stretch lg:items-center gap-4">
        {/* Left: Search Input */}
        <div className="relative w-full lg:w-64 shrink-0">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Cari nama santri, surat, halaqah..."
            className="pl-9 h-9 text-xs w-full bg-background"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* Right: Filters */}
        <div className="flex-1 min-w-0 flex lg:justify-end">
          {filterComponent}
        </div>
      </div>

      <div className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-6 w-36">
                  <Button
                    variant="ghost"
                    onClick={() => toggleSort("tanggal_setoran")}
                    className="hover:bg-transparent -ml-4"
                  >
                    Tanggal {renderSortIcon("tanggal_setoran")}
                  </Button>
                </TableHead>
                <TableHead>
                  <Button
                    variant="ghost"
                    onClick={() => toggleSort("nama_santri")}
                    className="hover:bg-transparent -ml-4"
                  >
                    Santri {renderSortIcon("nama_santri")}
                  </Button>
                </TableHead>

                <TableHead>
                  <Button
                    variant="ghost"
                    onClick={() => toggleSort("juz")}
                    className="hover:bg-transparent -ml-4"
                  >
                    Materi {renderSortIcon("juz")}
                  </Button>
                </TableHead>
                <TableHead>
                  <Button
                    variant="ghost"
                    onClick={() => toggleSort("kategori")}
                    className="hover:bg-transparent -ml-4"
                  >
                    Kategori {renderSortIcon("kategori")}
                  </Button>
                </TableHead>
                {showEvaluasiColumn && (
                  <TableHead className="text-right">
                    <Button
                      variant="ghost"
                      onClick={() => toggleSort("taqwim")}
                      className="hover:bg-transparent -ml-4 -mr-4 ml-auto"
                    >
                      Evaluasi {renderSortIcon("taqwim")}
                    </Button>
                  </TableHead>
                )}
                <TableHead className="text-right pr-6 w-[100px]">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedRows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={showEvaluasiColumn ? 6 : 5} className="text-center py-16 text-muted-foreground text-xs font-semibold">
                    {search ? `Tidak ada hasil untuk "${search}"` : "Tidak ada data setoran"}
                  </TableCell>
                </TableRow>
              ) : (
                Object.entries(groupedRows).map(([groupName, rows]) => {
                  const isCollapsed = collapsedGroups[groupName];
                  return (
                    <React.Fragment key={`group-${groupName}`}>
                      <TableRow
                        className="bg-muted/20 hover:bg-muted/30 cursor-pointer select-none border-y"
                        onClick={() => toggleGroup(groupName)}
                      >
                        <TableCell colSpan={showEvaluasiColumn ? 6 : 5} className="pl-6 py-2.5 font-semibold text-sm">
                          <div className="flex items-center gap-2">
                            <ChevronRight className={cn(
                              "h-4 w-4 text-muted-foreground transition-transform duration-200",
                              !isCollapsed && "rotate-90 text-primary"
                            )} />
                            <span className="font-bold">
                              {groupName}
                            </span>
                            <Badge variant="secondary">
                              {groupTotalCounts[groupName] ?? rows.length} setoran
                            </Badge>
                          </div>
                        </TableCell>
                      </TableRow>

                      {!isCollapsed &&
                        rows.map((row) => (
                          <TableRow
                            key={row.id_setoran}
                            className="hover:bg-muted/5 border-b"
                          >
                            <TableCell className="pl-6 py-3">
                              <div className="font-semibold">
                                {formatDateInSchoolTz(row.tanggal_setoran)}
                              </div>
                            </TableCell>
                            <TableCell className="py-3">
                              <div className="font-semibold">{row.nama_santri}</div>
                            </TableCell>

                            <TableCell className="py-3">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-semibold">
                                  {row.jenis_konten && row.jenis_konten !== "QURAN"
                                    ? formatSetoranMateri({
                                        nama_kitab: row.nama_kitab,
                                        nomor_hadits: row.nomor_hadits,
                                        judul_materi: row.judul_materi,
                                        kategori: { jenis_konten: row.jenis_konten, nama_kategori: row.kategori },
                                      })
                                    : row.surat
                                      ? `${row.juz != null ? `Juz ${row.juz} — ` : ""}${row.surat}`
                                      : formatSetoranMateri({
                                          nama_kitab: row.nama_kitab,
                                          nomor_hadits: row.nomor_hadits,
                                          judul_materi: row.judul_materi,
                                          kategori: { jenis_konten: row.jenis_konten, nama_kategori: row.kategori },
                                        })}
                                </span>
                                {row.mistakesCount > 0 ? (
                                  <Badge
                                    variant="outline"
                                    className="text-[9px] px-1.5 py-0 h-4 gap-0.5 bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20"
                                    title={`${row.mistakesCount} kesalahan ayat`}
                                  >
                                    <AlertTriangle className="h-2.5 w-2.5" />
                                    {row.mistakesCount}
                                  </Badge>
                                ) : null}
                                {row.audioCount > 0 ? (
                                  <span
                                    className="inline-flex items-center text-primary"
                                    title={`${row.audioCount} rekaman audio`}
                                  >
                                    <Volume2 className="h-3.5 w-3.5" />
                                  </span>
                                ) : null}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {(!row.jenis_konten || row.jenis_konten === "QURAN") && row.ayat
                                  ? `Ayat ${row.ayat}`
                                  : row.keterangan || "—"}
                              </div>
                            </TableCell>
                            <TableCell className="py-3">
                              <Badge variant="outline">
                                {row.kategori}
                              </Badge>
                            </TableCell>
                            {showEvaluasiColumn && (
                              <TableCell className="py-3 text-right">
                                <div className="flex flex-col items-end gap-0.5">
                                  {row.custom_values && typeof row.custom_values === "object" &&
                                    Object.entries(row.custom_values).map(([key, val]) => {
                                      const fieldConfig = customFields.find((f) => f.id === key);
                                      if (!fieldConfig) return null;

                                      if (val === undefined || val === null || val === "") return null;

                                      let displayVal = String(val);
                                      if (fieldConfig.type === "boolean") {
                                        displayVal = val ? "Ya" : "Tidak";
                                      }

                                      return (
                                        <div key={key} className="text-[11px] leading-tight">
                                          <span className="text-muted-foreground">{fieldConfig.label}:</span>{" "}
                                          <span className="font-semibold">{displayVal}</span>
                                        </div>
                                      );
                                    })
                                  }

                                  {row.taqwim !== null && row.taqwim !== undefined && (
                                    (!row.custom_values ||
                                      !Object.keys(row.custom_values).some((k) =>
                                        k.toLowerCase() === "taqwim" || k.toLowerCase() === "jumlah_salah"
                                      )) && (
                                        <div className="text-[11px] leading-tight">
                                          <span className="text-muted-foreground">Taqwim:</span>{" "}
                                          <span className="font-semibold">{row.taqwim}</span>
                                        </div>
                                      )
                                    )
                                  }

                                  {row.nilai_kriteria && row.nilai_kriteria.length > 0 && (
                                    <div className="flex flex-col items-end gap-1 mt-0.5">
                                      <Badge
                                        variant="outline"
                                        className="text-[10px] py-0 px-1.5 h-4 bg-primary/10 text-primary border-primary/20 font-semibold"
                                      >
                                        Nilai: {row.nilai ?? row.nilai_kriteria.reduce((s, k) => s + k.nilai, 0) / row.nilai_kriteria.length}
                                      </Badge>
                                      <div className="text-[10px] text-muted-foreground flex flex-wrap justify-end gap-1 max-w-[200px]">
                                        {row.nilai_kriteria.map((nk) => (
                                          <span
                                            key={nk.id_kriteria}
                                            className="bg-muted/60 px-1 py-0.2 rounded text-[9px]"
                                            title={`Skala: ${nk.kriteria?.skala_min ?? 1}-${nk.kriteria?.skala_max ?? 4}`}
                                          >
                                            {nk.kriteria?.nama || "Kriteria"}: <b>{nk.nilai}</b>
                                          </span>
                                        ))}
                                      </div>
                                    </div>
                                  )}

                                  {row.keterangan && (
                                    <div className="text-[10px] text-muted-foreground mt-0.5 max-w-[150px] truncate" title={row.keterangan}>
                                      {row.keterangan}
                                    </div>
                                  )}
                                </div>
                              </TableCell>
                            )}
                            <TableCell className="py-3 text-right pr-6">
                              {canEditSetoran ? (
                              <div className="flex justify-end">
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-muted">
                                      <MoreVertical className="h-4 w-4 text-muted-foreground" />
                                      <span className="sr-only">Menu aksi</span>
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end" className="w-32">
                                    <DropdownMenuItem
                                      className="cursor-pointer gap-2"
                                      onClick={() => {
                                        const record: SetoranRecord = {
                                          id_setoran: row.id_setoran,
                                          id_santri: row.id_santri,
                                          tanggal_setoran: row.tanggal_setoran,
                                          juz: row.juz,
                                          surat: row.surat,
                                          ayat: row.ayat,
                                          id_kategori: row.id_kategori,
                                          kategori: {
                                            id_kategori: row.id_kategori,
                                            nama_kategori: row.kategori,
                                            jenis_konten: row.jenis_konten,
                                          },
                                          nama_kitab: row.nama_kitab ?? null,
                                          nomor_hadits: row.nomor_hadits ?? null,
                                          judul_materi: row.judul_materi ?? null,
                                          taqwim: row.taqwim ?? 0,
                                          keterangan: row.keterangan || "",
                                          nilai: 0,
                                          custom_values: row.custom_values || null,
                                          santri: {
                                            nama_santri: row.nama_santri,
                                          }
                                        };
                                        setEditingSetoran(record);
                                      }}
                                    >
                                      <Edit className="h-4 w-4 text-muted-foreground" />
                                      <span>Edit</span>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      className="cursor-pointer gap-2 text-destructive focus:text-destructive focus:bg-destructive/10"
                                      onClick={() => setDeletingSetoranId(row.id_setoran)}
                                    >
                                      <Trash2 className="h-4 w-4 text-destructive" />
                                      <span>Hapus</span>
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </div>
                              ) : (
                                <span className="text-xs text-muted-foreground">—</span>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                    </React.Fragment>
                  );
                })
              )}
            </TableBody>
          </Table>

          <EditSetoranModal
            isOpen={!!editingSetoran}
            onClose={() => setEditingSetoran(null)}
            setoran={editingSetoran}
            onSubmit={updateSetoran}
          />

          <AlertDialog
            open={deletingSetoranId !== null}
            onOpenChange={(open) => !open && setDeletingSetoranId(null)}
          >
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Hapus Setoran Hafalan</AlertDialogTitle>
                <AlertDialogDescription>
                  Apakah Anda yakin ingin menghapus data setoran ini? Tindakan ini tidak dapat dibatalkan.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Batal</AlertDialogCancel>
                <AlertDialogAction
                  className="bg-destructive hover:bg-destructive/90 text-white"
                  onClick={async () => {
                    if (deletingSetoranId !== null) {
                      await deleteSetoran(deletingSetoranId);
                      setDeletingSetoranId(null);
                    }
                  }}
                >
                  Hapus
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
        {(sortedRows.length > 10 || showAll) && (
          <div className="p-4 border-t flex flex-col sm:flex-row items-center justify-between gap-4 bg-muted/10 shadow-sm">
            <div className="text-xs text-muted-foreground">
              {showAll ? (
                <span>Menampilkan semua <strong>{sortedRows.length}</strong> setoran</span>
              ) : (
                <span>
                  Menampilkan <strong>{Math.min((currentPage - 1) * 10 + 1, sortedRows.length)}</strong> -{" "}
                  <strong>{Math.min(currentPage * 10, sortedRows.length)}</strong> dari{" "}
                  <strong>{sortedRows.length}</strong> setoran
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                className="text-xs h-8 px-3"
                onClick={() => {
                  setShowAll(!showAll);
                  setCurrentPage(1);
                }}
              >
                {showAll ? "Batasi 10 per Halaman" : "Tampilkan Semua"}
              </Button>

              {!showAll && totalPages > 1 && (
                <div className="flex items-center gap-2 ml-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 px-3"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                  >
                    Sebelumnya
                  </Button>
                  <span className="text-xs text-muted-foreground min-w-[45px] text-center">
                    {currentPage} / {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 px-3"
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                  >
                    Selanjutnya
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
