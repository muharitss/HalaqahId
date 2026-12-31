import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { StatusTagihan } from "../types";
import { getStatusTagihanMeta } from "../utils/format";

interface StatusTagihanBadgeProps {
  status: StatusTagihan;
  className?: string;
}

export function StatusTagihanBadge({ status, className }: StatusTagihanBadgeProps) {
  const meta = getStatusTagihanMeta(status);
  return (
    <Badge
      variant="outline"
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        meta.className,
        className
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", meta.dotClassName)} aria-hidden />
      <span>{meta.label}</span>
    </Badge>
  );
}
