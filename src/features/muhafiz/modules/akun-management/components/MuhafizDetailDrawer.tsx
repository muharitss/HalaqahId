import { Link } from "react-router-dom";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Term } from "@/components/ui/Term";
import { useTerminology } from "@/hooks/useTerminology";
import {
  Mail,
  Phone,
  Calendar,
  Pencil,
  LogIn,
  Trash2,
  Send,
  Layers,
  ExternalLink,
} from "lucide-react";
import type { Muhafiz } from "@/features/muhafiz/types";

interface MuhafizDetailDrawerProps {
  muhafiz: Muhafiz | null;
  isOpen: boolean;
  onClose: () => void;
  canManage?: boolean;
  onEditClick: (muhafiz: Muhafiz) => void;
  onDeleteClick: (muhafiz: Muhafiz) => void;
  onImpersonateClick: (muhafiz: Muhafiz) => void;
  onResendVerification?: (email: string) => void;
  isResending?: boolean;
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

function formatWhatsApp(phone: string): string {
  let cleaned = phone.replace(/\D/g, "");
  if (cleaned.startsWith("0")) cleaned = "62" + cleaned.substring(1);
  return `https://wa.me/${cleaned}`;
}

function renderRoleBadge(peran: string) {
  switch (peran) {
    case "UTAMA":
      return (
        <Badge className="bg-emerald-600 hover:bg-emerald-600 text-white border-0 text-[10px] px-1.5 py-0">
          Utama
        </Badge>
      );
    case "PENDAMPING":
      return (
        <Badge variant="secondary" className="bg-blue-100 text-blue-800 dark:bg-blue-950/50 dark:text-blue-300 text-[10px] px-1.5 py-0">
          Pendamping
        </Badge>
      );
    case "PENGGANTI":
      return (
        <Badge variant="outline" className="bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 border-amber-300 text-[10px] px-1.5 py-0">
          Pengganti
        </Badge>
      );
    default:
      return <Badge variant="outline" className="text-[10px]">{peran}</Badge>;
  }
}

export function MuhafizDetailDrawer({
  muhafiz,
  isOpen,
  onClose,
  canManage = false,
  onEditClick,
  onDeleteClick,
  onImpersonateClick,
  onResendVerification,
  isResending = false,
}: MuhafizDetailDrawerProps) {
  const labelHalaqah = useTerminology("HALAQAH");
  if (!muhafiz) return null;

  const assignments = muhafiz.halaqah_assignments ?? [];
  const joinedDate = muhafiz.created_at
    ? new Date(muhafiz.created_at).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "-";

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="w-full sm:max-w-[460px] p-0 flex flex-col gap-0">
        <SheetHeader className="p-5 pb-4 border-b bg-card shrink-0 pr-12">
          <div className="flex items-start gap-3">
            <div className="h-11 w-11 rounded-full bg-primary/10 text-primary flex items-center justify-center font-semibold text-sm shrink-0">
              {getInitials(muhafiz.name)}
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <SheetTitle className="text-base sm:text-lg font-bold text-left leading-tight">
                  {muhafiz.name}
                </SheetTitle>
                {!muhafiz.is_verified ? (
                  <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-900/50 text-[10px]">
                    Belum Verifikasi
                  </Badge>
                ) : muhafiz.status === "INACTIVE" || muhafiz.status === "SUSPENDED" ? (
                  <Badge variant="destructive" className="text-[10px]">
                    {muhafiz.status === "SUSPENDED" ? "Ditangguhkan" : "Nonaktif"}
                  </Badge>
                ) : (
                  <Badge variant="secondary" className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400 text-[10px]">
                    Aktif
                  </Badge>
                )}
              </div>
              <SheetDescription className="text-xs text-left truncate">
                {muhafiz.email}
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Contact & Info */}
          <div className="rounded-lg border bg-card divide-y">
            <div className="px-4 py-2.5 bg-muted/30">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-foreground">
                Informasi Akun
              </h4>
            </div>
            <div className="px-4 py-2.5 flex items-center justify-between gap-4 text-sm">
              <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5" /> Email
              </span>
              <span className="text-xs font-medium text-foreground truncate">{muhafiz.email}</span>
            </div>
            <div className="px-4 py-2.5 flex items-center justify-between gap-4 text-sm">
              <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5" /> Telepon
              </span>
              {muhafiz.nomor_telepon ? (
                <a
                  href={formatWhatsApp(muhafiz.nomor_telepon)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-medium text-primary hover:underline"
                >
                  {muhafiz.nomor_telepon}
                </a>
              ) : (
                <span className="text-xs text-muted-foreground">-</span>
              )}
            </div>
            <div className="px-4 py-2.5 flex items-center justify-between gap-4 text-sm">
              <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" /> Bergabung
              </span>
              <span className="text-xs font-medium text-foreground">{joinedDate}</span>
            </div>
          </div>

          {/* Assigned Halaqah */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-foreground flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-primary" />
                Penugasan <Term code="HALAQAH" /> ({assignments.length})
              </h4>
              <Link
                to="/kepala-muhafidz/halaqah"
                className="text-xs text-primary hover:underline inline-flex items-center gap-1"
              >
                Kelola <ExternalLink className="h-3 w-3" />
              </Link>
            </div>

            {assignments.length === 0 ? (
              <div className="rounded-lg border border-dashed p-4 text-center text-xs text-muted-foreground">
                Belum ditugaskan ke {labelHalaqah.toLowerCase()} manapun.
              </div>
            ) : (
              <div className="divide-y rounded-lg border bg-card">
                {assignments.map((a) => (
                  <div
                    key={a.id_halaqah}
                    className="px-4 py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">
                        {a.name_halaqah}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {a.sesi_ids.length} sesi terjadwal
                      </p>
                    </div>
                    {renderRoleBadge(a.peran)}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Quick Actions */}
          {canManage && (
            <div className="space-y-2 pt-2 border-t">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Aksi Akun
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="justify-start gap-2 h-9 text-xs"
                  onClick={() => {
                    onClose();
                    onEditClick(muhafiz);
                  }}
                >
                  <Pencil className="h-3.5 w-3.5 text-primary" />
                  Edit Profil
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="justify-start gap-2 h-9 text-xs"
                  onClick={() => onImpersonateClick(muhafiz)}
                >
                  <LogIn className="h-3.5 w-3.5 text-primary" />
                  Login Sebagai
                </Button>
                {!muhafiz.is_verified && onResendVerification && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="justify-start gap-2 h-9 text-xs sm:col-span-2"
                    disabled={isResending}
                    onClick={() => onResendVerification(muhafiz.email)}
                  >
                    <Send className="h-3.5 w-3.5 text-primary" />
                    {isResending ? "Mengirim..." : "Kirim Ulang Verifikasi Email"}
                  </Button>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  className="justify-start gap-2 h-9 text-xs text-destructive hover:text-destructive hover:bg-destructive/10 sm:col-span-2"
                  onClick={() => {
                    onClose();
                    onDeleteClick(muhafiz);
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Hapus Akun
                </Button>
              </div>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
