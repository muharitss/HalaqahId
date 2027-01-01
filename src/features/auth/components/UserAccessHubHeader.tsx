import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { ManagementSegmentedBar } from "@/components/management/ManagementPrimitives";

interface UserAccessHubHeaderProps {
  activeTab: "users" | "roles";
  subtitle: string;
  usersCount?: number;
  rolesCount?: number;
  actions?: ReactNode;
}

export function UserAccessHubHeader({
  activeTab,
  subtitle,
  usersCount,
  rolesCount,
  actions,
}: UserAccessHubHeaderProps) {
  const navigate = useNavigate();

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Pengguna &amp; Akses
          </h1>
          <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>
        </div>

        {actions && (
          <div className="flex items-center gap-2 shrink-0">{actions}</div>
        )}
      </div>

      <ManagementSegmentedBar
        ariaLabel="Navigasi Pengguna & Akses"
        value={activeTab}
        onChange={(tab) => {
          if (tab === "users") navigate("/superadmin/users");
          else navigate("/superadmin/roles");
        }}
        items={[
          {
            value: "users",
            label: "Daftar Pengguna",
            count: usersCount,
          },
          {
            value: "roles",
            label: "Role & Hak Akses RBAC",
            count: rolesCount,
          },
        ]}
      />
    </div>
  );
}
