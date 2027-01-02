import { ArrowLeft, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SettingItem, type SettingItemProps } from "./SettingItem";
import { SettingsSectionCard } from "./SettingsSectionCard";
import { matchesSettingsSearch } from "../utils/settings-hub.utils";

interface SesiSectionProps {
  isImpersonating: boolean;
  backLabel?: string;
  searchQuery: string;
  onBackToSuperadmin: () => void;
  onLogoutClick: () => void;
}

interface FilterableSettingItem extends SettingItemProps {
  id: string;
  keywords: string;
  visible: boolean;
}

export function SesiSection({
  isImpersonating,
  backLabel = "Kembali ke Admin",
  searchQuery,
  onBackToSuperadmin,
  onLogoutClick,
}: SesiSectionProps) {
  const items: FilterableSettingItem[] = [
    {
      id: "back-admin",
      icon: <ArrowLeft className="h-4 w-4 text-blue-700 dark:text-blue-300" />,
      title: backLabel,
      description: "Keluar dari mode impersonasi dan kembali ke akun asli Anda",
      keywords:
        "kembali ke admin superadmin impersonasi sesi switch user keluar mode penyamaran",
      className: "bg-blue-50/60 dark:bg-blue-950/20",
      action: (
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={onBackToSuperadmin}
          className="cursor-pointer border-blue-300 bg-background text-blue-900 hover:bg-blue-100/70 dark:border-blue-700 dark:text-blue-100 dark:hover:bg-blue-900/40 whitespace-nowrap"
        >
          {backLabel}
        </Button>
      ),
      visible: isImpersonating,
    },
    {
      id: "logout",
      icon: <LogOut className="h-4 w-4" />,
      title: "Keluar Aplikasi",
      description:
        "Akhiri sesi aktif pada perangkat ini sebelum meninggalkan ruang kerja.",
      keywords:
        "keluar aplikasi logout log-out keluar sistem akhiri sesi sign out",
      destructive: true,
      action: (
        <Button
          type="button"
          size="sm"
          variant="destructive"
          onClick={onLogoutClick}
          className="cursor-pointer"
        >
          Keluar
        </Button>
      ),
      visible: true,
    },
  ];

  const visibleItems = items.filter(
    (item) => item.visible && matchesSettingsSearch(item, searchQuery)
  );

  if (visibleItems.length === 0) return null;

  return (
    <SettingsSectionCard title="Sesi & Akses">
      {visibleItems.map(({ id, keywords: _kw, visible: _v, ...itemProps }) => (
        <SettingItem key={id} {...itemProps} />
      ))}
    </SettingsSectionCard>
  );
}
