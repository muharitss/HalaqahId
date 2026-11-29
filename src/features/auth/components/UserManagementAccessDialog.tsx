import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Building2, Shield, Plus, Trash2, Loader2 } from "lucide-react";
import { platformService } from "@/features/ekosistem/api/platformService";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface UserManagementAccessDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: {
    id_user: number;
    name: string;
    email: string;
    role: string;
    status?: string;
  } | null;
  schools: Array<{ id_sekolah: number; nama_sekolah: string }>;
  onUserUpdated: () => void;
}

export function UserManagementAccessDialog({
  open,
  onOpenChange,
  user,
  schools,
  onUserUpdated,
}: UserManagementAccessDialogProps) {
  const queryClient = useQueryClient();
  const [newSchoolId, setNewSchoolId] = useState("");
  const [newRoleCode, setNewRoleCode] = useState("");
  const [accountStatus, setAccountStatus] = useState<"ACTIVE" | "INACTIVE" | "SUSPENDED">(
    (user?.status as "ACTIVE" | "INACTIVE" | "SUSPENDED") || "ACTIVE"
  );

  const userId = user?.id_user;

  const { data: userSchools = [], isLoading: loadingSchools } = useQuery({
    queryKey: ["user-schools", userId],
    queryFn: () => platformService.getUserSchools(userId!),
    enabled: open && Boolean(userId),
  });

  const { data: userRoles = [] } = useQuery({
    queryKey: ["user-roles-detail", userId],
    queryFn: () => platformService.getUserRoles(userId!),
    enabled: open && Boolean(userId),
  });

  const { data: availableRoles = [] } = useQuery({
    queryKey: ["rbac-roles"],
    queryFn: () => platformService.getRoles(),
    enabled: open,
  });

  const statusMutation = useMutation({
    mutationFn: () => platformService.updateUserStatus(userId!, accountStatus),
    onSuccess: () => {
      toast.success(`Status akun diubah menjadi ${accountStatus}`);
      onUserUpdated();
    },
    onError: () => toast.error("Gagal memperbarui status akun"),
  });

  const assignSchoolMutation = useMutation({
    mutationFn: () => platformService.assignUserSchool(userId!, { id_sekolah: Number(newSchoolId) }),
    onSuccess: () => {
      toast.success("Sekolah ditambahkan ke penugasan user");
      setNewSchoolId("");
      void queryClient.invalidateQueries({ queryKey: ["user-schools", userId] });
      onUserUpdated();
    },
    onError: () => toast.error("Gagal menambahkan penugasan sekolah"),
  });

  const removeSchoolMutation = useMutation({
    mutationFn: (sekolahId: number) => platformService.removeUserSchool(userId!, sekolahId),
    onSuccess: () => {
      toast.success("Penugasan sekolah dihapus");
      void queryClient.invalidateQueries({ queryKey: ["user-schools", userId] });
      onUserUpdated();
    },
  });

  const assignRoleMutation = useMutation({
    mutationFn: () => platformService.assignUserRole(userId!, { kode_role: newRoleCode }),
    onSuccess: () => {
      toast.success("Role tambahan diberikan ke user");
      setNewRoleCode("");
      void queryClient.invalidateQueries({ queryKey: ["user-roles-detail", userId] });
      onUserUpdated();
    },
    onError: () => toast.error("Gagal menugaskan role"),
  });

  const removeRoleMutation = useMutation({
    mutationFn: (roleId: number) => platformService.removeUserRole(userId!, roleId),
    onSuccess: () => {
      toast.success("Role dihapus dari user");
      void queryClient.invalidateQueries({ queryKey: ["user-roles-detail", userId] });
      onUserUpdated();
    },
  });

  if (!user) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Kelola Akses &amp; Sekolah — {user.name}</DialogTitle>
          <DialogDescription className="text-xs">{user.email}</DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="status" className="pt-2">
          <TabsList className="grid grid-cols-3 w-full">
            <TabsTrigger value="status" className="text-xs">Status Akun</TabsTrigger>
            <TabsTrigger value="sekolah" className="text-xs">Multi-Sekolah</TabsTrigger>
            <TabsTrigger value="roles" className="text-xs">Role Tambahan</TabsTrigger>
          </TabsList>

          <TabsContent value="status" className="space-y-4 pt-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Status Akun Saat Ini: {user.status || "ACTIVE"}</Label>
              <Select
                value={accountStatus}
                onValueChange={(v) => setAccountStatus(v as "ACTIVE" | "INACTIVE" | "SUSPENDED")}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ACTIVE">ACTIVE (Aktif)</SelectItem>
                  <SelectItem value="INACTIVE">INACTIVE (Nonaktif)</SelectItem>
                  <SelectItem value="SUSPENDED">SUSPENDED (Ditangguhkan)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button size="sm" disabled={statusMutation.isPending} onClick={() => statusMutation.mutate()}>
              {statusMutation.isPending && <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />}
              Simpan Status Akun
            </Button>
          </TabsContent>

          <TabsContent value="sekolah" className="space-y-4 pt-3">
            <div className="flex gap-2">
              <Select value={newSchoolId} onValueChange={setNewSchoolId}>
                <SelectTrigger className="flex-1"><SelectValue placeholder="Pilih sekolah..." /></SelectTrigger>
                <SelectContent>
                  {schools.map((s) => (
                    <SelectItem key={s.id_sekolah} value={String(s.id_sekolah)}>
                      {s.nama_sekolah}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button size="sm" disabled={!newSchoolId || assignSchoolMutation.isPending} onClick={() => assignSchoolMutation.mutate()}>
                <Plus className="h-3.5 w-3.5 mr-1" /> Tugaskan
              </Button>
            </div>

            {loadingSchools ? (
              <div className="text-xs text-muted-foreground py-4 text-center">Memuat daftar sekolah...</div>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {userSchools.map((us) => (
                  <div key={us.id_sekolah} className="rounded-md border p-2.5 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <Building2 className="h-3.5 w-3.5 text-primary" />
                      <span className="font-medium">{us.sekolah.nama_sekolah}</span>
                      {us.is_primary && <Badge variant="secondary" className="text-[10px]">Utama</Badge>}
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-destructive"
                      onClick={() => removeSchoolMutation.mutate(us.id_sekolah)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="roles" className="space-y-4 pt-3">
            <div className="flex gap-2">
              <Select value={newRoleCode} onValueChange={setNewRoleCode}>
                <SelectTrigger className="flex-1"><SelectValue placeholder="Pilih role..." /></SelectTrigger>
                <SelectContent>
                  {availableRoles.map((r) => (
                    <SelectItem key={r.id_role} value={r.kode_role}>
                      {r.nama_role} ({r.kode_role})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button size="sm" disabled={!newRoleCode || assignRoleMutation.isPending} onClick={() => assignRoleMutation.mutate()}>
                <Plus className="h-3.5 w-3.5 mr-1" /> Tambah Role
              </Button>
            </div>

            <div className="space-y-2 max-h-48 overflow-y-auto">
              {(userRoles as Array<{ id_role: number; is_primary?: boolean; role?: { nama_role?: string; kode_role?: string } }>).map((ur) => (
                <div key={ur.id_role} className="rounded-md border p-2.5 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <Shield className="h-3.5 w-3.5 text-primary" />
                    <span className="font-medium">{ur.role?.nama_role || `Role #${ur.id_role}`}</span>
                    {ur.is_primary && <Badge variant="secondary" className="text-[10px]">Utama</Badge>}
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-destructive"
                    onClick={() => removeRoleMutation.mutate(ur.id_role)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
