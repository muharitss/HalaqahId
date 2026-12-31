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
  Repeat,
  BarChart3,
  CalendarHeart,
  FolderArchive,
  CheckSquare,
  Code2,
  Lock,
  UserCircle,
  UserPlus,
  Wallet,
  MessageCircle,
  BookMarked as BookNotebook,
  type LucideIcon,
} from "lucide-react";

export type NavTermCode = "SANTRI" | "HALAQAH" | "MUHAFIZ" | "SEKOLAH";

export interface NavSubItem {
  label: string;
  termCode?: NavTermCode;
  termPrefix?: string;
  path: string;
  icon?: LucideIcon;
  featureCode?: string;
  permission?: string | string[];
  exact?: boolean;
  matchPaths?: string[];
  keywords?: string;
}

export interface NavItem {
  id: string;
  label: string;
  termCode?: NavTermCode;
  termPrefix?: string;
  path: string;
  icon: LucideIcon;
  featureCode?: string;
  permission?: string | string[];
  platformSuperadminOnly?: boolean;
  exact?: boolean;
  matchPaths?: string[];
  subItems?: NavSubItem[];
  keywords?: string;
}

export interface NavGroup {
  id: string;
  title: string;
  items: NavItem[];
}

export interface SettingsNavItem {
  id: string;
  label: string;
  termCode?: NavTermCode;
  termPrefix?: string;
  path: string;
  icon: LucideIcon;
  category: string;
  featureCode?: string;
  permission?: string | string[];
  platformSuperadminOnly?: boolean;
  keywords?: string;
}

export interface ActiveNavMatch {
  group: NavGroup;
  item: NavItem;
  subItem: NavSubItem | null;
  showSubNav: boolean;
}

export interface NavigableSearchItem {
  id: string;
  label: string;
  termCode?: NavTermCode;
  termPrefix?: string;
  path: string;
  icon: LucideIcon;
  groupTitle: string;
  workspaceLabel?: string;
  featureCode?: string;
  permission?: string | string[];
  keywords?: string;
}

const DASHBOARD_ROOTS = ["/superadmin", "/kepala-muhafidz", "/muhafidz"];

export function getRoleBasePath(role?: Role): string {
  if (role === Role.SUPERADMIN) return "/superadmin";
  if (role && isKepalaRole(role)) return "/kepala-muhafidz";
  return "/muhafidz";
}

export function getSettingsPath(role?: Role): string {
  return `${getRoleBasePath(role)}/settings`;
}

export function getProfilePath(role?: Role): string {
  return `${getRoleBasePath(role)}/profil`;
}

export function getInfoPath(role?: Role): string {
  return `${getRoleBasePath(role)}/settings/info`;
}

