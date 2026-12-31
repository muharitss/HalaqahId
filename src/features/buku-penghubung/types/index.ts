export type KelancaranSimakan = "LANCAR" | "CUKUP_LANCAR" | "PERLU_BIMBINGAN";

export interface QuickTagOption {
  label: string;
  tone: "POSITIF" | "PERHATIAN";
}

export interface WeekDayStripItem {
  date_str: string;
  label: string;
  day_index: number;
  is_today: boolean;
  checked: boolean;
  kelancaran: KelancaranSimakan | null;
}

export interface BukuStudentRow {
  id_santri: number;
  nama_santri: string;
  nomor_induk_santri: string | null;
  primary_wali: {
    id_wali: number;
    nama_wali: string;
    hubungan: string;
    no_telepon: string | null;
    wa_opt_in: boolean;
  } | null;
  checked_days_count: number;
  target_simak_pekan: number;
  has_checkin_this_week: boolean;
  has_wali_note: boolean;
  latest_kelancaran: KelancaranSimakan | null;
  latest_kelancaran_label: string | null;
  latest_wali_note: string | null;
  latest_teacher_note: {
    id_note: number;
    quick_tags: string[];
    catatan: string | null;
    author_name: string | null;
    created_at: string;
  } | null;
  strip_7d: WeekDayStripItem[];
}

export interface BukuWorkspaceResponse {
  sekolah: {
    id_sekolah: number;
    nama_sekolah: string;
    timezone: string;
    timezone_label: string;
  };
  week: {
    start: string;
    end: string;
    today: string;
    days: Array<{ date_str: string; label: string; day_index: number; is_today: boolean }>;
  };
  halaqah_options: Array<{ id_halaqah: number; name_halaqah: string; santri_count: number }>;
  selected_halaqah: { id_halaqah: number; name_halaqah: string; santri_count: number } | null;
  active_assignment: {
    id_assignment: number;
    judul_materi: string;
    instruksi_singkat: string | null;
    target_simak_pekan: number;
    week_start_date: string;
    week_end_date: string;
  } | null;
  summary: {
    total_santri: number;
    checked_this_week: number;
    compliance_percent: number;
    need_reminder: number;
    new_wali_notes: number;
  };
  students: BukuStudentRow[];
  quick_tags: QuickTagOption[];
}

export interface BukuTimelineItem {
  kind: "MUHAFIZ_NOTE" | "WALI_CHECKIN";
  id: string;
  raw_id: number;
  title: string;
  subtitle: string;
  quick_tags: string[];
  catatan: string | null;
  kelancaran: KelancaranSimakan | null;
  created_at: string;
}

export interface BukuSantriDetailResponse {
  santri: {
    id_santri: number;
    nama_santri: string;
    name_halaqah: string | null;
    primary_wali: {
      id_wali: number;
      nama_wali: string;
      hubungan: string;
      no_telepon: string | null;
      wa_opt_in: boolean;
    } | null;
  };
  week: { start: string; end: string; today: string };
  timeline: BukuTimelineItem[];
  quick_tags: QuickTagOption[];
}

export interface PortalBukuPenghubungResponse {
  wali_name: string;
  timezone: string;
  timezone_label: string;
  week: { start: string; end: string; today: string };
  active_child: {
    id_santri: number;
    nama_santri: string;
    id_wali: number;
    id_halaqah: number;
    name_halaqah: string;
    muhafiz_name: string | null;
    jadwal_ringkas: string | null;
  };
  linked_children: Array<{
    id_santri: number;
    nama_santri: string;
    name_halaqah: string;
  }>;
  assignment: {
    id_assignment: number;
    judul_materi: string;
    instruksi_singkat: string | null;
    target_simak_pekan: number;
    week_start_date: string;
    week_end_date: string;
  } | null;
  checked_days_count: number;
  target_simak_pekan: number;
  strip_7d: WeekDayStripItem[];
  today_checkin: {
    id_checkin: number;
    checkin_date: string;
    kelancaran: KelancaranSimakan;
    kelancaran_label: string;
    catatan_wali: string | null;
    updated_at: string;
  } | null;
  teacher_notes: Array<{
    id_note: number;
    quick_tags: string[];
    catatan: string | null;
    author_name: string;
    created_at: string;
  }>;
  quick_tags_catalog: QuickTagOption[];
}
