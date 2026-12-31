import { lazy } from "react";
import { type RouteObject } from "react-router-dom";
import { FeatureRouteGuard, ProtectedRoute } from "./guards";
import { Role } from "@/types/domain/enums";

const KepalaMuhafidzDashboard = lazy(() =>
  import("@/features/dashboard/pages/kepala-muhafidz-dashboard").then((m) => ({ default: m.KepalaMuhafidzDashboard }))
);
const KelolaMuhafizPage = lazy(() => import("@/features/muhafiz/pages/index"));
const KelolaHalaqahPage = lazy(() =>
  import("@/features/halaqah/pages/kelola-halaqah-page").then((m) => ({ default: m.KelolaHalaqahPage }))
);
const KelolaSesiPage = lazy(() =>
  import("@/features/halaqah/pages/kelola-sesi-page").then((m) => ({ default: m.KelolaSesiPage }))
);
const KelolaSantriPage = lazy(() =>
  import("@/features/santri/pages/kelola-santri-page").then((m) => ({ default: m.KelolaSantriPage }))
);
const AbsensiPage = lazy(() => import("@/features/absensi/pages/AbsensiPage"));
const KelolaIzinPage = lazy(() =>
  import("@/features/izin").then((m) => ({ default: m.KelolaIzinPage }))
);
const SetoranPage = lazy(() =>
  import("@/features/setoran/pages/input-setoran-page").then((m) => ({ default: m.InputSetoranPage }))
);
const LaporanSetoranPage = lazy(() =>
  import("@/features/setoran/pages/laporan-setoran-page").then((m) => ({ default: m.LaporanSetoranPage }))
);
const MushafPage = lazy(() =>
  import("@/features/setoran/pages/mushaf-page").then((m) => ({ default: m.MushafPage }))
);
const LeaderboardPage = lazy(() =>
  import("@/features/setoran/pages/LeaderboardPage").then((m) => ({ default: m.LeaderboardPage }))
);
const TahfidzAi = lazy(() =>
  import("@/features/tahfidz-ai/components/TahfidzAi").then((m) => ({ default: m.TahfidzAi }))
);
const ProfilSekolahPage = lazy(() => import("@/features/sekolah/pages/ProfilSekolahPage"));
const ProfilMuhafizPage = lazy(() => import("@/features/profil/pages/index"));
const SettingsPage = lazy(() => import("@/features/settings/pages/index"));
const InfoPage = lazy(() => import("@/features/settings/pages/InfoPage"));
const TrashPage = lazy(() => import("@/features/settings/pages/TrashPage"));
const KategoriSettingsPage = lazy(() => import("@/features/settings/pages/KategoriSettingsPage"));
const TargetSettingsPage = lazy(() => import("@/features/settings/pages/TargetSettingsPage"));
const UjianSettingsPage = lazy(() => import("@/features/settings/pages/UjianSettingsPage"));
const FormSetoranSettingsPage = lazy(() => import("@/features/settings/pages/FormSetoranSettingsPage"));
const TerminologySettingsPage = lazy(() =>
  import("@/features/settings/pages/TerminologySettingsPage")
);
const BrandingSettingsPage = lazy(() =>
  import("@/features/settings/pages/BrandingSettingsPage")
);
const KelolaRubrikPage = lazy(() =>
  import("@/features/rubrik").then((m) => ({ default: m.KelolaRubrikPage }))
);
const KelolaRolePage = lazy(() =>
  import("@/features/role").then((m) => ({ default: m.KelolaRolePage }))
);
const ProgressDashboard = lazy(() =>
  import("@/features/progress").then((m) => ({ default: m.ProgressDashboard }))
);
const ProgresSantriPage = lazy(() =>
  import("@/features/santri/pages/progres-santri-page").then((m) => ({ default: m.ProgresSantriPage }))
);
const KalenderAkademikPage = lazy(() =>
  import("@/features/akademik").then((m) => ({ default: m.KalenderAkademikPage }))
);
const HariLiburPage = lazy(() =>
  import("@/features/akademik").then((m) => ({ default: m.HariLiburPage }))
);
const KelolaProgramPage = lazy(() =>
  import("@/features/program").then((m) => ({ default: m.KelolaProgramPage }))
);
const KelolaPengumumanPage = lazy(() =>
  import("@/features/pengumuman").then((m) => ({ default: m.KelolaPengumumanPage }))
);
const KelolaAuditLogPage = lazy(() =>
  import("@/features/auth/pages/KelolaAuditLogPage")
);