export function getNavigationGroups(
  role?: Role,
  options?: { isPlatformSuperadmin?: boolean }
): NavGroup[] {
  if (role === Role.SUPERADMIN) {
    const isTenantScoped = options?.isPlatformSuperadmin === false;
    const groups: NavGroup[] = [
      {
        id: "superadmin-platform",
        title: isTenantScoped ? "Organisasi" : "Platform",
        items: [
          {
            id: "dashboard",
            label: "Dashboard",
            path: "/superadmin",
            icon: LayoutDashboard,
            exact: true,
            keywords: "beranda ringkasan statistik",
          },
          {
            id: "tenants",
            label: "Kelola Tenant",
            path: "/superadmin/tenants",
            icon: Globe,
            platformSuperadminOnly: true,
            matchPaths: ["/superadmin/tenants"],
            keywords: "tenant yayasan multi-tenant pelanggan",
          },
          {
            id: "sekolah",
            label: "Kelola Sekolah",
            termCode: "SEKOLAH",
            termPrefix: "Kelola ",
            path: "/superadmin/sekolah",
            icon: Building2,
            keywords: "sekolah pesantren ma'had lembaga cabang",
          },
          {
            id: "users-access",
            label: "Pengguna & Akses",
            path: "/superadmin/users",
            icon: Users,
            permission: "user.manage",
            subItems: [
              {
                label: "Kelola Pengguna",
                path: "/superadmin/users",
                icon: Users,
                permission: "user.manage",
                keywords: "user akun admin muhafiz verifikasi",
              },
              {
                label: "Role & Permission",
                path: "/superadmin/roles",
                icon: ShieldAlert,
                permission: "user.manage",
                keywords: "rbac peran hak akses matriks izin",
              },
            ],
          },
        ],
      },
      {
        id: "superadmin-content",
        title: "Konten & Audit",
        items: [
          {
            id: "blog",
            label: "Kelola Blog",
            path: "/superadmin/blog",
            icon: FileText,
            featureCode: "BLOG",
            platformSuperadminOnly: true,
            keywords: "artikel cms berita seo kategori tag",
          },
          {
            id: "audit-logs",
            label: "Audit Logs",
            path: "/superadmin/audit-logs",
            icon: Clock,
            keywords: "riwayat aktivitas keamanan log sistem",
          },
        ],
      },
    ];

    if (isTenantScoped) {
      return groups
        .map((group) => ({
          ...group,
          items: group.items.filter((item) => !item.platformSuperadminOnly),
        }))
        .filter((group) => group.items.length > 0);
    }

    return groups;
  }

  if (role && isKepalaRole(role)) {
    return [
      {
        id: "kepala-harian",
        title: "Harian",
        items: [
          {
            id: "dashboard",
            label: "Dashboard",
            path: "/kepala-muhafidz",
            icon: LayoutDashboard,
            exact: true,
            keywords: "beranda ringkasan statistik",
          },
          {
            id: "kehadiran",
            label: "Kehadiran",
            path: "/kepala-muhafidz/absensi",
            icon: ClipboardCheck,
            subItems: [
              {
                label: "Absensi Santri",
                termCode: "SANTRI",
                termPrefix: "Absensi ",
                path: "/kepala-muhafidz/absensi",
                icon: ClipboardCheck,
                keywords: "hadir rekap presensi harian bulanan",
              },
              {
                label: "Perizinan Santri",
                termCode: "SANTRI",
                termPrefix: "Perizinan ",
                path: "/kepala-muhafidz/izin",
                icon: CalendarOff,
                keywords: "izin sakit pulang persetujuan absen",
              },
            ],
          },
          {
            id: "setoran-hafalan",
            label: "Setoran & Hafalan",
            path: "/kepala-muhafidz/setoran",
            icon: BookOpen,
            matchPaths: ["/kepala-muhafidz/setoran/mushaf"],
            subItems: [
              {
                label: "Input Setoran",
                path: "/kepala-muhafidz/setoran",
                icon: BookOpen,
                matchPaths: ["/kepala-muhafidz/setoran/mushaf"],
                keywords: "ziyadah mushaf al-quran ayat setoran",
              },
              {
                label: "Tahfidz AI",
                path: "/kepala-muhafidz/tahfidzai",
                icon: Bot,
                keywords: "ai suara rekaman verifikasi otomatis",
              },
              {
                label: "Murajaah",
                path: "/kepala-muhafidz/murajaah",
                icon: Repeat,
                keywords: "srs mutasyabihat audio murajaah",
              },
              {
                label: "Ujian Tahfidz",
                path: "/kepala-muhafidz/ujian",
                icon: GraduationCap,
                featureCode: "UJIAN",
                keywords: "ujian tasmi munaqasyah nilai remedial jadwal",
              },
            ],
          },
        ],
      },
      {
        id: "kepala-evaluasi",
        title: "Pemantauan & Evaluasi",
        items: [
          {
            id: "laporan-progres",
            label: "Laporan & Progres",
            path: "/kepala-muhafidz/laporan",
            icon: BarChart3,
            subItems: [
              {
                label: "Laporan Setoran",
                path: "/kepala-muhafidz/laporan",
                icon: FileText,
                keywords: "grafik pdf rekapitulasi konsolidasi",
              },
              {
                label: "Peta Hafalan",
                path: "/kepala-muhafidz/progress",
                icon: Map,
                keywords: "progres grid surah juz hafalan",
              },
              {
                label: "Leaderboard",
                path: "/kepala-muhafidz/leaderboard",
                icon: Trophy,
                keywords: "peringkat terbaik ranking hafalan",
              },
            ],
          },
          {
            id: "rapor-sertifikasi",
            label: "Rapor & Sertifikasi",
            path: "/kepala-muhafidz/rapor",
            icon: Award,
            subItems: [
              {
                label: "Rapor Santri",
                termCode: "SANTRI",
                termPrefix: "Rapor ",
                path: "/kepala-muhafidz/rapor",
                icon: FileSpreadsheet,
                keywords: "nilai laporan semester pdf cetak",
              },
              {
                label: "Ijazah Tahfidz",
                path: "/kepala-muhafidz/ijazah",
                icon: Award,
                keywords: "sertifikat kelulusan qr verifikasi",
              },
              {
                label: "Silsilah Sanad",
                path: "/kepala-muhafidz/sanad",
                icon: GitBranch,
                keywords: "sanad qiraat guru rantai riwayat",
              },
            ],
          },
        ],
      },
      {
        id: "kepala-lembaga",
        title: "Lembaga",
        items: [
          {
            id: "muhafiz",
            label: "Kelola Muhafiz",
            termCode: "MUHAFIZ",
            termPrefix: "Kelola ",
            path: "/kepala-muhafidz/muhafiz",
            icon: UserCheck,
            permission: "user.manage",
            keywords: "ustadz guru pengajar absensi asatidz",
          },
          {
            id: "halaqah-sesi",
            label: "Halaqah & Sesi",
            path: "/kepala-muhafidz/halaqah",
            icon: Layers,
            matchPaths: ["/kepala-muhafidz/halaqah"],
            subItems: [
              {
                label: "Kelola Halaqah",
                termCode: "HALAQAH",
                termPrefix: "Kelola ",
                path: "/kepala-muhafidz/halaqah",
                icon: Layers,
                exact: true,
                keywords: "kelompok kelas santri wali pindah",
              },
              {
                label: "Sesi Halaqah",
                path: "/kepala-muhafidz/sesi",
                icon: Clock,
                keywords: "jadwal waktu pagi sore malam",
              },
            ],
          },
          {
            id: "ppdb",
            label: "PPDB & Penempatan",
            path: "/kepala-muhafidz/ppdb",
            icon: UserPlus,
            subItems: [
              {
                label: "Pipeline Seleksi",
                path: "/kepala-muhafidz/ppdb",
                icon: UserPlus,
                exact: true,
                keywords: "ppdb psb pendaftaran baru verifikasi berkas kuota",
              },
              {
                label: "Tes Penempatan",
                path: "/kepala-muhafidz/ppdb/tes-penempatan",
                icon: ClipboardCheck,
                keywords: "placement test tahsin tahfidz rubrik penguji",
              },
              {
                label: "Kelulusan & Konversi",
                path: "/kepala-muhafidz/ppdb/kelulusan",
                icon: GraduationCap,
                keywords: "lulus pengumuman wa konversi nis otomatis",
              },
            ],
          },
          {
            id: "santri",
            label: "Kelola Santri",
            termCode: "SANTRI",
            termPrefix: "Kelola ",
            path: "/kepala-muhafidz/santri",
            icon: Users,
            permission: "santri:view-all",
            keywords: "siswa murid peserta biodata wali nis naik level",
          },
          {
            id: "akademik-program",
            label: "Akademik & Program",
            path: "/kepala-muhafidz/program",
            icon: BookMarked,
            matchPaths: ["/kepala-muhafidz/akademik/program"],
            subItems: [
              {
                label: "Program Tahfidz",
                path: "/kepala-muhafidz/program",
                icon: BookMarked,
                matchPaths: ["/kepala-muhafidz/akademik/program"],
                keywords: "level jenjang kurikulum target",
              },
              {
                label: "Kalender Akademik",
                path: "/kepala-muhafidz/akademik",
                icon: CalendarDays,
                exact: true,
                keywords: "tahun ajaran semester jadwal",
              },
              {
                label: "Hari Libur",
                path: "/kepala-muhafidz/akademik/hari-libur",
                icon: CalendarOff,
                keywords: "libur nasional cuti kalender",
              },
            ],
          },
          {
            id: "keuangan",
            label: "Keuangan & SPP",
            path: "/kepala-muhafidz/keuangan",
            icon: Wallet,
            featureCode: "KEUANGAN",
            permission: "keuangan:view",
            keywords: "spp syahriah infaq tagihan pembayaran kuitansi beasiswa bendahara",
            subItems: [
              {
                label: "Tagihan & Kas",
                path: "/kepala-muhafidz/keuangan",
                icon: Wallet,
                exact: true,
                keywords: "dashboard kas masuk tunggakan halaqah generate",
              },
              {
                label: "Verifikasi Transfer",
                path: "/kepala-muhafidz/keuangan/verifikasi",
                icon: CheckSquare,
                permission: ["keuangan:view", "keuangan:verify-payment"],
                keywords: "bukti transfer tunai cicilan kuitansi antrean",
              },
              {
                label: "Pengaturan & Beasiswa",
                path: "/kepala-muhafidz/keuangan/pengaturan",
                icon: Sliders,
                permission: "keuangan:view",
                keywords: "tarif jenis tagihan yatim dhuafa diskon saudara rekening qris wa",
              },
            ],
          },
          {
            id: "komunikasi-arsip",
            label: "Komunikasi & Arsip",
            path: "/kepala-muhafidz/pengumuman",
            icon: Megaphone,
            subItems: [
              {
                label: "Pengumuman",
                path: "/kepala-muhafidz/pengumuman",
                icon: Megaphone,
                keywords: "berita informasi pemberitahuan siaran",
              },
              {
                label: "WA Center",
                path: "/kepala-muhafidz/wa-center",
                icon: MessageCircle,
                keywords: "whatsapp otomasi fonnte wablas meta broadcast template jam tenang",
              },
              {
                label: "Buku Penghubung",
                path: "/kepala-muhafidz/buku-penghubung",
                icon: BookNotebook,
                keywords: "mutabaah rumah wali simakan pr murajaah adab",
              },
              {
                label: "Event Tahfidz",
                path: "/kepala-muhafidz/events",
                icon: CalendarHeart,
                keywords: "wisuda lomba musabaqah kegiatan peserta",
              },
              {
                label: "Dokumen Lembaga",
                path: "/kepala-muhafidz/dokumen",
                icon: FolderArchive,
                keywords: "arsip berkas file upload pdf",
              },
              {
                label: "Persetujuan",
                path: "/kepala-muhafidz/approvals",
                icon: CheckSquare,
                keywords: "approval persetujuan workflow",
              },
            ],
          },
        ],
      },
    ];
  }

  // MUHAFIZ
  return [
    {
      id: "muhafiz-harian",
      title: "Harian",
      items: [
        {
          id: "dashboard",
          label: "Dashboard",
          path: "/muhafidz",
          icon: LayoutDashboard,
          exact: true,
          keywords: "beranda ringkasan jadwal",
        },
        {
          id: "kehadiran",
          label: "Kehadiran",
          path: "/muhafidz/absensi",
          icon: ClipboardCheck,
          subItems: [
            {
              label: "Absensi Hari Ini",
              path: "/muhafidz/absensi",
              icon: ClipboardCheck,
              keywords: "hadir presensi rekap bulanan",
            },
            {
              label: "Perizinan Santri",
              termCode: "SANTRI",
              termPrefix: "Perizinan ",
              path: "/muhafidz/izin",
              icon: CalendarOff,
              keywords: "izin sakit pulang permohonan",
            },
          ],
        },
        {
          id: "setoran-hafalan",
          label: "Setoran & Hafalan",
          path: "/muhafidz/setoran",
          icon: BookOpen,
          matchPaths: ["/muhafidz/setoran/mushaf"],
          subItems: [
            {
              label: "Input Setoran",
              path: "/muhafidz/setoran",
              icon: BookOpen,
              matchPaths: ["/muhafidz/setoran/mushaf"],
              keywords: "ziyadah mushaf al-quran ayat setoran",
            },
            {
              label: "Tahfidz AI",
              path: "/muhafidz/tahfidzai",
              icon: Bot,
              keywords: "ai suara rekaman verifikasi otomatis",
            },
            {
              label: "Murajaah",
              path: "/muhafidz/murajaah",
              icon: Repeat,
              keywords: "srs mutasyabihat audio murajaah",
            },
            {
              label: "Ujian Tahfidz",
              path: "/muhafidz/ujian",
              icon: GraduationCap,
              featureCode: "UJIAN",
              keywords: "ujian tasmi munaqasyah nilai remedial jadwal",
            },
          ],
        },
        {
          id: "tes-penempatan",
          label: "Tes Penempatan",
          path: "/muhafidz/tes-penempatan",
          icon: UserPlus,
          keywords: "ppdb psb placement test bacaan awal penguji",
        },
        {
          id: "buku-penghubung",
          label: "Buku Penghubung",
          path: "/muhafidz/buku-penghubung",
          icon: BookNotebook,
          keywords: "mutabaah rumah simakan wali pr murajaah adab",
        },
        {
          id: "santri",
          label: "Kelola Santri",
          termCode: "SANTRI",
          termPrefix: "Kelola ",
          path: "/muhafidz/santri",
          icon: Users,
          keywords: "siswa murid peserta wali nis",
        },
      ],
    },
    {
      id: "muhafiz-progres",
      title: "Progres & Kegiatan",
      items: [
        {
          id: "progres-peringkat",
          label: "Progres & Peringkat",
          path: "/muhafidz/progres",
          icon: GraduationCap,
          subItems: [
            {
              label: "Progres Santri",
              termCode: "SANTRI",
              termPrefix: "Progres ",
              path: "/muhafidz/progres",
              icon: GraduationCap,
              keywords: "riwayat target pencapaian pdf",
            },
            {
              label: "Peta Hafalan",
              path: "/muhafidz/progress-hafalan",
              icon: Map,
              keywords: "grid surah juz capaian",
            },
            {
              label: "Leaderboard",
              path: "/muhafidz/leaderboard",
              icon: Trophy,
              keywords: "peringkat terbaik ranking",
            },
          ],
        },
        {
          id: "rapor-sertifikasi",
          label: "Rapor & Sertifikasi",
          path: "/muhafidz/rapor",
          icon: Award,
          subItems: [
            {
              label: "Rapor Santri",
              termCode: "SANTRI",
              termPrefix: "Rapor ",
              path: "/muhafidz/rapor",
              icon: FileSpreadsheet,
              keywords: "nilai laporan semester pdf",
            },
            {
              label: "Ijazah Tahfidz",
              path: "/muhafidz/ijazah",
              icon: Award,
              keywords: "sertifikat kelulusan qr",
            },
            {
              label: "Silsilah Sanad",
              path: "/muhafidz/sanad",
              icon: GitBranch,
              keywords: "sanad qiraat guru rantai",
            },
          ],
        },
        {
          id: "info-kegiatan",
          label: "Info & Kegiatan",
          path: "/muhafidz/pengumuman",
          icon: Megaphone,
          subItems: [
            {
              label: "Pengumuman",
              path: "/muhafidz/pengumuman",
              icon: Megaphone,
              keywords: "berita pemberitahuan informasi",
            },
            {
              label: "Event Tahfidz",
              path: "/muhafidz/events",
              icon: CalendarHeart,
              keywords: "wisuda lomba kegiatan peserta",
            },
            {
              label: "Dokumen Lembaga",
              path: "/muhafidz/dokumen",
              icon: FolderArchive,
              keywords: "arsip berkas file pdf",
            },
            {
              label: "Persetujuan",
              path: "/muhafidz/approvals",
              icon: CheckSquare,
              keywords: "approval pengajuan workflow",
            },
          ],
        },
      ],
    },
  ];
}

