import {
  ArrowRight,
  Building2,
  Calendar,
  Hash,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Trash2,
  User,
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { StatusPill } from "@/components/management/ManagementPrimitives";
import {
  type SekolahWithCount,
  JENIS_LEMBAGA_LABEL,
} from "@/types/domain/sekolah";

interface SekolahDetailDrawerProps {
  sekolah: SekolahWithCount | null;
  tenantInfo?: { nama_tenant: string; slug: string } | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: (sekolah: SekolahWithCount) => void;
  onDelete: (sekolah: SekolahWithCount) => void;
  onNavigateTenant?: (tenantId: number) => void;
}

export function SekolahDetailDrawer({
  sekolah,
  tenantInfo,
  open,
  onOpenChange,
  onEdit,
  onDelete,
  onNavigateTenant,
}: SekolahDetailDrawerProps) {
  if (!sekolah) return null;

  const lokasi = [sekolah.kota, sekolah.provinsi].filter(Boolean).join(", ");
  const createdDate = new Date(sekolah.created_at);
  const terdaftar = Number.isNaN(createdDate.getTime())
    ? "-"
    : createdDate.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });

  const jenisLabel = sekolah.jenis_lembaga
    ? (JENIS_LEMBAGA_LABEL[sekolah.jenis_lembaga] ?? sekolah.jenis_lembaga)
    : null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-[540px] flex flex-col p-0 gap-0 border-l border-border"
      >
        {/* Header */}
        <SheetHeader className="p-6 pb-4 pr-12 border-b border-border shrink-0">
          <div className="flex items-start gap-3">
            <div className="h-11 w-11 rounded-xl bg-sidebar-accent border border-primary/20 flex items-center justify-center text-sidebar-accent-foreground font-bold text-sm shrink-0 overflow-hidden">
              {sekolah.logo_url ? (
                <img
                  src={sekolah.logo_url}
                  alt={sekolah.nama_sekolah}
                  className="h-full w-full object-contain bg-white p-0.5"
                />
              ) : (
                <Building2 className="h-5 w-5" />
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <SheetTitle className="text-left text-base font-bold leading-snug">
                {sekolah.nama_sekolah}
              </SheetTitle>
              <SheetDescription className="flex items-center gap-2 flex-wrap text-xs">
                <StatusPill variant="active" label="Aktif" />
                {jenisLabel && <span>{jenisLabel}</span>}
                {sekolah.jenjang && (
                  <>
                    <span>·</span>
                    <span>{sekolah.jenjang}</span>
                  </>
                )}
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Tenant Induk Link Card */}
          {tenantInfo && sekolah.id_tenant && (
            <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/30 px-3.5 py-2.5">
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
                  Tenant Induk
                </p>
                <p className="text-xs font-semibold text-foreground truncate">
                  {tenantInfo.nama_tenant}{" "}
                  <span className="font-mono font-normal text-muted-foreground">
                    ({tenantInfo.slug})
                  </span>
                </p>
              </div>
              {onNavigateTenant && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => onNavigateTenant(sekolah.id_tenant!)}
                  className="h-7 px-2 text-xs text-[#336400] dark:text-emerald-400 gap-1 shrink-0"
                >
                  Lihat Tenant
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>
          )}

          {/* 3-stat strip */}
          <div className="rounded-xl border border-border bg-muted/30 grid grid-cols-3 divide-x divide-border py-3.5">
            <div className="text-center px-2">
              <p className="text-lg font-bold leading-tight tabular-nums">
                {sekolah._count?.santri ?? 0}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">Santri</p>
            </div>
            <div className="text-center px-2">
              <p className="text-lg font-bold leading-tight tabular-nums">
                {sekolah._count?.halaqah ?? 0}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">Halaqah</p>
            </div>
            <div className="text-center px-2">
              <p className="text-lg font-bold leading-tight tabular-nums">
                {sekolah._count?.users ?? 0}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">Pengguna</p>
            </div>
          </div>

          {/* Kontak & Lokasi */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-semibold text-foreground">
              Kontak &amp; Lokasi
            </h4>
            <div className="rounded-xl border border-border bg-muted/25 p-4 space-y-3 text-xs">
              <div className="flex items-start gap-2.5">
                <Mail className="h-3.5 w-3.5 text-muted-foreground mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <p className="text-[11px] text-muted-foreground">Email Sekolah</p>
                  <p className="text-sm font-medium text-foreground break-all">
                    {sekolah.email || "-"}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Phone className="h-3.5 w-3.5 text-muted-foreground mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <p className="text-[11px] text-muted-foreground">
                    WhatsApp / Telepon
                  </p>
                  <p className="text-sm font-medium text-foreground">
                    {sekolah.whatsapp || sekolah.no_telepon || "-"}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <MapPin className="h-3.5 w-3.5 text-muted-foreground mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <p className="text-[11px] text-muted-foreground">Alamat Lengkap</p>
                  <p className="text-sm text-foreground">
                    {sekolah.alamat || lokasi || "-"}
                  </p>
                  {sekolah.alamat && lokasi && (
                    <p className="text-xs text-muted-foreground mt-0.5">{lokasi}</p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Kepemimpinan & Konfigurasi */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-semibold text-foreground">
              Kepemimpinan &amp; Konfigurasi
            </h4>
            <div className="rounded-xl border border-border bg-muted/25 p-4 space-y-3 text-xs">
              <div className="flex items-start gap-2.5">
                <User className="h-3.5 w-3.5 text-muted-foreground mt-0.5 shrink-0" />
                <div>
                  <p className="text-[11px] text-muted-foreground">
                    {sekolah.jabatan_kepala || "Kepala Sekolah / Mudir"}
                  </p>
                  <p className="text-sm font-semibold text-foreground">
                    {sekolah.kepala_sekolah || "Belum diatur"}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Calendar className="h-3.5 w-3.5 text-muted-foreground mt-0.5 shrink-0" />
                <div>
                  <p className="text-[11px] text-muted-foreground">Terdaftar Sejak</p>
                  <p className="text-sm text-foreground">{terdaftar}</p>
                </div>
              </div>
              {sekolah.slug && (
                <div className="flex items-start gap-2.5">
                  <Hash className="h-3.5 w-3.5 text-muted-foreground mt-0.5 shrink-0" />
                  <div>
                    <p className="text-[11px] text-muted-foreground">Slug Sekolah</p>
                    <code className="text-xs font-mono text-foreground">
                      {sekolah.slug}
                    </code>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sticky Footer */}
        <div className="p-4 px-6 border-t border-border bg-card flex items-center justify-between gap-3 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onDelete(sekolah)}
            className="gap-1.5 border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Nonaktifkan
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => onEdit(sekolah)}
            className="flex-1 gap-1.5"
          >
            <Pencil className="h-3.5 w-3.5" />
            Ubah Profil Sekolah
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
