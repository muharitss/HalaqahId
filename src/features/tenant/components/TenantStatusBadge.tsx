import { StatusPill } from "@/components/management/ManagementPrimitives";
import type { TenantStatus } from "../types";

export function TenantStatusBadge({ status }: { status: TenantStatus }) {
  switch (status) {
    case "ACTIVE":
      return <StatusPill variant="active" label="Aktif" />;
    case "TRIAL":
      return <StatusPill variant="trial" label="Trial" />;
    case "SUSPENDED":
      return <StatusPill variant="suspended" label="Ditangguhkan" />;
    default:
      return <StatusPill variant="neutral" label={status} />;
  }
}