export function getSettingsNavigationItems(
  role?: Role,
  options?: { isPlatformSuperadmin?: boolean }
): SettingsNavItem[] {
  if (role === Role.SUPERADMIN) {
    const items: SettingsNavItem[] = [
      {
        id: "platform-settings",
        label: "Pengaturan Platform",
        path: "/superadmin/settings/platform",
        icon: ShieldCheck,
        category: "Konfigurasi Platform",
        platformSuperadminOnly: true,
        keywords: "sistem global integrasi openai whatsapp brevo seo landing cms keamanan",
      },
      {
        id: "profil-saya",
        label: "Profil Saya",
        path: "/superadmin/profil",
        icon: UserCircle,
        category: "Tata Kelola & Identitas",
        keywords: "akun nama email foto password",
      },
      {
        id: "roles",
        label: "Role & Permission",
        path: "/superadmin/roles",
        icon: ShieldAlert,
        category: "Tata Kelola & Identitas",
        permission: "user.manage",
        keywords: "rbac peran hak akses matriks",
      },
      {
        id: "brand",
        label: "Branding & Tema",
        path: "/superadmin/settings/brand",
        icon: Palette,
        category: "Tata Kelola & Identitas",
        keywords: "warna logo favicon white-label tampilan",
      },
      {
        id: "terminology",
        label: "Terminologi",
        path: "/superadmin/settings/terminology",
        icon: Languages,
        category: "Tata Kelola & Identitas",
        keywords: "istilah glosarium santri halaqah muhafiz",
      },
      {
        id: "developer",
        label: "Portal Developer",
        path: "/superadmin/developer",
        icon: Code2,
        category: "Integrasi & Pemulihan",
        keywords: "api client webhook hmac secret key",
      },
      {
        id: "info",
        label: "Informasi & SOP",
        path: "/superadmin/settings/info",
        icon: Info,
        category: "Integrasi & Pemulihan",
        keywords: "panduan dokumentasi tata tertib",
      },
      {
        id: "trash",
        label: "Tempat Sampah",
        path: "/superadmin/settings/trash",
        icon: Trash2,
        category: "Integrasi & Pemulihan",
        keywords: "recycle bin restore pulihkan hapus",
      },
    ];

    if (options?.isPlatformSuperadmin === false) {
      return items.filter((item) => !item.platformSuperadminOnly);
    }

    return items;
  }

  if (role && isKepalaRole(role)) {
    const adminOnlyItems: SettingsNavItem[] =
      role === Role.ADMIN
        ? [
            {
              id: "brand",
              label: "Branding & Tema",
              path: "/kepala-muhafidz/settings/brand",
              icon: Palette,
              category: "Akun & Lembaga",
              keywords: "warna logo favicon white-label tampilan",
            },
            {
              id: "terminology",
              label: "Terminologi",
              path: "/kepala-muhafidz/settings/terminology",
              icon: Languages,
              category: "Akun & Lembaga",
              keywords: "istilah glosarium santri halaqah muhafiz",
            },
            {
              id: "roles",
              label: "Role & Permission",
              path: "/kepala-muhafidz/settings/roles",
              icon: ShieldAlert,
              category: "Akun & Lembaga",
              permission: "user.manage",
              keywords: "rbac peran hak akses matriks",
            },
            {
              id: "developer",
              label: "Portal Developer",
              path: "/kepala-muhafidz/developer",
              icon: Code2,
              category: "Layanan & Sistem",
              keywords: "api client webhook hmac secret key",
            },
          ]
        : [];

    return [
      {
        id: "profil-saya",
        label: "Profil Saya",
        path: "/kepala-muhafidz/profil",
        icon: UserCircle,
        category: "Akun & Lembaga",
        keywords: "akun nama email foto password kredensial",
      },
      {
        id: "profil-sekolah",
        label: "Profil Sekolah",
        termCode: "SEKOLAH",
        termPrefix: "Profil ",
        path: "/kepala-muhafidz/profil-sekolah",
        icon: Building2,
        category: "Akun & Lembaga",
        keywords: "lembaga logo kop surat alamat kontak timezone mushaf display tv",
      },
      ...adminOnlyItems.filter((i) => i.category === "Akun & Lembaga"),
      {
        id: "kategori",
        label: "Kategori Setoran",
        path: "/kepala-muhafidz/settings/kategori",
        icon: Layers,
        category: "Kurikulum & Standar",
        keywords: "ziyadah murajaah tahsin kategori",
      },
      {
        id: "form-setoran",
        label: "Form Setoran",
        path: "/kepala-muhafidz/settings/form-setoran",
        icon: Sliders,
        category: "Kurikulum & Standar",
        keywords: "kolom kustom input nilai form",
      },
      {
        id: "rubrik",
        label: "Rubrik Penilaian",
        path: "/kepala-muhafidz/settings/rubrik",
        icon: ClipboardCheck,
        category: "Kurikulum & Standar",
        featureCode: "RUBRIK",
        keywords: "bobot kriteria tajwid kelancaran",
      },
      {
        id: "target",
        label: "Target Setoran",
        path: "/kepala-muhafidz/settings/target",
        icon: Target,
        category: "Kurikulum & Standar",
        featureCode: "TARGET",
        keywords: "target hafalan hari aktif",
      },
      {
        id: "ujian",
        label: "Pengaturan Ujian",
        path: "/kepala-muhafidz/settings/ujian",
        icon: GraduationCap,
        category: "Kurikulum & Standar",
        featureCode: "UJIAN",
        keywords: "templat jadwal rumus kelulusan ikhtibar",
      },
      {
        id: "subscription",
        label: "Langganan & Kuota",
        path: "/kepala-muhafidz/subscription",
        icon: CreditCard,
        category: "Layanan & Sistem",
        keywords: "paket saas tagihan invoice billing",
      },
      ...adminOnlyItems.filter((i) => i.category === "Layanan & Sistem"),
      {
        id: "privacy",
        label: "Privasi & UU PDP",
        path: "/kepala-muhafidz/privacy",
        icon: Lock,
        category: "Layanan & Sistem",
        keywords: "consent ekspor hapus pii perlindungan data",
      },
      {
        id: "audit-logs",
        label: "Audit Logs",
        path: "/kepala-muhafidz/audit-logs",
        icon: Clock,
        category: "Layanan & Sistem",
        keywords: "riwayat aktivitas keamanan log",
      },
      {
        id: "info",
        label: "Informasi & SOP",
        path: "/kepala-muhafidz/settings/info",
        icon: Info,
        category: "Layanan & Sistem",
        keywords: "panduan dokumentasi tata tertib",
      },
      {
        id: "trash",
        label: "Tempat Sampah",
        path: "/kepala-muhafidz/settings/trash",
        icon: Trash2,
        category: "Layanan & Sistem",
        keywords: "recycle bin restore pulihkan hapus",
      },
    ];
  }

  // MUHAFIZ
  return [
    {
      id: "profil-saya",
      label: "Profil Saya",
      path: "/muhafidz/profil",
      icon: UserCircle,
      category: "Akun & Keamanan",
      keywords: "akun nama email foto password spesialisasi ijazah",
    },
    {
      id: "info",
      label: "Informasi & SOP",
      path: "/muhafidz/settings/info",
      icon: Info,
      category: "Panduan & Kepatuhan",
      keywords: "panduan dokumentasi tata tertib",
    },
    {
      id: "privacy",
      label: "Privasi & UU PDP",
      path: "/muhafidz/privacy",
      icon: Lock,
      category: "Panduan & Kepatuhan",
      keywords: "consent perlindungan data kebijakan",
    },
  ];
}

