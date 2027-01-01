import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Ban,
  Building2,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Key,
  LogIn,
  MoreHorizontal,
  Phone,
  RotateCcw,
  Search,
  ShieldCheck,
  Star,
  Trash2,
  UserCheck,
  Users,
  UserX,
} from "lucide-react";
import { useTenants } from "@/features/tenant/hooks/useTenants";
import { useRoles } from "@/features/role/hooks/useRoles";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ManagementKpiStrip,
  StatusPill,
  TableEmptyState,
  TableSkeletonRows,
} from "@/components/management/ManagementPrimitives";
import { cn } from "@/lib/utils";
import { useAllUsers } from "../api/queries/useAllUsers";
import { useKelolaUser } from "../hooks/useKelolaUser";
import { UserAccessHubHeader } from "../components/UserAccessHubHeader";
import {
  UserAccessDrawer,
  type UserAccessDrawerTab,
} from "../components/UserAccessDrawer";
import type { GlobalUser } from "../types";

const formatWhatsApp = (phone: string | null | undefined) => {
  if (!phone) return "#";
  let cleaned = phone.replace(/\D/g, "");
  if (cleaned.startsWith("0")) {
    cleaned = "62" + cleaned.substring(1);
  }
  return `https://wa.me/${cleaned}`;
};

