import { Badge } from "@/components/ui/badge";
import type { TenantStatus } from "../types";

export function TenantStatusBadge({ status }: { status: TenantStatus }) {
  switch (status) {
    case "ACTIVE":
      return (
        <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30">
          Aktif
        </Badge>
      );
    case "TRIAL":
      return (
        <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30">
          Trial
        </Badge>
      );
    case "SUSPENDED":
      return <Badge variant="destructive">Ditangguhkan</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
}
