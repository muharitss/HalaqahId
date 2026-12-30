import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Users,
  Mail,
  Pencil,
  Trash2,
  Plus,
  LogIn,
  MoreHorizontal,
  Phone,
  RotateCcw,
  Send,
  AlertCircle,
  Eye,
} from "lucide-react";
import type { Muhafiz, MuhafizTableProps } from "@/features/muhafiz/types";
import { toast } from "sonner";
import { useResendVerification } from "@/features/auth/api/mutations/useResendVerification";
import { getErrorMessage } from "@/utils/error";
import { Term } from "@/components/ui/Term";
import { useTerminology } from "@/hooks/useTerminology";

export interface ExtendedDaftarAkunProps extends MuhafizTableProps {
  hasActiveFilter?: boolean;
  onResetFilter?: () => void;
  onViewDetail?: (muhafiz: Muhafiz) => void;
}

const formatWhatsApp = (phone: string | null | undefined) => {
  if (!phone) return "#";
  let cleaned = phone.replace(/\D/g, "");
  if (cleaned.startsWith("0")) cleaned = "62" + cleaned.substring(1);
  return `https://wa.me/${cleaned}`;
};

function renderPeranShort(peran: string) {
  switch (peran) {
    case "UTAMA":
      return "Utama";
    case "PENDAMPING":
      return "Pendamping";
    case "PENGGANTI":
      return "Pengganti";
    default:
      return peran;
  }
}

