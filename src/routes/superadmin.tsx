import { lazy } from "react";
import { type RouteObject } from "react-router-dom";
import { FeatureRouteGuard, PlatformSuperadminGuard } from "./guards";

const SuperadminDashboard = lazy(() =>
  import("@/features/dashboard/pages/superadmin-dashboard").then((m) => ({ default: m.SuperadminDashboard }))
);
const KelolaSekolahPage = lazy(() =>
  import("@/features/sekolah/pages/index")
);
const KelolaUserPage = lazy(() =>
  import("@/features/auth/pages/KelolaUserPage")
);
const KelolaRolePage = lazy(() =>
  import("@/features/role").then((m) => ({ default: m.KelolaRolePage }))
);
const KelolaAuditLogPage = lazy(() =>
  import("@/features/auth/pages/KelolaAuditLogPage")
);
const SuperadminSettingsPage = lazy(() =>
  import("@/features/settings/pages/SuperadminSettingsPage")
);
const SettingsPage = lazy(() =>
  import("@/features/settings/pages/index")
);
const InfoPage = lazy(() =>
  import("@/features/settings/pages/InfoPage")
);
const TrashPage = lazy(() =>
  import("@/features/settings/pages/TrashPage")
);
const TerminologySettingsPage = lazy(() =>
  import("@/features/settings/pages/TerminologySettingsPage")
);
const BrandingSettingsPage = lazy(() =>
  import("@/features/settings/pages/BrandingSettingsPage")
);
const KelolaBlogPage = lazy(() =>
  import("@/features/blog/pages/KelolaBlogPage")
);
const DeveloperPage = lazy(() => import("@/features/ekosistem/pages/DeveloperPage"));

const ProfilPage = lazy(() =>
  import("@/features/profil/pages/UserProfilePage").then((m) => ({ default: m.UserProfilePage }))
);

const KelolaTenantPage = lazy(() =>
  import("@/features/tenant").then((m) => ({ default: m.KelolaTenantPage }))
);
const TenantDetailPage = lazy(() =>
  import("@/features/tenant").then((m) => ({ default: m.TenantDetailPage }))
);
const WaCenterPage = lazy(() => import("@/features/wa-center/pages/WaCenterPage"));
const BukuPenghubungPage = lazy(() =>
  import("@/features/buku-penghubung/pages/BukuPenghubungPage")
);

export const superadminRoutes: RouteObject[] = [
  { path: "/superadmin", element: <SuperadminDashboard /> },
  {
    path: "/superadmin/tenants",
    element: (
      <PlatformSuperadminGuard>
        <KelolaTenantPage />
      </PlatformSuperadminGuard>
    ),
  },
  {
    path: "/superadmin/tenants/:id",
    element: (
      <PlatformSuperadminGuard>
        <TenantDetailPage />
      </PlatformSuperadminGuard>
    ),
  },
  {
    path: "/superadmin/tenants/:id/brand",
    element: (
      <PlatformSuperadminGuard>
        <TenantDetailPage />
      </PlatformSuperadminGuard>
    ),
  },
  { path: "/superadmin/sekolah", element: <KelolaSekolahPage /> },
  { path: "/superadmin/users", element: <KelolaUserPage /> },
  { path: "/superadmin/roles", element: <KelolaRolePage /> },
  { path: "/superadmin/audit-logs", element: <KelolaAuditLogPage /> },
  { path: "/superadmin/profil", element: <ProfilPage /> },
  {
    path: "/superadmin/settings",
    element: <SettingsPage />,
  },
  {
    path: "/superadmin/settings/platform",
    element: (
      <PlatformSuperadminGuard>
        <SuperadminSettingsPage />
      </PlatformSuperadminGuard>
    ),
  },
  { path: "/superadmin/settings/info", element: <InfoPage /> },
  { path: "/superadmin/settings/terminology", element: <TerminologySettingsPage /> },
  { path: "/superadmin/settings/brand", element: <BrandingSettingsPage /> },
  { path: "/superadmin/settings/trash", element: <TrashPage /> },
  {
    path: "/superadmin/blog",
    element: (
      <PlatformSuperadminGuard>
        <FeatureRouteGuard code="BLOG">
          <KelolaBlogPage />
        </FeatureRouteGuard>
      </PlatformSuperadminGuard>
    ),
  },
  { path: "/superadmin/developer", element: <DeveloperPage /> },
  { path: "/superadmin/wa-center", element: <WaCenterPage /> },
  { path: "/superadmin/buku-penghubung", element: <BukuPenghubungPage /> },
];
