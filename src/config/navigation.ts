import { isKepalaRole, Role } from "@/types/domain/enums";
import {
  LayoutDashboard,
  Users,
  BookOpen,
  ClipboardCheck,
  UserCheck,
  Clock,
  Trophy,
  Bot,
  Building2,
  Layers,
  Sliders,
  Target,
  GraduationCap,
  Trash2,
  Info,
  ShieldCheck,
  FileText,
  BookMarked,
  CalendarDays,
  FileSpreadsheet,
  Award,
  GitBranch,
  Megaphone,
  CalendarOff,
  CreditCard,
  ShieldAlert,
  Globe,
  Map,
  Languages,
  Palette,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  label: string;
  termCode?: "SANTRI" | "HALAQAH" | "MUHAFIZ" | "SEKOLAH";
  termPrefix?: string;
  path: string;
  icon: LucideIcon;
  featureCode?: string;
  permission?: string | string[];
  platformSuperadminOnly?: boolean;
}

export interface NavGroup {
  id: string;
  title: string;
  defaultOpen?: boolean;
  items: NavItem[];
}

export function getNavigationGroups(
  role?: Role,
  options?: { isPlatformSuperadmin?: boolean }
): NavGroup[] {
  if (role === Role.SUPERADMIN) {
    const groups: NavGroup[] = [
      {
        id: "platform-main",
        title: "Platform Utama",
        defaultOpen: true,
        items: [
          { label: "Dashboard", path: "/superadmin", icon: LayoutDashboard },
          { label: "Kelola Tenant", path: "/superadmin/tenants", icon: Globe, platformSuperadminOnly: true },
          { label: "Kelola Sekolah", termCode: "SEKOLAH", termPrefix: "Kelola ", path: "/superadmin/sekolah", icon: Building2 },
          { label: "Kelola Pengguna", path: "/superadmin/users", icon: Users, permission: "user.manage" },
          { label: "Kelola Blog", path: "/superadmin/blog", icon: FileText, featureCode: "BLOG", platformSuperadminOnly: true },
          { label: "Audit Logs", path: "/superadmin/audit-logs", icon: Clock },
        ],
      },
      {
        id: "platform-sys",
        title: "Sistem Global",
        defaultOpen: true,
        items: [
          { label: "Role & Permission", path: "/superadmin/roles", icon: ShieldAlert, permission: "user.manage" },
          { label: "Branding & Tema", path: "/superadmin/settings/brand", icon: Palette },
          { label: "Terminologi", path: "/superadmin/settings/terminology", icon: Languages },
          { label: "Tempat Sampah", path: "/superadmin/settings/trash", icon: Trash2 },
          { label: "Pengaturan Platform", path: "/superadmin/settings/platform", icon: ShieldCheck, platformSuperadminOnly: true },
        ],
      },
    ];

    if (options?.isPlatformSuperadmin === false) {
      return groups.map((group) => ({
        ...group,
        items: group.items.filter((item) => !item.platformSuperadminOnly),
      }));
    }

    return groups;
  }

  if (role && isKepalaRole(role)) {
    return [
      {
        id: "kepala-ops",
        title: "Operasional Harian",
        defaultOpen: true,
        items: [
          { label: "Dashboard", path: "/kepala-muhafidz", icon: LayoutDashboard },
          { label: "Absensi Santri", termCode: "SANTRI", termPrefix: "Absensi ", path: "/kepala-muhafidz/absensi", icon: ClipboardCheck },
          { label: "Input Setoran", path: "/kepala-muhafidz/setoran", icon: BookOpen },
          { label: "Lihat Laporan", path: "/kepala-muhafidz/laporan", icon: FileText },
          { label: "Progress Hafalan", path: "/kepala-muhafidz/progress", icon: Map },
          { label: "Leaderboard", path: "/kepala-muhafidz/leaderboard", icon: Trophy },
          { label: "Rapor Santri", termCode: "SANTRI", termPrefix: "Rapor ", path: "/kepala-muhafidz/rapor", icon: FileSpreadsheet },
          { label: "Ijazah Tahfidz", path: "/kepala-muhafidz/ijazah", icon: Award },
          { label: "Silsilah Sanad", path: "/kepala-muhafidz/sanad", icon: GitBranch },
          { label: "Pengumuman", path: "/kepala-muhafidz/pengumuman", icon: Megaphone },
          { label: "Perizinan Santri", termCode: "SANTRI", termPrefix: "Perizinan ", path: "/kepala-muhafidz/izin", icon: CalendarOff },
          { label: "Tahfidz AI", path: "/kepala-muhafidz/tahfidzai", icon: Bot },
        ],
      },
      {
        id: "kepala-kurikulum",
        title: "Kurikulum & Lembaga",
        defaultOpen: true,
        items: [
          { label: "Kelola Muhafiz", termCode: "MUHAFIZ", termPrefix: "Kelola ", path: "/kepala-muhafidz/muhafiz", icon: UserCheck, permission: "user.manage" },
          { label: "Kelola Halaqah", termCode: "HALAQAH", termPrefix: "Kelola ", path: "/kepala-muhafidz/halaqah", icon: Layers },
          { label: "Kelola Sesi", path: "/kepala-muhafidz/sesi", icon: Clock },
          { label: "Program Tahfidz", path: "/kepala-muhafidz/program", icon: BookMarked },
          { label: "Kalender Akademik", path: "/kepala-muhafidz/akademik", icon: CalendarDays },
          { label: "Hari Libur", path: "/kepala-muhafidz/akademik/hari-libur", icon: CalendarOff },
          { label: "Rubrik Penilaian", path: "/kepala-muhafidz/settings/rubrik", icon: ClipboardCheck, featureCode: "RUBRIK" },
          { label: "Kategori Setoran", path: "/kepala-muhafidz/settings/kategori", icon: Layers },
          { label: "Form Setoran", path: "/kepala-muhafidz/settings/form-setoran", icon: Sliders },
          { label: "Target Setoran", path: "/kepala-muhafidz/settings/target", icon: Target, featureCode: "TARGET" },
          { label: "Pengaturan Ujian", path: "/kepala-muhafidz/settings/ujian", icon: GraduationCap, featureCode: "UJIAN" },
        ],
      },
      {
        id: "kepala-sys",
        title: "Lembaga & Sistem",
        defaultOpen: false,
        items: [
          { label: "Profil Sekolah", termCode: "SEKOLAH", termPrefix: "Profil ", path: "/kepala-muhafidz/profil-sekolah", icon: Building2 },
          { label: "Langganan & Kuota", path: "/kepala-muhafidz/subscription", icon: CreditCard },
          { label: "Role & Permission", path: "/kepala-muhafidz/settings/roles", icon: ShieldAlert, permission: "user.manage" },
          ...(role === Role.ADMIN
            ? [
                { label: "Branding & Tema", path: "/kepala-muhafidz/settings/brand", icon: Palette },
                { label: "Terminologi", path: "/kepala-muhafidz/settings/terminology", icon: Languages },
              ]
            : []),
          { label: "Audit Logs", path: "/kepala-muhafidz/audit-logs", icon: Clock },
          { label: "Informasi & SOP", path: "/kepala-muhafidz/settings/info", icon: Info },
          { label: "Tempat Sampah", path: "/kepala-muhafidz/settings/trash", icon: Trash2 },
        ],
      },
    ];
  }

  // MUHAFIZ
  return [
    {
      id: "muhafiz-ops",
      title: "Operasional Harian",
      defaultOpen: true,
      items: [
        { label: "Dashboard", path: "/muhafidz", icon: LayoutDashboard },
        { label: "Absensi Hari Ini", path: "/muhafidz/absensi", icon: ClipboardCheck },
        { label: "Perizinan Santri", termCode: "SANTRI", termPrefix: "Perizinan ", path: "/muhafidz/izin", icon: CalendarOff },
        { label: "Input Setoran", path: "/muhafidz/setoran", icon: BookOpen },
        { label: "Kelola Santri", termCode: "SANTRI", termPrefix: "Kelola ", path: "/muhafidz/santri", icon: Users },
        { label: "Progres Santri", termCode: "SANTRI", termPrefix: "Progres ", path: "/muhafidz/progres", icon: GraduationCap },
        { label: "Peta Hafalan", path: "/muhafidz/progress-hafalan", icon: Map },
        { label: "Leaderboard", path: "/muhafidz/leaderboard", icon: Trophy },
        { label: "Rapor Santri", termCode: "SANTRI", termPrefix: "Rapor ", path: "/muhafidz/rapor", icon: FileSpreadsheet },
        { label: "Ijazah Tahfidz", path: "/muhafidz/ijazah", icon: Award },
        { label: "Silsilah Sanad", path: "/muhafidz/sanad", icon: GitBranch },
        { label: "Pengumuman", path: "/muhafidz/pengumuman", icon: Megaphone },
        { label: "Tahfidz AI", path: "/muhafidz/tahfidzai", icon: Bot },
      ],
    },
    {
      id: "muhafiz-info",
      title: "Panduan",
      defaultOpen: false,
      items: [
        { label: "Informasi & SOP", path: "/muhafidz/settings/info", icon: Info },
      ],
    },
  ];
}

