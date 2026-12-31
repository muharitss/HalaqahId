import axiosClient from "@/lib/axiosClient";
import { getErrorMessage } from "@/utils/error";
import type { GlobalResponse, GlobalResponseWithPagination } from "@/types/api/global-response";
import type {
  AntreanVerifikasiItem,
  GenerateBulananPreview,
  JenisTagihan,
  KeuanganDashboardSummary,
  KonfigurasiKeuangan,
  KuitansiDigital,
  PengingatWaResult,
  SiblingCandidate,
  SkemaKeringanan,
  TagihanFilterParams,
  TagihanSantri,
} from "../../types";

export const keuanganService = {
  async getSummary(periode_bulan?: string): Promise<KeuanganDashboardSummary> {
    try {
      const res = await axiosClient.get<GlobalResponse<KeuanganDashboardSummary>>(
        "/keuangan/summary",
        { params: periode_bulan ? { periode_bulan } : undefined }
      );
      if (!res.data.data) throw new Error("Ringkasan keuangan tidak tersedia");
      return res.data.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal memuat ringkasan keuangan"));
    }
  },

  async getKonfigurasi(): Promise<KonfigurasiKeuangan> {
    try {
      const res = await axiosClient.get<GlobalResponse<KonfigurasiKeuangan>>(
        "/keuangan/konfigurasi"
      );
      if (!res.data.data) throw new Error("Konfigurasi keuangan tidak tersedia");
      return res.data.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal memuat konfigurasi keuangan"));
    }
  },

  async updateKonfigurasi(payload: Record<string, unknown>): Promise<KonfigurasiKeuangan> {
    try {
      const res = await axiosClient.put<GlobalResponse<KonfigurasiKeuangan>>(
        "/keuangan/konfigurasi",
        payload
      );
      if (!res.data.data) throw new Error("Gagal menyimpan konfigurasi");
      return res.data.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal menyimpan konfigurasi keuangan"));
    }
  },

  async listJenisTagihan(): Promise<JenisTagihan[]> {
    try {
      const res = await axiosClient.get<GlobalResponse<JenisTagihan[]>>(
        "/keuangan/jenis-tagihan"
      );
      return res.data.data || [];
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal memuat jenis tagihan"));
    }
  },

  async createJenisTagihan(payload: Record<string, unknown>): Promise<JenisTagihan> {
    try {
      const res = await axiosClient.post<GlobalResponse<JenisTagihan>>(
        "/keuangan/jenis-tagihan",
        payload
      );
      if (!res.data.data) throw new Error("Gagal membuat jenis tagihan");
      return res.data.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal membuat jenis tagihan"));
    }
  },

  async updateJenisTagihan(id: number, payload: Record<string, unknown>): Promise<JenisTagihan> {
    try {
      const res = await axiosClient.put<GlobalResponse<JenisTagihan>>(
        `/keuangan/jenis-tagihan/${id}`,
        payload
      );
      if (!res.data.data) throw new Error("Gagal memperbarui jenis tagihan");
      return res.data.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal memperbarui jenis tagihan"));
    }
  },

  async deleteJenisTagihan(id: number): Promise<void> {
    try {
      await axiosClient.delete(`/keuangan/jenis-tagihan/${id}`);
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal menghapus jenis tagihan"));
    }
  },

  async listBeasiswa(): Promise<SkemaKeringanan[]> {
    try {
      const res = await axiosClient.get<GlobalResponse<SkemaKeringanan[]>>("/keuangan/beasiswa");
      return res.data.data || [];
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal memuat daftar beasiswa"));
    }
  },

  async detectSiblings(): Promise<SiblingCandidate[]> {
    try {
      const res = await axiosClient.get<GlobalResponse<SiblingCandidate[]>>(
        "/keuangan/beasiswa/deteksi-saudara"
      );
      return res.data.data || [];
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal mendeteksi kandidat kakak-beradik"));
    }
  },

  async createBeasiswa(payload: Record<string, unknown>): Promise<SkemaKeringanan> {
    try {
      const res = await axiosClient.post<GlobalResponse<SkemaKeringanan>>(
        "/keuangan/beasiswa",
        payload
      );
      if (!res.data.data) throw new Error("Gagal menambahkan skema keringanan");
      return res.data.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal menambahkan skema keringanan"));
    }
  },

  async deleteBeasiswa(id: number): Promise<void> {
    try {
      await axiosClient.delete(`/keuangan/beasiswa/${id}`);
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal menghapus skema keringanan"));
    }
  },

  async listTagihan(
    params?: TagihanFilterParams
  ): Promise<GlobalResponseWithPagination<TagihanSantri[]>> {
    try {
      const res = await axiosClient.get<GlobalResponseWithPagination<TagihanSantri[]>>(
        "/keuangan/tagihan",
        { params }
      );
      return res.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal memuat daftar tagihan santri"));
    }
  },

  async getTagihanDetail(id: number): Promise<TagihanSantri> {
    try {
      const res = await axiosClient.get<GlobalResponse<TagihanSantri>>(`/keuangan/tagihan/${id}`);
      if (!res.data.data) throw new Error("Detail tagihan tidak ditemukan");
      return res.data.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal memuat detail tagihan"));
    }
  },

  async previewGenerateBulanan(periode_bulan: string): Promise<GenerateBulananPreview> {
    try {
      const res = await axiosClient.get<GlobalResponse<GenerateBulananPreview>>(
        "/keuangan/tagihan/generate-preview",
        { params: { periode_bulan } }
      );
      if (!res.data.data) throw new Error("Pratinjau tidak tersedia");
      return res.data.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal memuat pratinjau generate tagihan"));
    }
  },

  async generateTagihanBulanan(payload: { periode_bulan: string; id_jenis_tagihan?: number }) {
    try {
      const res = await axiosClient.post<
        GlobalResponse<{
          periode_bulan: string;
          created_reguler: number;
          created_beasiswa: number;
          created_total: number;
          skipped: number;
        }>
      >("/keuangan/tagihan/generate-bulanan", payload);
      return res.data.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal menerbitkan tagihan bulanan"));
    }
  },

  async createTagihanInsidental(payload: Record<string, unknown>) {
    try {
      const res = await axiosClient.post<GlobalResponse<{ created_count: number }>>(
        "/keuangan/tagihan/insidental",
        payload
      );
      return res.data.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal menerbitkan tagihan insidental"));
    }
  },

  async listAntreanVerifikasi(): Promise<AntreanVerifikasiItem[]> {
    try {
      const res = await axiosClient.get<GlobalResponse<AntreanVerifikasiItem[]>>(
        "/keuangan/verifikasi"
      );
      return res.data.data || [];
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal memuat antrean verifikasi transfer"));
    }
  },

  async verifikasiPembayaran(idPembayaran: number, kirim_wa = true) {
    try {
      const res = await axiosClient.post(`/keuangan/pembayaran/${idPembayaran}/verifikasi`, {
        kirim_wa,
      });
      return res.data.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal memverifikasi pembayaran"));
    }
  },

  async tolakPembayaran(idPembayaran: number, alasan: string, kirim_wa = true) {
    try {
      const res = await axiosClient.post(`/keuangan/pembayaran/${idPembayaran}/tolak`, {
        alasan,
        kirim_wa,
      });
      return res.data.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal menolak bukti transfer"));
    }
  },

  async catatPembayaranTunai(payload: {
    id_tagihan: number;
    nominal_bayar: number;
    tanggal_bayar?: string;
    catatan?: string;
    kirim_wa?: boolean;
  }) {
    try {
      const res = await axiosClient.post("/keuangan/pembayaran/tunai", payload);
      return res.data.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal mencatat pembayaran tunai"));
    }
  },

  async voidPembayaran(idPembayaran: number, alasan: string) {
    try {
      const res = await axiosClient.post(`/keuangan/pembayaran/${idPembayaran}/void`, { alasan });
      return res.data.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal membatalkan pembayaran"));
    }
  },

  async getKuitansi(idPembayaran: number): Promise<KuitansiDigital> {
    try {
      const res = await axiosClient.get<GlobalResponse<KuitansiDigital>>(
        `/keuangan/pembayaran/${idPembayaran}/kuitansi`
      );
      if (!res.data.data) throw new Error("Kuitansi tidak ditemukan");
      return res.data.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal memuat kuitansi digital"));
    }
  },

  async kirimPengingatWa(payload: {
    periode_bulan?: string;
    id_halaqah?: number;
    id_tagihan_list?: number[];
    template_type: "h3" | "due";
  }): Promise<PengingatWaResult> {
    try {
      const res = await axiosClient.post<GlobalResponse<PengingatWaResult>>(
        "/keuangan/pengingat-wa",
        payload
      );
      if (!res.data.data) throw new Error("Gagal memproses pengingat WA");
      return res.data.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal mengirim pengingat WhatsApp"));
    }
  },

  async exportCsv(params?: TagihanFilterParams): Promise<void> {
    try {
      const res = await axiosClient.get("/keuangan/tagihan/export", {
        params,
        responseType: "blob",
      });
      const blob = new Blob([res.data], { type: "text/csv;charset=utf-8;" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `rekap-keuangan-${params?.periode_bulan || "semua"}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal mengekspor rekap CSV"));
    }
  },
};