export default function KelolaUserPage() {
  const navigate = useNavigate();
  const {
    currentUser,
    search,
    setSearch,
    roleFilter,
    setRoleFilter,
    statusFilter,
    setStatusFilter,
    schoolFilter,
    setSchoolFilter,
    page,
    setPage,
    showAll,
    setShowAll,
    effectiveLimit,
    schools,
    users,
    isLoading,
    totalUsers,
    totalPages,
    isPasswordOpen,
    setIsPasswordOpen,
    selectedUser,
    setSelectedUser,
    newPassword,
    setNewPassword,
    isSubmitting,
    showPassword,
    setShowPassword,
    isDeleteOpen,
    setIsDeleteOpen,
    userToDelete,
    setUserToDelete,
    emailConfirmation,
    setEmailConfirmation,
    handleImpersonate,
    handleVerifyEmail,
    handleUpdateStatus,
    handleResetPassword,
    handleDeleteSubmit,
  } = useKelolaUser();

  const isPlatformCaller =
    currentUser?.role === "SUPERADMIN" &&
    currentUser?.id_tenant === 1 &&
    !currentUser?.id_sekolah;

  // Tenant filter (client-side scoped on school dropdown & visible rows for platform superadmin)
  const [tenantFilter, setTenantFilter] = useState<string>("ALL");
  const { data: tenantsData } = useTenants(
    isPlatformCaller ? { page: 1, limit: 100 } : undefined
  );
  const tenantsList = useMemo(
    () => (isPlatformCaller ? tenantsData?.tenants ?? [] : []),
    [isPlatformCaller, tenantsData]
  );
  const tenantMap = useMemo(() => {
    const map = new Map<number, string>();
    for (const t of tenantsList) {
      map.set(t.id_tenant, t.nama_tenant);
    }
    return map;
  }, [tenantsList]);

  const filteredSchoolOptions = useMemo(() => {
    if (tenantFilter === "ALL") return schools;
    const targetTenantId = Number(tenantFilter);
    return schools.filter((s) => s.id_tenant === targetTenantId);
  }, [schools, tenantFilter]);

  const visibleUsers = useMemo(() => {
    if (!isPlatformCaller || tenantFilter === "ALL") return users;
    const targetTenantId = Number(tenantFilter);
    return users.filter((u) => u.id_tenant === targetTenantId);
  }, [isPlatformCaller, tenantFilter, users]);

  // Unified Access Drawer state
  const [drawerUser, setDrawerUser] = useState<GlobalUser | null>(null);
  const [drawerTab, setDrawerTab] = useState<UserAccessDrawerTab>("roles");
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const openAccessDrawer = (user: GlobalUser, tab: UserAccessDrawerTab) => {
    setDrawerUser(user);
    setDrawerTab(tab);
    setIsDrawerOpen(true);
  };

  // Lightweight KPI count queries
  const { data: allCountData, isLoading: isAllLoading } = useAllUsers({
    page: 1,
    limit: 1,
  });
  const { data: activeCountData, isLoading: isActiveLoading } = useAllUsers({
    page: 1,
    limit: 1,
    status: "ACTIVE",
  });
  const { data: inactiveCountData, isLoading: isInactiveLoading } = useAllUsers({
    page: 1,
    limit: 1,
    status: "INACTIVE",
  });
  const { data: suspendedCountData, isLoading: isSuspendedLoading } =
    useAllUsers({
      page: 1,
      limit: 1,
      status: "SUSPENDED",
    });
  const { data: rolesData = [] } = useRoles();

  const totalAll = allCountData?.pagination?.total ?? totalUsers;
  const totalActive = activeCountData?.pagination?.total ?? 0;
  const totalInactive = inactiveCountData?.pagination?.total ?? 0;
  const totalSuspended = suspendedCountData?.pagination?.total ?? 0;
  const activePct =
    totalAll > 0 ? ((totalActive / totalAll) * 100).toFixed(1) : "0";
  const isKpiLoading =
    isAllLoading || isActiveLoading || isInactiveLoading || isSuspendedLoading;

  const hasActiveFilter =
    Boolean(search.trim()) ||
    roleFilter !== "ALL" ||
    statusFilter !== "ALL" ||
    schoolFilter !== "ALL" ||
    tenantFilter !== "ALL";

  const handleResetFilter = () => {
    setSearch("");
    setRoleFilter("ALL");
    setStatusFilter("ALL");
    setSchoolFilter("ALL");
    setTenantFilter("ALL");
  };

  const rangeStart = totalUsers === 0 ? 0 : (page - 1) * effectiveLimit + 1;
  const rangeEnd = Math.min((page - 1) * effectiveLimit + users.length, totalUsers);

  const activeDrawerUser =
    visibleUsers.find((u) => u.id_user === drawerUser?.id_user) ?? drawerUser;

  return (
    <div className="w-full space-y-5 pb-12">
      {/* Shared Hub Header & Sub-View Tabs */}
      <UserAccessHubHeader
        activeTab="users"
        subtitle="Kelola direktori akun, penugasan multi-sekolah, verifikasi email, dan kontrol role RBAC."
        usersCount={totalAll}
        rolesCount={rolesData.length || undefined}
        actions={
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => navigate("/superadmin/roles")}
            className="h-9 gap-1.5"
          >
            <ShieldCheck className="h-4 w-4" />
            Atur Role &amp; RBAC
          </Button>
        }
      />

      {/* Unified KPI Strip */}
      <ManagementKpiStrip
        isLoading={isKpiLoading}
        items={[
          {
            label: "Total Pengguna",
            value: `${totalAll} akun`,
            hint: isPlatformCaller
              ? `Tersebar di ${tenantsList.length || "-"} tenant`
              : "Total akun dalam tenant",
          },
          {
            label: "Akun Aktif",
            value: `${totalActive} akun`,
            hint: `${activePct.replace(".", ",")}% siap akses`,
            tone: "positive",
          },
          {
            label: "Nonaktif",
            value: `${totalInactive} akun`,
            hint:
              totalInactive > 0
                ? "Akses login dinonaktifkan"
                : "Tidak ada akun nonaktif",
            tone: totalInactive > 0 ? "warning" : "default",
          },
          {
            label: "Ditangguhkan",
            value: `${totalSuspended} akun`,
            hint:
              totalSuspended > 0
                ? "Perlu peninjauan keamanan"
                : "Semua akun bersih",
            tone: totalSuspended > 0 ? "danger" : "default",
          },
        ]}
      />

      {/* Multi-Filter Toolbar */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-2.5">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="search"
            placeholder="Cari nama atau email pengguna..."
            className="pl-9 h-9 bg-card"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isPlatformCaller && (
            <Select
              value={tenantFilter}
              onValueChange={(val) => {
                setTenantFilter(val);
                setSchoolFilter("ALL");
              }}
            >
              <SelectTrigger className="h-9 w-full sm:w-[170px] text-xs bg-card">
                <SelectValue placeholder="Tenant: Semua" />
              </SelectTrigger>
              <SelectContent className="max-h-64">
                <SelectItem value="ALL">Tenant: Semua</SelectItem>
                {tenantsList.map((t) => (
                  <SelectItem key={t.id_tenant} value={t.id_tenant.toString()}>
                    {t.nama_tenant}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          <Select value={schoolFilter} onValueChange={setSchoolFilter}>
            <SelectTrigger className="h-9 w-full sm:w-[170px] text-xs bg-card">
              <SelectValue placeholder="Sekolah: Semua" />
            </SelectTrigger>
            <SelectContent className="max-h-64">
              <SelectItem value="ALL">Sekolah: Semua</SelectItem>
              {filteredSchoolOptions.map((s) => (
                <SelectItem key={s.id_sekolah} value={s.id_sekolah.toString()}>
                  {s.nama_sekolah}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={roleFilter} onValueChange={setRoleFilter}>
            <SelectTrigger className="h-9 w-full sm:w-[160px] text-xs bg-card">
              <SelectValue placeholder="Role: Semua" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Role: Semua</SelectItem>
              <SelectItem value="SUPERADMIN">Superadmin</SelectItem>
              <SelectItem value="ADMIN">Admin Sekolah</SelectItem>
              <SelectItem value="KOORDINATOR_TAHFIZ">
                Koordinator Tahfidz
              </SelectItem>
              <SelectItem value="MUHAFIZ">Muhafiz</SelectItem>
            </SelectContent>
          </Select>

          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="h-9 w-full sm:w-[156px] text-xs bg-card">
              <SelectValue placeholder="Status: Semua" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Status: Semua</SelectItem>
              <SelectItem value="ACTIVE">Aktif</SelectItem>
              <SelectItem value="INACTIVE">Nonaktif</SelectItem>
              <SelectItem value="SUSPENDED">Ditangguhkan</SelectItem>
            </SelectContent>
          </Select>

          {hasActiveFilter && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleResetFilter}
              className="h-9 gap-1.5 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </Button>
          )}
        </div>
      </div>

      {/* Users Table */}
      <div className="border border-border rounded-xl bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-muted/40">
              <TableRow className="hover:bg-transparent">
                <TableHead className="min-w-[250px] text-xs font-semibold text-muted-foreground">
                  Pengguna
                </TableHead>
                <TableHead className="min-w-[200px] text-xs font-semibold text-muted-foreground">
                  Tenant &amp; Sekolah
                </TableHead>
                <TableHead className="min-w-[230px] text-xs font-semibold text-muted-foreground">
                  Role &amp; Hak Akses
                </TableHead>
                <TableHead className="min-w-[160px] text-xs font-semibold text-muted-foreground">
                  Status Akun
                </TableHead>
                <TableHead className="min-w-[160px] text-right text-xs font-semibold text-muted-foreground">
                  Aksi
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableSkeletonRows rows={6} columns={5} />
              ) : visibleUsers.length === 0 ? (
                <TableEmptyState
                  colSpan={5}
                  icon={Users}
                  title="Tidak ada pengguna ditemukan"
                  description="Coba ubah kata kunci pencarian atau reset filter tenant, sekolah, role, dan status."
                  onReset={hasActiveFilter ? handleResetFilter : undefined}
                />
              ) : (
                visibleUsers.map((u) => {
                  const isSuspended = u.status === "SUSPENDED";
                  const isInactive = u.status === "INACTIVE";
                  const tenantName = u.id_tenant
                    ? tenantMap.get(u.id_tenant)
                    : undefined;
                  const dynamicRoles = u.user_roles ?? [];
                  const primaryRole = dynamicRoles[0];
                  const extraRoles = dynamicRoles.slice(1, 3);
                  const hiddenRoleCount = Math.max(0, dynamicRoles.length - 3);

                  const isSelf = u.id_user === currentUser?.id_user;
                  const canImpersonate =
                    !isSelf &&
                    u.role !== "SUPERADMIN" &&
                    u.is_verified &&
                    (!u.status || u.status === "ACTIVE") &&
                    (currentUser?.role === "SUPERADMIN" || u.role !== "ADMIN");

                  return (
                    <TableRow
                      key={u.id_user}
                      className="hover:bg-muted/30 transition-colors cursor-pointer"
                      onClick={() => openAccessDrawer(u, "roles")}
                    >
                      {/* Pengguna */}
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div
                            className={cn(
                              "h-9 w-9 rounded-full flex items-center justify-center font-bold text-xs shrink-0",
                              isSuspended
                                ? "bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300"
                                : isInactive
                                ? "bg-muted text-muted-foreground border border-border"
                                : !u.is_verified
                                ? "bg-amber-100/80 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                                : "bg-sidebar-accent text-sidebar-accent-foreground"
                            )}
                          >
                            {u.name.slice(0, 2).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p
                              className={cn(
                                "text-sm font-semibold truncate",
                                isInactive
                                  ? "text-muted-foreground"
                                  : "text-foreground"
                              )}
                            >
                              {u.name}
                            </p>
                            <div className="flex items-center gap-2 text-xs text-muted-foreground min-w-0">
                              <span
                                className={cn(
                                  "truncate",
                                  isSuspended && "text-destructive"
                                )}
                              >
                                {u.email}
                              </span>
                              {u.nomor_telepon && (
                                <a
                                  href={formatWhatsApp(u.nomor_telepon)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(e) => e.stopPropagation()}
                                  title={`WhatsApp ${u.nomor_telepon}`}
                                  className="inline-flex items-center gap-1 text-[#336400] dark:text-emerald-400 hover:underline shrink-0"
                                >
                                  <Phone className="h-3 w-3" />
                                </a>
                              )}
                            </div>
                          </div>
                        </div>
                      </TableCell>

                      {/* Tenant & Sekolah */}
                      <TableCell
                        onClick={(e) => {
                          e.stopPropagation();
                          openAccessDrawer(u, "schools");
                        }}
                      >
                        <div className="min-w-0 group">
                          {u.sekolah ? (
                            <p className="text-xs font-medium text-foreground group-hover:text-primary group-hover:underline truncate">
                              {u.sekolah.nama_sekolah}
                            </p>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground border border-dashed border-border rounded px-1.5 py-0.5 hover:text-primary hover:border-primary/40">
                              <Building2 className="h-3 w-3" />
                              + Sekolah
                            </span>
                          )}
                          {tenantName && (
                            <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                              {tenantName}
                            </p>
                          )}
                        </div>
                      </TableCell>

                      {/* Role & Hak Akses (Restrained, non-rainbow) */}
                      <TableCell
                        onClick={(e) => {
                          e.stopPropagation();
                          openAccessDrawer(u, "roles");
                        }}
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          {primaryRole ? (
                            <>
                              <span
                                className={cn(
                                  "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold",
                                  isInactive || isSuspended
                                    ? "bg-muted text-foreground border border-border"
                                    : primaryRole.role?.is_system
                                    ? "bg-[#e2f6d4] text-[#336400] dark:bg-emerald-950/60 dark:text-emerald-300"
                                    : "bg-card text-[#336400] dark:text-emerald-300 border border-[#5ea500]/60"
                                )}
                              >
                                {primaryRole.is_primary && (
                                  <Star className="h-2.5 w-2.5 fill-current shrink-0" />
                                )}
                                <span>
                                  {primaryRole.role?.nama_role ||
                                    `Role #${primaryRole.id_role}`}
                                </span>
                              </span>

                              {extraRoles.map((ur) => (
                                <span
                                  key={ur.id_role}
                                  className="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium bg-muted text-foreground border border-border"
                                >
                                  {ur.role?.nama_role || `Role #${ur.id_role}`}
                                </span>
                              ))}

                              {hiddenRoleCount > 0 && (
                                <span className="inline-flex items-center rounded-md px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground border border-border">
                                  +{hiddenRoleCount}
                                </span>
                              )}
                            </>
                          ) : (
                            <span
                              className={cn(
                                "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold",
                                isInactive || isSuspended
                                  ? "bg-muted text-muted-foreground border border-border"
                                  : "bg-[#e2f6d4] text-[#336400] dark:bg-emerald-950/60 dark:text-emerald-300"
                              )}
                            >
                              {u.role.replace("_", " ")}
                            </span>
                          )}
                        </div>
                      </TableCell>

                      {/* Status Akun */}
                      <TableCell>
                        {isSuspended ? (
                          <StatusPill variant="suspended" label="Ditangguhkan" />
                        ) : isInactive ? (
                          <StatusPill variant="inactive" label="Nonaktif" />
                        ) : u.is_verified ? (
                          <StatusPill
                            variant="active"
                            label="Aktif · Terverifikasi"
                          />
                        ) : (
                          <StatusPill
                            variant="warning"
                            label="Belum Verifikasi"
                          />
                        )}
                      </TableCell>

                      {/* Aksi */}
                      <TableCell
                        className="text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {!u.is_verified && !isSuspended && !isInactive ? (
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => void handleVerifyEmail(u.id_user)}
                              className="h-8 px-3 text-xs font-semibold"
                            >
                              Verifikasi
                            </Button>
                          ) : isInactive && !isSelf && u.role !== "SUPERADMIN" ? (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => void handleUpdateStatus(u, "ACTIVE")}
                              className="h-8 px-3 text-xs font-semibold bg-[#e2f6d4] text-[#336400] hover:bg-[#d4efc2] dark:bg-emerald-950/60 dark:text-emerald-300"
                            >
                              Aktifkan
                            </Button>
                          ) : (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => openAccessDrawer(u, "roles")}
                              className="h-8 px-3 text-xs font-semibold"
                            >
                              Atur Akses
                            </Button>
                          )}

                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="outline"
                                size="icon"
                                className="h-8 w-8"
                                aria-label={`Aksi untuk ${u.name}`}
                              >
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-52">
                              <DropdownMenuLabel>Aksi Pengguna</DropdownMenuLabel>
                              <DropdownMenuItem
                                onClick={() => openAccessDrawer(u, "roles")}
                                className="gap-2 cursor-pointer"
                              >
                                <ShieldCheck className="h-4 w-4 text-primary" />
                                Atur Role &amp; Hak Akses
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => openAccessDrawer(u, "schools")}
                                className="gap-2 cursor-pointer"
                              >
                                <Building2 className="h-4 w-4" />
                                Kelola Penugasan Sekolah
                              </DropdownMenuItem>
                              {canImpersonate && (
                                <DropdownMenuItem
                                  onClick={() => void handleImpersonate(u)}
                                  className="gap-2 cursor-pointer"
                                >
                                  <LogIn className="h-4 w-4" />
                                  Login As (Impersonate)
                                </DropdownMenuItem>
                              )}
                              {!u.is_verified && (
                                <DropdownMenuItem
                                  onClick={() =>
                                    void handleVerifyEmail(u.id_user)
                                  }
                                  className="gap-2 text-[#336400] dark:text-emerald-400 cursor-pointer"
                                >
                                  <Check className="h-4 w-4" />
                                  Verifikasi Email Manual
                                </DropdownMenuItem>
                              )}
                              {!isSelf &&
                                (isPlatformCaller || u.role !== "SUPERADMIN") && (
                                  <DropdownMenuItem
                                    onClick={() => {
                                      setSelectedUser(u);
                                      setIsPasswordOpen(true);
                                    }}
                                    className="gap-2 cursor-pointer"
                                  >
                                    <Key className="h-4 w-4" />
                                    Reset Password
                                  </DropdownMenuItem>
                                )}
                              {!isSelf && u.role !== "SUPERADMIN" && (
                                <>
                                  <DropdownMenuSeparator />
                                  {u.status !== "ACTIVE" && (
                                    <DropdownMenuItem
                                      onClick={() =>
                                        void handleUpdateStatus(u, "ACTIVE")
                                      }
                                      className="gap-2 text-[#336400] dark:text-emerald-400 cursor-pointer"
                                    >
                                      <UserCheck className="h-4 w-4" />
                                      Aktifkan Akun
                                    </DropdownMenuItem>
                                  )}
                                  {u.status !== "INACTIVE" && (
                                    <DropdownMenuItem
                                      onClick={() =>
                                        void handleUpdateStatus(u, "INACTIVE")
                                      }
                                      className="gap-2 cursor-pointer"
                                    >
                                      <UserX className="h-4 w-4" />
                                      Nonaktifkan Akun
                                    </DropdownMenuItem>
                                  )}
                                  {u.status !== "SUSPENDED" && (
                                    <DropdownMenuItem
                                      onClick={() =>
                                        void handleUpdateStatus(u, "SUSPENDED")
                                      }
                                      className="gap-2 text-amber-700 dark:text-amber-400 cursor-pointer"
                                    >
                                      <Ban className="h-4 w-4" />
                                      Tangguhkan Akun
                                    </DropdownMenuItem>
                                  )}
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem
                                    onClick={() => {
                                      setUserToDelete(u);
                                      setEmailConfirmation("");
                                      setIsDeleteOpen(true);
                                    }}
                                    className="gap-2 text-destructive focus:text-destructive cursor-pointer"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                    Hapus Pengguna
                                  </DropdownMenuItem>
                                </>
                              )}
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

        {/* Pagination Footer */}
        {(totalUsers > 0 || showAll) && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-border bg-muted/30 text-xs text-muted-foreground">
            <div>
              Menampilkan{" "}
              <span className="font-semibold text-foreground tabular-nums">
                {rangeStart}–{rangeEnd}
              </span>{" "}
              dari{" "}
              <span className="font-semibold text-foreground tabular-nums">
                {totalUsers}
              </span>{" "}
              pengguna
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {totalUsers > 10 && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-xs h-8 px-2.5"
                  onClick={() => {
                    setShowAll(!showAll);
                    setPage(1);
                  }}
                >
                  {showAll ? "10 / halaman" : "Tampilkan hingga 100"}
                </Button>
              )}

              {totalPages > 1 && (
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 gap-1 text-xs"
                    disabled={page === 1}
                    onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Sebelumnya
                  </Button>
                  <span className="text-xs font-semibold text-foreground min-w-12 text-center tabular-nums">
                    {page} / {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 gap-1 text-xs"
                    disabled={page === totalPages}
                    onClick={() =>
                      setPage((prev) => Math.min(prev + 1, totalPages))
                    }
                  >
                    Berikutnya
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Unified User Access Drawer */}
      <UserAccessDrawer
        user={activeDrawerUser}
        currentUserId={currentUser?.id_user}
        currentUserRole={currentUser?.role}
        isPlatformCaller={isPlatformCaller}
        open={isDrawerOpen}
        initialTab={drawerTab}
        onOpenChange={setIsDrawerOpen}
        onVerifyEmail={(id) => void handleVerifyEmail(id)}
        onImpersonate={(u) => void handleImpersonate(u)}
        onOpenResetPassword={(u) => {
          setSelectedUser(u);
          setIsPasswordOpen(true);
        }}
        onUpdateStatus={(u, status) => void handleUpdateStatus(u, status)}
        onOpenDelete={(u) => {
          setUserToDelete(u);
          setEmailConfirmation("");
          setIsDeleteOpen(true);
        }}
      />

      {/* DIALOG RESET PASSWORD */}
      <Dialog open={isPasswordOpen} onOpenChange={setIsPasswordOpen}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle className="text-lg">Reset Password Pengguna</DialogTitle>
            <DialogDescription className="text-xs">
              Ubah kata sandi login untuk pengguna{" "}
              <strong className="text-foreground">{selectedUser?.name}</strong>.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleResetPassword} className="space-y-4 pt-2">
            <div className="grid gap-1.5">
              <Label htmlFor="new_password" className="text-xs font-semibold">
                Password Baru <span className="text-destructive">*</span>
              </Label>
              <div className="relative">
                <Input
                  id="new_password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  placeholder="Minimal 8 karakter"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="pr-10 h-9"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-0 top-0 h-full w-9 hover:bg-transparent"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Sembunyikan password" : "Lihat password"}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4 text-muted-foreground" />
                  ) : (
                    <Eye className="h-4 w-4 text-muted-foreground" />
                  )}
                </Button>
              </div>
            </div>

            <DialogFooter className="pt-3 border-t border-border gap-2 sm:gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setIsPasswordOpen(false);
                  setSelectedUser(null);
                  setNewPassword("");
                }}
              >
                Batal
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Menyimpan..." : "Simpan Password Baru"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DIALOG CONFIRM DELETE */}
      <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <DialogContent className="sm:max-w-[460px]">
          <DialogHeader>
            <DialogTitle className="text-destructive text-lg flex items-center gap-2">
              <Trash2 className="h-5 w-5" />
              Hapus Akun Pengguna
            </DialogTitle>
            <DialogDescription className="text-xs">
              Apakah Anda yakin ingin menghapus akun milik{" "}
              <strong className="text-foreground">{userToDelete?.name}</strong>{" "}
              secara permanen?
            </DialogDescription>
          </DialogHeader>

          <div className="bg-red-50 dark:bg-red-950/40 p-3 rounded-lg text-xs text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900">
            <strong>Perhatian:</strong> Tindakan ini akan menghentikan seluruh
            akses pengguna dan tidak dapat dibatalkan.
          </div>

          <div className="space-y-1.5 pt-1">
            <Label htmlFor="email_confirm" className="text-xs">
              Ketik email pengguna{" "}
              <strong className="text-foreground">{userToDelete?.email}</strong>{" "}
              untuk konfirmasi:
            </Label>
            <Input
              id="email_confirm"
              type="text"
              placeholder="Ketik email di sini..."
              value={emailConfirmation}
              onChange={(e) => setEmailConfirmation(e.target.value)}
              className="h-9"
            />
          </div>

          <DialogFooter className="pt-3 border-t border-border gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setIsDeleteOpen(false);
                setUserToDelete(null);
                setEmailConfirmation("");
              }}
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleDeleteSubmit}
              disabled={
                isSubmitting ||
                emailConfirmation.trim() !== userToDelete?.email
              }
            >
              {isSubmitting ? "Menghapus..." : "Ya, Hapus Pengguna"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
