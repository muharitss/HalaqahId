import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  convertPpdbApplicants,
  createPpdbTestSession,
  createPpdbWave,
  decidePpdbApplicants,
  fetchPpdbConversionPreview,
  fetchPpdbExaminerQueue,
  fetchPpdbPipeline,
  fetchPpdbWaves,
  fetchPublicMicrosite,
  promotePpdbWaitlist,
  requestPpdbRevision,
  sendPpdbAnnouncementWa,
  submitPpdbAssessment,
  updatePpdbWave,
  verifyPpdbApplicant,
  type AssessmentPayload,
  type UpsertWavePayload,
} from "../api/ppdb.api";
import type { BerkasKey, ModeTesPpdb } from "../types/ppdb.types";

function extractErrorMessage(err: unknown, fallback: string): string {
  const e = err as { response?: { data?: { message?: string } }; message?: string };
  return e?.response?.data?.message || e?.message || fallback;
}

export const ppdbKeys = {
  all: ["ppdb"] as const,
  public: (slug: string) => [...ppdbKeys.all, "public", slug] as const,
  waves: () => [...ppdbKeys.all, "waves"] as const,
  pipeline: (params: Record<string, unknown>) => [...ppdbKeys.all, "pipeline", params] as const,
  examiner: (waveId?: number | null) => [...ppdbKeys.all, "examiner", waveId ?? "all"] as const,
  conversion: (waveId?: number | null) => [...ppdbKeys.all, "conversion", waveId ?? "all"] as const,
};

export function usePublicMicrosite(slug: string) {
  return useQuery({
    queryKey: ppdbKeys.public(slug),
    queryFn: () => fetchPublicMicrosite(slug),
    enabled: Boolean(slug),
  });
}

export function usePpdbWaves() {
  return useQuery({
    queryKey: ppdbKeys.waves(),
    queryFn: fetchPpdbWaves,
  });
}

export function usePpdbPipeline(params: {
  id_gelombang?: number | null;
  status?: string;
  id_program?: string;
  jenis_kelamin?: string;
  search?: string;
}) {
  return useQuery({
    queryKey: ppdbKeys.pipeline(params),
    queryFn: () => fetchPpdbPipeline(params),
  });
}

export function usePpdbExaminerQueue(id_gelombang?: number | null) {
  return useQuery({
    queryKey: ppdbKeys.examiner(id_gelombang),
    queryFn: () => fetchPpdbExaminerQueue(id_gelombang),
  });
}

export function usePpdbConversionPreview(id_gelombang?: number | null) {
  return useQuery({
    queryKey: ppdbKeys.conversion(id_gelombang),
    queryFn: () => fetchPpdbConversionPreview(id_gelombang),
  });
}

export function useSaveWaveMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id?: number; payload: UpsertWavePayload }) =>
      id ? updatePpdbWave(id, payload) : createPpdbWave(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ppdbKeys.all });
      toast.success("Pengaturan gelombang PPDB berhasil disimpan");
    },
    onError: (err) => toast.error(extractErrorMessage(err, "Gagal menyimpan gelombang PPDB")),
  });
}

export function useVerifyApplicantMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, id_sesi_tes }: { id: number; id_sesi_tes?: number | null }) =>
      verifyPpdbApplicant(id, { id_sesi_tes }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ppdbKeys.all });
      toast.success(
        res.status === "TERJADWAL_TES"
          ? "Berkas terverifikasi & peserta dijadwalkan tes"
          : "Berkas pendaftar berhasil diverifikasi"
      );
    },
    onError: (err) => toast.error(extractErrorMessage(err, "Gagal memverifikasi berkas")),
  });
}

export function useRequestRevisionMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      revisi_berkas_fields,
      catatan_revisi,
    }: {
      id: number;
      revisi_berkas_fields: BerkasKey[];
      catatan_revisi: string;
    }) => requestPpdbRevision(id, { revisi_berkas_fields, catatan_revisi }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ppdbKeys.all });
      toast.success("Permintaan revisi berkas berhasil disimpan");
    },
    onError: (err) => toast.error(extractErrorMessage(err, "Gagal meminta revisi berkas")),
  });
}

export function usePromoteWaitlistMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => promotePpdbWaitlist(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ppdbKeys.all });
      toast.success("Pendaftar dipromosikan ke antrean verifikasi");
    },
    onError: (err) => toast.error(extractErrorMessage(err, "Gagal mempromosikan daftar tunggu")),
  });
}

export function useCreateTestSessionMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      id_gelombang: number;
      id_penguji: number;
      tanggal: string;
      jam_mulai: string;
      jam_selesai: string;
      mode: ModeTesPpdb;
      lokasi_atau_link?: string;
      kapasitas_peserta: number;
    }) => createPpdbTestSession(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ppdbKeys.all });
      toast.success("Sesi tes penempatan berhasil ditambahkan");
    },
    onError: (err) => toast.error(extractErrorMessage(err, "Gagal membuat sesi tes")),
  });
}

export function useSubmitAssessmentMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: AssessmentPayload }) =>
      submitPpdbAssessment(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ppdbKeys.all });
      toast.success("Penilaian & rekomendasi halaqah berhasil disimpan");
    },
    onError: (err) => toast.error(extractErrorMessage(err, "Gagal menyimpan penilaian tes")),
  });
}

export function useDecideApplicantsMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { ids: number[]; keputusan: "LULUS" | "CADANGAN" | "TIDAK_LULUS" }) =>
      decidePpdbApplicants(payload),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ppdbKeys.all });
      toast.success(`${res.updated} pendaftar diperbarui ke status ${res.keputusan}`);
    },
    onError: (err) => toast.error(extractErrorMessage(err, "Gagal menetapkan keputusan")),
  });
}

export function useSendAnnouncementWaMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (ids: number[]) => sendPpdbAnnouncementWa(ids),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ppdbKeys.all });
      toast.success(`Pengumuman WA diproses untuk ${res.total} wali santri`);
    },
    onError: (err) => toast.error(extractErrorMessage(err, "Gagal mengirim pengumuman WA")),
  });
}

export function useConvertApplicantsMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (ids: number[]) => convertPpdbApplicants(ids),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ppdbKeys.all });
      toast.success(
        `${res.converted.length} santri aktif berhasil dibuat dengan NIS otomatis` +
          (res.skipped.length > 0 ? ` (${res.skipped.length} dilewati)` : "")
      );
    },
    onError: (err) => toast.error(extractErrorMessage(err, "Gagal mengonversi ke santri aktif")),
  });
}