export function getMobileQuickItems(role?: Role): NavItem[] {
  if (role === Role.SUPERADMIN) {
    return [
      { id: "dash", label: "Dash", path: "/superadmin", icon: LayoutDashboard, exact: true },
      { id: "sekolah", label: "Sekolah", termCode: "SEKOLAH", path: "/superadmin/sekolah", icon: Building2 },
      { id: "users", label: "Pengguna", path: "/superadmin/users", icon: Users, permission: "user.manage" },
      { id: "audit", label: "Audit", path: "/superadmin/audit-logs", icon: Clock },
    ];
  }
  if (role && isKepalaRole(role)) {
    return [
      { id: "dash", label: "Dash", path: "/kepala-muhafidz", icon: LayoutDashboard, exact: true },
      {
        id: "absensi",
        label: "Absensi",
        path: "/kepala-muhafidz/absensi",
        icon: ClipboardCheck,
        matchPaths: ["/kepala-muhafidz/izin"],
      },
      {
        id: "setoran",
        label: "Setoran",
        path: "/kepala-muhafidz/setoran",
        icon: BookOpen,
        matchPaths: ["/kepala-muhafidz/setoran/mushaf", "/kepala-muhafidz/tahfidzai", "/kepala-muhafidz/murajaah"],
      },
      {
        id: "halaqah",
        label: "Halaqah",
        termCode: "HALAQAH",
        path: "/kepala-muhafidz/halaqah",
        icon: Layers,
        matchPaths: ["/kepala-muhafidz/sesi"],
      },
    ];
  }
  return [
    { id: "dash", label: "Dash", path: "/muhafidz", icon: LayoutDashboard, exact: true },
    {
      id: "absensi",
      label: "Absen",
      path: "/muhafidz/absensi",
      icon: ClipboardCheck,
      matchPaths: ["/muhafidz/izin"],
    },
    {
      id: "setoran",
      label: "Setoran",
      path: "/muhafidz/setoran",
      icon: BookOpen,
      matchPaths: ["/muhafidz/setoran/mushaf", "/muhafidz/tahfidzai", "/muhafidz/murajaah"],
    },
    { id: "santri", label: "Santri", termCode: "SANTRI", path: "/muhafidz/santri", icon: Users },
  ];
}

