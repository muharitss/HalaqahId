import { useState } from "react";
import {
  Check,
  Code2,
  Copy,
  CreditCard,
  Info,
  Link as LinkIcon,
  Lock,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SettingItem, type SettingItemProps } from "./SettingItem";
import { SettingsSectionCard } from "./SettingsSectionCard";
import { useTerminology } from "@/hooks/useTerminology";
import { useFeature } from "@/lib/hooks/useFeature";
import {
  matchesSettingsSearch,
  type SettingsHubRoleVariant,
} from "../utils/settings-hub.utils";
import { cn } from "@/lib/utils";

interface LayananSectionProps {
  variant: SettingsHubRoleVariant;
  searchQuery: string;
  onNavigate: (path: string) => void;
  onCopyLink: () => Promise<boolean>;
}

interface FilterableSettingItem extends SettingItemProps {
  id: string;
  keywords: string;
  visible: boolean;
}

export function LayananSection({
  variant,
  searchQuery,
  onNavigate,
  onCopyLink,
}: LayananSectionProps) {
  const [isCopied, setIsCopied] = useState(false);

  const labelSantri = useTerminology("SANTRI");
  const labelMuhafiz = useTerminology("MUHAFIZ");
  const labelHalaqah = useTerminology("HALAQAH");
  const isPortalWaliEnabled = useFeature("PORTAL_WALI");

  if (variant !== "ADMIN" && variant !== "KOORDINATOR_TAHFIZ") {
    return null;
  }

  const handleCopy = async () => {
    const copied = await onCopyLink();
    if (!copied) return;
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2500);
  };

  const copyPortalItem: FilterableSettingItem = {
    id: "portal-publik",
    icon: <LinkIcon className="h-4 w-4" />,
    title: "Link Portal Wali Publik",
    description: `Bagikan tautan pantau hafalan & absensi kepada wali ${labelSantri.toLowerCase()} (login OTP)`,
    keywords: `salin link tautan portal publik wali santri dashboard orang tua otp ${labelSantri.toLowerCase()}`,
    action: (
      <Button
        type="button"
        size="sm"
        variant={isCopied ? "outline" : "default"}
        onClick={handleCopy}
        className={cn(
          "cursor-pointer gap-1.5",
          isCopied &&
            "border-sidebar-accent bg-sidebar-accent text-sidebar-accent-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
        )}
      >
        {isCopied ? (
          <Check className="h-3.5 w-3.5" />
        ) : (
          <Copy className="h-3.5 w-3.5" />
        )}
        <span>{isCopied ? "Tersalin!" : "Salin Link"}</span>
      </Button>
    ),
    visible: isPortalWaliEnabled,
  };

  const privacyBadge = (
    <Badge
      variant="outline"
      className="text-[11px] font-medium px-2 py-0 bg-muted text-foreground/80 border-border"
    >
      UU PDP
    </Badge>
  );

  const items: FilterableSettingItem[] =
    variant === "ADMIN"
      ? [
          {
            id: "langganan-kuota",
            icon: <CreditCard className="h-4 w-4" />,
            title: "Langganan & Kuota",
            description: `Paket SaaS aktif, pemakaian kuota ${labelSantri.toLowerCase()}/${labelMuhafiz.toLowerCase()}, dan riwayat tagihan`,
            onClick: () => onNavigate("/kepala-muhafidz/subscription"),
            keywords:
              "langganan kuota subscription billing tagihan invoice paket saas upgrade",
            visible: true,
          },
          {
            id: "portal-developer",
            icon: <Code2 className="h-4 w-4" />,
            title: "Portal Developer & Webhook",
            description:
              "API Client, secret key, dan webhook bertanda tangan HMAC-SHA256",
            onClick: () => onNavigate("/kepala-muhafidz/developer"),
            keywords:
              "developer api client key secret webhook hmac integrasi eksternal",
            visible: true,
          },
          {
            id: "privasi-uu-pdp",
            icon: <Lock className="h-4 w-4" />,
            title: "Privasi & Kepatuhan UU PDP",
            description: `Kebijakan perlindungan data ${labelSantri.toLowerCase()}, consent wali, ekspor & hapus PII`,
            badge: privacyBadge,
            onClick: () => onNavigate("/kepala-muhafidz/privacy"),
            keywords: `privasi uu pdp consent ekspor hapus data pii kepatuhan ${labelSantri.toLowerCase()}`,
            visible: true,
          },
          copyPortalItem,
        ]
      : [
          copyPortalItem,
          {
            id: "privasi-uu-pdp",
            icon: <Lock className="h-4 w-4" />,
            title: "Privasi & Kepatuhan UU PDP",
            description: `Kebijakan data ${labelSantri.toLowerCase()}, consent wali, ekspor & permintaan hapus PII`,
            badge: privacyBadge,
            onClick: () => onNavigate("/kepala-muhafidz/privacy"),
            keywords: `privasi uu pdp consent ekspor hapus data pii kepatuhan ${labelSantri.toLowerCase()}`,
            visible: true,
          },
          {
            id: "langganan-kuota",
            icon: <CreditCard className="h-4 w-4" />,
            title: "Langganan & Kuota",
            description:
              "Lihat status paket aktif & pemakaian kuota lembaga (billing oleh Admin)",
            badge: (
              <Badge
                variant="outline"
                className="text-[11px] font-medium px-2 py-0 bg-muted text-foreground/80 border-border"
              >
                Lihat Saja
              </Badge>
            ),
            onClick: () => onNavigate("/kepala-muhafidz/subscription"),
            keywords: "langganan kuota subscription paket saas lihat saja",
            visible: true,
          },
          {
            id: "info-sop",
            icon: <Info className="h-4 w-4" />,
            title: "Informasi & SOP",
            description: "Pedoman penggunaan aplikasi dan tata tertib ma'had",
            onClick: () => onNavigate("/kepala-muhafidz/settings/info"),
            keywords:
              "informasi sop pedoman buku panduan peraturan ma'had kebijakan",
            visible: true,
          },
          {
            id: "trash",
            icon: <Trash2 className="h-4 w-4" />,
            title: "Tempat Sampah",
            description: `Pulihkan data ${labelMuhafiz.toLowerCase()}, ${labelHalaqah.toLowerCase()}, atau ${labelSantri.toLowerCase()} yang terhapus`,
            onClick: () => onNavigate("/kepala-muhafidz/settings/trash"),
            keywords: `tempat sampah recycle bin pulihkan hapus ${labelMuhafiz.toLowerCase()} ${labelHalaqah.toLowerCase()} ${labelSantri.toLowerCase()}`,
            visible: true,
          },
        ];

  const visibleItems = items.filter(
    (item) => item.visible && matchesSettingsSearch(item, searchQuery)
  );

  if (visibleItems.length === 0) return null;

  const title =
    variant === "ADMIN"
      ? "Layanan, Integrasi & Kepatuhan"
      : "Akses Publik, Kepatuhan & Pemulihan";

  return (
    <SettingsSectionCard title={title} count={visibleItems.length}>
      {visibleItems.map(({ id, keywords: _kw, visible: _v, ...itemProps }) => (
        <SettingItem key={id} {...itemProps} />
      ))}
    </SettingsSectionCard>
  );
}
