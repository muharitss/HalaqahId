import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { QuickTagOption } from "../types";
import { getTagTone } from "../utils/bukuPenghubungUtils";

interface TagAdabChipProps {
  label: string;
  tone?: "POSITIF" | "PERHATIAN";
  catalog?: QuickTagOption[];
  className?: string;
}

export function TagAdabChip({ label, tone, catalog, className }: TagAdabChipProps) {
  const resolvedTone = tone ?? getTagTone(label, catalog);
  return (
    <Badge
      variant="outline"
      className={cn(
        "rounded-full px-2.5 py-0.5 text-xs font-medium border",
        resolvedTone === "POSITIF"
          ? "bg-[#e2f6d4] text-[#336400] border-[#cceab8]"
          : "bg-[#fef3c7] text-[#92400e] border-[#fde68a]",
        className
      )}
    >
      {label}
    </Badge>
  );
}
