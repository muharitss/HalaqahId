import { CheckCircle2, AlertTriangle, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { WaConnectionStatus } from "../types";
import { GATEWAY_STATUS_META } from "../utils/waCenterUtils";

interface GatewayStatusBadgeProps {
  status: WaConnectionStatus;
  className?: string;
}

export function GatewayStatusBadge({ status, className }: GatewayStatusBadgeProps) {
  const meta = GATEWAY_STATUS_META[status] ?? GATEWAY_STATUS_META.DISCONNECTED;
  const Icon =
    status === "CONNECTED"
      ? CheckCircle2
      : status === "DEGRADED"
        ? AlertTriangle
        : XCircle;

  return (
    <Badge
      variant="outline"
      className={cn(
        "gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium border",
        meta.className,
        className
      )}
    >
      <span className={cn("h-2 w-2 rounded-full shrink-0", meta.dotClassName)} aria-hidden />
      <Icon className="h-3 w-3 shrink-0" aria-hidden />
      <span>{meta.label}</span>
    </Badge>
  );
}
