import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getErrorMessage } from "@/utils/error";
import { waCenterService } from "../api/waCenterService";
import type { UpdateWaGatewayPayload, WaRuleKey, WaSegmentType } from "../types";

export const waCenterKeys = {
  all: ["wa-center"] as const,
  overview: () => [...waCenterKeys.all, "overview"] as const,
  templates: () => [...waCenterKeys.all, "templates"] as const,
  logs: (params: Record<string, unknown>) => [...waCenterKeys.all, "logs", params] as const,
};

export function useWaCenterOverview() {
  return useQuery({
    queryKey: waCenterKeys.overview(),
    queryFn: () => waCenterService.getOverview(),
    staleTime: 30_000,
  });
}

export function useWaTemplates() {
  return useQuery({
    queryKey: waCenterKeys.templates(),
    queryFn: () => waCenterService.listTemplates(),
    staleTime: 60_000,
  });
}

export function useWaLogs(params: {
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}) {
  return useQuery({
    queryKey: waCenterKeys.logs(params),
    queryFn: () => waCenterService.listLogs(params),
    staleTime: 15_000,
  });
}

export function useWaMutations() {
  const qc = useQueryClient();
  const invalidateAll = () => {
    void qc.invalidateQueries({ queryKey: waCenterKeys.all });
  };

  const updateGateway = useMutation({
    mutationFn: (payload: UpdateWaGatewayPayload) => waCenterService.updateGateway(payload),
    onSuccess: () => {
      invalidateAll();
      toast.success("Konfigurasi gateway & pengaman anti-blokir disimpan");
    },
    onError: (err) => toast.error(getErrorMessage(err, "Gagal menyimpan konfigurasi gateway")),
  });

  const testGateway = useMutation({
    mutationFn: () => waCenterService.testGateway(),
    onSuccess: (res) => {
      invalidateAll();
      if (res.ok) toast.success(res.message);
      else toast.error(res.message);
    },
    onError: (err) => toast.error(getErrorMessage(err, "Gagal menguji koneksi gateway")),
  });

  const pauseGateway = useMutation({
    mutationFn: (isPaused: boolean) => waCenterService.pauseGateway(isPaused),
    onSuccess: (_, isPaused) => {
      invalidateAll();
      toast.success(
        isPaused
          ? "Seluruh otomasi WhatsApp dijeda aman"
          : "Otomasi WhatsApp dilanjutkan kembali"
      );
    },
    onError: (err) => toast.error(getErrorMessage(err, "Gagal mengubah status jeda")),
  });

  const updateRule = useMutation({
    mutationFn: (args: {
      ruleKey: WaRuleKey;
      payload: Parameters<typeof waCenterService.updateRule>[1];
    }) => waCenterService.updateRule(args.ruleKey, args.payload),
    onSuccess: () => {
      invalidateAll();
      toast.success("Aturan otomasi diperbarui");
    },
    onError: (err) => toast.error(getErrorMessage(err, "Gagal memperbarui aturan otomasi")),
  });

  const updateTemplate = useMutation({
    mutationFn: (args: { ruleKey: WaRuleKey; konten: string; nama_template?: string }) =>
      waCenterService.updateTemplate(args.ruleKey, {
        konten: args.konten,
        nama_template: args.nama_template,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: waCenterKeys.templates() });
      toast.success("Template pesan berhasil disimpan");
    },
    onError: (err) => toast.error(getErrorMessage(err, "Gagal menyimpan template")),
  });

  const resetTemplate = useMutation({
    mutationFn: (ruleKey: WaRuleKey) => waCenterService.resetTemplate(ruleKey),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: waCenterKeys.templates() });
      toast.success("Template dikembalikan ke redaksi standar");
    },
    onError: (err) => toast.error(getErrorMessage(err, "Gagal mereset template")),
  });

  const testTemplate = useMutation({
    mutationFn: (args: { ruleKey: WaRuleKey; target_phone?: string; konten?: string }) =>
      waCenterService.testTemplate(args.ruleKey, {
        target_phone: args.target_phone,
        konten: args.konten,
      }),
    onSuccess: (res) => {
      invalidateAll();
      toast.success(res?.message || "Pesan uji terkirim");
    },
    onError: (err) => toast.error(getErrorMessage(err, "Gagal mengirim pesan uji")),
  });

  const createBroadcast = useMutation({
    mutationFn: (payload: {
      judul?: string;
      segment_type: WaSegmentType;
      halaqah_ids?: number[];
      pesan_template: string;
    }) => waCenterService.createBroadcast(payload),
    onSuccess: (res) => {
      invalidateAll();
      const s = res?.summary;
      if (s?.deferred > 0) {
        toast.success(`${s.deferred} pesan masuk antrean Jam Tenang`);
      } else if (s?.paused > 0) {
        toast.success(`${s.paused} pesan dijeda aman hingga gateway aktif`);
      } else if (s?.failed > 0) {
        toast.warning(`Broadcast selesai sebagian: ${s.sent} terkirim, ${s.failed} gagal`);
      } else {
        toast.success(`Broadcast berhasil diproses (${s?.sent ?? 0} terkirim)`);
      }
    },
    onError: (err) => toast.error(getErrorMessage(err, "Gagal memproses broadcast")),
  });

  const retryLog = useMutation({
    mutationFn: (idDispatch: number) => waCenterService.retryLog(idDispatch),
    onSuccess: (res) => {
      invalidateAll();
      if (res?.data?.success) toast.success(res.message || "Pesan berhasil dikirim ulang");
      else toast.error(res?.message || "Pengiriman ulang masih gagal");
    },
    onError: (err) => toast.error(getErrorMessage(err, "Gagal mengirim ulang pesan")),
  });

  const retryFailedBatch = useMutation({
    mutationFn: (idBroadcast?: number) => waCenterService.retryFailedBatch(idBroadcast),
    onSuccess: (res) => {
      invalidateAll();
      toast.success(res?.message || "Retry massal selesai");
    },
    onError: (err) => toast.error(getErrorMessage(err, "Gagal menjalankan retry massal")),
  });

  return {
    updateGateway,
    testGateway,
    pauseGateway,
    updateRule,
    updateTemplate,
    resetTemplate,
    testTemplate,
    createBroadcast,
    retryLog,
    retryFailedBatch,
  };
}
