import { Building2, Palette, Shield } from "lucide-react";
import { Role } from "@/types/domain/enums";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { SettingItem } from "./SettingItem";
import { useTerminology } from "@/hooks/useTerminology";
import { getInitials } from "@/features/profil/utils/format-initials";
import type { AuthUser } from "@/types/domain/auth";

interface AkunSectionProps {
  user: AuthUser | null;
  isKepala: boolean;
  searchQuery: string;
  onNavigate: (path: string) => void;
}

export function AkunSection({
  user,
  isKepala,
  searchQuery,
  onNavigate,
}: AkunSectionProps) {
  const labelSekolah = useTerminology("SEKOLAH");
  const q = searchQuery.toLowerCase().trim();
  const avatarUrl = user?.foto_url || user?.foto || user?.avatarUrl || undefined;
  const isAdminOrSuperadmin =
    user?.role === Role.SUPERADMIN || user?.role === Role.ADMIN;

  const items = [
    {
      id: "profil-saya",
      icon: (
        <Avatar className="h-8 w-8">
          <AvatarImage
            src={avatarUrl}
            alt={user?.name || "Profil"}
            className="object-cover"
          />
          <AvatarFallback className="text-xs font-bold">
            {getInitials(user?.name)}
          </AvatarFallback>
        </Avatar>
      ),
      title: "Profil Saya",
      description: "Lihat dan perbarui informasi pribadi Anda",
      actionLabel: "Kelola Akun",
      onClick: () =>
        onNavigate(
          user?.role === "SUPERADMIN"
            ? "/superadmin/profil"
            : isKepala
            ? "/kepala-muhafidz/profil"
            : "/muhafidz/profil"
        ),
      keywords: `profil saya akun user nama email ${user?.name?.toLowerCase() ?? ""}`,
      visible: true,
    },
    {
      id: "profil-sekolah",
      icon: <Building2 className="h-4 w-4" />,
      title: `Profil ${labelSekolah}`,
      description: `Kelola informasi dan alamat ${labelSekolah.toLowerCase()} Anda`,
      onClick: () => onNavigate("/kepala-muhafidz/profil-sekolah"),
      keywords: `profil sekolah lembaga npsn yayasan alamat kontak logo kop surat mudir ${labelSekolah.toLowerCase()}`,
      visible: isKepala,
    },
    {
      id: "branding-tema",
      icon: <Palette className="h-4 w-4" />,
      title: "Branding & Tema",
      description: "Kustomisasi logo, warna tema, dan identitas aplikasi",
      onClick: () =>
        onNavigate(
          user?.role === Role.SUPERADMIN
            ? "/superadmin/settings/brand"
            : "/kepala-muhafidz/settings/brand"
        ),
      keywords: "branding tema warna logo favicon white-label tampilan aplikasi",
      visible: isAdminOrSuperadmin,
    },
    {
      id: "kelola-roles",
      icon: <Shield className="h-4 w-4" />,
      title: "Kelola Role & Perizinan",
      description: "Atur peran pengguna dan konfigurasi matriks permissions",
      onClick: () => onNavigate("/kepala-muhafidz/settings/roles"),
      keywords: "role permissions izin hak akses pengguna custom role matriks",
      visible: isAdminOrSuperadmin,
    },
  ].filter((item) => {
    if (!item.visible) return false;
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.keywords.toLowerCase().includes(q)
    );
  });

  if (items.length === 0) return null;

  return (
    <div className="space-y-2">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground px-1">
        1. Akun & Profil
      </h3>
      <Card className="p-0">
        <CardContent className="p-0 divide-y">
          {items.map((item) => (
            <SettingItem key={item.id} {...item} />
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
