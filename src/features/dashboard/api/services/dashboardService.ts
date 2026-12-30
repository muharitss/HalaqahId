import axiosClient from "@/lib/axiosClient";
import { sanitizeDashboardData } from "@/features/setoran/utils/dataTransformer";
import type { WorkspacePrimaryWali } from "@/features/setoran/types";
import {
  getDashboardDateWindows,
  getWeekdayIndexFromYmd,
  toWibDateKey,
} from "../../utils/muhafizDashboardUtils";
import type { PekanData, BulanData, SetoranData } from "../../types";

export interface MuhafizAgendaHalaqah {
  id_halaqah: number;
  name_halaqah: string;
  jenis: string;
  peran: string;
  total_santri: number;
}

export interface MuhafizAgendaSesi {
  id_sesi: number;
  nama_sesi: string;
  jam_mulai: string;
  jam_selesai: string;
  status: "BERLANGSUNG" | "AKAN_DATANG" | "SELESAI";
  halaqah_ids: number[];
  halaqah_names: string[];
  total_santri: number;
  sudah_absen: number;
  hadir: number;
  sudah_setor: number;
}

export interface MuhafizAgendaIzin {
  id_izin: number;
  id_santri: number;
  nama_santri: string;
  name_halaqah: string | null;
  jenis: string;
  status: string;
  alasan: string;
  tanggal_mulai: string;
  tanggal_selesai: string;
}

export interface MuhafizAgendaAttentionItem {
  id_santri: number;
  nama_santri: string;
  id_halaqah: number | null;
  name_halaqah: string | null;
  days_since_last_setoran: number | null;
  alfa_7_hari: number;
  last_taqwim: number;
  attention_reasons: string[];
  primary_wali: WorkspacePrimaryWali | null;
}

export interface MuhafizAgendaResponse {
  tanggal: string;
  timezone: string;
  iso_day: number;
  halaqahs: MuhafizAgendaHalaqah[];
  sesi_hari_ini: MuhafizAgendaSesi[];
  izin_hari_ini: MuhafizAgendaIzin[];
  perlu_perhatian: MuhafizAgendaAttentionItem[];
}

const WEEK_DAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"] as const;

export const dashboardService = {
  getMuhafizAgenda: async (tanggal?: string): Promise<MuhafizAgendaResponse> => {
    const res = await axiosClient.get<{ data: MuhafizAgendaResponse }>(
      "/halaqah/muhafiz-agenda",
      { params: tanggal ? { tanggal } : undefined }
    );
    return res.data?.data;
  },

  // Helper Chart Methods (WIB-aware & range-bounded)
  getWeeklyChartData: (
    setoranData: SetoranData[],
    referenceDate: Date = new Date()
  ): PekanData[] => {
    const { weekStartKey, weekEndKey } = getDashboardDateWindows(referenceDate);
    const counts: Record<string, number> = {};
    WEEK_DAYS.forEach((d) => {
      counts[d] = 0;
    });

    const cleanSetoran = sanitizeDashboardData<SetoranData>(setoranData);

    cleanSetoran.forEach((s) => {
      const dateKey = toWibDateKey(s.tanggal_setoran);
      if (dateKey && dateKey >= weekStartKey && dateKey <= weekEndKey) {
        const idx = getWeekdayIndexFromYmd(dateKey);
        counts[WEEK_DAYS[idx]]++;
      }
    });

    return WEEK_DAYS.map((day) => ({ day, setoran: counts[day] }));
  },

  getMonthlyChartData: (
    setoranData: SetoranData[],
    referenceDate: Date = new Date()
  ): BulanData[] => {
    const { monthStartKey, todayKey, currentDayOfMonth } =
      getDashboardDateWindows(referenceDate);
    const dayCounts: Record<number, number> = {};
    for (let i = 1; i <= currentDayOfMonth; i++) {
      dayCounts[i] = 0;
    }

    const cleanSetoran = sanitizeDashboardData<SetoranData>(setoranData);

    cleanSetoran.forEach((s) => {
      const dateKey = toWibDateKey(s.tanggal_setoran);
      if (dateKey && dateKey >= monthStartKey && dateKey <= todayKey) {
        const dNum = Number(dateKey.slice(8, 10));
        if (dNum in dayCounts) {
          dayCounts[dNum]++;
        }
      }
    });

    return Object.keys(dayCounts).map((date) => {
      const dNum = parseInt(date, 10);
      return {
        date: `Tgl ${dNum}`,
        setoran: dayCounts[dNum],
      };
    });
  },
};
