import { Card } from "@/components/ui/card";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCalendarAlt } from "@fortawesome/free-solid-svg-icons";
import type { EmptyStateProps as EmptyStatePropsType } from "@/features/setoran/types";

export function EmptyState({ isFilterActive, hasAnyData = false }: EmptyStatePropsType & { hasAnyData?: boolean }) {
  return (
    <Card className="border-dashed flex flex-col items-center justify-center p-16 text-center bg-muted/20">
      <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center mb-4">
        <FontAwesomeIcon icon={faCalendarAlt} className="h-8 w-8 text-muted-foreground/40" />
      </div>
      <h3 className="text-lg font-semibold">Data Tidak Ditemukan</h3>
      <p className="text-sm text-muted-foreground max-w-xs mt-1">
        {isFilterActive || hasAnyData
          ? "Tidak ada setoran untuk periode atau filter yang dipilih."
          : "Belum ada setoran pada periode ini. Coba pilih periode lain atau catat setoran baru."}
      </p>
    </Card>
  );
}
