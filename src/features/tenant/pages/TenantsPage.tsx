import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Globe,
  Plus,
  Search,
  Palette,
  Edit2,
  Trash2,
  Loader2,
  Sliders,
  ToggleRight,
} from "lucide-react";
import { tenantApi, type TenantListItem } from "@/lib/api/tenant.api";
import type { Tenant } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ImageUploadField } from "@/components/ui/ImageUploadField";

const STATUS_BADGE: Record<Tenant["status"], string> = {
  ACTIVE: "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300",
  TRIAL: "bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300",
  SUSPENDED: "bg-red-100 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300",
};

const toSlug = (val: string) =>
  val
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");

function WhitelabelDialog({
  tenant,
  onClose,
}: {
  tenant: TenantListItem | null;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const tenantId = tenant?.id_tenant ?? 0;

  const { data: brandRes, isLoading: loadingBrand } = useQuery({
    queryKey: ["tenant-brand", tenantId],
    queryFn: () => tenantApi.getBrand(tenantId),
    enabled: Boolean(tenant),
  });

  const { data: termRes } = useQuery({
    queryKey: ["tenant-terminology", tenantId],
    queryFn: () => tenantApi.getTerminology(tenantId),
    enabled: Boolean(tenant),
  });

  const { data: featRes } = useQuery({
    queryKey: ["tenant-features", tenantId],
    queryFn: () => tenantApi.getFeatures(tenantId),
    enabled: Boolean(tenant),
  });

  const [brandForm, setBrandForm] = useState({
    nama_aplikasi: "",
    copyright_text: "",
    warna_primer: "#60a50e",
    warna_sekunder: "#fafafa",
    logo_url: "",
    favicon_url: "",
    login_background_url: "",
  });

  const [termDrafts, setTermDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    const b = brandRes?.data;
    if (b) {
      setBrandForm({
        nama_aplikasi: b.nama_aplikasi || "",
        copyright_text: b.copyright_text || "",
        warna_primer: b.warna_primer || "#60a50e",
        warna_sekunder: b.warna_sekunder || "#fafafa",
        logo_url: b.logo_url || "",
        favicon_url: b.favicon_url || "",
        login_background_url: b.login_background_url || "",
      });
    }
  }, [brandRes]);

  useEffect(() => {
    const terms = termRes?.data || [];
    const map: Record<string, string> = {};
    terms.forEach((t) => {
      map[t.kode_entity] = t.label_custom ?? "";
    });
    setTermDrafts(map);
  }, [termRes]);

  const brandMutation = useMutation({
    mutationFn: () =>
      tenantApi.updateBrand(tenantId, {
        nama_aplikasi: brandForm.nama_aplikasi.trim() || null,
        copyright_text: brandForm.copyright_text.trim() || null,
        warna_primer: brandForm.warna_primer.trim() || null,
        warna_sekunder: brandForm.warna_sekunder.trim() || null,
        logo_url: brandForm.logo_url.trim() || null,
        favicon_url: brandForm.favicon_url.trim() || null,
        login_background_url: brandForm.login_background_url.trim() || null,
      }),
    onSuccess: () => {
      toast.success("Branding tenant berhasil diperbarui");
      void queryClient.invalidateQueries({ queryKey: ["tenant-brand", tenantId] });
      void queryClient.invalidateQueries({ queryKey: ["superadmin-tenants"] });
    },
    onError: () => toast.error("Gagal memperbarui branding tenant"),
  });

  const termMutation = useMutation({
    mutationFn: ({ kode_entity, label_custom }: { kode_entity: string; label_custom: string | null }) =>
      tenantApi.updateTerminology(tenantId, { kode_entity, label_custom }),
    onSuccess: () => {
      toast.success("Terminologi entitas diperbarui");
      void queryClient.invalidateQueries({ queryKey: ["tenant-terminology", tenantId] });
    },
    onError: () => toast.error("Gagal memperbarui terminologi"),
  });

  const featureMutation = useMutation({
    mutationFn: ({ feature_code, enabled }: { feature_code: string; enabled: boolean }) =>
      tenantApi.updateFeature(tenantId, { feature_code, enabled }),
    onSuccess: () => {
      toast.success("Status fitur diperbarui");
      void queryClient.invalidateQueries({ queryKey: ["tenant-features", tenantId] });
    },
    onError: () => toast.error("Gagal memperbarui fitur tenant"),
  });

  const terms = termRes?.data || [];
  const features = featRes?.data || [];

  return (
    <Dialog open={Boolean(tenant)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-2xl max-h-[88vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Palette className="h-5 w-5 text-primary" />
            Whitelabel &amp; Konfigurasi: {tenant?.nama_tenant}
          </DialogTitle>
          <DialogDescription>
            Sesuaikan identitas visual, label terminologi entitas, dan modul fitur untuk slug{" "}
            <span className="font-mono font-semibold">{tenant?.slug}</span>.
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="brand" className="w-full pt-2">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="brand" className="text-xs gap-1.5">
              <Palette className="h-3.5 w-3.5" /> Branding
            </TabsTrigger>
            <TabsTrigger value="terminology" className="text-xs gap-1.5">
              <Sliders className="h-3.5 w-3.5" /> Terminologi
            </TabsTrigger>
            <TabsTrigger value="features" className="text-xs gap-1.5">
              <ToggleRight className="h-3.5 w-3.5" /> Feature Flags
            </TabsTrigger>
          </TabsList>

          <TabsContent value="brand" className="space-y-4 pt-3">
            {loadingBrand ? (
              <div className="py-8 flex items-center justify-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Memuat branding...
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Nama Aplikasi</Label>
                    <Input
                      value={brandForm.nama_aplikasi}
                      onChange={(e) => setBrandForm((p) => ({ ...p, nama_aplikasi: e.target.value }))}
                      placeholder="Halaqah.id"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Teks Hak Cipta (Copyright)</Label>
                    <Input
                      value={brandForm.copyright_text}
                      onChange={(e) => setBrandForm((p) => ({ ...p, copyright_text: e.target.value }))}
                      placeholder="© 2026 Institusi Anda."
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Warna Primer</Label>
                    <div className="flex gap-2">
                      <Input
                        type="color"
                        value={brandForm.warna_primer || "#60a50e"}
                        onChange={(e) => setBrandForm((p) => ({ ...p, warna_primer: e.target.value }))}
                        className="w-12 p-1 h-9 cursor-pointer"
                      />
                      <Input
                        value={brandForm.warna_primer}
                        onChange={(e) => setBrandForm((p) => ({ ...p, warna_primer: e.target.value }))}
                        className="font-mono text-xs"
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Warna Sekunder</Label>
                    <div className="flex gap-2">
                      <Input
                        type="color"
                        value={brandForm.warna_sekunder || "#fafafa"}
                        onChange={(e) => setBrandForm((p) => ({ ...p, warna_sekunder: e.target.value }))}
                        className="w-12 p-1 h-9 cursor-pointer"
                      />
                      <Input
                        value={brandForm.warna_sekunder}
                        onChange={(e) => setBrandForm((p) => ({ ...p, warna_sekunder: e.target.value }))}
                        className="font-mono text-xs"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <ImageUploadField
                    label="Logo Aplikasi"
                    value={brandForm.logo_url}
                    onChange={(url) => setBrandForm((p) => ({ ...p, logo_url: url }))}
                    folder={`halaqah/tenants/${tenantId}/logo`}
                  />
                  <ImageUploadField
                    label="Favicon"
                    value={brandForm.favicon_url}
                    onChange={(url) => setBrandForm((p) => ({ ...p, favicon_url: url }))}
                    folder={`halaqah/tenants/${tenantId}/favicon`}
                  />
                  <ImageUploadField
                    label="Banner Login"
                    value={brandForm.login_background_url}
                    onChange={(url) => setBrandForm((p) => ({ ...p, login_background_url: url }))}
                    folder={`halaqah/tenants/${tenantId}/login-bg`}
                  />
                </div>

                <div className="flex justify-end">
                  <Button
                    onClick={() => brandMutation.mutate()}
                    disabled={brandMutation.isPending}
                    size="sm"
                  >
                    {brandMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                    Simpan Branding
                  </Button>
                </div>
              </>
            )}
          </TabsContent>

          <TabsContent value="terminology" className="space-y-3 pt-3">
            {terms.map((t) => (
              <div
                key={t.kode_entity}
                className="flex flex-col sm:flex-row sm:items-center gap-2 rounded-lg border p-3"
              >
                <div className="min-w-[140px]">
                  <div className="font-semibold text-xs">{t.kode_entity}</div>
                  <div className="text-[11px] text-muted-foreground">Default: {t.label_default}</div>
                </div>
                <Input
                  value={termDrafts[t.kode_entity] ?? ""}
                  onChange={(e) =>
                    setTermDrafts((prev) => ({ ...prev, [t.kode_entity]: e.target.value }))
                  }
                  placeholder={`Kosongkan untuk default (${t.label_default})`}
                  className="h-8 text-xs flex-1"
                />
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 text-xs"
                  disabled={termMutation.isPending}
                  onClick={() =>
                    termMutation.mutate({
                      kode_entity: t.kode_entity,
                      label_custom: (termDrafts[t.kode_entity] ?? "").trim() || null,
                    })
                  }
                >
                  Simpan
                </Button>
              </div>
            ))}
          </TabsContent>

          <TabsContent value="features" className="space-y-2.5 pt-3">
            {features.map((f) => (
              <div
                key={f.feature_code}
                className="flex items-center justify-between rounded-lg border p-3"
              >
                <div>
                  <div className="font-semibold text-xs font-mono">{f.feature_code}</div>
                  <div className="text-[11px] text-muted-foreground">
                    Status saat ini: {f.enabled ? "Aktif" : "Nonaktif"}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Checkbox
                    id={`feat-${f.feature_code}`}
                    checked={f.enabled}
                    disabled={featureMutation.isPending}
                    onCheckedChange={(checked) =>
                      featureMutation.mutate({
                        feature_code: f.feature_code,
                        enabled: Boolean(checked),
                      })
                    }
                  />
                  <Label htmlFor={`feat-${f.feature_code}`} className="text-xs cursor-pointer">
                    {f.enabled ? "Aktif" : "Nonaktif"}
                  </Label>
                </div>
              </div>
            ))}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

export default function TenantsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  const [formOpen, setFormOpen] = useState(false);
  const [editingTenant, setEditingTenant] = useState<TenantListItem | null>(null);
  const [formState, setFormState] = useState<{
    nama_tenant: string;
    slug: string;
    status: Tenant["status"];
  }>({
    nama_tenant: "",
    slug: "",
    status: "ACTIVE",
  });

  const [whitelabelTenant, setWhitelabelTenant] = useState<TenantListItem | null>(null);

  const { data: tenantsData, isLoading } = useQuery({
    queryKey: ["superadmin-tenants", search, statusFilter],
    queryFn: () =>
      tenantApi.list({
        limit: 50,
        search: search.trim() || undefined,
        status: statusFilter === "ALL" ? undefined : (statusFilter as Tenant["status"]),
      }),
  });

  const tenants = tenantsData?.data || [];

  const saveMutation = useMutation({
    mutationFn: () =>
      editingTenant
        ? tenantApi.update(editingTenant.id_tenant, {
            nama_tenant: formState.nama_tenant.trim(),
            slug: formState.slug.trim(),
          })
        : tenantApi.create({
            nama_tenant: formState.nama_tenant.trim(),
            slug: formState.slug.trim(),
            status: formState.status,
          }),
    onSuccess: () => {
      toast.success(editingTenant ? "Tenant berhasil diperbarui" : "Tenant baru berhasil dibuat");
      setFormOpen(false);
      setEditingTenant(null);
      void queryClient.invalidateQueries({ queryKey: ["superadmin-tenants"] });
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Gagal menyimpan tenant";
      toast.error(msg);
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: Tenant["status"] }) =>
      tenantApi.updateStatus(id, status),
    onSuccess: () => {
      toast.success("Status tenant diperbarui");
      void queryClient.invalidateQueries({ queryKey: ["superadmin-tenants"] });
    },
    onError: () => toast.error("Gagal memperbarui status tenant"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => tenantApi.remove(id),
    onSuccess: () => {
      toast.success("Tenant berhasil dihapus");
      void queryClient.invalidateQueries({ queryKey: ["superadmin-tenants"] });
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Gagal menghapus tenant";
      toast.error(msg);
    },
  });

  const openCreate = () => {
    setEditingTenant(null);
    setFormState({ nama_tenant: "", slug: "", status: "ACTIVE" });
    setFormOpen(true);
  };

  const openEdit = (t: TenantListItem) => {
    setEditingTenant(t);
    setFormState({ nama_tenant: t.nama_tenant, slug: t.slug, status: t.status });
    setFormOpen(true);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Globe className="h-6 w-6 text-primary" />
            Kelola Tenant &amp; Whitelabel
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manajemen organisasi/yayasan multi-tenant, status langganan platform, branding, terminologi, dan fitur.
          </p>
        </div>
        <Button onClick={openCreate} className="gap-2 shrink-0">
          <Plus className="h-4 w-4" /> Tambah Tenant
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle className="text-base">Daftar Tenant Terdaftar</CardTitle>
              <CardDescription className="text-xs">
                Total {tenantsData?.meta?.total ?? tenants.length} tenant aktif/terdaftar
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-2.5 top-2.5" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari nama / slug..."
                  className="pl-8 h-8 text-xs w-48"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="h-8 text-xs w-36">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Semua Status</SelectItem>
                  <SelectItem value="ACTIVE">ACTIVE</SelectItem>
                  <SelectItem value="TRIAL">TRIAL</SelectItem>
                  <SelectItem value="SUSPENDED">SUSPENDED</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="py-10 flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-primary" /> Memuat daftar tenant...
            </div>
          ) : tenants.length === 0 ? (
            <div className="py-10 text-center text-xs text-muted-foreground border rounded-lg border-dashed">
              Tidak ada data tenant yang cocok.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tenant</TableHead>
                    <TableHead>Slug</TableHead>
                    <TableHead>Brand App</TableHead>
                    <TableHead className="text-center">Sekolah / User</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tenants.map((t) => (
                    <TableRow key={t.id_tenant}>
                      <TableCell className="font-medium text-sm">
                        <div>{t.nama_tenant}</div>
                        <div className="text-[11px] text-muted-foreground">ID #{t.id_tenant}</div>
                      </TableCell>
                      <TableCell className="font-mono text-xs">{t.slug}</TableCell>
                      <TableCell className="text-xs">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-3 w-3 rounded-full border shrink-0"
                            style={{ backgroundColor: t.brand?.warna_primer || "#60a50e" }}
                          />
                          <span>{t.brand?.nama_aplikasi || t.nama_tenant}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-center text-xs">
                        {t._count?.sekolah ?? 0} sekolah • {t._count?.users ?? 0} user
                      </TableCell>
                      <TableCell>
                        <Select
                          value={t.status}
                          disabled={statusMutation.isPending}
                          onValueChange={(val) =>
                            statusMutation.mutate({ id: t.id_tenant, status: val as Tenant["status"] })
                          }
                        >
                          <SelectTrigger className={`h-7 text-[11px] font-semibold w-32 ${STATUS_BADGE[t.status]}`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="ACTIVE">ACTIVE</SelectItem>
                            <SelectItem value="TRIAL">TRIAL</SelectItem>
                            <SelectItem value="SUSPENDED">SUSPENDED</SelectItem>
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 text-xs gap-1"
                            onClick={() => setWhitelabelTenant(t)}
                          >
                            <Palette className="h-3.5 w-3.5" /> Whitelabel
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7"
                            title="Edit Tenant"
                            onClick={() => openEdit(t)}
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7 text-destructive hover:text-destructive"
                            title={t.id_tenant === 1 ? "Tenant default tidak dapat dihapus" : "Hapus Tenant"}
                            disabled={t.id_tenant === 1 || deleteMutation.isPending}
                            onClick={() => {
                              if (confirm(`Hapus tenant "${t.nama_tenant}"?`)) {
                                deleteMutation.mutate(t.id_tenant);
                              }
                            }}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={formOpen} onOpenChange={(open) => !open && setFormOpen(false)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingTenant ? "Edit Data Tenant" : "Tambah Tenant Baru"}</DialogTitle>
            <DialogDescription>
              Slug digunakan untuk resolusi subdomain/header tenant dan hanya boleh berisi huruf kecil, angka, dan tanda hubung (`-`).
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs">Nama Tenant / Yayasan</Label>
              <Input
                value={formState.nama_tenant}
                onChange={(e) => {
                  const nama = e.target.value;
                  setFormState((p) => ({
                    ...p,
                    nama_tenant: nama,
                    slug: editingTenant ? p.slug : toSlug(nama),
                  }));
                }}
                placeholder="Yayasan Tahfidz Al-Madinah"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Slug Tenant</Label>
              <Input
                value={formState.slug}
                onChange={(e) => setFormState((p) => ({ ...p, slug: toSlug(e.target.value) }))}
                placeholder="al-madinah"
                className="font-mono text-xs"
              />
            </div>
            {!editingTenant && (
              <div className="space-y-1.5">
                <Label className="text-xs">Status Awal</Label>
                <Select
                  value={formState.status}
                  onValueChange={(v) => setFormState((p) => ({ ...p, status: v as Tenant["status"] }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ACTIVE">ACTIVE</SelectItem>
                    <SelectItem value="TRIAL">TRIAL</SelectItem>
                    <SelectItem value="SUSPENDED">SUSPENDED</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFormOpen(false)} disabled={saveMutation.isPending}>
              Batal
            </Button>
            <Button
              disabled={!formState.nama_tenant.trim() || !formState.slug.trim() || saveMutation.isPending}
              onClick={() => saveMutation.mutate()}
            >
              {saveMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {editingTenant ? "Simpan Perubahan" : "Buat Tenant"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <WhitelabelDialog tenant={whitelabelTenant} onClose={() => setWhitelabelTenant(null)} />
    </div>
  );
}
