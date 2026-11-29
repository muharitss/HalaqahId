import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ShieldAlert, Plus, Pencil, Trash2, Save, Loader2 } from "lucide-react";
import { platformService, type RoleDynamicItem } from "../api/platformService";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const PERMISSION_GROUPS: Array<{ group: string; codes: string[] }> = [
  {
    group: "Absensi",
    codes: [
      "absensi:santri:create-own",
      "absensi:santri:create-all",
      "absensi:santri:view-own",
      "absensi:santri:view-all",
      "absensi:santri:edit-own",
      "absensi:santri:edit-all",
      "absensi:muhafiz:manage",
    ],
  },
  {
    group: "Halaqah & Sesi",
    codes: [
      "halaqah:create",
      "halaqah:view-all",
      "halaqah:view-own",
      "halaqah:edit-all",
      "halaqah:delete-all",
      "sesi-halaqah:create",
      "sesi-halaqah:view",
      "sesi-halaqah:edit",
      "sesi-halaqah:delete",
    ],
  },
  {
    group: "Santri & Setoran",
    codes: [
      "santri:create-own",
      "santri:create-all",
      "santri:view-own",
      "santri:view-all",
      "santri:edit-own",
      "santri:edit-all",
      "santri:delete-own",
      "santri:delete-all",
      "setoran:create-own",
      "setoran:create-all",
      "setoran:view-own",
      "setoran:view-all",
    ],
  },
  {
    group: "Rapor, Ijazah & Sanad",
    codes: [
      "rapor:create",
      "rapor:view-own",
      "rapor:view-all",
      "rapor:publish",
      "ijazah:create",
      "ijazah:view-own",
      "ijazah:view-all",
      "ijazah:delete",
      "sanad:create",
      "sanad:view-own",
      "sanad:view-all",
      "sanad:edit",
      "sanad:delete",
    ],
  },
  {
    group: "Akademik, Rubrik & Target",
    codes: [
      "akademik:manage",
      "akademik:view",
      "tahun-ajaran:create",
      "tahun-ajaran:edit",
      "tahun-ajaran:delete",
      "target:manage",
      "target:view",
      "rubrik:manage",
      "rubrik:view",
    ],
  },
  {
    group: "Komunikasi, Izin & Audit",
    codes: [
      "muhafiz:manage",
      "pengumuman:create",
      "pengumuman:manage",
      "pengumuman:view",
      "izin:apply",
      "izin:view",
      "izin:approve",
      "audit_log:read",
    ],
  },
];

