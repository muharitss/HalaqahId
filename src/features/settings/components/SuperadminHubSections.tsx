import {
  Bot,
  Code2,
  Globe,
  Info,
  Languages,
  LayoutTemplate,
  Palette,
  Settings,
  Shield,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { SettingItem, type SettingItemProps } from "./SettingItem";
import { SettingsSectionCard } from "./SettingsSectionCard";
import { getInitials } from "@/features/profil/utils/format-initials";
import type { AuthUser } from "@/types/domain/auth";
import {
  matchesSettingsSearch,
  type PlatformHealthSummary,
  type SettingsHubRoleVariant,
} from "../utils/settings-hub.utils";

interface SuperadminHubSectionsProps {
  user: AuthUser | null;
  variant: SettingsHubRoleVariant;
  searchQuery: string;
  platformHealth?: PlatformHealthSummary | null;
  redirectsCount?: number;
  onNavigate: (path: string) => void;
}

interface FilterableSettingItem extends SettingItemProps {
  id: string;
  keywords: string;
}

export function SuperadminHubSections({
  user,
  variant,
  searchQuery,
  platformHealth,
  redirectsCount,
  onNavigate,
}: SuperadminHubSectionsProps) {
  if (variant !== "PLATFORM_SUPERADMIN" && variant !== "TENANT_SUPERADMIN") {
    return null;
  }

  const isSearching = searchQuery.trim() !== "";
  const avatarUrl =
    user?.foto_url || user?.foto || user?.avatarUrl || undefined;

  const platformItems: FilterableSettingItem[] = [
    {
      id: "platform-umum",
      icon: <Settings className="h-4 w-4" />,
      title: "Pengaturan Umum & Sistem",
      description:
        "Identitas platform, registrasi tenant mandiri, dan mode maintenance global",
      badge: platformHealth ? (
        platformHealth.isMaintenance ? (
          <Badge
            variant="outline"
            className="text-[11px] font-medium px-2 py-0 border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-300"
          >
            Maintenance
          </Badge>
        ) : (
          <Badge
            variant="outline"
            className="text-[11px] font-medium px-2 py-0 bg-muted text-foreground/80 border-border"
          >
            Normal
          </Badge>
        )
      ) : undefined,
      onClick: () => onNavigate("/superadmin/settings/platform?tab=platform"),
      keywords:
        "pengaturan umum sistem platform maintenance registrasi tenant global",
    },
    {
      id: "platform-integrasi",
      icon: <Bot className="h-4 w-4" />,
      title: "Integrasi & API Eksternal",
      description:
        "OpenAI Tahfidz AI, WhatsApp Gateway (Fonnte/Wablas/Meta), dan SMTP Brevo",
      badge:
        platformHealth && platformHealth.connectedIntegrationsCount > 0 ? (
          <Badge
            variant="outline"
            className="text-[11px] font-medium px-2 py-0 border-transparent bg-sidebar-accent text-sidebar-accent-foreground"
          >
            {platformHealth.connectedIntegrationsCount} Terhubung
          </Badge>
        ) : undefined,
      onClick: () => onNavigate("/superadmin/settings/platform?tab=integrasi"),
      keywords:
        "integrasi api eksternal openai tahfidz ai whatsapp gateway fonnte wablas meta smtp brevo email",
    },
    {
      id: "platform-seo",
      icon: <Globe className="h-4 w-4" />,
      title: "SEO & Redirect URL",
      description:
        "Metadata default, sitemap.xml, robots.txt, dan aturan pengalihan 301/302",
      badge:
        typeof redirectsCount === "number" ? (
          <Badge
            variant="outline"
            className="text-[11px] font-medium px-2 py-0 bg-muted text-foreground/80 border-border tabular-nums"
          >
            {redirectsCount} aturan
          </Badge>
        ) : undefined,
      onClick: () => onNavigate("/superadmin/settings/platform?tab=seo"),
      keywords: "seo redirect url metadata sitemap robots 301 302 pengalihan",
    },
    {
      id: "platform-landing",
      icon: <LayoutTemplate className="h-4 w-4" />,
      title: "Landing Page & Testimoni",
      description:
        "Kelola seksi konten halaman pemasaran publik dan kurasi testimoni lembaga",
      onClick: () => onNavigate("/superadmin/settings/platform?tab=landing"),
      keywords: "landing page cms seksi testimoni pemasaran publik beranda",
    },
    {
      id: "platform-keamanan",
      icon: <Shield className="h-4 w-4" />,
      title: "Keamanan Sistem Global",
      description:
        "Kebijakan password global, rate limit API, dan perlindungan sesi platform",
      onClick: () => onNavigate("/superadmin/settings/platform?tab=keamanan"),
      keywords: "keamanan sistem global password rate limit sesi platform",
    },
  ];

  const governanceItems: FilterableSettingItem[] = [
    ...(variant === "TENANT_SUPERADMIN"
      ? [
          {
            id: "profil-saya-tenant",
            icon: (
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
            ),
            title: "Profil Saya",
            description:
              "Informasi pribadi, foto profil, dan keamanan kata sandi akun Anda",
            onClick: () => onNavigate("/superadmin/profil"),
            keywords: `profil saya akun foto password keamanan ${user?.name?.toLowerCase() ?? ""}`,
          },
        ]
      : []),
    {
      id: "roles",
      icon: <Shield className="h-4 w-4" />,
      title: "Role & Perizinan",
      description:
        variant === "PLATFORM_SUPERADMIN"
          ? "Matriks hak akses RBAC dan definisi peran global platform"
          : "Matriks hak akses RBAC untuk pengguna di tenant Anda",
      onClick: () => onNavigate("/superadmin/roles"),
      keywords: "role perizinan permission rbac hak akses matriks pengguna",
    },
    {
      id: "branding",
      icon: <Palette className="h-4 w-4" />,
      title: "Branding & Tema",
      description:
        variant === "PLATFORM_SUPERADMIN"
          ? "Logo aplikasi, palet warna default, favicon, dan latar login white-label"
          : "Logo aplikasi, warna tema, favicon, dan latar login white-label tenant",
      onClick: () => onNavigate("/superadmin/settings/brand"),
      keywords: "branding tema logo warna favicon white-label login",
    },
    {
      id: "terminology",
      icon: <Languages className="h-4 w-4" />,
      title:
        variant === "PLATFORM_SUPERADMIN"
          ? "Terminologi Sistem"
          : "Terminologi Tenant",
      description:
        variant === "PLATFORM_SUPERADMIN"
          ? "Istilah default Santri, Halaqah, Muhafiz, dan Lembaga pada platform"
          : "Kustomisasi sebutan Santri, Halaqah, Muhafiz, dan Sekolah",
      onClick: () => onNavigate("/superadmin/settings/terminology"),
      keywords:
        "terminologi istilah glosarium santri halaqah muhafiz sekolah lembaga",
    },
    {
      id: "developer",
      icon: <Code2 className="h-4 w-4" />,
      title: "Portal Developer & Webhook",
      description:
        variant === "PLATFORM_SUPERADMIN"
          ? "API Client, secret key, batas rate-limit, dan webhook bertanda tangan HMAC"
          : "API Client, secret key, dan webhook integrasi tenant Anda",
      onClick: () => onNavigate("/superadmin/developer"),
      keywords: "developer portal api client secret key webhook hmac integrasi",
    },
  ];

  const visiblePlatform =
    variant === "PLATFORM_SUPERADMIN"
      ? platformItems.filter((item) => matchesSettingsSearch(item, searchQuery))
      : [];

  const visibleGovernance = governanceItems.filter((item) =>
    matchesSettingsSearch(item, searchQuery)
  );

  if (
    variant === "PLATFORM_SUPERADMIN" &&
    visiblePlatform.length === 0 &&
    visibleGovernance.length === 0
  ) {
    return null;
  }

  if (
    variant === "TENANT_SUPERADMIN" &&
    visibleGovernance.length === 0 &&
    isSearching
  ) {
    return null;
  }

  return (
    <div className="space-y-5">
      {variant === "TENANT_SUPERADMIN" && !isSearching && (
        <div
          role="note"
          className="flex items-start gap-2.5 rounded-xl border bg-muted/60 px-4 py-3 text-xs text-foreground/80"
        >
          <Info className="h-4 w-4 shrink-0 text-muted-foreground mt-0.5" />
          <p className="max-w-[65ch] leading-relaxed">
            Pengaturan sistem global hanya tersedia untuk Platform Superadmin.
            Anda melihat pengaturan tingkat tenant Anda.
          </p>
        </div>
      )}

      {visiblePlatform.length > 0 && (
        <SettingsSectionCard
          title="Konfigurasi Platform Global"
          count={visiblePlatform.length}
          headerBadge={
            <Badge
              variant="outline"
              className="text-[11px] font-medium px-2 py-0 bg-muted text-foreground/80 border-border"
            >
              Khusus Platform
            </Badge>
          }
        >
          {visiblePlatform.map(({ id, keywords: _kw, ...itemProps }) => (
            <SettingItem key={id} {...itemProps} />
          ))}
        </SettingsSectionCard>
      )}

      {visibleGovernance.length > 0 && (
        <SettingsSectionCard
          title={
            variant === "PLATFORM_SUPERADMIN"
              ? "Tata Kelola & Identitas"
              : "Tata Kelola & Identitas Tenant"
          }
          count={visibleGovernance.length}
        >
          {visibleGovernance.map(({ id, keywords: _kw, ...itemProps }) => (
            <SettingItem key={id} {...itemProps} />
          ))}
        </SettingsSectionCard>
      )}
    </div>
  );
}
