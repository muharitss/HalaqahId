import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
  MoreHorizontal,
  Search,
  Key,
  Trash,
  Building,
  Shield,
  ShieldCheck,
  Star,
  User,
  LogIn,
  Check,
  Eye,
  EyeOff,
  Ban,
  UserCheck,
  UserX,
} from "lucide-react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faWhatsapp } from "@fortawesome/free-brands-svg-icons";
import { useKelolaUser } from "../hooks/useKelolaUser";
import { UserRoleManager } from "../components/UserRoleManager";
import { UserSchoolManager } from "../components/UserSchoolManager";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const formatWhatsApp = (phone: string | null | undefined) => {
  if (!phone) return "#";
  let cleaned = phone.replace(/\D/g, "");
  if (cleaned.startsWith("0")) {
    cleaned = "62" + cleaned.substring(1);
  }
  return `https://wa.me/${cleaned}`;
};

export default function KelolaUserPage() {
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
    isRoleManagerOpen,
    setIsRoleManagerOpen,
    selectedUserForRole,
    handleOpenRoleManager,
    handleCloseRoleManager,
    isSchoolManagerOpen,
    setIsSchoolManagerOpen,
    selectedUserForSchool,
    handleOpenSchoolManager,
    handleCloseSchoolManager,
    handleImpersonate,
    handleVerifyEmail,
    handleUpdateStatus,
    handleResetPassword,
    handleDeleteSubmit,
  } = useKelolaUser();

  const isPlatformCaller =
    currentUser?.role === "SUPERADMIN" && currentUser?.id_tenant === 1 && !currentUser?.id_sekolah;

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground mb-0">
            Kelola Pengguna
          </h3>
          <p className="text-sm text-muted-foreground mt-1 mb-0">
            Direktori seluruh pengguna dan hak akses akun dalam sistem.
          </p>
        </div>
      </div>

      {/* FILTERS */}
      <div className="grid gap-4 md:grid-cols-4 items-end">
        <div className="space-y-2">
          <Label htmlFor="search">Cari Pengguna</Label>
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              id="search"
              placeholder="Cari..."
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="role">Filter Peran</Label>
          <Select value={roleFilter} onValueChange={setRoleFilter}>
            <SelectTrigger id="role">
              <SelectValue placeholder="Semua Peran" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua Peran</SelectItem>
              <SelectItem value="SUPERADMIN">Superadmin</SelectItem>
              <SelectItem value="ADMIN">Admin Sekolah</SelectItem>
              <SelectItem value="KOORDINATOR_TAHFIZ">Koordinator Tahfiz</SelectItem>
              <SelectItem value="MUHAFIZ">Muhafiz</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="status">Filter Status Akun</Label>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger id="status">
              <SelectValue placeholder="Semua Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua Status</SelectItem>
              <SelectItem value="ACTIVE">Aktif</SelectItem>
              <SelectItem value="INACTIVE">Nonaktif</SelectItem>
              <SelectItem value="SUSPENDED">Ditangguhkan</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="school">Filter Sekolah</Label>
          <Select value={schoolFilter} onValueChange={setSchoolFilter}>
            <SelectTrigger id="school">
              <SelectValue placeholder="Semua Sekolah" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua Sekolah</SelectItem>
              {schools.map((s) => (
                <SelectItem key={s.id_sekolah} value={s.id_sekolah.toString()}>
                  {s.nama_sekolah}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* TABLE */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle>Daftar Pengguna Global</CardTitle>
          <CardDescription>Menampilkan total {totalUsers} pengguna aktif di sistem</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[20%] min-w-37.5">Nama & Email</TableHead>
                <TableHead className="w-[14%] min-w-32.5">Nomor Telepon</TableHead>
                <TableHead className="w-[13%] min-w-27.5">Peran Sistem</TableHead>
                <TableHead className="w-[21%] min-w-40">Roles & Hak Akses</TableHead>
                <TableHead className="w-[16%] min-w-32.5">Lembaga / Sekolah</TableHead>
                <TableHead className="w-[10%] min-w-25">Status</TableHead>
                <TableHead className="text-right w-[8%] min-w-17.5">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-10 text-muted-foreground">
                    Memuat data pengguna...
                  </TableCell>
                </TableRow>
              ) : users.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-10 text-muted-foreground">
                    Tidak ditemukan data pengguna yang cocok
                  </TableCell>
                </TableRow>
              ) : (
                users.map((u) => (
                  <TableRow key={u.id_user}>
                    <TableCell>
                      <div className="font-semibold">{u.name}</div>
                      <div className="text-xs text-muted-foreground">{u.email}</div>
                    </TableCell>
                    <TableCell>
                      {u.nomor_telepon ? (
                        <a
                          href={formatWhatsApp(u.nomor_telepon)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-primary hover:underline hover:text-primary/80 transition-colors text-xs md:text-sm"
                        >
                          <FontAwesomeIcon icon={faWhatsapp} />
                          <span>{u.nomor_telepon}</span>
                        </a>
                      ) : (
                        <span className="text-xs text-muted-foreground italic">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                        u.role === "SUPERADMIN"
                          ? "bg-red-500/10 text-red-600"
                          : u.role === "ADMIN"
                            ? "bg-blue-500/10 text-blue-600"
                            : u.role === "KOORDINATOR_TAHFIZ"
                              ? "bg-purple-500/10 text-purple-600"
                              : "bg-green-500/10 text-green-600"
                      }`}>
                        {u.role === "SUPERADMIN" ? (
                          <Shield className="mr-1 h-3.5 w-3.5" />
                        ) : (
                          <User className="mr-1 h-3.5 w-3.5" />
                        )}
                        {u.role.replace("_", " ")}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap items-center gap-1">
                        {u.user_roles && u.user_roles.length > 0 ? (
                          <>
                            {u.user_roles.slice(0, 3).map((ur) => (
                              <Badge
                                key={ur.id_role}
                                variant={ur.is_primary ? "default" : "secondary"}
                                className={`text-[11px] py-0 px-2 cursor-pointer transition-colors ${
                                  ur.is_primary
                                    ? "bg-primary/90 hover:bg-primary text-primary-foreground font-semibold shadow-xs"
                                    : "bg-muted/80 hover:bg-muted text-muted-foreground"
                                }`}
                                onClick={() => handleOpenRoleManager(u)}
                                title={ur.is_primary ? "Role Utama (Klik untuk kelola)" : "Klik untuk kelola"}
                              >
                                {ur.is_primary && (
                                  <Star className="h-2.5 w-2.5 mr-0.5 fill-current" />
                                )}
                                {ur.role?.nama_role || `Role #${ur.id_role}`}
                              </Badge>
                            ))}
                            {u.user_roles.length > 3 && (
                              <Badge
                                variant="outline"
                                className="text-[10px] py-0 px-1.5 cursor-pointer hover:bg-muted"
                                onClick={() => handleOpenRoleManager(u)}
                              >
                                +{u.user_roles.length - 3} lagi
                              </Badge>
                            )}
                          </>
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 text-[11px] px-2 text-muted-foreground hover:text-primary hover:bg-primary/5 border border-dashed border-muted-foreground/30"
                            onClick={() => handleOpenRoleManager(u)}
                          >
                            <ShieldCheck className="h-3 w-3 mr-1" />
                            + Role
                          </Button>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {u.sekolah ? (
                        <div
                          className="flex items-center gap-1.5 text-sm cursor-pointer hover:text-primary transition-colors group"
                          onClick={() => handleOpenSchoolManager(u)}
                          title="Klik untuk kelola penugasan sekolah"
                        >
                          <Building className="text-slate-400 group-hover:text-primary h-4 w-4 shrink-0" />
                          <span className="group-hover:underline truncate">{u.sekolah.nama_sekolah}</span>
                        </div>
                      ) : (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 text-[11px] px-2 text-muted-foreground hover:text-primary hover:bg-primary/5 border border-dashed border-muted-foreground/30"
                          onClick={() => handleOpenSchoolManager(u)}
                        >
                          <Building className="h-3 w-3 mr-1" />
                          + Sekolah
                        </Button>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1 items-start">
                        {u.is_verified ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-600">
                            Terverifikasi
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/10 text-amber-600">
                            Belum Verifikasi
                          </span>
                        )}
                        {u.status && u.status !== "ACTIVE" && (
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            u.status === "SUSPENDED"
                              ? "bg-red-500/10 text-red-600"
                              : "bg-slate-500/10 text-slate-600"
                          }`}>
                            {u.status === "SUSPENDED" ? "Ditangguhkan" : "Nonaktif"}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0">
                            <span className="sr-only">Open menu</span>
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={() => handleOpenRoleManager(u)}
                            className="cursor-pointer"
                          >
                            <ShieldCheck className="mr-2 h-4 w-4 text-primary" />
                            Kelola Role
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => handleOpenSchoolManager(u)}
                            className="cursor-pointer"
                          >
                            <Building className="mr-2 h-4 w-4 text-primary" />
                            Kelola Sekolah
                          </DropdownMenuItem>
                          {u.id_user !== currentUser?.id_user &&
                            u.role !== "SUPERADMIN" &&
                            u.is_verified &&
                            (!u.status || u.status === "ACTIVE") &&
                            (currentUser?.role === "SUPERADMIN" || u.role !== "ADMIN") && (
                              <DropdownMenuItem
                                onClick={() => handleImpersonate(u)}
                                className="cursor-pointer"
                              >
                                <LogIn className="mr-2 h-4 w-4" />
                                Login As
                              </DropdownMenuItem>
                            )}
                          {!u.is_verified && (
                            <DropdownMenuItem
                              onClick={() => handleVerifyEmail(u.id_user)}
                              className="cursor-pointer"
                            >
                              <Check className="mr-2 h-4 w-4" />
                              Verifikasi Manual
                            </DropdownMenuItem>
                          )}
                          {u.id_user !== currentUser?.id_user &&
                            (isPlatformCaller || u.role !== "SUPERADMIN") && (
                              <DropdownMenuItem
                                onClick={() => {
                                  setSelectedUser(u);
                                  setIsPasswordOpen(true);
                                }}
                                className="cursor-pointer"
                              >
                                <Key className="mr-2 h-4 w-4" />
                                Reset Password
                              </DropdownMenuItem>
                            )}
                          {u.id_user !== currentUser?.id_user && u.role !== "SUPERADMIN" && (
                            <>
                              <DropdownMenuSeparator />
                              {u.status !== "ACTIVE" && (
                                <DropdownMenuItem
                                  onClick={() => handleUpdateStatus(u, "ACTIVE")}
                                  className="cursor-pointer text-emerald-600 focus:text-emerald-600"
                                >
                                  <UserCheck className="mr-2 h-4 w-4" />
                                  Aktifkan Akun
                                </DropdownMenuItem>
                              )}
                              {u.status !== "INACTIVE" && (
                                <DropdownMenuItem
                                  onClick={() => handleUpdateStatus(u, "INACTIVE")}
                                  className="cursor-pointer"
                                >
                                  <UserX className="mr-2 h-4 w-4" />
                                  Nonaktifkan Akun
                                </DropdownMenuItem>
                              )}
                              {u.status !== "SUSPENDED" && (
                                <DropdownMenuItem
                                  onClick={() => handleUpdateStatus(u, "SUSPENDED")}
                                  className="cursor-pointer text-amber-600 focus:text-amber-600"
                                >
                                  <Ban className="mr-2 h-4 w-4" />
                                  Tangguhkan Akun
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() => {
                                  setUserToDelete(u);
                                  setIsDeleteOpen(true);
                                  setEmailConfirmation("");
                                }}
                                className="cursor-pointer text-destructive focus:text-destructive focus:bg-destructive/10"
                              >
                                <Trash className="mr-2 h-4 w-4" />
                                Hapus Pengguna
                              </DropdownMenuItem>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>

          {/* PAGINATION */}
          {(totalUsers > 10 || showAll) && (
            <div className="p-4 border-t flex flex-col sm:flex-row items-center justify-between gap-4 bg-muted/10 mt-4 rounded-xl">
              <div className="text-xs text-muted-foreground">
                <span>
                  Menampilkan <strong>{totalUsers === 0 ? 0 : (page - 1) * effectiveLimit + 1}</strong> -{" "}
                  <strong>{Math.min((page - 1) * effectiveLimit + users.length, totalUsers)}</strong> dari{" "}
                  <strong>{totalUsers}</strong> pengguna
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-xs h-8 px-3"
                  onClick={() => {
                    setShowAll(!showAll);
                    setPage(1);
                  }}
                >
                  {showAll ? "Batasi 10 per Halaman" : "Maks 100 per Halaman"}
                </Button>

                {totalPages > 1 && (
                  <div className="flex items-center gap-2 ml-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 px-3"
                      disabled={page === 1}
                      onClick={() => setPage(prev => Math.max(prev - 1, 1))}
                    >
                      Sebelumnya
                    </Button>
                    <span className="text-xs text-muted-foreground min-w-11.25 text-center">
                      {page} / {totalPages}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 px-3"
                      disabled={page === totalPages}
                      onClick={() => setPage(prev => Math.min(prev + 1, totalPages))}
                    >
                      Selanjutnya
                    </Button>
                  </div>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* DIALOG RESET PASSWORD */}
      <Dialog open={isPasswordOpen} onOpenChange={setIsPasswordOpen}>
        <DialogContent className="sm:max-w-100">
          <DialogHeader>
            <DialogTitle>Reset Password Pengguna</DialogTitle>
            <DialogDescription>
              Ubah kata sandi login untuk pengguna <strong>{selectedUser?.name}</strong>.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleResetPassword} className="space-y-4 py-2">
            <div className="grid gap-2">
              <Label htmlFor="new_password">Password Baru <span className="text-destructive">*</span></Label>
              <div className="relative">
                <Input
                  id="new_password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  placeholder="Minimal 8 karakter"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="pr-10"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-0 top-0 h-full w-10 hover:bg-transparent"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4 text-muted-foreground" />
                  ) : (
                    <Eye className="h-4 w-4 text-muted-foreground" />
                  )}
                </Button>
              </div>
            </div>

            <DialogFooter className="pt-4 border-t">
              <Button type="button" variant="outline" onClick={() => {
                setIsPasswordOpen(false);
                setSelectedUser(null);
                setNewPassword("");
              }}>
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
        <DialogContent className="sm:max-w-100">
          <DialogHeader>
            <DialogTitle className="text-destructive">Hapus Akun Pengguna</DialogTitle>
            <DialogDescription>
              Apakah Anda yakin ingin menghapus akun milik <strong>{userToDelete?.name}</strong> secara permanen?
            </DialogDescription>
          </DialogHeader>

          <div className="bg-destructive/10 p-3 rounded-lg text-xs text-destructive border border-destructive/20 my-2">
            <strong>Perhatian:</strong> Tindakan ini akan menghentikan seluruh akses pengguna dan tidak dapat dibatalkan.
          </div>

          <div className="space-y-2 py-2">
            <Label htmlFor="email_confirm" className="text-xs">
              Ketik email pengguna <strong>{userToDelete?.email}</strong> untuk mengonfirmasi:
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

          <DialogFooter className="pt-4">
            <Button type="button" variant="outline" onClick={() => {
              setIsDeleteOpen(false);
              setUserToDelete(null);
              setEmailConfirmation("");
            }}>
              Batal
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleDeleteSubmit}
              disabled={isSubmitting || emailConfirmation.trim() !== userToDelete?.email}
            >
              {isSubmitting ? "Menghapus..." : "Ya, Hapus Pengguna"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* DIALOG KELOLA ROLE USER */}
      <Dialog open={isRoleManagerOpen} onOpenChange={setIsRoleManagerOpen}>
        <DialogContent className="sm:max-w-135 max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg">
              <ShieldCheck className="h-5 w-5 text-primary" />
              Kelola Role Pengguna
            </DialogTitle>
            <DialogDescription>
              Tetapkan atau cabut role dan hak akses untuk pengguna platform.
            </DialogDescription>
          </DialogHeader>

          {selectedUserForRole && (
            <UserRoleManager
              user={selectedUserForRole}
              onClose={handleCloseRoleManager}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* DIALOG KELOLA SEKOLAH USER */}
      <Dialog open={isSchoolManagerOpen} onOpenChange={setIsSchoolManagerOpen}>
        <DialogContent className="sm:max-w-135 max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg">
              <Building className="h-5 w-5 text-primary" />
              Kelola Penugasan Sekolah
            </DialogTitle>
            <DialogDescription>
              Atur lembaga tempat pengguna bertugas dan tentukan sekolah aktif utama.
            </DialogDescription>
          </DialogHeader>

          {selectedUserForSchool && (
            <UserSchoolManager
              user={selectedUserForSchool}
              onClose={handleCloseSchoolManager}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