export function getMobileQuickItems(role?: Role): NavItem[] {
  if (role === Role.SUPERADMIN) {
    return [
      { label: "Dash", path: "/superadmin", icon: LayoutDashboard },
      { label: "Sekolah", termCode: "SEKOLAH", path: "/superadmin/sekolah", icon: Building2 },
      { label: "Pengguna", path: "/superadmin/users", icon: Users, permission: "user.manage" },
      { label: "Audit", path: "/superadmin/audit-logs", icon: Clock },
    ];
  }
  if (role && isKepalaRole(role)) {
    return [
      { label: "Dash", path: "/kepala-muhafidz", icon: LayoutDashboard },
      { label: "Muhafiz", termCode: "MUHAFIZ", path: "/kepala-muhafidz/muhafiz", icon: UserCheck, permission: "user.manage" },
      { label: "Halaqah", termCode: "HALAQAH", path: "/kepala-muhafidz/halaqah", icon: Layers },
      { label: "Setoran", path: "/kepala-muhafidz/setoran", icon: BookOpen },
    ];
  }
  return [
    { label: "Dash", path: "/muhafidz", icon: LayoutDashboard },
    { label: "Absen", path: "/muhafidz/absensi", icon: ClipboardCheck },
    { label: "Setoran", path: "/muhafidz/setoran", icon: BookOpen },
    { label: "Santri", termCode: "SANTRI", path: "/muhafidz/santri", icon: Users },
  ];
}

export function getSettingsPath(role?: Role): string {
  if (role === Role.SUPERADMIN) return "/superadmin/settings";
  if (role && isKepalaRole(role)) return "/kepala-muhafidz/settings";
  return "/muhafidz/settings";
}

export function getProfilePath(role?: Role): string {
  if (role === Role.SUPERADMIN) return "/superadmin/profil";
  if (role && isKepalaRole(role)) return "/kepala-muhafidz/profil";
  return "/muhafidz/profil";
}
