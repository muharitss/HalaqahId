import axiosClient from "@/lib/axiosClient";
import type { GlobalResponse } from "@/types/api/global-response";
import type {
  UpdateWaGatewayPayload,
  WaBroadcastPreviewResult,
  WaCenterOverview,
  WaDispatchLogItem,
  WaDispatchLogsResponse,
  WaRuleKey,
  WaSegmentType,
  WaTemplateItem,
} from "../types";

export const waCenterService = {
  async getOverview(): Promise<WaCenterOverview> {
    const res = await axiosClient.get<GlobalResponse<WaCenterOverview>>("/wa-center/overview");
    if (!res.data.data) throw new Error(res.data.message || "Gagal memuat WA Center");
    return res.data.data;
  },

  async updateGateway(payload: UpdateWaGatewayPayload) {
    const res = await axiosClient.put("/wa-center/gateway", payload);
    return res.data.data;
  },

  async testGateway(): Promise<{ ok: boolean; message: string }> {
    const res = await axiosClient.post("/wa-center/gateway/test");
    return res.data.data;
  },

  async pauseGateway(isPaused: boolean) {
    const res = await axiosClient.post("/wa-center/gateway/pause", { is_paused: isPaused });
    return res.data.data;
  },

  async updateRule(
    ruleKey: WaRuleKey,
    payload: {
      is_enabled?: boolean;
      dispatch_mode?: "IMMEDIATE" | "SCHEDULED";
      schedule_day?: string | null;
      schedule_time?: string | null;
      delay_minutes?: number;
    }
  ) {
    const res = await axiosClient.put(`/wa-center/rules/${ruleKey}`, payload);
    return res.data.data;
  },

  async listTemplates(): Promise<WaTemplateItem[]> {
    const res = await axiosClient.get<GlobalResponse<WaTemplateItem[]>>("/wa-center/templates");
    return res.data.data || [];
  },

  async updateTemplate(ruleKey: WaRuleKey, payload: { konten: string; nama_template?: string }) {
    const res = await axiosClient.put(`/wa-center/templates/${ruleKey}`, payload);
    return res.data.data;
  },

  async resetTemplate(ruleKey: WaRuleKey) {
    const res = await axiosClient.post(`/wa-center/templates/${ruleKey}/reset`);
    return res.data.data;
  },

  async testTemplate(ruleKey: WaRuleKey, payload: { target_phone?: string; konten?: string }) {
    const res = await axiosClient.post(`/wa-center/templates/${ruleKey}/test`, payload);
    return res.data.data;
  },

  async previewBroadcast(payload: {
    segment_type: WaSegmentType;
    halaqah_ids?: number[];
    pesan_template?: string;
  }): Promise<WaBroadcastPreviewResult> {
    const res = await axiosClient.post<GlobalResponse<WaBroadcastPreviewResult>>(
      "/wa-center/broadcast/preview",
      payload
    );
    if (!res.data.data) throw new Error(res.data.message || "Gagal menghitung segmen");
    return res.data.data;
  },

  async createBroadcast(payload: {
    judul?: string;
    segment_type: WaSegmentType;
    halaqah_ids?: number[];
    pesan_template: string;
  }) {
    const res = await axiosClient.post("/wa-center/broadcast", payload);
    return res.data.data;
  },

  async listLogs(params: {
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<WaDispatchLogsResponse> {
    const res = await axiosClient.get<
      GlobalResponse<{ data: WaDispatchLogItem[]; summary: WaDispatchLogsResponse["summary"] }> & {
        pagination?: WaDispatchLogsResponse["pagination"];
      }
    >("/wa-center/logs", { params });
    return {
      data: res.data.data?.data || [],
      summary: res.data.data?.summary || {
        all: 0,
        sent: 0,
        queued: 0,
        deferred_quiet_hours: 0,
        failed: 0,
        retryable_failed: 0,
        skipped_no_opt_in: 0,
        paused: 0,
      },
      pagination: res.data.pagination || {
        total: 0,
        page: params.page || 1,
        limit: params.limit || 20,
        total_pages: 1,
      },
    };
  },

  async retryLog(idDispatch: number) {
    const res = await axiosClient.post(`/wa-center/logs/${idDispatch}/retry`);
    return res.data;
  },

  async retryFailedBatch(idBroadcast?: number) {
    const res = await axiosClient.post("/wa-center/logs/retry-failed", {
      ...(idBroadcast ? { id_broadcast: idBroadcast } : {}),
    });
    return res.data;
  },
};