export function DaftarAkun({
  muhafizList,
  isLoading,
  canManage = true,
  hasActiveFilter = false,
  onResetFilter,
  onViewDetail,
  onEditClick,
  onDeleteClick,
  onImpersonateClick,
  onCreateClick,
}: ExtendedDaftarAkunProps) {
  const labelMuhafiz = useTerminology("MUHAFIZ");
  const resendMutation = useResendVerification();
  const [resendingEmail, setResendingEmail] = useState<string | null>(null);

  const handleResendVerification = (email: string) => {
    if (resendMutation.isPending) return;
    setResendingEmail(email);
    const promise = resendMutation.mutateAsync(email).finally(() => {
      setResendingEmail(null);
    });
    toast.promise(promise, {
      loading: "Mengirim email verifikasi...",
      success: "Email verifikasi berhasil dikirim ulang!",
      error: (err) => getErrorMessage(err, "Gagal mengirim ulang email verifikasi."),
    });
  };

  if (isLoading) {
    return (
      <div className="p-4 space-y-3">
        {[1, 2, 3, 4, 5].map((i) => (
          <Skeleton key={i} className="h-14 w-full rounded-lg" />
        ))}
      </div>
    );
  }

  if (muhafizList.length === 0) {
    if (hasActiveFilter) {
      return (
        <div className="flex min-h-[260px] flex-col items-center justify-center p-8 text-center">
          <h3 className="text-base font-semibold text-foreground">
            Tidak ada {labelMuhafiz.toLowerCase()} yang cocok
          </h3>
          <p className="mt-1 text-xs sm:text-sm text-muted-foreground max-w-sm">
            Coba ubah kata kunci pencarian atau reset filter yang sedang aktif.
          </p>
          {onResetFilter && (
            <Button variant="outline" size="sm" onClick={onResetFilter} className="mt-4 gap-1.5">
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Filter
            </Button>
          )}
        </div>
      );
    }

    return (
      <div className="flex min-h-[320px] flex-col items-center justify-center p-8 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-muted">
          <Users className="h-7 w-7 text-muted-foreground" />
        </div>
        <h3 className="mt-4 text-lg font-bold tracking-tight">
          Belum ada <Term code="MUHAFIZ" />
        </h3>
        <p className="mb-5 mt-1.5 text-xs sm:text-sm text-muted-foreground max-w-sm mx-auto">
          Daftar pengampu <Term code="HALAQAH" /> akan muncul di sini setelah Anda menambahkannya.
        </p>
        {canManage && (
          <Button onClick={onCreateClick} className="gap-1.5">
            <Plus className="h-4 w-4" />
            Tambah <Term code="MUHAFIZ" />
          </Button>
        )}
      </div>
    );
  }

  const renderStatusBadge = (muhafiz: Muhafiz) => {
    if (!muhafiz.is_verified) {
      return (
        <Badge
          variant="outline"
          className="bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-900/50 text-[10px] font-medium px-1.5 py-0"
        >
          Belum Verifikasi
        </Badge>
      );
    }
    if (muhafiz.status === "INACTIVE" || muhafiz.status === "SUSPENDED") {
      return (
        <Badge variant="destructive" className="text-[10px] px-1.5 py-0">
          {muhafiz.status === "SUSPENDED" ? "Ditangguhkan" : "Nonaktif"}
        </Badge>
      );
    }
    return (
      <Badge
        variant="secondary"
        className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400 text-[10px] px-1.5 py-0"
      >
        Aktif
      </Badge>
    );
  };

  const renderHalaqahAssignments = (muhafiz: Muhafiz) => {
    const assignments = muhafiz.halaqah_assignments ?? [];
    if (assignments.length > 0) {
      return (
        <div className="flex flex-wrap gap-1">
          {assignments.slice(0, 2).map((a) => (
            <Badge key={a.id_halaqah} variant="outline" className="text-[11px] font-normal gap-1">
              <span>{a.name_halaqah}</span>
              <span className="text-muted-foreground">• {renderPeranShort(a.peran)}</span>
            </Badge>
          ))}
          {assignments.length > 2 && (
            <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
              +{assignments.length - 2}
            </Badge>
          )}
        </div>
      );
    }
    if (muhafiz.halaqah?.name_halaqah) {
      return (
        <Badge variant="outline" className="text-[11px] font-normal">
          {muhafiz.halaqah.name_halaqah}
        </Badge>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-xs text-amber-700 dark:text-amber-400 font-medium">
        <AlertCircle className="h-3 w-3" />
        Belum ditugaskan
      </span>
    );
  };

  return (
    <>
      {/* Desktop Table */}
      <div className="hidden md:block overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40 hover:bg-muted/40">
              <TableHead className="font-semibold min-w-[200px]">
                <Term code="MUHAFIZ" />
              </TableHead>
              <TableHead className="font-semibold min-w-[130px]">Telepon</TableHead>
              <TableHead className="font-semibold min-w-[200px]">
                Penugasan <Term code="HALAQAH" />
              </TableHead>
              <TableHead className="font-semibold w-[130px]">Status</TableHead>
              {canManage && (
                <TableHead className="text-right font-semibold w-[100px]">Aksi</TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {muhafizList.map((muhafiz) => (
              <TableRow
                key={muhafiz.id_user}
                onClick={() => onViewDetail?.(muhafiz)}
                className="cursor-pointer hover:bg-muted/30 transition-colors"
              >
                <TableCell className="py-3.5">
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-foreground leading-tight">
                      {muhafiz.name}
                    </p>
                    <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5 truncate">
                      <Mail className="h-3 w-3 shrink-0" />
                      {muhafiz.email}
                    </p>
                  </div>
                </TableCell>
                <TableCell className="py-3.5" onClick={(e) => e.stopPropagation()}>
                  {muhafiz.nomor_telepon ? (
                    <a
                      href={formatWhatsApp(muhafiz.nomor_telepon)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-primary hover:underline text-xs"
                    >
                      <Phone className="h-3 w-3" />
                      {muhafiz.nomor_telepon}
                    </a>
                  ) : (
                    <span className="text-xs text-muted-foreground italic">-</span>
                  )}
                </TableCell>
                <TableCell className="py-3.5">{renderHalaqahAssignments(muhafiz)}</TableCell>
                <TableCell className="py-3.5">{renderStatusBadge(muhafiz)}</TableCell>
                {canManage && (
                  <TableCell className="text-right py-3.5" onClick={(e) => e.stopPropagation()}>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-52">
                        <DropdownMenuLabel className="text-xs">Kelola Akun</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuGroup>
                          {onViewDetail && (
                            <DropdownMenuItem
                              onClick={() => onViewDetail(muhafiz)}
                              className="cursor-pointer"
                            >
                              <Eye className="mr-2 h-3.5 w-3.5 text-primary" />
                              <span>Lihat Detail</span>
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem
                            onClick={() => onImpersonateClick(muhafiz)}
                            className="cursor-pointer"
                          >
                            <LogIn className="mr-2 h-3.5 w-3.5 text-primary" />
                            <span>Login Sebagai</span>
                          </DropdownMenuItem>
                          {!muhafiz.is_verified && (
                            <DropdownMenuItem
                              onClick={() => handleResendVerification(muhafiz.email)}
                              disabled={resendMutation.isPending}
                              className="cursor-pointer"
                            >
                              <Send className="mr-2 h-3.5 w-3.5 text-primary" />
                              <span>
                                {resendingEmail === muhafiz.email
                                  ? "Mengirim..."
                                  : "Kirim Ulang Verifikasi"}
                              </span>
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem
                            onClick={() => onEditClick(muhafiz)}
                            className="cursor-pointer"
                          >
                            <Pencil className="mr-2 h-3.5 w-3.5 text-primary" />
                            <span>Edit Profil</span>
                          </DropdownMenuItem>
                        </DropdownMenuGroup>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => onDeleteClick(muhafiz)}
                          className="cursor-pointer text-destructive focus:text-destructive focus:bg-destructive/10"
                        >
                          <Trash2 className="mr-2 h-3.5 w-3.5" />
                          <span>Hapus Akun</span>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Mobile Flat List */}
      <div className="md:hidden divide-y divide-border">
        {muhafizList.map((muhafiz) => (
          <div
            key={muhafiz.id_user}
            onClick={() => onViewDetail?.(muhafiz)}
            className="p-4 space-y-2 active:bg-muted/40 transition-colors"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-semibold text-sm text-foreground truncate">{muhafiz.name}</p>
                <p className="text-xs text-muted-foreground truncate">{muhafiz.email}</p>
              </div>
              {renderStatusBadge(muhafiz)}
            </div>
            <div>{renderHalaqahAssignments(muhafiz)}</div>
          </div>
        ))}
      </div>
    </>
  );
}
