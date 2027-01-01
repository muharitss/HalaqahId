import { useState, useMemo, useEffect, useRef } from "react";
import {
  Edit2,
  Loader2,
  Lock,
  Plus,
  Search,
  Shield,
  ShieldAlert,
  Trash2,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { UserAccessHubHeader } from "@/features/auth/components/UserAccessHubHeader";
import { useAllUsers } from "@/features/auth/api/queries/useAllUsers";
import { cn } from "@/lib/utils";
import {
  useRoles,
  useRolePermissions,
  useCreateRole,
  useUpdateRole,
  useDeleteRole,
  useUpdateRolePermissions,
} from "../hooks/useRoles";
import type { RoleItem } from "../types";
import { RoleForm } from "../components/RoleForm";
import { PermissionMatrix } from "../components/PermissionMatrix";

function computeDirtyCount(saved: string[], current: string[]): number {
  const savedSet = new Set(saved);
  const currentSet = new Set(current);
  let diff = 0;
  for (const code of currentSet) {
    if (!savedSet.has(code)) diff += 1;
  }
  for (const code of savedSet) {
    if (!currentSet.has(code)) diff += 1;
  }
  return diff;
}

export function KelolaRolePage() {
  // Data fetching
  const { data: roles = [], isLoading, error } = useRoles();
  const { data: usersCountData } = useAllUsers({ page: 1, limit: 1 });

  // Mutations
  const createRoleMutation = useCreateRole();
  const updateRoleMutation = useUpdateRole();
  const deleteRoleMutation = useDeleteRole();
  const updateRolePermissionsMutation = useUpdateRolePermissions();

  // Filter & Selection states
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<"all" | "system" | "custom">("all");
  const [selectedRoleId, setSelectedRoleId] = useState<number | null>(null);

  // Dialog states
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<RoleItem | null>(null);
  const [deletingRole, setDeletingRole] = useState<RoleItem | null>(null);

  // Inline permission matrix draft state
  const [selectedPermissionCodes, setSelectedPermissionCodes] = useState<string[]>([]);
  const [savedPermissionCodes, setSavedPermissionCodes] = useState<string[]>([]);
  const syncedRoleIdRef = useRef<number | null>(null);

  // Filtered roles
  const filteredRoles = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return roles.filter((r) => {
      if (activeFilter === "system" && !r.is_system) return false;
      if (activeFilter === "custom" && r.is_system) return false;
      if (!q) return true;
      return (
        r.nama_role.toLowerCase().includes(q) ||
        r.kode_role.toLowerCase().includes(q)
      );
    });
  }, [roles, activeFilter, searchQuery]);

  // Auto-select first custom role (or first role) once loaded
  useEffect(() => {
    if (roles.length === 0) {
      setSelectedRoleId(null);
      return;
    }
    const stillExists = roles.some((r) => r.id_role === selectedRoleId);
    if (!stillExists) {
      const preferred = roles.find((r) => !r.is_system) ?? roles[0];
      setSelectedRoleId(preferred.id_role);
    }
  }, [roles, selectedRoleId]);

  const selectedRole = useMemo(
    () => roles.find((r) => r.id_role === selectedRoleId) ?? null,
    [roles, selectedRoleId]
  );

  // Fetch permissions for the active selected role
  const { data: rolePermissions = [], isLoading: isLoadingPermissions } =
    useRolePermissions(selectedRole?.id_role ?? null);

  useEffect(() => {
    if (!selectedRole) {
      syncedRoleIdRef.current = null;
      setSelectedPermissionCodes([]);
      setSavedPermissionCodes([]);
      return;
    }
    if (
      !isLoadingPermissions &&
      syncedRoleIdRef.current !== selectedRole.id_role
    ) {
      const codes = rolePermissions.map((p) => p.code);
      setSelectedPermissionCodes(codes);
      setSavedPermissionCodes(codes);
      syncedRoleIdRef.current = selectedRole.id_role;
    }
  }, [selectedRole, rolePermissions, isLoadingPermissions]);

  const handleSelectRole = (role: RoleItem) => {
    if (role.id_role === selectedRoleId) return;
    syncedRoleIdRef.current = null;
    setSelectedRoleId(role.id_role);
    const initial = role.permissions?.map((rp) => rp.permission.code) ?? [];
    setSelectedPermissionCodes(initial);
    setSavedPermissionCodes(initial);
  };

  const dirtyCount = useMemo(
    () => computeDirtyCount(savedPermissionCodes, selectedPermissionCodes),
    [savedPermissionCodes, selectedPermissionCodes]
  );

  const isReadOnlyRole = Boolean(
    selectedRole?.is_system || selectedRole?.kode_role === "SUPERADMIN"
  );

  // Counts
  const totalRoles = roles.length;
  const systemRolesCount = roles.filter((r) => r.is_system).length;
  const customRolesCount = roles.filter((r) => !r.is_system).length;

  const handleCreateSubmit = async (data: {
    nama_role: string;
    kode_role: string;
  }) => {
    try {
      const created = await createRoleMutation.mutateAsync(data);
      setIsCreateOpen(false);
      if (created?.id_role) {
        syncedRoleIdRef.current = null;
        setSelectedRoleId(created.id_role);
      }
    } catch {
      // Handled in hook toast
    }
  };

  const handleEditSubmit = async (data: {
    nama_role: string;
    kode_role: string;
  }) => {
    if (!editingRole) return;
    try {
      await updateRoleMutation.mutateAsync({
        id_role: editingRole.id_role,
        payload: data,
      });
      setEditingRole(null);
    } catch {
      // Handled in hook toast
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingRole) return;
    try {
      await deleteRoleMutation.mutateAsync(deletingRole.id_role);
      setDeletingRole(null);
      if (selectedRoleId === deletingRole.id_role) {
        syncedRoleIdRef.current = null;
        setSelectedRoleId(null);
      }
    } catch {
      // Handled in hook toast
    }
  };

  const handleSavePermissions = async () => {
    if (!selectedRole || isReadOnlyRole) return;
    try {
      await updateRolePermissionsMutation.mutateAsync({
        id_role: selectedRole.id_role,
        permissions: selectedPermissionCodes,
      });
      setSavedPermissionCodes(selectedPermissionCodes);
    } catch {
      // Handled in hook toast
    }
  };

  const handleResetPermissions = () => {
    setSelectedPermissionCodes(savedPermissionCodes);
  };

  return (
    <div className="w-full space-y-5 pb-12 text-left">
      {/* Shared Hub Header & Sub-View Tabs */}
      <UserAccessHubHeader
        activeTab="roles"
        subtitle="Kelola peran pengguna (RBAC) dan konfigurasi matriks hak akses per modul secara langsung."
        usersCount={usersCountData?.pagination?.total}
        rolesCount={totalRoles}
        actions={
          <Button
            onClick={() => setIsCreateOpen(true)}
            size="sm"
            className="h-9 gap-2"
          >
            <Plus className="h-4 w-4" />
            Buat Role Kustom
          </Button>
        }
      />

      {/* Error State */}
      {error ? (
        <div className="rounded-xl border border-destructive/30 bg-red-50/50 dark:bg-red-950/30 p-8 text-center text-sm text-destructive">
          Gagal memuat data role. Pastikan Anda memiliki hak akses yang sesuai.
        </div>
      ) : (
        /* Master-Detail 2-Column Layout */
        <div className="grid grid-cols-1 lg:grid-cols-[336px_minmax(0,1fr)] gap-5 items-start">
          {/* Left Panel: Role List */}
          <aside className="rounded-xl border border-border bg-card p-4 space-y-3">
            {/* Segmented Filter */}
            <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-muted/50 border border-border">
              {(
                [
                  { value: "all", label: `Semua (${totalRoles})` },
                  { value: "system", label: `Sistem (${systemRolesCount})` },
                  { value: "custom", label: `Kustom (${customRolesCount})` },
                ] as const
              ).map((tab) => {
                const active = activeFilter === tab.value;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    onClick={() => setActiveFilter(tab.value)}
                    className={cn(
                      "h-7 rounded-md text-[11px] transition-colors cursor-pointer whitespace-nowrap px-1.5",
                      active
                        ? "bg-sidebar-accent text-sidebar-accent-foreground font-semibold"
                        : "text-muted-foreground hover:text-foreground font-medium"
                    )}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Search Role */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                placeholder="Cari nama atau kode role..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 h-9 text-xs bg-background"
              />
            </div>

            {/* Role Items */}
            {isLoading ? (
              <div className="space-y-2 pt-1">
                <Skeleton className="h-14 w-full rounded-lg" />
                <Skeleton className="h-14 w-full rounded-lg" />
                <Skeleton className="h-14 w-full rounded-lg" />
                <Skeleton className="h-14 w-full rounded-lg" />
              </div>
            ) : filteredRoles.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground space-y-1.5">
                <ShieldAlert className="h-7 w-7 mx-auto opacity-40" />
                <p className="text-xs font-medium">Tidak ada role ditemukan</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-[620px] overflow-y-auto pr-0.5">
                {filteredRoles.map((role) => {
                  const isSelected = role.id_role === selectedRole?.id_role;
                  const assignedUsers = role._count?.user_roles ?? 0;
                  const permCount = role.permissions?.length ?? 0;

                  return (
                    <button
                      key={role.id_role}
                      type="button"
                      onClick={() => handleSelectRole(role)}
                      className={cn(
                        "w-full text-left rounded-lg border p-3 transition-colors cursor-pointer space-y-1",
                        isSelected
                          ? "bg-[#e2f6d4]/75 border-[#5ea500] dark:bg-emerald-950/50 dark:border-emerald-700"
                          : role.is_system
                          ? "bg-muted/25 border-border hover:bg-muted/50"
                          : "bg-card border-border hover:bg-muted/40"
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={cn(
                            "text-[13px] font-semibold truncate",
                            isSelected
                              ? "text-[#336400] dark:text-emerald-300 font-bold"
                              : "text-foreground"
                          )}
                        >
                          {role.nama_role}
                        </span>
                        {role.is_system ? (
                          <Lock className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        ) : (
                          <span
                            className={cn(
                              "text-[11px] font-medium shrink-0",
                              isSelected
                                ? "text-[#336400] dark:text-emerald-300"
                                : "text-muted-foreground"
                            )}
                          >
                            Kustom
                          </span>
                        )}
                      </div>
                      <p
                        className={cn(
                          "text-[11px] truncate",
                          isSelected
                            ? "text-[#336400]/90 dark:text-emerald-300/90"
                            : "text-muted-foreground"
                        )}
                      >
                        <span className="font-mono">{role.kode_role}</span> ·{" "}
                        {assignedUsers} user ·{" "}
                        {role.kode_role === "SUPERADMIN"
                          ? "Penuh"
                          : `${permCount} izin`}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </aside>

          {/* Right Panel: Inline Permission Matrix */}
          <section className="rounded-xl border border-border bg-card overflow-hidden min-w-0">
            {isLoading ? (
              <div className="p-6 space-y-4">
                <Skeleton className="h-10 w-64" />
                <Skeleton className="h-64 w-full" />
              </div>
            ) : !selectedRole ? (
              <div className="p-12 text-center text-muted-foreground space-y-2">
                <Shield className="h-10 w-10 mx-auto opacity-30" />
                <p className="text-sm font-medium text-foreground">
                  Pilih role untuk mengatur hak akses
                </p>
                <p className="text-xs">
                  Klik salah satu role di panel kiri untuk melihat atau mengubah matriks perizinan.
                </p>
              </div>
            ) : (
              <>
                {/* Matrix Role Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 border-b border-border bg-card">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-base font-bold text-foreground truncate">
                        {selectedRole.nama_role}
                      </h2>
                      <Badge
                        variant="outline"
                        className={cn(
                          "text-[11px] font-medium",
                          selectedRole.is_system
                            ? "bg-muted text-muted-foreground"
                            : "border-[#5ea500]/60 text-[#336400] dark:text-emerald-300"
                        )}
                      >
                        {selectedRole.is_system ? "Sistem · Terkunci" : "Kustom"}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground flex items-center gap-2 flex-wrap">
                      <span>
                        Kode:{" "}
                        <code className="font-mono text-foreground font-medium">
                          {selectedRole.kode_role}
                        </code>
                      </span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" />
                        {selectedRole._count?.user_roles ?? 0} pengguna terkait
                      </span>
                    </p>
                  </div>

                  {!selectedRole.is_system && (
                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setEditingRole(selectedRole)}
                        className="h-8 gap-1.5 text-xs"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                        Edit Info
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setDeletingRole(selectedRole)}
                        className="h-8 gap-1.5 text-xs border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Hapus
                      </Button>
                    </div>
                  )}
                </div>

                {/* Inline Matrix Content */}
                {isLoadingPermissions ? (
                  <div className="flex flex-col items-center justify-center p-12 gap-3">
                    <Loader2 className="h-7 w-7 animate-spin text-primary" />
                    <p className="text-xs text-muted-foreground">
                      Memuat daftar hak akses...
                    </p>
                  </div>
                ) : (
                  <PermissionMatrix
                    selectedCodes={selectedPermissionCodes}
                    onChange={setSelectedPermissionCodes}
                    readOnly={isReadOnlyRole}
                  />
                )}

                {/* Sticky Save Footer */}
                <div className="px-5 py-3.5 border-t border-border bg-muted/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-xs">
                    {isReadOnlyRole ? (
                      <span className="text-muted-foreground inline-flex items-center gap-1.5">
                        <Lock className="h-3.5 w-3.5" />
                        Role sistem bersifat hanya-baca dan tidak dapat diubah.
                      </span>
                    ) : dirtyCount > 0 ? (
                      <span className="text-amber-700 dark:text-amber-400 font-medium inline-flex items-center gap-1.5">
                        <span className="h-1.5 w-1.5 rounded-full bg-amber-600 dark:bg-amber-400" />
                        {dirtyCount} perubahan belum disimpan
                      </span>
                    ) : (
                      <span className="text-muted-foreground">
                        Semua hak akses sudah tersimpan ({selectedPermissionCodes.length} izin aktif).
                      </span>
                    )}
                  </div>

                  {!isReadOnlyRole && (
                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleResetPermissions}
                        disabled={
                          dirtyCount === 0 ||
                          updateRolePermissionsMutation.isPending
                        }
                        className="h-9 text-xs"
                      >
                        Batal
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => void handleSavePermissions()}
                        disabled={
                          dirtyCount === 0 ||
                          updateRolePermissionsMutation.isPending
                        }
                        className="h-9 text-xs gap-1.5"
                      >
                        {updateRolePermissionsMutation.isPending && (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        )}
                        Simpan Hak Akses
                      </Button>
                    </div>
                  )}
                </div>
              </>
            )}
          </section>
        </div>
      )}

      {/* Dialog: Create Custom Role */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg">
              <Shield className="h-5 w-5 text-primary" />
              Buat Role Kustom Baru
            </DialogTitle>
            <DialogDescription className="text-xs">
              Tambahkan role baru sesuai kebutuhan struktur organisasi lembaga Anda.
            </DialogDescription>
          </DialogHeader>

          <RoleForm
            isSubmitting={createRoleMutation.isPending}
            onSubmit={handleCreateSubmit}
            onCancel={() => setIsCreateOpen(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Dialog: Edit Role */}
      <Dialog
        open={!!editingRole}
        onOpenChange={(open) => !open && setEditingRole(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg">
              <Edit2 className="h-5 w-5 text-primary" />
              Edit Informasi Role
            </DialogTitle>
            <DialogDescription className="text-xs">
              Ubah nama atau kode identitas role kustom.
            </DialogDescription>
          </DialogHeader>

          {editingRole && (
            <RoleForm
              initialData={{
                nama_role: editingRole.nama_role,
                kode_role: editingRole.kode_role,
                is_system: editingRole.is_system,
              }}
              isEdit
              isSubmitting={updateRoleMutation.isPending}
              onSubmit={handleEditSubmit}
              onCancel={() => setEditingRole(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Alert Dialog: Confirm Delete Role */}
      <AlertDialog
        open={!!deletingRole}
        onOpenChange={(open) => !open && setDeletingRole(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-destructive">
              <Trash2 className="h-5 w-5" />
              Hapus Role Kustom?
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2 text-sm text-muted-foreground">
                <p>
                  Apakah Anda yakin ingin menghapus role{" "}
                  <strong>&quot;{deletingRole?.nama_role}&quot;</strong> (
                  <code className="font-mono text-xs">
                    {deletingRole?.kode_role}
                  </code>
                  )?
                </p>
                {deletingRole?._count?.user_roles &&
                deletingRole._count.user_roles > 0 ? (
                  <p className="text-destructive font-medium text-xs bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 p-2.5 rounded-lg">
                    Peringatan: Ada {deletingRole._count.user_roles} pengguna
                    yang sedang menggunakan role ini. Lepaskan role dari semua
                    pengguna terlebih dahulu sebelum menghapus.
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Tindakan ini tidak dapat dibatalkan.
                  </p>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteRoleMutation.isPending}>
              Batal
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              disabled={deleteRoleMutation.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteRoleMutation.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Hapus Role
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default KelolaRolePage;