export function normalizePathname(pathname: string): string {
  const cleaned = pathname.replace(/\/+$/, "");
  return cleaned || "/";
}

export function matchesRoutePath(
  targetPath: string,
  pathname: string,
  exact = false
): boolean {
  const target = normalizePathname(targetPath);
  const current = normalizePathname(pathname);
  if (exact || DASHBOARD_ROOTS.includes(target)) {
    return current === target;
  }
  return current === target || current.startsWith(`${target}/`);
}

export function isSubItemActive(subItem: NavSubItem, pathname: string): boolean {
  if (matchesRoutePath(subItem.path, pathname, subItem.exact)) {
    return true;
  }
  if (subItem.matchPaths?.some((p) => matchesRoutePath(p, pathname, false))) {
    return true;
  }
  return false;
}

export function isNavItemActive(item: NavItem, pathname: string): boolean {
  if (item.subItems?.some((sub) => isSubItemActive(sub, pathname))) {
    return true;
  }
  if (matchesRoutePath(item.path, pathname, item.exact)) {
    return true;
  }
  if (item.matchPaths?.some((p) => matchesRoutePath(p, pathname, false))) {
    return true;
  }
  return false;
}

export function findActiveNavMatch(
  groups: NavGroup[],
  pathname: string
): ActiveNavMatch | null {
  for (const group of groups) {
    for (const item of group.items) {
      if (item.subItems && item.subItems.length > 0) {
        const matchedSub = item.subItems.find((sub) => isSubItemActive(sub, pathname));
        if (matchedSub) {
          return {
            group,
            item,
            subItem: matchedSub,
            showSubNav: item.subItems.length > 1,
          };
        }
      }
      if (isNavItemActive(item, pathname)) {
        return {
          group,
          item,
          subItem: null,
          showSubNav: false,
        };
      }
    }
  }
  return null;
}

