import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { keuanganService } from "../services/keuanganService";
import { KEUANGAN_KEYS } from "../queries/useKeuanganQueries";

function useInvalidateKeuangan() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: KEUANGAN_KEYS.all });
}

export function useGenerateTagihanBulanan() {
  const invalidate = useInvalidateKeuangan();
  return useMutation({
    mutationFn: keuanganService.generateTagihanBulanan,
    onSuccess: (res) => {
      invalidate();
      toast.success(
        `Tagihan diterbitkan: ${res?.created_total ?? 0} baru (${res?.created_beasiswa ?? 0} beasiswa), ${res?.skipped ?? 0} dilewati.`
      );
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useCreateTagihanInsidental() {
  const invalidate = useInvalidateKeuangan();
  return useMutation({
    mutationFn: keuanganService.createTagihanInsidental,
    onSuccess: (res) => {
      invalidate();
      toast.success(`Berhasil menerbitkan ${res?.created_count ?? 0} tagihan insidental.`);
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useVerifikasiPembayaran() {
  const invalidate = useInvalidateKeuangan();
  return useMutation({
    mutationFn: ({ idPembayaran, kirimWa }: { idPembayaran: number; kirimWa?: boolean }) =>
      keuanganService.verifikasiPembayaran(idPembayaran, kirimWa),
    onSuccess: (res) => {
      invalidate();
      toast.success(
        `Pembayaran terverifikasi · Kuitansi ${res?.pembayaran?.nomor_kuitansi || "terbit"}.`
      );
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useTolakPembayaran() {
  const invalidate = useInvalidateKeuangan();
  return useMutation({
    mutationFn: ({
      idPembayaran,
      alasan,
      kirimWa,
    }: {
      idPembayaran: number;
      alasan: string;
      kirimWa?: boolean;
    }) => keuanganService.tolakPembayaran(idPembayaran, alasan, kirimWa),
    onSuccess: () => {
      invalidate();
      toast.success("Bukti transfer ditolak & wali santri diberi pemberitahuan sopan.");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useCatatPembayaranTunai() {
  const invalidate = useInvalidateKeuangan();
  return useMutation({
    mutationFn: keuanganService.catatPembayaranTunai,
    onSuccess: (res) => {
      invalidate();
      toast.success(
        `Pembayaran tunai tercatat · Kuitansi ${res?.pembayaran?.nomor_kuitansi || "terbit"}.`
      );
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useVoidPembayaran() {
  const invalidate = useInvalidateKeuangan();
  return useMutation({
    mutationFn: ({ idPembayaran, alasan }: { idPembayaran: number; alasan: string }) =>
      keuanganService.voidPembayaran(idPembayaran, alasan),
    onSuccess: () => {
      invalidate();
      toast.success("Pembayaran berhasil dibatalkan (void) dan tercatat di log audit.");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useKirimPengingatWa() {
  const invalidate = useInvalidateKeuangan();
  return useMutation({
    mutationFn: keuanganService.kirimPengingatWa,
    onSuccess: (res) => {
      invalidate();
      toast.success(
        `Pengingat WA selesai: ${res.sent} terkirim, ${res.skipped} dilewati, ${res.failed} gagal.`
      );
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useCreateJenisTagihan() {
  const invalidate = useInvalidateKeuangan();
  return useMutation({
    mutationFn: keuanganService.createJenisTagihan,
    onSuccess: () => {
      invalidate();
      toast.success("Jenis tagihan berhasil ditambahkan.");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useDeleteJenisTagihan() {
  const invalidate = useInvalidateKeuangan();
  return useMutation({
    mutationFn: keuanganService.deleteJenisTagihan,
    onSuccess: () => {
      invalidate();
      toast.success("Jenis tagihan dinonaktifkan.");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useCreateBeasiswa() {
  const invalidate = useInvalidateKeuangan();
  return useMutation({
    mutationFn: keuanganService.createBeasiswa,
    onSuccess: () => {
      invalidate();
      toast.success("Skema keringanan/beasiswa berhasil ditambahkan.");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useDeleteBeasiswa() {
  const invalidate = useInvalidateKeuangan();
  return useMutation({
    mutationFn: keuanganService.deleteBeasiswa,
    onSuccess: () => {
      invalidate();
      toast.success("Skema keringanan dihapus.");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useUpdateKonfigurasiKeuangan() {
  const invalidate = useInvalidateKeuangan();
  return useMutation({
    mutationFn: keuanganService.updateKonfigurasi,
    onSuccess: () => {
      invalidate();
      toast.success("Pengaturan keuangan berhasil disimpan.");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}
