import { Info, Shield, Sun, Trash2, Wifi } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { SettingItem, type SettingItemProps } from "./SettingItem";
import { SettingsSectionCard } from "./SettingsSectionCard";
import { ThemeSegmentedControl } from "./ThemeSegmentedControl";
import { OfflineStatusBadge } from "./OfflineStatusBadge";
import { useTerminology } from "@/hooks/useTerminology";
import { matchesSettingsSearch } from "../utils/settings-hub.utils";

export type PreferensiSectionMode =
  | "MUHAFIZ_PREF"
  | "MUHAFIZ_PANDUAN"
  | "PREF_PEMULIHAN"
  | "KOORD_PREF";

interface PreferensiSectionProps {
  mode: PreferensiSectionMode;
  basePath: string;
  isSuperadmin?: boolean;
  isPlatformSuperadmin?: boolean;
  searchQuery: string;
  onNavigate: (path: string) => void;
}

interface FilterableSettingItem extends SettingItemProps {
  id: string;
  keywords: string;
}

export function PreferensiSection({
  mode,
  basePath,
  isSuperadmin = false,
  isPlatformSuperadmin = false,
  searchQuery,
  onNavigate,
}: PreferensiSectionProps) {
  const labelSantri = useTerminology("SANTRI");
  const labelMuhafiz = useTerminology("MUHAFIZ");
  const labelHalaqah = useTerminology("HALAQAH");

  const configByMode: Record<
    PreferensiSectionMode,
    { title: string; showCount?: boolean; items: FilterableSettingItem[] }
  > = {
    MUHAFIZ_PREF: {
      title: "Preferensi & Perangkat",
      showCount: true,
      items: [
        {
          id: "tampilan-aplikasi",
          icon: <Sun className="h-4 w-4" />,
          title: "Tampilan Aplikasi",
          description:
            "Pilih tema nyaman untuk kelas siang atau murajaah malam",
          stackedActionOnMobile: true,
          action: (
            <ThemeSegmentedControl
              options={["light", "dark", "system"]}
              fullWidthOnMobile
            />
          ),
          keywords: "tampilan tema mode terang gelap sistem dark light",
        },
        {
          id: "mode-offline",
          icon: <Wifi className="h-4 w-4" />,
          title: "Mode Offline & Sinkronisasi",
          description:
            "Simpan draf setoran saat sinyal lemah, otomatis sinkron saat online",
          action: <OfflineStatusBadge />,
          keywords: "offline sinkronisasi sync pwa jaringan antrean",
        },
      ],
    },
    MUHAFIZ_PANDUAN: {
      title: "Panduan & Kepatuhan",
      showCount: true,
      items: [
        {
          id: "info-sop-muhafiz",
          icon: <Info className="h-4 w-4" />,
          title: "Informasi & SOP Ma'had",
          description: "Pedoman penggunaan dan tata tertib halaqah",
          badge: (
            <Badge
              variant="outline"
              className="text-[11px] font-medium px-2 py-0 bg-muted text-foreground/80 border-border"
            >
              Hanya Baca
            </Badge>
          ),
          onClick: () => onNavigate("/muhafidz/settings/info"),
          keywords: "informasi sop panduan pedoman tata tertib halaqah hanya baca",
        },
        {
          id: "privasi-muhafiz",
          icon: <Shield className="h-4 w-4" />,
          title: "Privasi & Perlindungan Data",
          description: `Kebijakan UU PDP & persetujuan wali ${labelSantri.toLowerCase()}`,
          badge: (
            <Badge
              variant="outline"
              className="text-[11px] font-medium px-2 py-0 bg-muted text-foreground/80 border-border"
            >
              UU PDP
            </Badge>
          ),
          onClick: () => onNavigate("/muhafidz/privacy"),
          keywords: `privasi perlindungan data uu pdp consent wali ${labelSantri.toLowerCase()}`,
        },
      ],
    },
    PREF_PEMULIHAN: {
      title: "Preferensi & Pemulihan",
      items: [
        {
          id: "tampilan-aplikasi",
          icon: <Sun className="h-4 w-4" />,
          title: "Tampilan Aplikasi",
          description: "Mode terang, gelap, atau mengikuti tema perangkat",
          stackedActionOnMobile: true,
          action: (
            <ThemeSegmentedControl
              options={["light", "dark", "system"]}
              fullWidthOnMobile
            />
          ),
          keywords: "tampilan tema mode terang gelap sistem dark light",
        },
        {
          id: "info-sop",
          icon: <Info className="h-4 w-4" />,
          title: "Informasi & SOP",
          description: isSuperadmin
            ? "Pedoman operasional & dokumentasi sistem"
            : "Pedoman penggunaan & peraturan ma'had",
          onClick: () => onNavigate(`${basePath}/info`),
          keywords:
            "informasi sop pedoman buku panduan peraturan ma'had dokumentasi",
        },
        {
          id: "trash",
          icon: <Trash2 className="h-4 w-4" />,
          title: "Tempat Sampah",
          description: isPlatformSuperadmin
            ? "Pulihkan tenant, sekolah, atau data terhapus"
            : isSuperadmin
              ? "Pulihkan sekolah atau data tenant terhapus"
              : `Pulihkan data ${labelMuhafiz.toLowerCase()}, ${labelHalaqah.toLowerCase()}, atau ${labelSantri.toLowerCase()}`,
          onClick: () => onNavigate(`${basePath}/trash`),
          keywords: `tempat sampah recycle bin pulihkan data hapus ${labelMuhafiz.toLowerCase()} ${labelHalaqah.toLowerCase()} ${labelSantri.toLowerCase()}`,
        },
      ],
    },
    KOORD_PREF: {
      title: "Preferensi Aplikasi",
      items: [
        {
          id: "tampilan-aplikasi",
          icon: <Sun className="h-4 w-4" />,
          title: "Tampilan Aplikasi",
          description: "Mode terang, gelap, atau mengikuti tema perangkat",
          stackedActionOnMobile: true,
          action: (
            <ThemeSegmentedControl
              options={["light", "dark", "system"]}
              fullWidthOnMobile
            />
          ),
          keywords: "tampilan tema mode terang gelap sistem dark light",
        },
        {
          id: "sinkronisasi-offline",
          icon: <Wifi className="h-4 w-4" />,
          title: "Sinkronisasi Offline",
          description: "Status antrean data & cache PWA perangkat",
          action: <OfflineStatusBadge />,
          keywords: "offline sinkronisasi sync pwa jaringan antrean",
        },
      ],
    },
  };

  const cfg = configByMode[mode];
  const visibleItems = cfg.items.filter((item) =>
    matchesSettingsSearch(item, searchQuery)
  );

  if (visibleItems.length === 0) return null;

  return (
    <SettingsSectionCard
      title={cfg.title}
      count={cfg.showCount ? visibleItems.length : undefined}
    >
      {visibleItems.map(({ id, keywords: _kw, ...itemProps }) => (
        <SettingItem key={id} {...itemProps} />
      ))}
    </SettingsSectionCard>
  );
}
