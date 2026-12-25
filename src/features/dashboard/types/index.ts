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
