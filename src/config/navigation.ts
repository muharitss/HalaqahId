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
  Repeat,
  FileSpreadsheet,
  Award,
  GitBranch,
  Megaphone,
  CalendarOff,
  CalendarHeart,
  FolderArchive,
  CheckSquare,
  CreditCard,
  Code2,
  Shield,
  ShieldAlert,
  Globe,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  label: string;
  termCode?: "SANTRI" | "HALAQAH" | "MUHAFIZ" | "SEKOLAH";
  termPrefix?: string;
  path: string;
  icon: LucideIcon;
}

export interface NavGroup {
  id: string;
  title: string;
  defaultOpen?: boolean;
  items: NavItem[];
}

export function getNavigationGroups(role?: Role | string): NavGroup[] {
  if (role === Role.SUPERADMIN) {
    return [
      {
        id: "platform-main",
        title: "Platform Utama",
        defaultOpen: true,
        items: [
          { label: "Dashboard", path: "/superadmin", icon: LayoutDashboard },
          { label: "Kelola Tenant", path: "/superadmin/tenants", icon: Globe },
          { label: "Kelola Sekolah", termCode: "SEKOLAH", termPrefix: "Kelola ", path: "/superadmin/sekolah", icon: Building2 },
          { label: "Kelola Pengguna", path: "/superadmin/users", icon: Users },
          { label: "Kelola Blog", path: "/superadmin/blog", icon: FileText },
          { label: "Audit Logs", path: "/superadmin/audit-logs", icon: Clock },
        ],
      },
      {
        id: "platform-sys",
        title: "Sistem Global",
        defaultOpen: true,
        items: [
          { label: "Role & Permission", path: "/superadmin/roles", icon: ShieldAlert },
          { label: "API & Webhooks", path: "/superadmin/developer", icon: Code2 },
          { label: "Tempat Sampah", path: "/superadmin/settings/trash", icon: Trash2 },
          { label: "Pengaturan Platform", path: "/superadmin/settings", icon: ShieldCheck },
        ],
      },
    ];
  }

  if (role && isKepalaRole(role)) {
    return [
      {
        id: "kepala-ops",
        title: "Operasional Harian",
        defaultOpen: true,
        items: [
          { label: "Dashboard", path: "/kepala-muhafidz", icon: LayoutDashboard },
          { label: "Absensi Santri", path: "/kepala-muhafidz/absensi", icon: ClipboardCheck },
          { label: "Input Setoran", path: "/kepala-muhafidz/setoran", icon: BookOpen },
          { label: "Lihat Laporan", path: "/kepala-muhafidz/laporan", icon: FileText },
          { label: "Leaderboard", path: "/kepala-muhafidz/leaderboard", icon: Trophy },
          { label: "Murajaah SRS", path: "/kepala-muhafidz/murajaah", icon: Repeat },
          { label: "Rapor Santri", path: "/kepala-muhafidz/rapor", icon: FileSpreadsheet },
          { label: "Ijazah Tahfidz", path: "/kepala-muhafidz/ijazah", icon: Award },
          { label: "Silsilah Sanad", path: "/kepala-muhafidz/sanad", icon: GitBranch },
          { label: "Pengumuman", path: "/kepala-muhafidz/pengumuman", icon: Megaphone },
          { label: "Perizinan Santri", path: "/kepala-muhafidz/izin", icon: CalendarOff },
          { label: "Tahfidz AI", path: "/kepala-muhafidz/tahfidzai", icon: Bot },
        ],
      },
      {
        id: "kepala-kurikulum",
        title: "Kurikulum & Lembaga",
        defaultOpen: true,
        items: [
          { label: "Kelola Muhafiz", termCode: "MUHAFIZ", termPrefix: "Kelola ", path: "/kepala-muhafidz/muhafiz", icon: UserCheck },
          { label: "Kelola Halaqah", termCode: "HALAQAH", termPrefix: "Kelola ", path: "/kepala-muhafidz/halaqah", icon: Layers },
          { label: "Kelola Sesi", path: "/kepala-muhafidz/sesi", icon: Clock },
          { label: "Program & Level", path: "/kepala-muhafidz/program", icon: BookMarked },
          { label: "Tahun Ajaran", path: "/kepala-muhafidz/tahun-ajaran", icon: CalendarDays },
          { label: "Event Tahfidz", path: "/kepala-muhafidz/events", icon: CalendarHeart },
          { label: "Rubrik Penilaian", path: "/kepala-muhafidz/rubrik", icon: ClipboardCheck },
          { label: "Kategori Setoran", path: "/kepala-muhafidz/settings/kategori", icon: Layers },
          { label: "Form Setoran", path: "/kepala-muhafidz/settings/form-setoran", icon: Sliders },
          { label: "Target Setoran", path: "/kepala-muhafidz/settings/target", icon: Target },
          { label: "Pengaturan Ujian", path: "/kepala-muhafidz/settings/ujian", icon: GraduationCap },
        ],
      },
      {
        id: "kepala-sys",
        title: "Lembaga & Sistem",
        defaultOpen: false,
        items: [
          { label: "Profil Sekolah", path: "/kepala-muhafidz/profil-sekolah", icon: Building2 },
          { label: "Arsip Dokumen", path: "/kepala-muhafidz/dokumen", icon: FolderArchive },
          { label: "Persetujuan", path: "/kepala-muhafidz/approvals", icon: CheckSquare },
          { label: "Langganan & Kuota", path: "/kepala-muhafidz/subscription", icon: CreditCard },
          { label: "Role & Permission", path: "/kepala-muhafidz/roles", icon: ShieldAlert },
          { label: "API & Webhooks", path: "/kepala-muhafidz/developer", icon: Code2 },
          { label: "Privasi UU PDP", path: "/kepala-muhafidz/privacy", icon: Shield },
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
        { label: "Input Setoran", path: "/muhafidz/setoran", icon: BookOpen },
        { label: "Kelola Santri", termCode: "SANTRI", termPrefix: "Kelola ", path: "/muhafidz/santri", icon: Users },
        { label: "Progres Santri", termCode: "SANTRI", termPrefix: "Progres ", path: "/muhafidz/progres", icon: GraduationCap },
        { label: "Leaderboard", path: "/muhafidz/leaderboard", icon: Trophy },
        { label: "Murajaah SRS", path: "/muhafidz/murajaah", icon: Repeat },
        { label: "Rapor Santri", path: "/muhafidz/rapor", icon: FileSpreadsheet },
        { label: "Ijazah Tahfidz", path: "/muhafidz/ijazah", icon: Award },
        { label: "Silsilah Sanad", path: "/muhafidz/sanad", icon: GitBranch },
        { label: "Pengumuman", path: "/muhafidz/pengumuman", icon: Megaphone },
        { label: "Perizinan Santri", path: "/muhafidz/izin", icon: CalendarOff },
        { label: "Event Tahfidz", path: "/muhafidz/events", icon: CalendarHeart },
        { label: "Tahfidz AI", path: "/muhafidz/tahfidzai", icon: Bot },
      ],
    },
    {
      id: "muhafiz-info",
      title: "Panduan",
      defaultOpen: false,
      items: [
        { label: "Arsip Dokumen", path: "/muhafidz/dokumen", icon: FolderArchive },
        { label: "Pengajuan Approval", path: "/muhafidz/approvals", icon: CheckSquare },
        { label: "Privasi UU PDP", path: "/muhafidz/privacy", icon: Shield },
        { label: "Informasi & SOP", path: "/muhafidz/settings/info", icon: Info },
      ],
    },
  ];
}

export function getMobileQuickItems(role?: Role | string): NavItem[] {
  if (role === Role.SUPERADMIN) {
    return [
      { label: "Dash", path: "/superadmin", icon: LayoutDashboard },
      { label: "Sekolah", termCode: "SEKOLAH", path: "/superadmin/sekolah", icon: Building2 },
      { label: "Pengguna", path: "/superadmin/users", icon: Users },
      { label: "Audit", path: "/superadmin/audit-logs", icon: Clock },
    ];
  }
  if (role && isKepalaRole(role)) {
    return [
      { label: "Dash", path: "/kepala-muhafidz", icon: LayoutDashboard },
      { label: "Muhafiz", termCode: "MUHAFIZ", path: "/kepala-muhafidz/muhafiz", icon: UserCheck },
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

export function getSettingsPath(role?: Role | string): string {
  if (role === Role.SUPERADMIN) return "/superadmin/settings";
  if (role && isKepalaRole(role)) return "/kepala-muhafidz/settings";
  return "/muhafidz/settings";
}

export function getProfilePath(role?: Role | string): string | null {
  if (role === Role.SUPERADMIN) return null;
  if (role && isKepalaRole(role)) return "/kepala-muhafidz/profil";
  return "/muhafidz/profil";
}
