import { useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import type { DaftarHalaqahProps, Halaqah } from "@/features/halaqah/types";
import { HalaqahListPanel } from "./HalaqahListPanel";
import { SantriListPanel } from "./SantriListPanel";

export interface ExtendedDaftarHalaqahProps extends DaftarHalaqahProps {
  onRefresh?: () => void;
}

export function DaftarHalaqah({
  halaqahs,
  santriMap,
  isLoading,
  selectedHalaqah,
  onSelectHalaqah,
  onAddSantri,
  onEdit,
  onDelete,
  onMoveSantri,
  onEditSantri,
  onDeleteSantri,
  onManageMuhafiz,
  onRefresh,
}: ExtendedDaftarHalaqahProps) {
  const [internalSelectedHalaqah, setInternalSelectedHalaqah] = useState<Halaqah | null>(null);
  const [showMobileDetail, setShowMobileDetail] = useState(false);

  if (isLoading) {
    return <HalaqahLoadingSkeleton />;
  }

  const activeHalaqah =
    (selectedHalaqah !== undefined && selectedHalaqah !== null
      ? halaqahs.find((h) => h.id_halaqah === selectedHalaqah.id_halaqah) || selectedHalaqah
      : internalSelectedHalaqah) ||
    halaqahs[0] ||
    null;

  const handleSelectHalaqah = (h: Halaqah) => {
    setInternalSelectedHalaqah(h);
    onSelectHalaqah?.(h);
    setShowMobileDetail(true);
  };

  const activeSantriList = activeHalaqah ? santriMap[activeHalaqah.id_halaqah] || [] : [];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <div className={`lg:col-span-5 xl:col-span-4 ${showMobileDetail ? "hidden lg:block" : "block"}`}>
        <HalaqahListPanel
          halaqahs={halaqahs}
          selectedHalaqahId={activeHalaqah?.id_halaqah}
          santriMap={santriMap}
          onSelectHalaqah={handleSelectHalaqah}
          onAddSantri={onAddSantri}
          onEdit={onEdit}
          onDelete={onDelete}
          onManageMuhafiz={onManageMuhafiz}
        />
      </div>

      <div className={`lg:col-span-7 xl:col-span-8 ${showMobileDetail ? "block" : "hidden lg:block"}`}>
        <SantriListPanel
          selectedHalaqah={activeHalaqah}
          santriList={activeSantriList}
          onBackMobile={() => setShowMobileDetail(false)}
          onAddSantri={onAddSantri}
          onEditHalaqah={onEdit}
          onDeleteHalaqah={onDelete}
          onManageMuhafiz={onManageMuhafiz}
          onMoveSantri={onMoveSantri}
          onEditSantri={onEditSantri}
          onDeleteSantri={onDeleteSantri}
          onRefresh={onRefresh}
        />
      </div>
    </div>
  );
}

function HalaqahLoadingSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <div className="lg:col-span-5 xl:col-span-4 space-y-3">
        <Skeleton className="h-9 w-full rounded-lg" />
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-20 w-full rounded-lg" />
        ))}
      </div>
      <div className="lg:col-span-7 xl:col-span-8">
        <Skeleton className="h-96 w-full rounded-lg" />
      </div>
    </div>
  );
}
