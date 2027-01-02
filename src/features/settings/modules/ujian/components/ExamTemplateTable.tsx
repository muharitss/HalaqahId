import {
  Trash2,
  GraduationCap,
  Pencil,
  Copy,
  ClipboardCheck,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { type ExamTemplate } from "@/features/setoran/api/ujian-api";
import { cn } from "@/lib/utils";

interface ExamTemplateTableProps {
  templates: ExamTemplate[];
  isLoadingTemplates: boolean;
  errorTemplates: unknown;
  handleOpenDelete: (temp: ExamTemplate) => void;
  handleEditTemplate: (temp: ExamTemplate) => void;
  handleDuplicateTemplate: (temp: ExamTemplate) => void;
  handleToggleTemplateActive: (temp: ExamTemplate) => void;
  selectedPreviewId?: number | null;
  onSelectPreview?: (temp: ExamTemplate) => void;
}

export function ExamTemplateTable({
  templates,
  isLoadingTemplates,
  errorTemplates,
  handleOpenDelete,
  handleEditTemplate,
  handleDuplicateTemplate,
  handleToggleTemplateActive,
  selectedPreviewId,
  onSelectPreview,
}: ExamTemplateTableProps) {
  const activeCount = templates.filter((t) => t.is_aktif).length;
  const inactiveCount = Math.max(0, templates.length - activeCount);

  return (
    <Card className="border-border shadow-sm overflow-hidden">
      <CardHeader className="py-4 px-6 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-2 space-y-0">
        <div className="flex items-center gap-2 flex-wrap">
          <CardTitle className="text-sm font-semibold">
            Daftar Templat Penilaian
          </CardTitle>
          {!isLoadingTemplates && !errorTemplates && (
            <Badge
              variant="secondary"
              className="rounded-full text-[11px] font-medium px-2.5 py-0.5 tabular-nums"
            >
              {templates.length} templat
            </Badge>
          )}
        </div>
        {!isLoadingTemplates && !errorTemplates && templates.length > 0 && (
          <span className="text-xs text-muted-foreground tabular-nums">
            {activeCount} aktif · {inactiveCount} nonaktif
          </span>
        )}
      </CardHeader>

      <CardContent className="p-0">
        {isLoadingTemplates ? (
          <div
            className="divide-y divide-border"
            aria-busy="true"
            aria-label="Memuat templat penilaian"
          >
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="px-6 py-4 grid grid-cols-1 sm:grid-cols-5 gap-3 items-center"
              >
                <div className="space-y-1.5">
                  <Skeleton className="h-4 w-40 rounded" />
                  <Skeleton className="h-3 w-52 rounded" />
                </div>
                <Skeleton className="h-5 w-20 rounded-full" />
                <Skeleton className="h-4 w-36 rounded" />
                <Skeleton className="h-6 w-16 rounded-full" />
                <div className="flex justify-end gap-2">
                  <Skeleton className="h-8 w-16 rounded-md" />
                  <Skeleton className="h-8 w-14 rounded-md" />
                  <Skeleton className="h-8 w-14 rounded-md" />
                </div>
              </div>
            ))}
          </div>
        ) : errorTemplates ? (
          <div className="p-10 text-center text-sm text-destructive font-medium">
            Gagal memuat templat:{" "}
            {errorTemplates instanceof Error
              ? errorTemplates.message
              : "Terjadi kesalahan"}
          </div>
        ) : templates.length === 0 ? (
          <div className="p-12 text-center text-sm text-muted-foreground space-y-2">
            <GraduationCap
              className="h-8 w-8 mx-auto opacity-30 text-muted-foreground"
              aria-hidden="true"
            />
            <p className="font-medium text-foreground">
              Belum ada templat ujian kustom
            </p>
            <p className="text-xs max-w-sm mx-auto">
              Klik tombol &quot;Tambah Templat&quot; di atas untuk membuat templat penilaian pertama.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-muted/35">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="font-semibold text-xs pl-6 min-w-[220px]">
                    Nama Templat
                  </TableHead>
                  <TableHead className="font-semibold text-xs whitespace-nowrap">
                    Tipe Mesin
                  </TableHead>
                  <TableHead className="font-semibold text-xs min-w-[200px]">
                    Ringkasan KKM &amp; Aturan
                  </TableHead>
                  <TableHead className="font-semibold text-xs whitespace-nowrap">
                    Status Aktif
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-right pr-6 whitespace-nowrap">
                    Aksi
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {templates.map((temp) => {
                  const isRubrik = temp.metode_penilaian === "RUBRIK";
                  const kkm = temp.aturan_kelulusan?.kkm ?? 70;
                  const topPredikat = temp.aturan_kelulusan?.predikat_rules
                    ?.slice()
                    .sort((a, b) => Number(b.min) - Number(a.min))[0];
                  const ruleSummary = isRubrik
                    ? `KKM ${kkm}${temp.rubrik?.nama ? ` · ${temp.rubrik.nama}` : " · Rubrik 100%"}`
                    : `KKM ${kkm} · ${
                        temp.jenis_ujian === "MULTI_SOAL"
                          ? `${temp.jumlah_soal || 3} Soal`
                          : topPredikat
                            ? `${topPredikat.label} ≥ ${topPredikat.min}`
                            : "Single Pass"
                      }`;
                  const displayName =
                    temp.nama_template || temp.nama_ujian || "Templat tanpa nama";
                  const isSelectable = !isRubrik && Boolean(temp.formula_expression);
                  const isSelected = isSelectable && selectedPreviewId === temp.id_template;

                  return (
                    <TableRow
                      key={temp.id_template}
                      onClick={() => {
                        if (isSelectable && onSelectPreview) {
                          onSelectPreview(temp);
                        }
                      }}
                      className={cn(
                        "transition-colors",
                        isSelectable && onSelectPreview && "cursor-pointer",
                        isSelected
                          ? "bg-sidebar-accent/35 hover:bg-sidebar-accent/45"
                          : "hover:bg-muted/20",
                        !temp.is_aktif && "opacity-70"
                      )}
                    >
                      <TableCell className="py-3.5 pl-6">
                        <div className="font-semibold text-sm text-foreground">
                          {displayName}
                        </div>
                        <div className="text-xs text-muted-foreground truncate max-w-[280px]">
                          {temp.deskripsi?.trim() ||
                            temp.tipe_ujian ||
                            "KUSTOM"}
                        </div>
                      </TableCell>
                      <TableCell className="py-3.5 whitespace-nowrap">
                        {isRubrik ? (
                          <Badge
                            variant="outline"
                            className="rounded-full text-[11px] font-medium gap-1 bg-sidebar-accent text-sidebar-accent-foreground border-transparent px-2.5"
                          >
                            <ClipboardCheck className="h-3 w-3" aria-hidden="true" />
                            RUBRIK
                          </Badge>
                        ) : (
                          <Badge
                            variant="secondary"
                            className="rounded-full text-[11px] font-medium px-2.5"
                          >
                            FORMULA
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="py-3.5 text-xs text-foreground tabular-nums">
                        {ruleSummary}
                      </TableCell>
                      <TableCell
                        className="py-3.5 whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-2">
                          <Switch
                            checked={Boolean(temp.is_aktif)}
                            onCheckedChange={() => handleToggleTemplateActive(temp)}
                            aria-label={
                              temp.is_aktif
                                ? `Nonaktifkan templat ${displayName}`
                                : `Aktifkan templat ${displayName}`
                            }
                          />
                          <span
                            className={cn(
                              "text-xs font-medium tabular-nums",
                              temp.is_aktif
                                ? "text-foreground"
                                : "text-muted-foreground"
                            )}
                          >
                            {temp.is_aktif ? "ON" : "OFF"}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell
                        className="text-right py-3.5 pr-6 whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center justify-end gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDuplicateTemplate(temp)}
                            aria-label={`Duplikat templat ${displayName}`}
                            className="h-8 px-2 text-xs gap-1 text-muted-foreground hover:text-foreground"
                          >
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            <span className="hidden md:inline">Duplikat</span>
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEditTemplate(temp)}
                            aria-label={`Ubah templat ${displayName}`}
                            className="h-8 px-2 text-xs gap-1 text-muted-foreground hover:text-foreground"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            <span className="hidden md:inline">Ubah</span>
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleOpenDelete(temp)}
                            aria-label={`Hapus templat ${displayName}`}
                            className="h-8 px-2 text-xs gap-1 text-destructive hover:bg-destructive/10 hover:text-destructive"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span className="hidden md:inline">Hapus</span>
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
