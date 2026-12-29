import { Building2, Languages, Lock, Palette, Shield } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { SettingItem, type SettingItemProps } from "./SettingItem";
import { SettingsSectionCard } from "./SettingsSectionCard";
import { useTerminology } from "@/hooks/useTerminology";
import { getInitials } from "@/features/profil/utils/format-initials";
import { useProfilSekolahQuery } from "@/features/sekolah/api/queries/useProfilSekolahQuery";
import { calculateSekolahCompleteness } from "@/features/sekolah/utils/sekolah.utils";
import type { AuthUser } from "@/types/domain/auth";
import {
  matchesSettingsSearch,
  type SettingsHubRoleVariant,
} from "../utils/settings-hub.utils";

interface AkunSectionProps {
  user: AuthUser | null;
  variant: SettingsHubRoleVariant;
  searchQuery: string;
  onNavigate: (path: string) => void;
}

interface FilterableSettingItem extends SettingItemProps {
  id: string;
  keywords: string;
  visible: boolean;
}

export function AkunSection({
  user,
  variant,
  searchQuery,
  onNavigate,
}: AkunSectionProps) {
  const labelSekolah = useTerminology("SEKOLAH");
  const labelSantri = useTerminology("SANTRI");
  const labelHalaqah = useTerminology("HALAQAH");
  const labelMuhafiz = useTerminology("MUHAFIZ");

  const { data: sekolah } = useProfilSekolahQuery();
  const completeness =
    variant === "ADMIN" && sekolah
      ? calculateSekolahCompleteness(sekolah)
      : null;

  const avatarUrl =
    user?.foto_url || user?.foto || user?.avatarUrl || undefined;

  if (variant === "PLATFORM_SUPERADMIN" || variant === "TENANT_SUPERADMIN") {
    return null;
  }

  const avatarNode = (
    <Avatar className="h-9 w-9">
      <AvatarImage
        src={avatarUrl}
        alt={user?.name || "Profil"}
        className="object-cover"
      />
      <AvatarFallback className="bg-sidebar-accent text-sidebar-accent-foreground text-xs font-bold">
        {getInitials(user?.name)}
      </AvatarFallback>
    </Avatar>
  );

  const items: FilterableSettingItem[] =
    variant === "MUHAFIZ"
      ? [
          {
            id: "profil-kredensial",
            icon: avatarNode,
            title: "Profil & Kredensial Pengajar",
            description:
              "Nama lengkap, foto profil, spesialisasi tahfidz, dan nomor ijazah/sanad",
            onClick: () => onNavigate("/muhafidz/profil?tab=umum"),
            keywords: `profil saya akun nama foto spesialisasi ijazah sanad kredensial ${user?.name?.toLowerCase() ?? ""}`,
            visible: true,
          },
          {
            id: "keamanan-password",
            icon: <Lock className="h-4 w-4" />,
            title: "Keamanan & Ganti Password",
            description:
              "Perbarui kata sandi dan cek status verifikasi email akun Anda",
            onClick: () => onNavigate("/muhafidz/profil?tab=keamanan"),
            keywords:
              "keamanan password kata sandi verifikasi email ubah sandi akun",
            visible: true,
          },
        ]
      : [
          {
            id: "profil-saya",
            icon: avatarNode,
            title: "Profil Saya",
            description:
              "Data pribadi, foto profil, kredensial pengajar, dan keamanan akun",
            meta: "Kelola Akun",
            onClick: () => onNavigate("/kepala-muhafidz/profil"),
            keywords: `profil saya akun user nama email password kredensial ${user?.name?.toLowerCase() ?? ""}`,
            visible: true,
          },
          {
            id: "profil-sekolah",
            icon: <Building2 className="h-4 w-4" />,
            title: `Profil ${labelSekolah}`,
            description:
              variant === "ADMIN"
                ? "Identitas resmi, logo kop dokumen, zona waktu, mushaf default, dan Display TV"
                : "Kelola profil operasional (email resmi, slug & token khusus Admin)",
            badge:
              variant === "ADMIN" &&
              completeness &&
              completeness.percentage < 100 ? (
                <Badge
                  variant="outline"
                  className="text-[11px] font-medium px-2 py-0 border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-300"
                >
                  {completeness.percentage}% Lengkap
                </Badge>
              ) : variant === "KOORDINATOR_TAHFIZ" ? (
                <Badge
                  variant="outline"
                  className="text-[11px] font-medium px-2 py-0 border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-300"
                >
                  Operasional
                </Badge>
              ) : undefined,
            onClick: () => onNavigate("/kepala-muhafidz/profil-sekolah"),
            keywords: `profil sekolah lembaga npsn yayasan alamat kontak logo kop surat mudir timezone mushaf display tv ${labelSekolah.toLowerCase()}`,
            visible: true,
          },
          {
            id: "branding-tema",
            icon: <Palette className="h-4 w-4" />,
            title: "Branding & Tema",
            description:
              "Logo aplikasi, warna primer, favicon, dan latar login (white-label tenant)",
            badge: (
              <Badge
                variant="outline"
                className="text-[11px] font-medium px-2 py-0 bg-muted text-foreground/80 border-border"
              >
                Khusus Admin
              </Badge>
            ),
            onClick: () => onNavigate("/kepala-muhafidz/settings/brand"),
            keywords:
              "branding tema warna logo favicon white-label tampilan aplikasi",
            visible: variant === "ADMIN",
          },
          {
            id: "terminologi-lembaga",
            icon: <Languages className="h-4 w-4" />,
            title: "Terminologi Lembaga",
            description: `Kustomisasi istilah ${labelSantri}, ${labelHalaqah}, ${labelMuhafiz}, dan ${labelSekolah} di seluruh aplikasi`,
            badge: (
              <Badge
                variant="outline"
                className="text-[11px] font-medium px-2 py-0 bg-muted text-foreground/80 border-border"
              >
                Khusus Admin
              </Badge>
            ),
            onClick: () => onNavigate("/kepala-muhafidz/settings/terminology"),
            keywords: `terminologi lembaga glosarium istilah santri ustadz muhafiz halaqah ${labelSantri.toLowerCase()} ${labelHalaqah.toLowerCase()} ${labelMuhafiz.toLowerCase()}`,
            visible: variant === "ADMIN",
          },
          {
            id: "kelola-roles",
            icon: <Shield className="h-4 w-4" />,
            title: "Kelola Role & Perizinan",
            description:
              "Atur peran pengguna dan konfigurasi matriks permissions lembaga",
            badge: (
              <Badge
                variant="outline"
                className="text-[11px] font-medium px-2 py-0 bg-muted text-foreground/80 border-border"
              >
                Khusus Admin
              </Badge>
            ),
            onClick: () => onNavigate("/kepala-muhafidz/settings/roles"),
            keywords:
              "role permissions izin hak akses pengguna custom role matriks rbac",
            visible: variant === "ADMIN",
          },
        ];

  const visibleItems = items.filter(
    (item) => item.visible && matchesSettingsSearch(item, searchQuery)
  );

  if (visibleItems.length === 0) return null;

  const sectionTitle =
    variant === "MUHAFIZ" ? "Akun & Keamanan" : "Akun & Identitas Lembaga";

  return (
    <SettingsSectionCard title={sectionTitle} count={visibleItems.length}>
      {visibleItems.map(({ id, keywords: _kw, visible: _v, ...itemProps }) => (
        <SettingItem key={id} {...itemProps} />
      ))}
    </SettingsSectionCard>
  );
}
