export type WaGatewayProvider = "FONNTE" | "WABLAS" | "META_CLOUD" | "CONSOLE_DEV";
export type WaConnectionStatus = "CONNECTED" | "DEGRADED" | "DISCONNECTED";
export type WaRuleKey = "SETORAN_HARIAN" | "ALPA" | "REKAP_PEKANAN" | "UJIAN_RAPOR";
export type WaDispatchMode = "IMMEDIATE" | "SCHEDULED";
export type WaSegmentType = "ALL_OPT_IN" | "PER_HALAQAH" | "BELOW_TARGET";
export type WaDispatchStatus =
  | "QUEUED"
  | "SENT"
  | "FAILED"
  | "DEFERRED_QUIET_HOURS"
  | "SKIPPED_NO_OPT_IN"
  | "PAUSED"
  | "CANCELLED";

export interface WaGatewayConfigData {
  id_config: number;
  provider: WaGatewayProvider;
  sender_masked: string | null;
  has_credentials: boolean;
  is_paused: boolean;
  connection_status: WaConnectionStatus;
  last_checked_at: string | null;
  last_error: string | null;
  quiet_start: string;
  quiet_end: string;
  throttle_min_sec: number;
  throttle_max_sec: number;
  daily_limit: number;
  require_opt_in: boolean;
  timezone: string;
  timezone_label: string;
  can_manage_gateway: boolean;
}

export interface WaRuleItem {
  id_rule: number;
  rule_key: WaRuleKey;
  nama: string;
  deskripsi: string;
  is_enabled: boolean;
  dispatch_mode: WaDispatchMode;
  schedule_day: string | null;
  schedule_time: string | null;
  delay_minutes: number;
  id_template: number | null;
  template_name: string;
}

export interface WaCenterOverview {
  sekolah: {
    id_sekolah: number;
    nama_sekolah: string;
    timezone: string;
    timezone_label: string;
  };
  gateway: WaGatewayConfigData;
  metrics_today: {
    sent: number;
    in_queue: number;
    queued: number;
    deferred_quiet_hours: number;
    paused: number;
    failed: number;
    skipped_no_opt_in: number;
    daily_limit: number;
    quota_percent: number;
    quiet_hours_active: boolean;
  };
  rules: WaRuleItem[];
  halaqah_options: Array<{ id_halaqah: number; name_halaqah: string }>;
}

export interface WaTemplateItem {
  id_template: number;
  rule_key: WaRuleKey;
  nama_template: string;
  konten: string;
  is_default: boolean;
  is_rule_enabled: boolean;
  variables: string[];
  preview_rendered: string;
  health: {
    length: number;
    max_length: number;
    is_valid: boolean;
    warnings: string[];
    used_variables: string[];
  };
  updated_at: string;
}

export interface WaBroadcastPreviewResult {
  segment_type: WaSegmentType;
  total_matched: number;
  ready_opt_in: number;
  skipped_no_opt_in: number;
  skipped_invalid_phone: number;
  total_skipped: number;
  estimated_seconds: number;
  estimated_minutes: number;
  estimated_label: string;
  throttle_min_sec: number;
  throttle_max_sec: number;
  quota_remaining: number;
  quiet_hours_active: boolean;
  gateway_paused: boolean;
  timezone_label: string;
}

export interface WaDispatchLogItem {
  id_dispatch: number;
  id_broadcast: number | null;
  broadcast_judul: string | null;
  id_santri: number | null;
  id_wali: number | null;
  nama_wali: string | null;
  nama_santri: string | null;
  nama_halaqah: string | null;
  phone_target: string | null;
  rule_key: WaRuleKey | null;
  pesan: string;
  status: WaDispatchStatus;
  retry_count: number;
  max_retries: number;
  is_retryable: boolean;
  error_message: string | null;
  error_code: string | null;
  deferred_until: string | null;
  sent_at: string | null;
  created_at: string;
}

export interface WaDispatchLogsResponse {
  data: WaDispatchLogItem[];
  summary: {
    all: number;
    sent: number;
    queued: number;
    deferred_quiet_hours: number;
    failed: number;
    retryable_failed: number;
    skipped_no_opt_in: number;
    paused: number;
  };
  pagination: {
    total: number;
    page: number;
    limit: number;
    total_pages: number;
  };
}

export interface UpdateWaGatewayPayload {
  provider?: WaGatewayProvider;
  sender_phone?: string | null;
  api_key?: string | null;
  api_url?: string | null;
  phone_number_id?: string | null;
  quiet_start?: string;
  quiet_end?: string;
  throttle_min_sec?: number;
  throttle_max_sec?: number;
  daily_limit?: number;
  require_opt_in?: boolean;
}