// Modul baru dari branch alfin
const MurajaahPage = lazy(() => import("@/features/evaluasi/pages/MurajaahPage"));
const PusatUjianPage = lazy(() => import("@/features/ujian/pages/PusatUjianPage"));
const RaporPage = lazy(() => import("@/features/evaluasi/pages/RaporPage"));
const IjazahPage = lazy(() => import("@/features/evaluasi/pages/IjazahPage"));
const SanadPage = lazy(() => import("@/features/evaluasi/pages/SanadPage"));
const EventPage = lazy(() => import("@/features/ekosistem/pages/EventPage"));
const DokumenPage = lazy(() => import("@/features/ekosistem/pages/DokumenPage"));
const ApprovalsPage = lazy(() => import("@/features/ekosistem/pages/ApprovalsPage"));
const SubscriptionPage = lazy(() => import("@/features/ekosistem/pages/SubscriptionPage"));
const DeveloperPage = lazy(() => import("@/features/ekosistem/pages/DeveloperPage"));
const PrivacyPage = lazy(() => import("@/features/ekosistem/pages/PrivacyPage"));
const PpdbAdminWorkspacePage = lazy(() => import("@/features/ppdb/pages/PpdbAdminWorkspacePage"));
const KeuanganDashboardPage = lazy(() =>
  import("@/features/keuangan/pages/KeuanganDashboardPage")
);
const VerifikasiTransferPage = lazy(() =>
  import("@/features/keuangan/pages/VerifikasiTransferPage")
);
const PengaturanKeuanganPage = lazy(() =>
  import("@/features/keuangan/pages/PengaturanKeuanganPage")
);
const WaCenterPage = lazy(() => import("@/features/wa-center/pages/WaCenterPage"));
const BukuPenghubungPage = lazy(() =>
  import("@/features/buku-penghubung/pages/BukuPenghubungPage")
);