// Paths shown in the main sidebar for a role even if also listed in Settings Hub
const SIDEBAR_OWNED_PATHS = new Set<string>(["/superadmin/roles"]);

export function isSettingsRouteActive(
  role: Role | undefined,
  pathname: string
): boolean {
  const settingsPath = getSettingsPath(role);
  if (matchesRoutePath(settingsPath, pathname, false)) {
    return true;
  }

  const normalized = normalizePathname(pathname);
  if (SIDEBAR_OWNED_PATHS.has(normalized)) {
    return false;
  }

  const settingsItems = getSettingsNavigationItems(role, {
    isPlatformSuperadmin: true,
  });
  return settingsItems.some(
    (item) =>
      !SIDEBAR_OWNED_PATHS.has(normalizePathname(item.path)) &&
      matchesRoutePath(item.path, pathname, false)
  );
}

export function getAllNavigableItems(
  role?: Role,
  options?: { isPlatformSuperadmin?: boolean }
): NavigableSearchItem[] {
  const groups = getNavigationGroups(role, options);
  const seenPaths = new Set<string>();
  const result: NavigableSearchItem[] = [];

  for (const group of groups) {
    for (const item of group.items) {
      if (item.subItems && item.subItems.length > 0) {
        for (const sub of item.subItems) {
          const normalized = normalizePathname(sub.path);
          if (seenPaths.has(normalized)) continue;
          seenPaths.add(normalized);
          result.push({
            id: `${item.id}-${normalized}`,
            label: sub.label,
            termCode: sub.termCode,
            termPrefix: sub.termPrefix,
            path: sub.path,
            icon: sub.icon ?? item.icon,
            groupTitle: group.title,
            workspaceLabel: item.subItems.length > 1 ? item.label : undefined,
            featureCode: sub.featureCode ?? item.featureCode,
            permission: sub.permission ?? item.permission,
            keywords: [item.label, item.keywords, sub.keywords].filter(Boolean).join(" "),
          });
        }
      } else {
        const normalized = normalizePathname(item.path);
        if (seenPaths.has(normalized)) continue;
        seenPaths.add(normalized);
        result.push({
          id: item.id,
          label: item.label,
          termCode: item.termCode,
          termPrefix: item.termPrefix,
          path: item.path,
          icon: item.icon,
          groupTitle: group.title,
          featureCode: item.featureCode,
          permission: item.permission,
          keywords: item.keywords,
        });
      }
    }
  }

  const settingsHubPath = getSettingsPath(role);
  if (!seenPaths.has(normalizePathname(settingsHubPath))) {
    seenPaths.add(normalizePathname(settingsHubPath));
    result.push({
      id: "settings-hub",
      label: "Pengaturan",
      path: settingsHubPath,
      icon: Sliders,
      groupTitle: "Pengaturan",
      keywords: "konfigurasi setelan akun lembaga kurikulum",
    });
  }

  for (const item of getSettingsNavigationItems(role, options)) {
    const normalized = normalizePathname(item.path);
    if (seenPaths.has(normalized)) continue;
    seenPaths.add(normalized);
    result.push({
      id: `settings-${item.id}`,
      label: item.label,
      termCode: item.termCode,
      termPrefix: item.termPrefix,
      path: item.path,
      icon: item.icon,
      groupTitle: "Pengaturan",
      workspaceLabel: item.category,
      featureCode: item.featureCode,
      permission: item.permission,
      keywords: item.keywords,
    });
  }

  return result;
}
