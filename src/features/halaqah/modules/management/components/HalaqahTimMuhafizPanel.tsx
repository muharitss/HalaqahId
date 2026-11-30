import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, Trash2, UserPlus } from "lucide-react";
import { halaqahManagementService } from "@/features/halaqah/api/halaqahManagementService";
import { muhafizService } from "@/features/muhafiz";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";

interface HalaqahTimMuhafizPanelProps {
  halaqahId: number;
  onUpdated?: () => void;
}

export function HalaqahTimMuhafizPanel({ halaqahId, onUpdated }: HalaqahTimMuhafizPanelProps) {
  const queryClient = useQueryClient();
  const [selectedUserId, setSelectedUserId] = useState("");
  const [peran, setPeran] = useState<"UTAMA" | "PENDAMPING" | "PENGGANTI">("PENDAMPING");

  const { data: team = [], isLoading } = useQuery({
    queryKey: ["halaqah-muhafiz", halaqahId],
    queryFn: () => halaqahManagementService.getHalaqahMuhafiz(halaqahId),
  });

  const { data: allMuhafiz = [] } = useQuery({
    queryKey: ["muhafiz-all-for-team"],
    queryFn: () => muhafizService.getAllMuhafiz(),
  });

  const refreshTeam = () => {
    void queryClient.invalidateQueries({ queryKey: ["halaqah-muhafiz", halaqahId] });
    void queryClient.invalidateQueries({ queryKey: ["halaqah-management"] });
    onUpdated?.();
  };

  const assignMutation = useMutation({
    mutationFn: () =>
      halaqahManagementService.assignHalaqahMuhafiz(halaqahId, {
        id_user: Number(selectedUserId),
        peran,
        is_active: true,
      }),
    onSuccess: () => {
      toast.success("Muhafiz berhasil ditambahkan ke tim halaqah");
      setSelectedUserId("");
      refreshTeam();
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || "Gagal menambahkan muhafiz");
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({
      muhafizId,
      payload,
    }: {
      muhafizId: number;
      payload: { peran?: "UTAMA" | "PENDAMPING" | "PENGGANTI"; is_active?: boolean };
    }) => halaqahManagementService.updateHalaqahMuhafiz(halaqahId, muhafizId, payload),
    onSuccess: () => {
      toast.success("Peran muhafiz diperbarui");
      refreshTeam();
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || "Gagal memperbarui peran");
    },
  });

  const removeMutation = useMutation({
    mutationFn: (muhafizId: number) =>
      halaqahManagementService.removeHalaqahMuhafiz(halaqahId, muhafizId),
    onSuccess: () => {
      toast.success("Muhafiz dilepas dari tim halaqah");
      refreshTeam();
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || "Gagal melepas muhafiz");
    },
  });

  const availableToAssign = allMuhafiz.filter(
    (m) => !team.some((t: any) => t.id_user === m.id_user)
  );

  return (
    <div className="space-y-4">
      <div className="rounded-lg border p-3 bg-muted/20 space-y-3">
        <Label className="text-xs font-semibold block">Tambah Pengampu / Pendamping</Label>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
          <div className="sm:col-span-6">
            <Select value={selectedUserId} onValueChange={setSelectedUserId}>
              <SelectTrigger className="h-8 text-xs">
                <SelectValue placeholder="Pilih muhafiz..." />
              </SelectTrigger>
              <SelectContent>
                {availableToAssign.map((m) => (
                  <SelectItem key={m.id_user} value={String(m.id_user)}>
                    {m.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="sm:col-span-4">
            <Select value={peran} onValueChange={(v) => setPeran(v as typeof peran)}>
              <SelectTrigger className="h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="UTAMA">UTAMA</SelectItem>
                <SelectItem value="PENDAMPING">PENDAMPING</SelectItem>
                <SelectItem value="PENGGANTI">PENGGANTI</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button
            size="sm"
            className="sm:col-span-2 h-8 text-xs gap-1"
            disabled={!selectedUserId || assignMutation.isPending}
            onClick={() => assignMutation.mutate()}
          >
            {assignMutation.isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <UserPlus className="h-3.5 w-3.5" />
            )}
            Tambah
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="py-6 flex items-center justify-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Memuat daftar tim...
        </div>
      ) : team.length === 0 ? (
        <div className="py-6 text-center text-xs text-muted-foreground border rounded-lg border-dashed">
          Belum ada penugasan tim tambahan. Gunakan form di atas untuk menambah pendamping/pengganti.
        </div>
      ) : (
        <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
          {team.map((member: any) => (
            <div
              key={member.id}
              className="flex items-center justify-between gap-2 rounded-lg border p-2.5 text-xs"
            >
              <div className="min-w-0">
                <div className="font-semibold truncate">{member.user?.name || `User #${member.id_user}`}</div>
                <div className="text-[11px] text-muted-foreground truncate">{member.user?.email}</div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <Select
                  value={member.peran}
                  disabled={updateMutation.isPending}
                  onValueChange={(val) =>
                    updateMutation.mutate({
                      muhafizId: member.id_user,
                      payload: { peran: val as "UTAMA" | "PENDAMPING" | "PENGGANTI" },
                    })
                  }
                >
                  <SelectTrigger className="h-7 text-[11px] w-28">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="UTAMA">UTAMA</SelectItem>
                    <SelectItem value="PENDAMPING">PENDAMPING</SelectItem>
                    <SelectItem value="PENGGANTI">PENGGANTI</SelectItem>
                  </SelectContent>
                </Select>
                <Badge
                  variant={member.is_active ? "default" : "secondary"}
                  className="text-[10px] cursor-pointer"
                  onClick={() =>
                    updateMutation.mutate({
                      muhafizId: member.id_user,
                      payload: { is_active: !member.is_active },
                    })
                  }
                >
                  {member.is_active ? "Aktif" : "Nonaktif"}
                </Badge>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7 text-destructive hover:text-destructive"
                  disabled={removeMutation.isPending}
                  onClick={() => removeMutation.mutate(member.id_user)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
