import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Edit2,
  Loader2,
  Lock,
  Plus,
  Search,
  Shield,
  ShieldAlert,
  Trash2,
  Users,
  WifiOff,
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
import { useOnlineStatus } from "@/features/settings/hooks/useOnlineStatus";
import { useUnsavedChangesGuard } from "@/features/settings/hooks/useUnsavedChangesGuard";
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
import {
  computeDirtyCount,
  filterRoles,
  type RoleFilterType,
} from "../utils/roleUtils";

export function KelolaRolePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const isOnline = useOnlineStatus();

  const isSuperadminRoute = location.pathname.startsWith("/superadmin");
  const backPath = isSuperadminRoute
    ? "/superadmin/settings"
    : "/kepala-muhafidz/settings";

  // Data fetching
  const { data: roles = [], isLoading, error } = useRoles();

  // Mutations
  const createRoleMutation = useCreateRole();
  const updateRoleMutation = useUpdateRole();
  const deleteRoleMutation = useDeleteRole();
  const updateRolePermissionsMutation = useUpdateRolePermissions();

  // Filter & Selection states
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<RoleFilterType>("all");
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
  const filteredRoles = useMemo(
    () => filterRoles(roles, activeFilter, searchQuery),
    [roles, activeFilter, searchQuery]
  );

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

  const applySelectRoleById = useCallback(
    (roleIdStr: string) => {
      const targetId = Number(roleIdStr);
      const role = roles.find((r) => r.id_role === targetId);
      if (!role || role.id_role === selectedRoleId) return;
      syncedRoleIdRef.current = null;
      setSelectedRoleId(role.id_role);
      const initial = role.permissions?.map((rp) => rp.permission.code) ?? [];
      setSelectedPermissionCodes(initial);
      setSavedPermissionCodes(initial);
    },
    [roles, selectedRoleId]
  );

  const dirtyCount = useMemo(
    () => computeDirtyCount(savedPermissionCodes, selectedPermissionCodes),
    [savedPermissionCodes, selectedPermissionCodes]
  );

  const isReadOnlyRole = Boolean(
    selectedRole?.is_system || selectedRole?.kode_role === "SUPERADMIN"
  );
  const isDirty = !isReadOnlyRole && dirtyCount > 0;

  const handleSavePermissions = useCallback(async (): Promise<boolean> => {
    if (!selectedRole || isReadOnlyRole || !isOnline) return false;
    try {
      await updateRolePermissionsMutation.mutateAsync({
        id_role: selectedRole.id_role,
        permissions: selectedPermissionCodes,
      });
      setSavedPermissionCodes(selectedPermissionCodes);
      return true;
    } catch {
      // Handled in hook toast
      return false;
    }
  }, [
    selectedRole,
    isReadOnlyRole,
    isOnline,
    selectedPermissionCodes,
    updateRolePermissionsMutation,
  ]);

  const handleResetPermissions = useCallback(() => {
    setSelectedPermissionCodes(savedPermissionCodes);
  }, [savedPermissionCodes]);

  const guard = useUnsavedChangesGuard({
    isDirty,
    onDiscard: handleResetPermissions,
    onSave: handleSavePermissions,
  });

  const handleSelectRole = (role: RoleItem) => {
    if (role.id_role === selectedRoleId) return;
    guard.requestTabChange(String(role.id_role), applySelectRoleById);
  };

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

  return (
    <div className="w-full space-y-6 text-left pb-20 md:pb-12">
      {/* Unified Settings Shell Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => navigate(backPath)}
            className="rounded-xl h-9 w-9 shrink-0 bg-card hover:bg-muted shadow-xs"
            title="Kembali ke Pengaturan"
            aria-label="Kembali ke Pengaturan"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Button>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground mb-0">
                Kelola Role &amp; Perizinan (RBAC)
              </h1>
              <Badge
                variant="outline"
                className="rounded-full text-[11px] font-medium bg-muted/60 text-muted-foreground border-border"
              >
                Khusus Admin
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground mt-1 mb-0 max-w-[65ch]">
              Kelola peran pengguna dan konfigurasi matriks hak akses per modul secara langsung.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {isSuperadminRoute && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => navigate("/superadmin/users")}
              className="h-9 gap-1.5"
            >
              <Users className="h-4 w-4" aria-hidden="true" />
              Daftar Pengguna
            </Button>
          )}
          <Button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            size="sm"
            className="h-9 gap-1.5"
            disabled={!isOnline}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Buat Role Kustom
          </Button>
        </div>
      </div>

      {/* Offline Notice */}
      {!isOnline && (
        <div
          role="status"
          className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 flex items-center gap-2.5 text-xs text-amber-800 dark:text-amber-300"
        >
          <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Koneksi internet terputus. Mode baca aktif — perubahan hak akses dapat disimpan saat kembali online.
          </span>
        </div>
      )}

      {/* Error State */}
      {error ? (
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-8 text-center text-sm text-destructive">
          Gagal memuat data role. Pastikan Anda memiliki hak akses yang sesuai.
        </div>
      ) : (
        /* Master-Detail 2-Column Layout */
        <div className="grid grid-cols-1 lg:grid-cols-[336px_minmax(0,1fr)] gap-5 items-start">
          {/* Left Panel: Role List */}
          <aside className="rounded-xl border border-border bg-card shadow-sm p-4 space-y-3">
            {/* Segmented Filter */}
            <div
              role="group"
              aria-label="Filter tipe role"
              className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-muted/50 border border-border"
            >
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
                    aria-pressed={active}
                    onClick={() => setActiveFilter(tab.value)}
                    className={cn(
                      "h-7 rounded-md text-[11px] transition-colors cursor-pointer whitespace-nowrap px-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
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
              <Search
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                placeholder="Cari nama atau kode role..."
                aria-label="Cari nama atau kode role"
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
                <ShieldAlert className="h-7 w-7 mx-auto opacity-40" aria-hidden="true" />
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
                      aria-current={isSelected ? "true" : undefined}
                      onClick={() => handleSelectRole(role)}
                      className={cn(
                        "w-full text-left rounded-lg border p-3 transition-colors cursor-pointer space-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        isSelected
                          ? "bg-sidebar-accent/75 border-primary text-sidebar-accent-foreground"
                          : role.is_system
                            ? "bg-muted/25 border-border hover:bg-muted/50"
                            : "bg-card border-border hover:bg-muted/40"
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={cn(
                            "text-[13px] truncate",
                            isSelected
                              ? "text-sidebar-accent-foreground font-bold"
                              : "text-foreground font-semibold"
                          )}
                        >
                          {role.nama_role}
                        </span>
                        {role.is_system ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground shrink-0">
                            <Lock className="h-3 w-3" aria-hidden="true" />
                            Sistem
                          </span>
                        ) : (
                          <span
                            className={cn(
                              "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium shrink-0",
                              isSelected
                                ? "bg-background/70 text-sidebar-accent-foreground"
                                : "bg-sidebar-accent/60 text-sidebar-accent-foreground"
                            )}
                          >
                            Kustom
                          </span>
                        )}
                      </div>
                      <p
                        className={cn(
                          "text-[11px] truncate tabular-nums",
                          isSelected
                            ? "text-sidebar-accent-foreground/90"
                            : "text-muted-foreground"
                        )}
                      >
                        <span className="font-mono">{role.kode_role}</span> ·{" "}
                        {assignedUsers} user ·{" "}
                        {role.kode_role === "SUPERADMIN"
                          ? "Akses penuh"
                          : `${permCount} izin aktif`}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </aside>

          {/* Right Panel: Inline Permission Matrix */}
          <section className="rounded-xl border border-border bg-card shadow-sm overflow-clip min-w-0">
            {isLoading ? (
              <div className="p-6 space-y-4">
                <Skeleton className="h-10 w-64 rounded-md" />
                <Skeleton className="h-64 w-full rounded-lg" />
              </div>
            ) : !selectedRole ? (
              <div className="p-12 text-center text-muted-foreground space-y-2">
                <Shield className="h-10 w-10 mx-auto opacity-30" aria-hidden="true" />
                <p className="text-sm font-medium text-foreground">
                  Pilih role untuk mengatur hak akses
                </p>
                <p className="text-xs max-w-sm mx-auto">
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
                          "rounded-full text-[11px] font-medium",
                          selectedRole.is_system
                            ? "bg-muted text-muted-foreground border-border"
                            : "border-primary/40 bg-sidebar-accent/70 text-sidebar-accent-foreground"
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
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Users className="h-3.5 w-3.5" aria-hidden="true" />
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
                        disabled={!isOnline}
                        className="h-8 gap-1.5 text-xs"
                      >
                        <Edit2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Edit Info
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setDeletingRole(selectedRole)}
                        disabled={!isOnline}
                        className="h-8 gap-1.5 text-xs border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Hapus
                      </Button>
                    </div>
                  )}
                </div>

                {/* Inline Matrix Content */}
                {isLoadingPermissions ? (
                  <div className="space-y-0" aria-busy="true" aria-label="Memuat daftar hak akses">
                    <div className="px-4 py-3 border-b border-border bg-muted/35 flex items-center justify-between gap-3">
                      <Skeleton className="h-8 w-56 rounded-md" />
                      <div className="flex items-center gap-2">
                        <Skeleton className="h-6 w-28 rounded-full" />
                        <Skeleton className="h-8 w-24 rounded-md" />
                      </div>
                    </div>
                    <div className="divide-y divide-border">
                      {Array.from({ length: 5 }).map((_, idx) => (
                        <div
                          key={idx}
                          className="px-4 py-3.5 grid grid-cols-1 lg:grid-cols-12 gap-3 items-center"
                        >
                          <div className="lg:col-span-3 space-y-1.5">
                            <Skeleton className="h-4 w-32 rounded" />
                            <Skeleton className="h-3 w-20 rounded" />
                          </div>
                          <div className="lg:col-span-9 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                            <Skeleton className="h-8 w-full rounded-lg" />
                            <Skeleton className="h-8 w-full rounded-lg" />
                            <Skeleton className="h-8 w-full rounded-lg" />
                            <Skeleton className="h-8 w-full rounded-lg" />
                            <Skeleton className="h-8 w-full rounded-lg" />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <PermissionMatrix
                    selectedCodes={selectedPermissionCodes}
                    onChange={setSelectedPermissionCodes}
                    readOnly={isReadOnlyRole}
                  />
                )}

                {/* Sticky Save Footer */}
                <div className="sticky bottom-18 md:bottom-0 z-20 px-5 py-3.5 border-t border-border bg-card/95 backdrop-blur-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-xs flex items-center gap-2 flex-wrap">
                    {isReadOnlyRole ? (
                      <span className="text-muted-foreground inline-flex items-center gap-1.5">
                        <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                        Role sistem bersifat hanya-baca dan tidak dapat diubah.
                      </span>
                    ) : dirtyCount > 0 ? (
                      <span className="text-amber-700 dark:text-amber-400 font-medium inline-flex items-center gap-1.5 tabular-nums">
                        <span
                          className="h-2 w-2 rounded-full bg-amber-600 dark:bg-amber-400"
                          aria-hidden="true"
                        />
                        {dirtyCount} perubahan belum disimpan
                      </span>
                    ) : (
                      <span className="text-muted-foreground tabular-nums">
                        Semua hak akses sudah tersimpan ({selectedPermissionCodes.length} izin aktif).
                      </span>
                    )}
                    {!isReadOnlyRole && !isOnline && (
                      <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300">
                        <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
                        Offline
                      </span>
                    )}
                  </div>

                  {!isReadOnlyRole && (
                    <div className="flex items-center justify-end gap-2 shrink-0">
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
                          !isOnline ||
                          updateRolePermissionsMutation.isPending
                        }
                        className="h-9 text-xs gap-1.5"
                      >
                        {updateRolePermissionsMutation.isPending && (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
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

      {/* Dialog: Create Custom Role (Artboard 25 Dialog 6A) */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg">
              <Shield className="h-5 w-5 text-primary" aria-hidden="true" />
              Buat Role Kustom Baru
            </DialogTitle>
            <DialogDescription className="text-xs">
              Tambahkan peran khusus untuk pengurus tahfidz atau koordinator asrama.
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
              <Edit2 className="h-5 w-5 text-primary" aria-hidden="true" />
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
              <Trash2 className="h-5 w-5" aria-hidden="true" />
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
                  <p className="text-destructive font-medium text-xs bg-destructive/10 border border-destructive/30 p-2.5 rounded-lg">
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
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              Hapus Role
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Alert Dialog: Unsaved Changes Guard (Artboard 25 Modal 3) */}
      <AlertDialog
        open={guard.isDialogOpen}
        onOpenChange={(open) => {
          if (!open) guard.cancelLeave();
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <div className="flex items-center gap-2 flex-wrap">
              <AlertDialogTitle>Perubahan Belum Disimpan</AlertDialogTitle>
              <Badge
                variant="outline"
                className="rounded-full text-[11px] font-medium bg-muted/60 text-muted-foreground"
              >
                3-Layer Guard
              </Badge>
            </div>
            <AlertDialogDescription>
              Anda memiliki {dirtyCount} perubahan hak akses pada{" "}
              <strong>{selectedRole?.nama_role}</strong> yang belum disimpan. Jika
              berpindah sekarang, perubahan tersebut akan hilang.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:gap-2">
            <AlertDialogCancel
              onClick={guard.cancelLeave}
              disabled={updateRolePermissionsMutation.isPending}
            >
              Tetap di Sini
            </AlertDialogCancel>
            <Button
              type="button"
              variant="outline"
              onClick={() => guard.confirmDiscard(applySelectRoleById)}
              disabled={updateRolePermissionsMutation.isPending}
            >
              Abaikan
            </Button>
            <Button
              type="button"
              onClick={() => void guard.confirmSaveAndProceed(applySelectRoleById)}
              disabled={updateRolePermissionsMutation.isPending || !isOnline}
            >
              {updateRolePermissionsMutation.isPending && (
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              )}
              Simpan &amp; Lanjutkan
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default KelolaRolePage;
