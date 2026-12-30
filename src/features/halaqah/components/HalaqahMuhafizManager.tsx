import { useState, useEffect, useMemo, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
import { toast } from "sonner";
import { Plus, Trash2, Shield, Loader2 } from "lucide-react";
import { muhafizService } from "@/features/muhafiz";
import type { Muhafiz } from "@/features/muhafiz/types";
import { halaqahApi } from "../api/halaqah.api";
import { PeranMuhafiz } from "@/types/domain/enums";
import type { HalaqahMuhafiz, HalaqahMuhafizItem } from "@/types";
import { Term } from "@/components/ui/Term";
import { useTerminology } from "@/hooks/useTerminology";

export interface ManagedMuhafiz {
  id?: number;
  id_user: number;
  name: string;
  email: string;
  nomor_telepon?: string | null;
  peran: PeranMuhafiz;
  is_active?: boolean;
}

export interface HalaqahMuhafizManagerProps {
  idHalaqah?: number;
  initialMuhafiz?: HalaqahMuhafizItem[];
  fallbackMuhafiz?: { id_user: number; name: string; email: string };
  value?: ManagedMuhafiz[];
  onChange?: (list: ManagedMuhafiz[]) => void;
  onUpdated?: () => void;
  readOnly?: boolean;
}

export function HalaqahMuhafizManager({
  idHalaqah,
  initialMuhafiz,
  fallbackMuhafiz,
  value,
  onChange,
  onUpdated,
  readOnly = false,
}: HalaqahMuhafizManagerProps) {
  const labelMuhafiz = useTerminology("MUHAFIZ");
  const queryClient = useQueryClient();

  const [internalList, setInternalList] = useState<ManagedMuhafiz[]>([]);
  const [allMuhafiz, setAllMuhafiz] = useState<Muhafiz[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Inline assign bar state (zero nested dialogs)
  const [selectedUserId, setSelectedUserId] = useState<string>("");
  const [selectedRole, setSelectedRole] = useState<PeranMuhafiz>(PeranMuhafiz.PENDAMPING);

  // Delete confirmation state
  const [muhafizToDelete, setMuhafizToDelete] = useState<ManagedMuhafiz | null>(null);

  const isControlled = value !== undefined;
  const currentList = isControlled ? value : internalList;

  useEffect(() => {
    let isMounted = true;
    muhafizService
      .getAllMuhafiz()
      .then((data) => {
        if (isMounted) setAllMuhafiz(data || []);
      })
      .catch((err) => {
        console.error("Gagal mengambil master data muhafiz:", err);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const fetchHalaqahMuhafiz = useCallback(async () => {
    if (!idHalaqah) return;
    setIsLoading(true);
    try {
      const data: HalaqahMuhafiz[] = await halaqahApi.getMuhafiz(idHalaqah);
      if (Array.isArray(data) && data.length > 0) {
        setInternalList(
          data.map((item) => ({
            id: item.id,
            id_user: item.id_user,
            name: item.user?.name || `Muhafiz #${item.id_user}`,
            email: item.user?.email || "",
            nomor_telepon: item.user?.nomor_telepon,
            peran: item.peran,
            is_active: item.is_active,
          }))
        );
      } else if (fallbackMuhafiz && fallbackMuhafiz.id_user > 0) {
        setInternalList([
          {
            id: fallbackMuhafiz.id_user,
            id_user: fallbackMuhafiz.id_user,
            name: fallbackMuhafiz.name,
            email: fallbackMuhafiz.email,
            peran: PeranMuhafiz.UTAMA,
            is_active: true,
          },
        ]);
      } else {
        setInternalList([]);
      }
    } catch (err) {
      console.error("Gagal mengambil daftar muhafiz halaqah:", err);
      if (fallbackMuhafiz && fallbackMuhafiz.id_user > 0) {
        setInternalList([
          {
            id: fallbackMuhafiz.id_user,
            id_user: fallbackMuhafiz.id_user,
            name: fallbackMuhafiz.name,
            email: fallbackMuhafiz.email,
            peran: PeranMuhafiz.UTAMA,
            is_active: true,
          },
        ]);
      }
    } finally {
      setIsLoading(false);
    }
  }, [idHalaqah, fallbackMuhafiz]);

  useEffect(() => {
    if (idHalaqah) {
      fetchHalaqahMuhafiz();
    } else if (initialMuhafiz && initialMuhafiz.length > 0) {
      setInternalList(
        initialMuhafiz.map((m) => ({
          id: m.id,
          id_user: m.id_user,
          name: m.name,
          email: m.email,
          peran: m.peran,
          is_active: m.is_active,
        }))
      );
    } else if (fallbackMuhafiz && fallbackMuhafiz.id_user > 0) {
      setInternalList([
        {
          id: fallbackMuhafiz.id_user,
          id_user: fallbackMuhafiz.id_user,
          name: fallbackMuhafiz.name,
          email: fallbackMuhafiz.email,
          peran: PeranMuhafiz.UTAMA,
          is_active: true,
        },
      ]);
    }
  }, [idHalaqah, initialMuhafiz, fallbackMuhafiz, fetchHalaqahMuhafiz]);

  // Default role to UTAMA when none assigned yet
  useEffect(() => {
    const hasUtama = currentList.some((m) => m.peran === PeranMuhafiz.UTAMA);
    setSelectedRole(hasUtama ? PeranMuhafiz.PENDAMPING : PeranMuhafiz.UTAMA);
  }, [currentList]);

  const availableCandidates = useMemo(() => {
    const existingIds = new Set(currentList.map((m) => m.id_user));
    return allMuhafiz.filter((m) => !existingIds.has(m.id_user));
  }, [allMuhafiz, currentList]);

  const handleAddSubmit = async () => {
    const userIdNum = parseInt(selectedUserId, 10);
    if (!userIdNum) {
      toast.error(`Pilih ${labelMuhafiz.toLowerCase()} terlebih dahulu`);
      return;
    }

    const targetUser = allMuhafiz.find((m) => m.id_user === userIdNum);
    const candidateName = targetUser?.name || `Muhafiz #${userIdNum}`;
    const candidateEmail = targetUser?.email || "";

    if (idHalaqah) {
      setIsSubmitting(true);
      try {
        await halaqahApi.assignMuhafiz(idHalaqah, {
          id_user: userIdNum,
          peran: selectedRole,
        });
        toast.success(`${labelMuhafiz} berhasil ditugaskan`);
        setSelectedUserId("");
        await fetchHalaqahMuhafiz();
        queryClient.invalidateQueries({ queryKey: ["halaqah-management"] });
        onUpdated?.();
      } catch (err: unknown) {
        const errorMsg =
          err instanceof Error ? err.message : `Gagal menugaskan ${labelMuhafiz.toLowerCase()}`;
        toast.error(errorMsg);
      } finally {
        setIsSubmitting(false);
      }
    } else {
      let updated = [...currentList];
      if (selectedRole === PeranMuhafiz.UTAMA) {
        updated = updated.map((m) =>
          m.peran === PeranMuhafiz.UTAMA ? { ...m, peran: PeranMuhafiz.PENDAMPING } : m
        );
      }
      updated.push({
        id_user: userIdNum,
        name: candidateName,
        email: candidateEmail,
        peran: selectedRole,
        is_active: true,
      });

      if (isControlled && onChange) {
        onChange(updated);
      } else {
        setInternalList(updated);
      }

      toast.success(`${labelMuhafiz} ditambahkan ke daftar`);
      setSelectedUserId("");
    }
  };

  const handleChangeRole = async (target: ManagedMuhafiz, newRole: PeranMuhafiz) => {
    if (target.peran === newRole || isSubmitting) return;

    if (idHalaqah) {
      setIsSubmitting(true);
      try {
        await halaqahApi.updateMuhafiz(idHalaqah, target.id_user, { peran: newRole });
        toast.success(`Peran ${target.name} diubah menjadi ${formatRoleName(newRole)}`);
        await fetchHalaqahMuhafiz();
        queryClient.invalidateQueries({ queryKey: ["halaqah-management"] });
        onUpdated?.();
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Gagal mengubah peran muhafiz";
        toast.error(msg);
      } finally {
        setIsSubmitting(false);
      }
    } else {
      const updated = currentList.map((m) => {
        if (m.id_user === target.id_user) return { ...m, peran: newRole };
        if (newRole === PeranMuhafiz.UTAMA && m.peran === PeranMuhafiz.UTAMA) {
          return { ...m, peran: PeranMuhafiz.PENDAMPING };
        }
        return m;
      });
      if (isControlled && onChange) {
        onChange(updated);
      } else {
        setInternalList(updated);
      }
      toast.success(`Peran ${target.name} diubah menjadi ${formatRoleName(newRole)}`);
    }
  };

  const handleRemoveConfirm = async () => {
    if (!muhafizToDelete) return;

    if (idHalaqah) {
      setIsSubmitting(true);
      try {
        await halaqahApi.removeMuhafiz(idHalaqah, muhafizToDelete.id_user);
        toast.success(`${muhafizToDelete.name} berhasil dihapus dari halaqah`);
        setMuhafizToDelete(null);
        await fetchHalaqahMuhafiz();
        queryClient.invalidateQueries({ queryKey: ["halaqah-management"] });
        onUpdated?.();
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Gagal menghapus muhafiz";
        toast.error(msg);
      } finally {
        setIsSubmitting(false);
      }
    } else {
      const updated = currentList.filter((m) => m.id_user !== muhafizToDelete.id_user);
      if (isControlled && onChange) {
        onChange(updated);
      } else {
        setInternalList(updated);
      }
      toast.success(`${muhafizToDelete.name} dihapus dari daftar`);
      setMuhafizToDelete(null);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Shield className="h-4 w-4 text-primary" />
        <span className="font-semibold text-sm">
          Tim <Term code="MUHAFIZ" /> ({currentList.length})
        </span>
      </div>

      {/* Inline Assign Bar */}
      {!readOnly && (
        <div className="flex flex-col sm:flex-row gap-2 p-2.5 rounded-lg border bg-muted/20">
          <Select value={selectedUserId} onValueChange={setSelectedUserId} disabled={isSubmitting}>
            <SelectTrigger className="h-9 flex-1 bg-background text-xs">
              <SelectValue placeholder={`Pilih ${labelMuhafiz.toLowerCase()} untuk ditambahkan...`} />
            </SelectTrigger>
            <SelectContent className="max-h-56">
              {availableCandidates.length === 0 ? (
                <div className="p-2 text-xs text-center text-muted-foreground">
                  Semua {labelMuhafiz.toLowerCase()} sudah ditugaskan
                </div>
              ) : (
                availableCandidates.map((cand) => (
                  <SelectItem key={cand.id_user} value={cand.id_user.toString()}>
                    {cand.name} {cand.email ? `(${cand.email})` : ""}
                  </SelectItem>
                ))
              )}
            </SelectContent>
          </Select>

          <Select
            value={selectedRole}
            onValueChange={(val) => setSelectedRole(val as PeranMuhafiz)}
            disabled={isSubmitting}
          >
            <SelectTrigger className="h-9 w-full sm:w-36 bg-background text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={PeranMuhafiz.UTAMA}>Utama</SelectItem>
              <SelectItem value={PeranMuhafiz.PENDAMPING}>Pendamping</SelectItem>
              <SelectItem value={PeranMuhafiz.PENGGANTI}>Pengganti</SelectItem>
            </SelectContent>
          </Select>

          <Button
            type="button"
            size="sm"
            onClick={handleAddSubmit}
            disabled={!selectedUserId || isSubmitting}
            className="h-9 px-3 gap-1.5 shrink-0"
          >
            {isSubmitting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Plus className="h-3.5 w-3.5" />
            )}
            Tambah
          </Button>
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center p-4 border rounded-lg text-xs text-muted-foreground gap-2">
          <Loader2 className="h-4 w-4 animate-spin text-primary" />
          Memuat data {labelMuhafiz.toLowerCase()}...
        </div>
      ) : currentList.length === 0 ? (
        <div className="p-5 border border-dashed rounded-lg text-center text-xs text-muted-foreground">
          Belum ada {labelMuhafiz.toLowerCase()} yang ditugaskan pada halaqah ini.
        </div>
      ) : (
        <div className="border rounded-lg overflow-hidden bg-background">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead className="h-9 text-xs font-semibold">Nama {labelMuhafiz}</TableHead>
                <TableHead className="h-9 text-xs font-semibold w-36">Peran</TableHead>
                {!readOnly && (
                  <TableHead className="h-9 text-xs font-semibold text-right w-14">Aksi</TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {currentList.map((m) => (
                <TableRow key={m.id_user} className="text-sm">
                  <TableCell className="py-2.5">
                    <div className="font-medium text-foreground text-sm">{m.name}</div>
                    {m.email && <div className="text-xs text-muted-foreground">{m.email}</div>}
                  </TableCell>
                  <TableCell className="py-2.5">
                    {readOnly ? (
                      <RoleBadge role={m.peran} />
                    ) : (
                      <Select
                        value={m.peran}
                        onValueChange={(val) => handleChangeRole(m, val as PeranMuhafiz)}
                        disabled={isSubmitting}
                      >
                        <SelectTrigger className="h-8 w-32 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={PeranMuhafiz.UTAMA}>Utama</SelectItem>
                          <SelectItem value={PeranMuhafiz.PENDAMPING}>Pendamping</SelectItem>
                          <SelectItem value={PeranMuhafiz.PENGGANTI}>Pengganti</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  </TableCell>
                  {!readOnly && (
                    <TableCell className="py-2.5 text-right">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => setMuhafizToDelete(m)}
                        className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                        title="Hapus Muhafiz"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* AlertDialog: Konfirmasi Hapus */}
      <AlertDialog
        open={Boolean(muhafizToDelete)}
        onOpenChange={(open) => !open && setMuhafizToDelete(null)}
      >
        <AlertDialogContent className="sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Penugasan <Term code="MUHAFIZ" />?</AlertDialogTitle>
            <AlertDialogDescription>
              Apakah Anda yakin ingin menghapus{" "}
              <strong className="text-foreground">{muhafizToDelete?.name}</strong> dari halaqah ini?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSubmitting}>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleRemoveConfirm}
              disabled={isSubmitting}
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
            >
              {isSubmitting ? "Menghapus..." : "Hapus"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export function RoleBadge({ role }: { role: PeranMuhafiz | string }) {
  switch (role) {
    case PeranMuhafiz.UTAMA:
    case "UTAMA":
      return (
        <Badge className="bg-emerald-600 hover:bg-emerald-600 text-white border-0 text-[11px] px-2 py-0">
          Utama
        </Badge>
      );
    case PeranMuhafiz.PENDAMPING:
    case "PENDAMPING":
      return (
        <Badge
          variant="secondary"
          className="bg-blue-100 text-blue-800 dark:bg-blue-950/50 dark:text-blue-300 border-blue-200 dark:border-blue-900 text-[11px] px-2 py-0"
        >
          Pendamping
        </Badge>
      );
    case PeranMuhafiz.PENGGANTI:
    case "PENGGANTI":
      return (
        <Badge
          variant="outline"
          className="bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 border-amber-300 dark:border-amber-900 text-[11px] px-2 py-0"
        >
          Pengganti
        </Badge>
      );
    default:
      return <Badge variant="outline">{role}</Badge>;
  }
}

function formatRoleName(role: PeranMuhafiz): string {
  switch (role) {
    case PeranMuhafiz.UTAMA:
      return "Utama";
    case PeranMuhafiz.PENDAMPING:
      return "Pendamping";
    case PeranMuhafiz.PENGGANTI:
      return "Pengganti";
    default:
      return role;
  }
}
