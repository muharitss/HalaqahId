import {
  Trash2,
  GraduationCap,
  BookOpen,
  ListOrdered,
  Pencil,
  Copy,
  Power,
  ClipboardCheck,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { type ExamTemplate } from "@/features/setoran/api/ujian-api";
import { cn } from "@/lib/utils";

interface ExamTemplateTableProps {
  templates: ExamTemplate[];
  isLoadingTemplates: boolean;
  errorTemplates: any;
  handleOpenDelete: (temp: ExamTemplate) => void;
  handleEditTemplate: (temp: ExamTemplate) => void;
  handleDuplicateTemplate: (temp: ExamTemplate) => void;
  handleToggleTemplateActive: (temp: ExamTemplate) => void;
}

export function ExamTemplateTable({
  templates,
  isLoadingTemplates,
  errorTemplates,
  handleOpenDelete,
  handleEditTemplate,
  handleDuplicateTemplate,
  handleToggleTemplateActive,
}: ExamTemplateTableProps) {
  return (
    <Card className="shadow-xs">
      <CardHeader className="py-4 px-6 border-b">
        <CardTitle className="text-sm font-semibold">Daftar templat penilaian</CardTitle>
        <CardDescription className="text-xs">
          Kelola templat berbasis Formula maupun Rubrik Ujian (termasuk status aktif/nonaktif).
        </CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        {isLoadingTemplates ? (
          <div className="p-10 text-center text-sm text-muted-foreground">Memuat templat...</div>
        ) : errorTemplates ? (
          <div className="p-10 text-center text-sm text-destructive font-medium">
            Gagal memuat templat: {errorTemplates.message}
          </div>
        ) : templates.length === 0 ? (
          <div className="p-12 text-center text-sm text-muted-foreground space-y-2">
            <GraduationCap className="h-8 w-8 mx-auto opacity-30 text-muted-foreground" />
            <p className="font-medium">Belum ada templat ujian kustom</p>
            <p className="text-xs">Klik tombol &quot;Tambah Templat&quot; di atas untuk membuat.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-muted/30">
                <TableRow>
                  <TableHead className="font-medium text-xs">Nama &amp; tipe</TableHead>
                  <TableHead className="font-medium text-xs">Metode</TableHead>
                  <TableHead className="font-medium text-xs">Mode soal</TableHead>
                  <TableHead className="font-medium text-xs text-center">KKM</TableHead>
                  <TableHead className="font-medium text-xs">Status</TableHead>
                  <TableHead className="font-medium text-xs text-right pr-6">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {templates.map((temp) => {
                  const isRubrik = temp.metode_penilaian === "RUBRIK";
                  const kkm = temp.aturan_kelulusan?.kkm ?? 70;
                  return (
                    <TableRow
                      key={temp.id_template}
                      className={cn("transition-colors hover:bg-muted/20", !temp.is_aktif && "opacity-65")}
                    >
                      <TableCell className="py-3.5">
                        <div className="font-medium text-sm text-foreground">
                          {temp.nama_template || temp.nama_ujian}
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          {temp.tipe_ujian || "KUSTOM"}
                          {isRubrik && temp.rubrik?.nama ? ` · ${temp.rubrik.nama}` : ""}
                        </div>
                      </TableCell>
                      <TableCell className="py-3.5">
                        {isRubrik ? (
                          <Badge variant="outline" className="text-[11px] gap-1 border-primary/30 bg-primary/10 text-primary">
                            <ClipboardCheck className="h-3 w-3" /> Rubrik
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="text-[11px]">
                            Formula
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="py-3.5">
                        {temp.jenis_ujian === "SINGLE_PASS" ? (
                          <Badge variant="outline" className="text-[11px] gap-1">
                            <BookOpen className="h-3 w-3" /> Single pass
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-[11px] gap-1">
                            <ListOrdered className="h-3 w-3" /> Multi-soal ({temp.jumlah_soal || 3})
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-center text-xs font-semibold tabular-nums py-3.5">
                        {kkm}
                      </TableCell>
                      <TableCell className="py-3.5">
                        <Badge
                          variant={temp.is_aktif ? "outline" : "secondary"}
                          className={cn(
                            "text-[11px]",
                            temp.is_aktif && "border-primary/30 bg-primary/10 text-primary",
                          )}
                        >
                          {temp.is_aktif ? "Aktif" : "Nonaktif"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right py-3.5 pr-4">
                        <div className="inline-flex items-center gap-0.5">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleEditTemplate(temp)}
                            className="h-8 w-8"
                            title="Edit templat"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDuplicateTemplate(temp)}
                            className="h-8 w-8"
                            title="Duplikat templat"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleToggleTemplateActive(temp)}
                            className="h-8 w-8"
                            title={temp.is_aktif ? "Nonaktifkan" : "Aktifkan"}
                          >
                            <Power className={cn("h-3.5 w-3.5", temp.is_aktif ? "text-primary" : "text-muted-foreground")} />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleOpenDelete(temp)}
                            className="h-8 w-8 text-destructive hover:bg-destructive/10"
                            title="Hapus templat"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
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
