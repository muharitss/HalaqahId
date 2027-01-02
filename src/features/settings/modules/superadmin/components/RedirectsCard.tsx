import { useState } from "react";
import { ArrowRight, Edit, Shuffle, Trash2 } from "lucide-react";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
import type { RedirectRule } from "../types/superadmin.types";
import { getRedirectStatusMeta } from "../utils/superadmin-settings.utils";

interface RedirectsCardProps {
  redirects: RedirectRule[];
  fromPath: string;
  setFromPath: (path: string) => void;
  toPath: string;
  setToPath: (path: string) => void;
  statusCode: string;
  setStatusCode: (code: string) => void;
  editingRedirectId: number | null;
  setEditingRedirectId: (id: number | null) => void;
  savingRedirect: boolean;
  isOnline?: boolean;
  handleSaveRedirect: (e: React.FormEvent) => void;
  handleEditRedirectClick: (red: RedirectRule) => void;
  handleDeleteRedirect: (id: number) => void;
}

export function RedirectsCard({
  redirects,
  fromPath,
  setFromPath,
  toPath,
  setToPath,
  statusCode,
  setStatusCode,
  editingRedirectId,
  setEditingRedirectId,
  savingRedirect,
  isOnline = true,
  handleSaveRedirect,
  handleEditRedirectClick,
  handleDeleteRedirect,
}: RedirectsCardProps) {
  const [confirmDelete, setConfirmDelete] = useState<RedirectRule | null>(null);
  const isDisabled = savingRedirect || !isOnline;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-4">
        <Card className="rounded-xl border border-border bg-card shadow-sm">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle className="text-base font-semibold text-foreground">
              {editingRedirectId ? "Edit Redireksi" : "Tambah Redireksi"}
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground">
              Gunakan path internal yang diawali tanda garis miring (/).
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-5">
            <form onSubmit={handleSaveRedirect} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="fromPath" className="text-sm font-medium text-foreground">
                  Path Asal
                </Label>
                <Input
                  id="fromPath"
                  value={fromPath}
                  onChange={(e) => setFromPath(e.target.value)}
                  placeholder="/blog-lama"
                  required
                  disabled={isDisabled}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="toPath" className="text-sm font-medium text-foreground">
                  Path Tujuan
                </Label>
                <Input
                  id="toPath"
                  value={toPath}
                  onChange={(e) => setToPath(e.target.value)}
                  placeholder="/blog"
                  required
                  disabled={isDisabled}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="statusCode" className="text-sm font-medium text-foreground">
                  Status HTTP
                </Label>
                <Select
                  value={statusCode}
                  onValueChange={setStatusCode}
                  disabled={isDisabled}
                >
                  <SelectTrigger id="statusCode" className="w-full">
                    <SelectValue placeholder="Pilih status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="301">301 - Permanen</SelectItem>
                    <SelectItem value="302">302 - Sementara</SelectItem>
                    <SelectItem value="307">307 - Sementara (Preserve Method)</SelectItem>
                    <SelectItem value="308">308 - Permanen (Preserve Method)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <Button type="submit" size="sm" className="flex-1" disabled={isDisabled}>
                  {savingRedirect ? "Menyimpan..." : editingRedirectId ? "Perbarui Rule" : "Simpan Rule"}
                </Button>
                {editingRedirectId && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={savingRedirect}
                    onClick={() => {
                      setEditingRedirectId(null);
                      setFromPath("");
                      setToPath("");
                      setStatusCode("301");
                    }}
                  >
                    Batal
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      <div className="lg:col-span-8">
        <Card className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
          <CardHeader className="border-b border-border pb-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <CardTitle className="text-base font-semibold text-foreground">
                    Aturan Redirect URL
                  </CardTitle>
                  <Badge variant="secondary" className="text-xs font-medium tabular-nums">
                    {redirects.length} Aktif
                  </Badge>
                </div>
                <CardDescription className="text-sm text-muted-foreground max-w-[65ch]">
                  Kelola pengalihan tautan lama agar peringkat SEO dan tautan publik tetap terjaga.
                </CardDescription>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-0">
            {redirects.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 py-12 px-6 text-center">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                  <Shuffle className="h-5 w-5" aria-hidden="true" />
                </div>
                <p className="text-sm font-medium text-foreground">
                  Belum ada pengalihan URL
                </p>
                <p className="text-xs text-muted-foreground max-w-xs">
                  Tambahkan aturan redirect pertama menggunakan formulir di sebelah kiri.
                </p>
              </div>
            ) : (
              <Table>
                <TableHeader className="bg-muted/40">
                  <TableRow>
                    <TableHead className="px-4 text-xs font-medium text-muted-foreground">
                      Dari Path
                    </TableHead>
                    <TableHead className="px-4 text-xs font-medium text-muted-foreground">
                      Ke Path
                    </TableHead>
                    <TableHead className="px-4 text-xs font-medium text-muted-foreground">
                      Status HTTP
                    </TableHead>
                    <TableHead className="px-4 text-right text-xs font-medium text-muted-foreground">
                      Aksi
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {redirects.map((red) => {
                    const statusMeta = getRedirectStatusMeta(red.status_code);
                    return (
                      <TableRow key={red.id_redirect}>
                        <TableCell className="px-4 py-3 text-sm font-medium text-foreground">
                          {red.from_path}
                        </TableCell>
                        <TableCell className="px-4 py-3 text-sm text-muted-foreground">
                          <span className="inline-flex items-center gap-1.5">
                            <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>{red.to_path}</span>
                          </span>
                        </TableCell>
                        <TableCell className="px-4 py-3">
                          {statusMeta.isPermanent ? (
                            <Badge
                              variant="outline"
                              className="border-transparent bg-sidebar-accent text-sidebar-accent-foreground text-xs font-medium"
                            >
                              {statusMeta.label}
                            </Badge>
                          ) : (
                            <Badge variant="secondary" className="text-xs font-medium">
                              {statusMeta.label}
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="px-4 py-3 text-right">
                          <div className="inline-flex items-center justify-end gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => handleEditRedirectClick(red)}
                              disabled={!isOnline}
                              aria-label={`Edit redireksi ${red.from_path}`}
                              className="h-8 w-8 text-muted-foreground hover:text-foreground"
                            >
                              <Edit className="h-4 w-4" aria-hidden="true" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => setConfirmDelete(red)}
                              disabled={!isOnline}
                              aria-label={`Hapus redireksi ${red.from_path}`}
                              className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      <AlertDialog
        open={Boolean(confirmDelete)}
        onOpenChange={(open) => !open && setConfirmDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Aturan Redireksi?</AlertDialogTitle>
            <AlertDialogDescription>
              Pengalihan dari <strong className="text-foreground">{confirmDelete?.from_path}</strong>{" "}
              ke <strong className="text-foreground">{confirmDelete?.to_path}</strong> akan dihapus permanen.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (confirmDelete) {
                  handleDeleteRedirect(confirmDelete.id_redirect);
                  setConfirmDelete(null);
                }
              }}
            >
              Ya, Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