export const kepalaRoutes: RouteObject[] = [
  {
    path: "/kepala-muhafidz",
    element: <KepalaMuhafidzDashboard />,
  },
  {
    path: "/kepala-muhafidz/pengumuman",
    element: <KelolaPengumumanPage />,
  },
  {
    path: "/kepala-muhafidz/akademik",
    element: <KalenderAkademikPage />,
  },
  {
    path: "/kepala-muhafidz/akademik/hari-libur",
    element: <HariLiburPage />,
  },
  {
    path: "/kepala-muhafidz/akademik/program",
    element: <KelolaProgramPage />,
  },
  {
    path: "/kepala-muhafidz/program",
    element: <KelolaProgramPage />,
  },
  {
    path: "/kepala-muhafidz/muhafiz",
    element: (
      <ProtectedRoute allowedRoles={[Role.SUPERADMIN, Role.ADMIN, Role.KOORDINATOR_TAHFIZ]}>
        <KelolaMuhafizPage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/kepala-muhafidz/halaqah",
    element: <KelolaHalaqahPage />,
  },
  {
    path: "/kepala-muhafidz/sesi",
    element: <KelolaSesiPage />,
  },
  {
    path: "/kepala-muhafidz/santri",
    element: <KelolaSantriPage />,
  },
  {
    path: "/kepala-muhafidz/absensi",
    element: <AbsensiPage />,
  },
  {
    path: "/kepala-muhafidz/izin",
    element: <KelolaIzinPage />,
  },
  {
    path: "/kepala-muhafidz/setoran",
    element: <SetoranPage />,
  },
  {
    path: "/kepala-muhafidz/setoran/mushaf",
    element: <MushafPage />,
  },
  {
    path: "/kepala-muhafidz/laporan",
    element: <LaporanSetoranPage />,
  },
  {
    path: "/kepala-muhafidz/leaderboard",
    element: <LeaderboardPage role="admin" />,
  },
  {
    path: "/kepala-muhafidz/progress",
    element: <ProgressDashboard />,
  },
  {
    path: "/kepala-muhafidz/tahfidzai",
    element: <TahfidzAi />,
  },
  {
    path: "/kepala-muhafidz/profil-sekolah",
    element: <ProfilSekolahPage />,
  },
  {
    path: "/kepala-muhafidz/profil",
    element: <ProfilMuhafizPage />,
  },
  {
    path: "/kepala-muhafidz/settings",
    element: <SettingsPage />,
  },
  {
    path: "/kepala-muhafidz/settings/info",
    element: <InfoPage />,
  },
  {
    path: "/kepala-muhafidz/settings/trash",
    element: <TrashPage />,
  },
  {
    path: "/kepala-muhafidz/settings/kategori",
    element: <KategoriSettingsPage />,
  },
  {
    path: "/kepala-muhafidz/settings/target",
    element: (
      <FeatureRouteGuard code="TARGET">
        <TargetSettingsPage />
      </FeatureRouteGuard>
    ),
  },
  {
    path: "/kepala-muhafidz/settings/ujian",
    element: (
      <FeatureRouteGuard code="UJIAN">
        <UjianSettingsPage />
      </FeatureRouteGuard>
    ),
  },
  {
    path: "/kepala-muhafidz/settings/form-setoran",
    element: <FormSetoranSettingsPage />,
  },
  {
    path: "/kepala-muhafidz/settings/terminology",
    element: (
      <ProtectedRoute allowedRoles={[Role.SUPERADMIN, Role.ADMIN]}>
        <TerminologySettingsPage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/kepala-muhafidz/settings/brand",
    element: (
      <ProtectedRoute allowedRoles={[Role.SUPERADMIN, Role.ADMIN]}>
        <BrandingSettingsPage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/kepala-muhafidz/settings/rubrik",
    element: (
      <FeatureRouteGuard code="RUBRIK">
        <KelolaRubrikPage />
      </FeatureRouteGuard>
    ),
  },
  {
    path: "/kepala-muhafidz/settings/roles",
    element: (
      <ProtectedRoute allowedRoles={[Role.SUPERADMIN, Role.ADMIN]}>
        <KelolaRolePage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/kepala-muhafidz/audit-logs",
    element: (
      <ProtectedRoute allowedRoles={[Role.SUPERADMIN, Role.ADMIN, Role.KOORDINATOR_TAHFIZ]}>
        <KelolaAuditLogPage />
      </ProtectedRoute>
    ),
  },

  // Kontrol per-halaqah
  {
    path: "/kepala-muhafidz/halaqah/:halaqahId/absensi",
    element: <AbsensiPage />,
  },
  {
    path: "/kepala-muhafidz/halaqah/:halaqahId/setoran",
    element: <SetoranPage />,
  },
  {
    path: "/kepala-muhafidz/halaqah/:halaqahId/progres",
    element: <ProgresSantriPage />,
  },

  // Evaluasi, Sertifikasi & SaaS (dari branch alfin)
  { path: "/kepala-muhafidz/murajaah", element: <MurajaahPage /> },
  {
    path: "/kepala-muhafidz/ujian",
    element: (
      <FeatureRouteGuard code="UJIAN">
        <PusatUjianPage />
      </FeatureRouteGuard>
    ),
  },
  { path: "/kepala-muhafidz/rapor", element: <RaporPage /> },
  { path: "/kepala-muhafidz/ijazah", element: <IjazahPage /> },
  { path: "/kepala-muhafidz/sanad", element: <SanadPage /> },
  { path: "/kepala-muhafidz/events", element: <EventPage /> },
  { path: "/kepala-muhafidz/dokumen", element: <DokumenPage /> },
  { path: "/kepala-muhafidz/approvals", element: <ApprovalsPage /> },
  { path: "/kepala-muhafidz/subscription", element: <SubscriptionPage /> },
  { path: "/kepala-muhafidz/developer", element: <DeveloperPage /> },
  { path: "/kepala-muhafidz/privacy", element: <PrivacyPage /> },
  { path: "/kepala-muhafidz/ppdb", element: <PpdbAdminWorkspacePage defaultTab="pipeline" /> },
  { path: "/kepala-muhafidz/ppdb/tes-penempatan", element: <PpdbAdminWorkspacePage defaultTab="tes" /> },
  { path: "/kepala-muhafidz/ppdb/kelulusan", element: <PpdbAdminWorkspacePage defaultTab="kelulusan" /> },
  {
    path: "/kepala-muhafidz/keuangan",
    element: (
      <FeatureRouteGuard code="KEUANGAN">
        <KeuanganDashboardPage />
      </FeatureRouteGuard>
    ),
  },
  {
    path: "/kepala-muhafidz/keuangan/verifikasi",
    element: (
      <FeatureRouteGuard code="KEUANGAN">
        <VerifikasiTransferPage />
      </FeatureRouteGuard>
    ),
  },
  {
    path: "/kepala-muhafidz/keuangan/pengaturan",
    element: (
      <FeatureRouteGuard code="KEUANGAN">
        <PengaturanKeuanganPage />
      </FeatureRouteGuard>
    ),
  },
  {
    path: "/kepala-muhafidz/wa-center",
    element: (
      <ProtectedRoute allowedRoles={[Role.SUPERADMIN, Role.ADMIN, Role.KOORDINATOR_TAHFIZ]}>
        <WaCenterPage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/kepala-muhafidz/buku-penghubung",
    element: (
      <ProtectedRoute allowedRoles={[Role.SUPERADMIN, Role.ADMIN, Role.KOORDINATOR_TAHFIZ]}>
        <BukuPenghubungPage />
      </ProtectedRoute>
    ),
  },
];
