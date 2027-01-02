import { Edit2, LayoutTemplate } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import type { LandingSection } from "../types/superadmin.types";

interface LandingSectionsCardProps {
  landingSections: LandingSection[];
  editingSectionKey: string | null;
  setEditingSectionKey: (key: string | null) => void;
  savingSection: boolean;
  togglingSectionKey?: string | null;
  isOnline?: boolean;
  sectTitle: string;
  setSectTitle: (title: string) => void;
  sectSubtitle: string;
  setSectSubtitle: (sub: string) => void;
  sectOrder: string;
  setSectOrder: (order: string) => void;
  sectActive: boolean;
  setSectActive: (active: boolean) => void;
  handleSaveSection: (e: React.FormEvent) => void;
  handleEditSection: (sec: LandingSection) => void;
  handleToggleSectionActive?: (sec: LandingSection, nextActive: boolean) => void;
}

export function LandingSectionsCard({
  landingSections,
  editingSectionKey,
  setEditingSectionKey,
  savingSection,
  togglingSectionKey = null,
  isOnline = true,
  sectTitle,
  setSectTitle,
  sectSubtitle,
  setSectSubtitle,
  sectOrder,
  setSectOrder,
  sectActive,
  setSectActive,
  handleSaveSection,
  handleEditSection,
  handleToggleSectionActive,
}: LandingSectionsCardProps) {
  const isDisabled = savingSection || !isOnline;

  if (editingSectionKey) {
    return (
      <Card className="rounded-xl border border-border bg-card shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between gap-4 border-b border-border pb-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle className="text-base font-semibold text-foreground">
                Edit Seksi Landing Page
              </CardTitle>
              <Badge variant="secondary" className="text-xs font-medium">
                {editingSectionKey}
              </Badge>
            </div>
            <CardDescription className="text-sm text-muted-foreground max-w-[65ch]">
              Perbarui judul, subjudul, urutan tampil, dan visibilitas seksi pada halaman utama publik.
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setEditingSectionKey(null)}
            disabled={savingSection}
          >
            Batal
          </Button>
        </CardHeader>
        <CardContent className="pt-6">
          <form onSubmit={handleSaveSection} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="sectTitle" className="text-sm font-medium text-foreground">
                Judul Seksi
              </Label>
              <Input
                id="sectTitle"
                value={sectTitle}
                onChange={(e) => setSectTitle(e.target.value)}
                disabled={isDisabled}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="sectSub" className="text-sm font-medium text-foreground">
                Subjudul / Deskripsi Seksi
              </Label>
              <Textarea
                id="sectSub"
                value={sectSubtitle}
                onChange={(e) => setSectSubtitle(e.target.value)}
                rows={3}
                disabled={isDisabled}
                className="text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="sectOrder" className="text-sm font-medium text-foreground">
                  Urutan Tampil
                </Label>
                <Input
                  id="sectOrder"
                  type="number"
                  value={sectOrder}
                  onChange={(e) => setSectOrder(e.target.value)}
                  disabled={isDisabled}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="sectActive" className="text-sm font-medium text-foreground">
                  Status Visibilitas
                </Label>
                <Select
                  value={sectActive ? "true" : "false"}
                  onValueChange={(val) => setSectActive(val === "true")}
                  disabled={isDisabled}
                >
                  <SelectTrigger id="sectActive" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="true">Aktif (Tampil Publik)</SelectItem>
                    <SelectItem value="false">Nonaktif (Sembunyikan)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setEditingSectionKey(null)}
                disabled={savingSection}
              >
                Batal
              </Button>
              <Button type="submit" size="sm" disabled={isDisabled}>
                {savingSection ? "Menyimpan..." : "Simpan Seksi"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
      <CardHeader className="border-b border-border pb-4">
        <div className="flex flex-wrap items-center gap-2">
          <CardTitle className="text-base font-semibold text-foreground">
            Kelola Seksi Landing Page
          </CardTitle>
          <Badge variant="secondary" className="text-xs font-medium tabular-nums">
            {landingSections.length} Seksi
          </Badge>
        </div>
        <CardDescription className="text-sm text-muted-foreground max-w-[65ch]">
          Kontrol visibilitas dan sunting teks global halaman utama yang tampil ke publik.
        </CardDescription>
      </CardHeader>

      <CardContent className="p-0">
        {landingSections.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-12 px-6 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <LayoutTemplate className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="text-sm font-medium text-foreground">
              Belum ada seksi landing page
            </p>
            <p className="text-xs text-muted-foreground max-w-xs">
              Data seksi halaman utama akan tampil setelah dimuat dari server.
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader className="bg-muted/40">
              <TableRow>
                <TableHead className="px-4 text-xs font-medium text-muted-foreground">
                  Key Seksi
                </TableHead>
                <TableHead className="px-4 text-xs font-medium text-muted-foreground">
                  Judul Tampil
                </TableHead>
                <TableHead className="px-4 text-xs font-medium text-muted-foreground">
                  Urutan
                </TableHead>
                <TableHead className="px-4 text-xs font-medium text-muted-foreground">
                  Status
                </TableHead>
                <TableHead className="px-4 text-right text-xs font-medium text-muted-foreground">
                  Aksi
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {landingSections.map((sec) => (
                <TableRow key={sec.id_section}>
                  <TableCell className="px-4 py-3 text-sm font-medium text-foreground">
                    {sec.section_key}
                  </TableCell>
                  <TableCell className="px-4 py-3 text-sm text-muted-foreground max-w-xs truncate">
                    {sec.title || "—"}
                  </TableCell>
                  <TableCell className="px-4 py-3 text-sm font-medium text-foreground tabular-nums">
                    {sec.order}
                  </TableCell>
                  <TableCell className="px-4 py-3">
                    <div className="inline-flex items-center gap-2.5">
                      {sec.is_active ? (
                        <Badge
                          variant="outline"
                          className="border-transparent bg-sidebar-accent text-sidebar-accent-foreground text-xs font-medium"
                        >
                          Aktif
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="text-xs font-medium text-muted-foreground">
                          Nonaktif
                        </Badge>
                      )}
                      {handleToggleSectionActive && (
                        <Switch
                          checked={sec.is_active}
                          onCheckedChange={(checked) =>
                            handleToggleSectionActive(sec, checked)
                          }
                          disabled={!isOnline || togglingSectionKey === sec.section_key}
                          aria-label={`Ubah status seksi ${sec.section_key}`}
                        />
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="px-4 py-3 text-right">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={!isOnline}
                      onClick={() => handleEditSection(sec)}
                      aria-label={`Edit seksi ${sec.section_key}`}
                      className="gap-1.5 text-muted-foreground hover:text-foreground"
                    >
                      <Edit2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
