import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faUsers, faUserTie, faSearch } from "@fortawesome/free-solid-svg-icons"; // Import icon tambahan
import { faWhatsapp } from "@fortawesome/free-brands-svg-icons";
import { MoreVertical, Edit2, Trash2, ArrowRightLeft, UserPlus, CalendarCheck, BookOpen, BarChart3 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { 
  Accordion, 
  AccordionContent, 
  AccordionItem, 
  AccordionTrigger 
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import type { DaftarHalaqahProps } from "@/features/halaqah/types";

// ---------------------------------------------------------------------------
// Sub-komponen: HalaqahItem (Mempunyai state pagination santri internal sendiri)
// ---------------------------------------------------------------------------

interface HalaqahItemProps {
  h: any;
  daftarSantri: any[];
  onAddSantri: (h: any) => void;
  onEdit: (h: any) => void;
  onDelete: (h: any) => void;
  onMoveSantri: (s: any) => void;
  onEditSantri: (s: any) => void;
  onDeleteSantri: (s: any) => void;
  formatWhatsApp: (phone: string | null | undefined) => string;
}

function HalaqahItem({
  h,
  daftarSantri,
  onAddSantri,
  onEdit,
  onDelete,
  onMoveSantri,
  onEditSantri,
  onDeleteSantri,
  formatWhatsApp,
}: HalaqahItemProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    setCurrentPage(1);
  }, [daftarSantri.length]);

  const totalPages = Math.ceil(daftarSantri.length / 10);
  const displayedSantri = showAll
    ? daftarSantri
    : daftarSantri.slice((currentPage - 1) * 10, currentPage * 10);

  return (
    <AccordionItem 
      key={h.id_halaqah} 
      value={h.id_halaqah.toString()} 
      className="border rounded-xl bg-card px-2 md:px-4 shadow-sm"
    >
      <AccordionTrigger className="hover:no-underline py-4">
        <div className="flex flex-1 items-center justify-between pr-2">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 md:h-12 md:w-12 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-bold text-lg md:text-xl">
              {h.name_halaqah.charAt(0)}
            </div>
            <div className="text-left">
              <h3 className="font-bold text-base md:text-lg leading-tight">{h.name_halaqah}</h3>
              <div className="flex items-center gap-2 mt-1 text-xs md:text-sm text-muted-foreground">
                <span className="flex items-center gap-1">
                  <FontAwesomeIcon icon={faUserTie} className="text-[10px]" />
                  {h.muhafiz?.name || "Tanpa Muhafiz"}
                  {h.muhafiz_list && h.muhafiz_list.length > 1 && (
                    <Badge variant="outline" className="text-[10px] ml-1 px-1.5 py-0">
                      +{h.muhafiz_list.length - 1} tim
                    </Badge>
                  )}
                </span>
                <span className="flex items-center gap-1">
                  <FontAwesomeIcon icon={faUsers} className="text-[10px]" />
                  {h.total_santri || 0} Santri
                </span>
              </div>
            </div>
          </div>
        </div>
      </AccordionTrigger>
      
      <AccordionContent className="px-0 pt-0 pb-4">
        <div className="flex flex-wrap justify-between items-center gap-2 py-3 border-t border-dashed mb-2 px-1">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="text-[10px] md:text-xs font-bold uppercase tracking-wider text-muted-foreground mr-1">
              Daftar Anggota
            </h4>
            <Button variant="outline" size="sm" className="h-7 text-xs gap-1" asChild>
              <Link to={`/kepala-muhafidz/halaqah/${h.id_halaqah}/absensi`}>
                <CalendarCheck className="h-3.5 w-3.5 text-primary" /> Absensi
              </Link>
            </Button>
            <Button variant="outline" size="sm" className="h-7 text-xs gap-1" asChild>
              <Link to={`/kepala-muhafidz/halaqah/${h.id_halaqah}/setoran`}>
                <BookOpen className="h-3.5 w-3.5 text-emerald-600" /> Setoran
              </Link>
            </Button>
            <Button variant="outline" size="sm" className="h-7 text-xs gap-1" asChild>
              <Link to={`/kepala-muhafidz/halaqah/${h.id_halaqah}/progres`}>
                <BarChart3 className="h-3.5 w-3.5 text-blue-600" /> Progres
              </Link>
            </Button>
          </div>
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuLabel>Aksi Halaqah</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => onAddSantri(h)} className="cursor-pointer">
                <UserPlus className="mr-2 h-4 w-4" /> 
                <span>Tambah Santri</span>
              </DropdownMenuItem>
              <DropdownMenuItem asChild className="cursor-pointer">
                <Link to={`/kepala-muhafidz/halaqah/${h.id_halaqah}/absensi`}>
                  <CalendarCheck className="mr-2 h-4 w-4" />
                  <span>Absensi Halaqah</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild className="cursor-pointer">
                <Link to={`/kepala-muhafidz/halaqah/${h.id_halaqah}/setoran`}>
                  <BookOpen className="mr-2 h-4 w-4" />
                  <span>Input Setoran</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild className="cursor-pointer">
                <Link to={`/kepala-muhafidz/halaqah/${h.id_halaqah}/progres`}>
                  <BarChart3 className="mr-2 h-4 w-4" />
                  <span>Progres Santri</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => onEdit(h)} className="cursor-pointer">
                <Edit2 className="mr-2 h-4 w-4" />
                <span>Edit Data</span>
              </DropdownMenuItem>
              <DropdownMenuItem 
                onClick={() => onDelete(h)} 
                className="cursor-pointer text-destructive focus:text-destructive"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                <span>Hapus Halaqah</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="h-9 px-2 text-xs font-bold">Nama &amp; NIS</TableHead>
                <TableHead>Kontak &amp; Wali</TableHead>
                <TableHead>Target</TableHead>
                <TableHead className="text-right w-25">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {displayedSantri.length > 0 ? (
                displayedSantri.map((s) => (
                  <TableRow key={s.id_santri}>
                    <TableCell className="font-medium">
                      <div>{s.nama_santri}</div>
                      {s.nomor_induk_santri && (
                        <div className="text-[11px] font-mono text-muted-foreground">
                          NIS: {s.nomor_induk_santri}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        {s.nomor_telepon ? (
                          <a 
                            href={formatWhatsApp(s.nomor_telepon)} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 text-primary hover:text-primary-dark hover:underline transition-all"
                          >
                            <FontAwesomeIcon icon={faWhatsapp} />
                            {s.nomor_telepon}
                          </a>
                        ) : (
                          <span className="text-xs text-muted-foreground italic">-</span>
                        )}
                        <div>
                          <Badge variant="outline" className="text-[10px] font-normal">
                            Wali: {s.wali?.length || 0}
                          </Badge>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="py-2 px-2">
                      {s.target ? (
                        <Badge variant="secondary" className="bg-orange-100 text-orange-700 dark:bg-orange-950/40 dark:text-orange-400 border-orange-200 dark:border-orange-900/50">
                          {s.target.nama_target}
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-muted-foreground font-normal">
                          Bebas
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="py-2 px-2 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-40">
                          <DropdownMenuLabel>Aksi Santri</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem 
                            onClick={() => onMoveSantri(s)} 
                            className="cursor-pointer text-blue-600 focus:text-blue-600"
                          >
                            <ArrowRightLeft className="mr-2 h-4 w-4" />
                            <span>Pindah Halaqah</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem 
                            onClick={() => onEditSantri(s)} 
                            className="cursor-pointer"
                          >
                            <Edit2 className="mr-2 h-4 w-4" />
                            <span>Edit Profil</span>
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem 
                            onClick={() => onDeleteSantri(s)} 
                            className="cursor-pointer text-destructive focus:text-destructive"
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
                            <span>Hapus Santri</span>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-6 text-xs italic opacity-50">
                    Tidak ada santri di kelompok ini.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination Section untuk Santri inside Halaqah */}
        {daftarSantri.length > 10 && (
          <div className="p-3 border-t flex flex-col sm:flex-row items-center justify-between gap-3 bg-muted/5 mt-3 rounded-lg">
            <div className="text-xs text-muted-foreground">
              {showAll ? (
                <span>Menampilkan semua <strong>{daftarSantri.length}</strong> santri</span>
              ) : (
                <span>
                  Menampilkan <strong>{Math.min((currentPage - 1) * 10 + 1, daftarSantri.length)}</strong> -{" "}
                  <strong>{Math.min(currentPage * 10, daftarSantri.length)}</strong> dari{" "}
                  <strong>{daftarSantri.length}</strong> santri
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                className="text-xs h-7 px-2"
                onClick={() => {
                  setShowAll(!showAll);
                  setCurrentPage(1);
                }}
              >
                {showAll ? "Batasi 10 per Halaman" : "Tampilkan Semua"}
              </Button>
              
              {!showAll && totalPages > 1 && (
                <div className="flex items-center gap-1.5 ml-1">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 px-2"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  >
                    Sebelumnya
                  </Button>
                  <span className="text-xs text-muted-foreground min-w-[35px] text-center">
                    {currentPage} / {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 px-2"
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  >
                    Selanjutnya
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}
      </AccordionContent>
    </AccordionItem>
  );
}

// ---------------------------------------------------------------------------
// Komponen Utama: DaftarHalaqah
// ---------------------------------------------------------------------------

export function DaftarHalaqah({ 
  halaqahs, 
  onEdit, 
  onDelete, 
  onMoveSantri, 
  onEditSantri, 
  onDeleteSantri, 
  isLoading, 
  santriMap,
  onAddSantri
}: DaftarHalaqahProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const [showAll, setShowAll] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    setCurrentPage(1);
  }, [halaqahs.length, searchTerm]);

  const formatWhatsApp = (phone: string | null | undefined) => {
    if (!phone) return "#"; 
    let cleaned = phone.replace(/\D/g, "");
    if (cleaned.startsWith("0")) {
      cleaned = "62" + cleaned.substring(1);
    }
    return `https://wa.me/${cleaned}`;
  };

  if (isLoading) return <HalaqahLoadingSkeleton />;

  const filteredHalaqahs = halaqahs.filter((h) => {
    const nameMatch = h.name_halaqah.toLowerCase().includes(searchTerm.toLowerCase());
    const muhafizMatch = (h.muhafiz?.name || "").toLowerCase().includes(searchTerm.toLowerCase());
    return nameMatch || muhafizMatch;
  });

  const totalPages = Math.ceil(filteredHalaqahs.length / 10);
  const displayedHalaqahs = showAll
    ? filteredHalaqahs
    : filteredHalaqahs.slice((currentPage - 1) * 10, currentPage * 10);

  return (
    <div className="space-y-4">
      {/* Search Bar */}
      <div className="relative w-full sm:w-72">
        <FontAwesomeIcon icon={faSearch} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input 
          placeholder="Cari halaqah atau muhafidz..." 
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-9"
        />
      </div>

      {displayedHalaqahs.length > 0 ? (
        <Accordion type="single" collapsible className="w-full space-y-3">
          {displayedHalaqahs.map((h) => (
            <HalaqahItem
              key={h.id_halaqah}
              h={h}
              daftarSantri={santriMap[h.id_halaqah] || []}
              onAddSantri={onAddSantri}
              onEdit={onEdit}
              onDelete={onDelete}
              onMoveSantri={onMoveSantri}
              onEditSantri={onEditSantri}
              onDeleteSantri={onDeleteSantri}
              formatWhatsApp={formatWhatsApp}
            />
          ))}
        </Accordion>
      ) : (
        <div className="flex min-h-[200px] flex-col items-center justify-center rounded-xl border border-dashed p-8 text-center bg-card">
          <p className="text-sm text-muted-foreground">Tidak ada halaqah yang cocok dengan pencarian Anda.</p>
        </div>
      )}

      {/* Pagination Section untuk Daftar Halaqah */}
      {!isLoading && (filteredHalaqahs.length > 10 || showAll) && (
        <div className="p-4 border rounded-xl flex flex-col sm:flex-row items-center justify-between gap-4 bg-muted/10 shadow-sm">
          <div className="text-xs text-muted-foreground">
            {showAll ? (
              <span>Menampilkan semua <strong>{filteredHalaqahs.length}</strong> halaqah</span>
            ) : (
              <span>
                Menampilkan <strong>{Math.min((currentPage - 1) * 10 + 1, filteredHalaqahs.length)}</strong> -{" "}
                <strong>{Math.min(currentPage * 10, filteredHalaqahs.length)}</strong> dari{" "}
                <strong>{filteredHalaqahs.length}</strong> halaqah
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
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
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
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                >
                  Selanjutnya
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function HalaqahLoadingSkeleton() {
  return (
    <div className="space-y-3">
      {[1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-16 w-full rounded-xl" />
      ))}
    </div>
  );
}
