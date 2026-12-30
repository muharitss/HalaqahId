import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuGroup,
} from "@/components/ui/dropdown-menu";
import { type Santri, STATUS_SANTRI_LABELS, type StatusSantri } from "@/features/santri/types";
import { type Halaqah } from "@/features/halaqah/api/halaqahService";
import { Term } from "@/components/ui/Term";
import { PermissionGate } from "@/components/ui/PermissionGate";
import {
  MoreHorizontal,
  Trash2,
  Phone,
  Eye,
  ArrowRightLeft,
  Users,
  RotateCcw,
} from "lucide-react";

interface SantriTableProps {
  data: Santri[];
  searchTerm: string;
  hasActiveFilter?: boolean;
  onResetFilter?: () => void;
  isAdmin: boolean;
  halaqahList: Halaqah[];
  selectedIds?: number[];
  onToggleSelect?: (id: number) => void;
  onToggleSelectAll?: () => void;
  onEdit: (santri: Santri) => void;
  onDelete: (santri: Santri) => void;
  onViewDetail?: (santri: Santri) => void;
  onPindahHalaqah?: (santri: Santri) => void;
  onManageWali?: (santri: Santri) => void;
}

export function SantriTable({
  data,
  searchTerm,
  hasActiveFilter = false,
  onResetFilter,
  isAdmin,
  halaqahList,
  selectedIds = [],
  onToggleSelect,
  onToggleSelectAll,
  onDelete,
  onViewDetail,
  onPindahHalaqah,
  onManageWali,
}: SantriTableProps) {
  const isAllSelected = data.length > 0 && data.every((s) => selectedIds.includes(s.id_santri));
  const isSomeSelected = data.some((s) => selectedIds.includes(s.id_santri)) && !isAllSelected;

  const renderStatusBadge = (status?: StatusSantri) => {
    switch (status) {
      case "LULUS":
        return (
          <Badge variant="secondary" className="bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400 border-blue-200 dark:border-blue-900/50 text-[11px]">
            {STATUS_SANTRI_LABELS.LULUS}
          </Badge>
        );
      case "KELUAR":
        return (
          <Badge variant="destructive" className="bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400 border-rose-200 dark:border-rose-900/50 text-[11px]">
            {STATUS_SANTRI_LABELS.KELUAR}
          </Badge>
        );
      case "CUTI":
        return (
          <Badge variant="outline" className="bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-400 border-amber-200 dark:border-amber-900/50 text-[11px]">
            {STATUS_SANTRI_LABELS.CUTI}
          </Badge>
        );
      case "AKTIF":
      default:
        return (
          <Badge variant="secondary" className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/50 text-[11px]">
            {STATUS_SANTRI_LABELS.AKTIF}
          </Badge>
        );
    }
  };

  const getPrimaryWali = (santri: Santri) => {
    const waliList = santri.wali ?? [];
    if (waliList.length === 0) return null;
    return waliList.find((w) => w.is_primary_contact || w.is_primary) ?? waliList[0];
  };

  const getHalaqahName = (santri: Santri) =>
    halaqahList.find((h) => h.id_halaqah === santri.id_halaqah)?.name_halaqah ||
    santri.halaqah?.name_halaqah ||
    `Halaqah #${santri.id_halaqah}`;

  const formatWhatsApp = (phone: string | null | undefined) => {
    if (!phone) return "#";
    let cleaned = phone.replace(/\D/g, "");
    if (cleaned.startsWith("0")) cleaned = "62" + cleaned.substring(1);
    return `https://wa.me/${cleaned}`;
  };

  const renderEmpty = () => (
    <div className="text-center py-12 px-4 text-muted-foreground space-y-2">
      {hasActiveFilter || searchTerm ? (
        <>
          <p className="text-sm font-medium text-foreground">
            Tidak ada <Term code="SANTRI" /> yang sesuai filter
          </p>
          <p className="text-xs text-muted-foreground">
            {searchTerm
              ? `Tidak ditemukan hasil untuk "${searchTerm}".`
              : "Coba ubah atau reset filter yang aktif."}
          </p>
          {onResetFilter && (
            <Button variant="outline" size="sm" onClick={onResetFilter} className="mt-2 gap-1.5 h-8">
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Filter
            </Button>
          )}
        </>
      ) : (
        <p className="text-sm">Belum ada data <Term code="SANTRI" /></p>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop Table */}
      <div className="hidden md:block overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40 hover:bg-muted/40">
              {onToggleSelect && (
                <TableHead className="w-[40px] px-3">
                  <Checkbox
                    checked={isAllSelected ? true : isSomeSelected ? "indeterminate" : false}
                    onCheckedChange={onToggleSelectAll}
                    aria-label="Pilih semua santri"
                  />
                </TableHead>
              )}
              <TableHead className="font-semibold text-foreground min-w-[180px]">
                <Term code="SANTRI" />
              </TableHead>
              {isAdmin && (
                <TableHead className="font-semibold text-foreground min-w-[130px]">
                  <Term code="HALAQAH" />
                </TableHead>
              )}
              <TableHead className="font-semibold text-foreground min-w-[150px]">
                Level & Target
              </TableHead>
              <TableHead className="font-semibold text-foreground min-w-[140px]">
                Wali Utama
              </TableHead>
              <TableHead className="font-semibold text-foreground w-[100px]">
                Status
              </TableHead>
              <TableHead className="text-right font-semibold text-foreground w-[110px]">
                Aksi
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.length === 0 ? (
              <TableRow>
                <TableCell colSpan={(isAdmin ? 6 : 5) + (onToggleSelect ? 1 : 0)} className="p-0">
                  {renderEmpty()}
                </TableCell>
              </TableRow>
            ) : (
              data.map((santri) => {
                const isSelected = selectedIds.includes(santri.id_santri);
                const primaryWali = getPrimaryWali(santri);
                const waliPhone = primaryWali?.no_telepon ?? primaryWali?.nomor_telepon ?? santri.nomor_telepon;

                return (
                  <TableRow
                    key={santri.id_santri}
                    onClick={() => onViewDetail?.(santri)}
                    className={`cursor-pointer hover:bg-muted/30 transition-colors ${
                      isSelected ? "bg-primary/5 hover:bg-primary/10" : ""
                    }`}
                  >
                    {onToggleSelect && (
                      <TableCell className="w-[40px] px-3" onClick={(e) => e.stopPropagation()}>
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={() => onToggleSelect(santri.id_santri)}
                          aria-label={`Pilih ${santri.nama_santri}`}
                        />
                      </TableCell>
                    )}
                    <TableCell>
                      <div className="min-w-0">
                        <p className="font-medium text-foreground text-sm leading-tight">
                          {santri.nama_santri}
                        </p>
                        <p className="font-mono text-[11px] text-muted-foreground mt-0.5">
                          {santri.nomor_induk_santri || "NIS belum diatur"}
                        </p>
                      </div>
                    </TableCell>
                    {isAdmin && (
                      <TableCell>
                        <span className="text-sm text-foreground">{getHalaqahName(santri)}</span>
                      </TableCell>
                    )}
                    <TableCell>
                      <div className="flex flex-col gap-1 items-start">
                        {santri.level?.nama_level ? (
                          <Badge variant="outline" className="text-[11px] font-medium">
                            {santri.level.nama_level}
                          </Badge>
                        ) : (
                          <span className="text-[11px] text-muted-foreground italic">Level belum diatur</span>
                        )}
                        <span className="text-xs text-muted-foreground">
                          {santri.target ? santri.target.nama_target : "Bebas (Tanpa Target)"}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      {primaryWali ? (
                        <div className="text-xs space-y-0.5">
                          <p className="font-medium text-foreground">
                            {primaryWali.nama_wali || primaryWali.nama}
                          </p>
                          {waliPhone && (
                            <a
                              href={formatWhatsApp(waliPhone)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-primary hover:underline"
                            >
                              <Phone className="h-3 w-3" />
                              {waliPhone}
                            </a>
                          )}
                        </div>
                      ) : santri.nomor_telepon ? (
                        <a
                          href={formatWhatsApp(santri.nomor_telepon)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                        >
                          <Phone className="h-3 w-3" />
                          {santri.nomor_telepon}
                        </a>
                      ) : (
                        <span className="text-xs text-muted-foreground italic">-</span>
                      )}
                    </TableCell>
                    <TableCell>{renderStatusBadge(santri.status)}</TableCell>
                    <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1">
                        {onViewDetail && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 px-2 text-xs"
                            onClick={() => onViewDetail(santri)}
                          >
                            Detail
                          </Button>
                        )}
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48">
                            <DropdownMenuLabel>Opsi Santri</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuGroup>
                              {onViewDetail && (
                                <DropdownMenuItem onClick={() => onViewDetail(santri)}>
                                  <Eye className="mr-2 h-3.5 w-3.5 text-primary" />
                                  <span>Detail & Biodata</span>
                                </DropdownMenuItem>
                              )}
                              {onManageWali && (
                                <DropdownMenuItem onClick={() => onManageWali(santri)}>
                                  <Users className="mr-2 h-3.5 w-3.5" />
                                  <span>Data Wali</span>
                                </DropdownMenuItem>
                              )}
                              <PermissionGate permission="santri:edit-all">
                                {onPindahHalaqah && (!santri.status || santri.status === "AKTIF") && (
                                  <DropdownMenuItem onClick={() => onPindahHalaqah(santri)}>
                                    <ArrowRightLeft className="mr-2 h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                                    <span>Pindah Halaqah</span>
                                  </DropdownMenuItem>
                                )}
                              </PermissionGate>
                              <PermissionGate permission="santri.delete">
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onClick={() => onDelete(santri)}
                                  className="text-destructive focus:text-destructive focus:bg-destructive/10"
                                >
                                  <Trash2 className="mr-2 h-3.5 w-3.5" />
                                  <span>Hapus Santri</span>
                                </DropdownMenuItem>
                              </PermissionGate>
                            </DropdownMenuGroup>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Mobile Card List */}
      <div className="md:hidden divide-y divide-border">
        {data.length === 0 ? (
          renderEmpty()
        ) : (
          data.map((santri) => {
            const isSelected = selectedIds.includes(santri.id_santri);
            return (
              <div
                key={santri.id_santri}
                onClick={() => onViewDetail?.(santri)}
                className={`p-4 space-y-2.5 active:bg-muted/40 transition-colors ${
                  isSelected ? "bg-primary/5" : ""
                }`}
              >
                <div className="flex items-start gap-3">
                  {onToggleSelect && (
                    <div className="pt-0.5" onClick={(e) => e.stopPropagation()}>
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={() => onToggleSelect(santri.id_santri)}
                        aria-label={`Pilih ${santri.nama_santri}`}
                      />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-foreground truncate">
                          {santri.nama_santri}
                        </p>
                        <p className="font-mono text-[11px] text-muted-foreground">
                          {santri.nomor_induk_santri || "NIS belum diatur"}
                        </p>
                      </div>
                      {renderStatusBadge(santri.status)}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-2 text-xs text-muted-foreground">
                      {isAdmin && <span>{getHalaqahName(santri)}</span>}
                      {santri.level?.nama_level && (
                        <>
                          {isAdmin && <span>•</span>}
                          <span>{santri.level.nama_level}</span>
                        </>
                      )}
                      {santri.target && (
                        <>
                          <span>•</span>
                          <span>{santri.target.nama_target}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </>
  );
}
