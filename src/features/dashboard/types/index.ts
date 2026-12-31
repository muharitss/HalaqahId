import type { Halaqah as DomainHalaqah, Santri as DomainSantri, User as DomainUser } from '@/types';

export type Halaqah = DomainHalaqah;
export type Santri = DomainSantri;
export type Muhafiz = DomainUser;

export interface SetoranData {
  id_setoran: number;
  id_santri: number;
  tanggal_setoran: string;
  created_at?: string;
  kategori?: string | { id_kategori: number; nama_kategori: string; perlu_validasi_urutan?: boolean; };
  juz?: number | null;
  surat?: string | number | null;
  ayat?: string | number | null;
  nama_kitab?: string | null;
  nomor_hadits?: string | null;
  judul_materi?: string | null;
  taqwim?: number | null;
  keterangan?: string | null;
  santri?: {
    nama_santri: string;
    deleted_at?: string | null;
    halaqah?: {
      name_halaqah: string;
    } | null;
  };
}

export interface PekanData {
  day: string;
  setoran: number;
}

export interface BulanData {
  date: string;
  setoran: number;
}

export interface AbsensiStat {
  status: string;
  count: number;
  fill: string;
}

export type ViewType = 'pekan' | 'bulan';

export interface AlfaStudent {
  id_santri: number;
  nama_santri: string;
  name_halaqah: string;
  alfaCount: number;
  totalRecords?: number;
  presentCount?: number;
  attendanceRate?: number;
  dates: string[];
}

export interface TodayAttendanceSummary {
  hadir: number;
  total: number;
  percentage: number;
}

export interface AttendancePeriodSummary {
  stats: AbsensiStat[];
  total: number;
  alfaStudents: AlfaStudent[];
}

export interface JuzDistributionData {
  distribution: { juz: number; total_santri: number }[];
  belum_setoran: number;
  total_santri: number;
}

export interface KepalaDashboardSummary {
  timezone: string;
  todayDate: string;
  juzDistribution: JuzDistributionData;
  todaySetoranCount: number;
  todayAttendance: TodayAttendanceSummary;
  weeklyData: PekanData[];
  monthlyData: BulanData[];
  distribusiKategori: Record<string, number>;
  distribusiHalaqah: Record<string, number>;
  recentSetoran: SetoranData[];
  attendance: {
    pekan: AttendancePeriodSummary;
    bulan: AttendancePeriodSummary;
  };
}

export type AnalyticsPeriodDays = 7 | 14 | 30 | 90;

export type HalaqahHealthStatus = "SEHAT" | "PERLU_PERHATIAN" | "KRITIS" | "KOSONG";

export interface HalaqahAnalyticsItem {
  id_halaqah: number;
  name_halaqah: string;
  jenis: string;
  muhafiz_utama: string | null;
  total_santri: number;
  active_setoran_santri: number;
  stagnant_santri: number;
  partisipasi_setoran_persen: number;
  total_setoran: number;
  total_halaman: number;
  rata_setoran_per_santri: number;
  total_absensi: number;
  hadir_count: number;
  alfa_count: number;
  kehadiran_persen: number | null;
  skor_kesehatan: number;
  status_kesehatan: HalaqahHealthStatus;
}

export interface HalaqahAnalyticsOverview {
  total_halaqah: number;
  total_santri_aktif: number;
  total_setoran_periode: number;
  total_stagnant_santri: number;
  rata_partisipasi_persen: number;
  rata_kehadiran_persen: number | null;
  halaqah_sehat_count: number;
  halaqah_perhatian_count: number;
  halaqah_kritis_count: number;
}

export interface OperationalAlertsSummary {
  pending_izin_count: number;
  draft_rapor_count: number;
  pending_approval_count: number;
  total_stagnant_santri: number;
}

export interface HalaqahAnalyticsResponse {
  period: {
    days: number;
    start_date: string;
    end_date: string;
    timezone: string;
  };
  overview: HalaqahAnalyticsOverview;
  operational_alerts: OperationalAlertsSummary;
  halaqahs: HalaqahAnalyticsItem[];
}
