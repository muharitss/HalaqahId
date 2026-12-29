import {
  ClipboardCheck,
  GraduationCap,
  Layers,
  Sliders,
  Target,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { SettingItem, type SettingItemProps } from "./SettingItem";
import { SettingsSectionCard } from "./SettingsSectionCard";
import { useTerminology } from "@/hooks/useTerminology";
import { useFeature } from "@/lib/hooks/useFeature";
import { matchesSettingsSearch } from "../utils/settings-hub.utils";

interface KurikulumSectionProps {
  isKepala: boolean;
  searchQuery: string;
  onNavigate: (path: string) => void;
}

interface FilterableSettingItem extends SettingItemProps {
  id: string;
  keywords: string;
  visible: boolean;
}

export function KurikulumSection({
  isKepala,
  searchQuery,
  onNavigate,
}: KurikulumSectionProps) {
  const labelSantri = useTerminology("SANTRI");

  const isTargetEnabled = useFeature("TARGET");
  const isUjianEnabled = useFeature("UJIAN");
  const isRubrikEnabled = useFeature("RUBRIK");

  if (!isKepala) return null;

  const activeBadge = (
    <Badge
      variant="outline"
      className="text-[11px] font-medium px-2 py-0 border-transparent bg-sidebar-accent text-sidebar-accent-foreground"
    >
      Aktif
    </Badge>
  );

  const items: FilterableSettingItem[] = [
    {
      id: "kategori-setoran",
      icon: <Layers className="h-4 w-4" />,
      title: "Kategori Setoran",
      description:
        "Kelola kategori kustom setoran (Ziyadah, Murajaah, Tahsin, Bin-Nazhar)",
      onClick: () => onNavigate("/kepala-muhafidz/settings/kategori"),
      keywords:
        "kategori setoran al-quran ziyadah murajaah bin-nazhar bil-ghaib tahsin jenis hafalan",
      visible: true,
    },
    {
      id: "form-setoran",
      icon: <Sliders className="h-4 w-4" />,
      title: "Form Setoran",
      description:
        "Atur kolom kustom dan kriteria tambahan pada form input setoran",
      onClick: () => onNavigate("/kepala-muhafidz/settings/form-setoran"),
      keywords:
        "form setoran kolom kustom input nilai mutqin catatan ustadz kriteria centang",
      visible: true,
    },
    {
      id: "rubrik-penilaian",
      icon: <ClipboardCheck className="h-4 w-4" />,
      title: "Rubrik Penilaian",
      description:
        "Template kriteria dan bobot penilaian tajwid serta kelancaran terstandar",
      badge: activeBadge,
      onClick: () => onNavigate("/kepala-muhafidz/settings/rubrik"),
      keywords:
        "rubrik penilaian template kriteria bobot tajwid kelancaran standar nilai scoring",
      visible: isRubrikEnabled,
    },
    {
      id: "target-setoran",
      icon: <Target className="h-4 w-4" />,
      title: "Target Setoran",
      description: `Atur target hafalan fleksibel dan jadwal hari aktif halaqah ${labelSantri.toLowerCase()}`,
      badge: activeBadge,
      onClick: () => onNavigate("/kepala-muhafidz/settings/target"),
      keywords: `target setoran fleksibel santri semester tahunan juz halaman mutqin akselerasi ikhtibar ${labelSantri.toLowerCase()}`,
      visible: isTargetEnabled,
    },
    {
      id: "pengaturan-ujian",
      icon: <GraduationCap className="h-4 w-4" />,
      title: "Pengaturan Ujian",
      description:
        "Templat jadwal, kriteria kelulusan, dan rumus penilaian ujian tahfidz",
      badge: activeBadge,
      onClick: () => onNavigate("/kepala-muhafidz/settings/ujian"),
      keywords:
        "pengaturan ujian kriteria kelulusan rumus nilai ikhtibar tasmi akreditasi tahfidz bobot munaqasyah",
      visible: isUjianEnabled,
    },
  ];

  const visibleItems = items.filter(
    (item) => item.visible && matchesSettingsSearch(item, searchQuery)
  );

  if (visibleItems.length === 0) return null;

  return (
    <SettingsSectionCard
      title="Kurikulum & Standar Penilaian"
      count={visibleItems.length}
    >
      {visibleItems.map(({ id, keywords: _kw, visible: _v, ...itemProps }) => (
        <SettingItem key={id} {...itemProps} />
      ))}
    </SettingsSectionCard>
  );
}