export default function RolesPage() {
  const queryClient = useQueryClient();
  const [selectedRoleId, setSelectedRoleId] = useState<number | null>(null);
  const [selectedCodes, setSelectedCodes] = useState<string[]>([]);
  const [roleDialog, setRoleDialog] = useState(false);
  const [editingRole, setEditingRole] = useState<RoleDynamicItem | null>(null);
  const [roleForm, setRoleForm] = useState({ nama_role: "", kode_role: "" });

  const { data: roles = [], isLoading } = useQuery({
    queryKey: ["rbac-roles"],
    queryFn: () => platformService.getRoles(),
  });

  const activeRole = roles.find((r) => r.id_role === selectedRoleId) || roles[0] || null;

  const { data: rolePerms = [], isLoading: loadingPerms } = useQuery({
    queryKey: ["rbac-role-perms", activeRole?.id_role],
    queryFn: () => platformService.getRolePermissions(activeRole!.id_role),
    enabled: Boolean(activeRole?.id_role),
  });

  useEffect(() => {
    setSelectedCodes(rolePerms.map((p) => p.code));
  }, [rolePerms]);

  const saveRoleMutation = useMutation({
    mutationFn: () =>
      editingRole
        ? platformService.updateRole(editingRole.id_role, roleForm)
        : platformService.createRole({
            nama_role: roleForm.nama_role.trim(),
            kode_role: roleForm.kode_role.trim().toUpperCase(),
          }),
    onSuccess: (saved) => {
      toast.success(editingRole ? "Role diperbarui" : "Role baru dibuat");
      setRoleDialog(false);
      setSelectedRoleId(saved.id_role);
      void queryClient.invalidateQueries({ queryKey: ["rbac-roles"] });
    },
    onError: (err: unknown) => {
      toast.error(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          "Gagal menyimpan role"
      );
    },
  });

  const deleteRoleMutation = useMutation({
    mutationFn: platformService.deleteRole,
    onSuccess: () => {
      toast.success("Role dihapus");
      setSelectedRoleId(null);
      void queryClient.invalidateQueries({ queryKey: ["rbac-roles"] });
    },
    onError: (err: unknown) => {
      toast.error(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          "Gagal menghapus role"
      );
    },
  });

  const savePermsMutation = useMutation({
    mutationFn: () => platformService.updateRolePermissions(activeRole!.id_role, selectedCodes),
    onSuccess: () => {
      toast.success("Matriks permission role disimpan");
      void queryClient.invalidateQueries({ queryKey: ["rbac-role-perms", activeRole?.id_role] });
    },
    onError: (err: unknown) => {
      toast.error(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          "Gagal memperbarui permission"
      );
    },
  });

  const togglePermission = (code: string) => {
    setSelectedCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <ShieldAlert className="h-6 w-6 text-primary" />
            Manajemen Role &amp; Permission (RBAC)
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Atur role dinamis per tenant dan matriks 58 izin granular sistem.
          </p>
        </div>

        <Button
          size="sm"
          onClick={() => {
            setEditingRole(null);
            setRoleForm({ nama_role: "", kode_role: "" });
            setRoleDialog(true);
          }}
        >
          <Plus className="h-4 w-4 mr-1.5" /> Tambah Role
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle className="text-base">Daftar Role Tenant</CardTitle>
            <CardDescription className="text-xs">Pilih role untuk mengubah hak aksesnya.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {isLoading ? (
              <div className="py-8 text-center text-xs text-muted-foreground">Memuat role...</div>
            ) : roles.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground">Belum ada role terdaftar.</div>
            ) : (
              roles.map((r) => (
                <div
                  key={r.id_role}
                  onClick={() => setSelectedRoleId(r.id_role)}
                  className={`p-3 rounded-lg border cursor-pointer flex items-start justify-between gap-2 ${
                    activeRole?.id_role === r.id_role
                      ? "border-primary bg-primary/5"
                      : "hover:bg-muted/40"
                  }`}
                >
                  <div>
                    <div className="font-semibold text-sm">{r.nama_role}</div>
                    <div className="flex items-center gap-1.5 mt-1">
                      <Badge variant="outline" className="font-mono text-[10px]">{r.kode_role}</Badge>
                      {r.is_system && <Badge variant="secondary" className="text-[10px]">Sistem</Badge>}
                    </div>
                  </div>
                  {!r.is_system && (
                    <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => {
                          setEditingRole(r);
                          setRoleForm({ nama_role: r.nama_role, kode_role: r.kode_role });
                          setRoleDialog(true);
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive"
                        onClick={() => deleteRoleMutation.mutate(r.id_role)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-8">
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base">
                Matriks Permission {activeRole ? `— ${activeRole.nama_role}` : ""}
              </CardTitle>
              <CardDescription className="text-xs">
                {selectedCodes.length} izin aktif dipilih.
              </CardDescription>
            </div>
            {activeRole && (
              <Button size="sm" disabled={savePermsMutation.isPending} onClick={() => savePermsMutation.mutate()}>
                {savePermsMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5 mr-1.5" />
                )}
                Simpan Permission
              </Button>
            )}
          </CardHeader>
          <CardContent className="space-y-4">
            {!activeRole ? (
              <div className="py-10 text-center text-sm text-muted-foreground">Pilih role terlebih dahulu.</div>
            ) : loadingPerms ? (
              <div className="py-10 text-center text-sm text-muted-foreground">Memuat permissions...</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {PERMISSION_GROUPS.map((grp) => (
                  <div key={grp.group} className="rounded-lg border p-3.5 space-y-2.5">
                    <div className="font-semibold text-xs uppercase tracking-wider text-muted-foreground">
                      {grp.group}
                    </div>
                    <div className="space-y-2">
                      {grp.codes.map((code) => (
                        <div key={code} className="flex items-center gap-2">
                          <Checkbox
                            id={`perm-${code}`}
                            checked={selectedCodes.includes(code)}
                            onCheckedChange={() => togglePermission(code)}
                          />
                          <Label htmlFor={`perm-${code}`} className="text-xs font-mono cursor-pointer">
                            {code}
                          </Label>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={roleDialog} onOpenChange={setRoleDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingRole ? "Edit Role" : "Buat Role Baru"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs">Nama Role</Label>
              <Input
                value={roleForm.nama_role}
                onChange={(e) => setRoleForm((p) => ({ ...p, nama_role: e.target.value }))}
                placeholder="Contoh: Wali Kelas Tahfidz"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Kode Role</Label>
              <Input
                value={roleForm.kode_role}
                onChange={(e) => setRoleForm((p) => ({ ...p, kode_role: e.target.value.toUpperCase() }))}
                placeholder="WALI_KELAS"
                className="font-mono"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRoleDialog(false)}>Batal</Button>
            <Button
              disabled={!roleForm.nama_role.trim() || !roleForm.kode_role.trim() || saveRoleMutation.isPending}
              onClick={() => saveRoleMutation.mutate()}
            >
              Simpan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
