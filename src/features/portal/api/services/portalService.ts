import axios from "axios";
import { getErrorMessage } from "@/utils/error";
import type { GlobalResponse } from "@/types/api/global-response";
import type {
  VerifyPortalPayload,
  RequestPortalOtpPayload,
  RequestPortalOtpResponse,
  VerifyPortalOtpPayload,
  PortalSessionData,
  PortalSantriProfile,
  PortalProgressResponse,
  PortalSetoranResponse,
  PortalAbsensiResponse,
  PortalUjianRecord,
  PortalSetoranRecord,
  PortalAbsensiRecord,
  PortalAbsensiSummary,
  PortalPagination,
  PortalRaporRecord,
  PortalIjazahRecord,
  PortalPengumumanRecord,
  PortalIzinListResponse,
  PortalIzinRecord,
  PortalCreateIzinPayload,
  PortalWeeklyDigest,
  PortalLearningPlan,
  PortalMutasyabihatPair,
  PortalMushafPage,
  PortalTagihanResponse,
} from "../../types";
import type { KuitansiDigital } from "@/features/keuangan/types";
import type {
  KelancaranSimakan,
  PortalBukuPenghubungResponse,
} from "@/features/buku-penghubung/types";

export const PORTAL_TOKEN_KEY = "portal_token";
export const PORTAL_SESSION_KEY = "portal_session";
export const PORTAL_SESSION_EXPIRED_EVENT = "halaqah:portal-session-expired";

export const portalClient = axios.create({
  baseURL: import.meta.env?.VITE_API_URL || "/api",
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

portalClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(PORTAL_TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

portalClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url = String(error?.config?.url || "");
    const isAuthEndpoint =
      url.includes("/portal/otp/") ||
      url.includes("/portal/request-otp") ||
      url.includes("/portal/verify-otp") ||
      url.includes("/portal/verify");

    if (status === 401 && !isAuthEndpoint && typeof window !== "undefined") {
      localStorage.removeItem(PORTAL_TOKEN_KEY);
      localStorage.removeItem(PORTAL_SESSION_KEY);
      window.dispatchEvent(new CustomEvent(PORTAL_SESSION_EXPIRED_EVENT));
    }
    return Promise.reject(error);
  }
);

export const portalService = {
  // 1a. Minta Kode OTP WhatsApp
  async requestOtp(payload: RequestPortalOtpPayload): Promise<RequestPortalOtpResponse> {
    try {
      const response = await portalClient.post<GlobalResponse<RequestPortalOtpResponse>>(
        "/portal/otp/request",
        payload
      );
      if (!response.data.data) {
        throw new Error(response.data.message || "Gagal mengirim kode OTP");
      }
      return response.data.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal mengirim kode OTP ke WhatsApp wali"));
    }
  },

  // 1b. Verifikasi Kode OTP
  async verifyOtp(payload: VerifyPortalOtpPayload): Promise<PortalSessionData> {
    try {
      const response = await portalClient.post<GlobalResponse<PortalSessionData>>(
        "/portal/otp/verify",
        payload
      );
      if (!response.data.data) {
        throw new Error(response.data.message || "Gagal verifikasi kode OTP");
      }
      return response.data.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Kode OTP salah atau telah kedaluwarsa"));
    }
  },

  // 1c. Verifikasi Akses Portal (legacy/dev direct fallback)
  async verify(payload: VerifyPortalPayload): Promise<PortalSessionData> {
    try {
      const response = await portalClient.post<GlobalResponse<PortalSessionData>>(
        "/portal/verify",
        payload
      );
      if (!response.data.data) {
        throw new Error(response.data.message || "Gagal verifikasi portal");
      }
      return response.data.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal memverifikasi akses portal wali"));
    }
  },

  // 2. Logout Portal Wali
  async logout(): Promise<void> {
    try {
      await portalClient.post<GlobalResponse<null>>("/portal/logout");
    } catch {
      // Non-blocking logout call
    }
  },

  // 3. Profil Santri Terkait
  async getSantri(): Promise<PortalSantriProfile> {
    try {
      const response = await portalClient.get<GlobalResponse<PortalSantriProfile>>(
        "/portal/santri"
      );
      if (!response.data.data) {
        throw new Error("Data profil santri tidak ditemukan");
      }
      return response.data.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal memuat profil santri"));
    }
  },

  // 4. Progress Hafalan Santri
  async getProgress(): Promise<PortalProgressResponse> {
    try {
      const response = await portalClient.get<GlobalResponse<PortalProgressResponse>>(
        "/portal/progress"
      );
      if (!response.data.data) {
        throw new Error("Data progress hafalan tidak ditemukan");
      }
      return response.data.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal memuat progress hafalan santri"));
    }
  },

  // 5. Riwayat Setoran Santri
  async getSetoran(page: number = 1, limit: number = 20): Promise<PortalSetoranResponse> {
    try {
      const response = await portalClient.get<
        GlobalResponse<PortalSetoranRecord[]> & { pagination?: PortalPagination }
      >("/portal/setoran", {
        params: { page, limit },
      });
      return {
        data: response.data.data || [],
        pagination: response.data.pagination || {
          total: response.data.data?.length || 0,
          page,
          limit,
          total_pages: Math.max(1, Math.ceil((response.data.data?.length || 0) / limit)),
        },
      };
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal memuat riwayat setoran santri"));
    }
  },

  // 6. Riwayat Absensi Santri
  async getAbsensi(page: number = 1, limit: number = 30): Promise<PortalAbsensiResponse> {
    try {
      const response = await portalClient.get<
        GlobalResponse<{
          data: PortalAbsensiRecord[];
          summary: PortalAbsensiSummary;
        }> & { pagination?: PortalPagination }
      >("/portal/absensi", {
        params: { page, limit },
      });
      return {
        data: response.data.data?.data || [],
        summary: response.data.data?.summary || {
          hadir: 0,
          izin: 0,
          sakit: 0,
          alfa: 0,
          total: 0,
        },
        pagination: response.data.pagination || {
          total: response.data.data?.data?.length || 0,
          page,
          limit,
          total_pages: Math.max(1, Math.ceil((response.data.data?.data?.length || 0) / limit)),
        },
      };
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal memuat riwayat absensi santri"));
    }
  },

  // 7. Hasil Ujian Santri
  async getUjian(): Promise<PortalUjianRecord[]> {
    try {
      const response = await portalClient.get<GlobalResponse<PortalUjianRecord[]>>(
        "/portal/ujian"
      );
      return response.data.data || [];
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal memuat hasil ujian santri"));
    }
  },

  // 8. Rapor Santri Terpublikasi
  async getRapor(): Promise<PortalRaporRecord[]> {
    try {
      const response = await portalClient.get<GlobalResponse<PortalRaporRecord[]>>(
        "/portal/rapor"
      );
      return response.data.data || [];
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal memuat rapor santri"));
    }
  },

  // 9. Ijazah Santri
  async getIjazah(): Promise<PortalIjazahRecord[]> {
    try {
      const response = await portalClient.get<GlobalResponse<PortalIjazahRecord[]>>(
        "/portal/ijazah"
      );
      return response.data.data || [];
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal memuat daftar ijazah santri"));
    }
  },

  // 10. Pengumuman Sekolah / Santri
  async getPengumuman(): Promise<PortalPengumumanRecord[]> {
    try {
      const response = await portalClient.get<GlobalResponse<PortalPengumumanRecord[]>>(
        "/portal/pengumuman"
      );
      return response.data.data || [];
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal memuat pengumuman santri"));
    }
  },

  // 10b. Tandai pengumuman sudah dibaca wali
  async markPengumumanRead(idPengumuman: number): Promise<{ id_pengumuman: number; is_read: boolean }> {
    try {
      const response = await portalClient.post<
        GlobalResponse<{ id_pengumuman: number; is_read: boolean }>
      >(`/portal/pengumuman/${idPengumuman}/read`);
      return response.data.data || { id_pengumuman: idPengumuman, is_read: true };
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal menandai pengumuman dibaca"));
    }
  },

  // 10c. Daftar pengajuan izin santri di Portal Wali
  async getIzin(): Promise<PortalIzinListResponse> {
    try {
      const response = await portalClient.get<GlobalResponse<PortalIzinListResponse>>(
        "/portal/izin"
      );
      return (
        response.data.data || {
          data: [],
          summary: { total: 0, pending: 0, disetujui: 0, ditolak: 0 },
        }
      );
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal memuat riwayat izin santri"));
    }
  },

  // 10d. Ajukan izin santri dari Portal Wali
  async ajukanIzin(payload: PortalCreateIzinPayload): Promise<PortalIzinRecord> {
    try {
      const response = await portalClient.post<GlobalResponse<PortalIzinRecord>>(
        "/portal/izin",
        payload
      );
      if (!response.data.data) {
        throw new Error(response.data.message || "Gagal mengirim pengajuan izin");
      }
      return response.data.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal mengirim pengajuan izin"));
    }
  },

  // 10e. Ringkasan pekanan khusus orang tua
  async getWeeklyDigest(): Promise<PortalWeeklyDigest> {
    try {
      const response = await portalClient.get<GlobalResponse<PortalWeeklyDigest>>(
        "/portal/weekly-digest"
      );
      if (!response.data.data) {
        throw new Error("Ringkasan pekanan tidak tersedia");
      }
      return response.data.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal memuat ringkasan pekanan wali"));
    }
  },

  // 11. Rencana Belajar & Antrean Muraja'ah Santri
  async getLearningPlan(): Promise<PortalLearningPlan> {
    try {
      const response = await portalClient.get<GlobalResponse<PortalLearningPlan>>(
        "/portal/learning-plan"
      );
      if (!response.data.data) {
        throw new Error("Data rencana belajar tidak ditemukan");
      }
      return response.data.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal memuat rencana belajar santri"));
    }
  },

  // 12. Ayat Mutasyabihat Terkurasi Santri
  async getMutasyabihat(q?: string): Promise<PortalMutasyabihatPair[]> {
    try {
      const trimmed = q?.trim();
      const response = await portalClient.get<GlobalResponse<PortalMutasyabihatPair[]>>(
        "/portal/mutasyabihat",
        {
          params: trimmed ? { q: trimmed } : undefined,
        }
      );
      return response.data.data || [];
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal memuat daftar ayat mutasyabihat"));
    }
  },

  // 13. Halaman Mushaf Terverifikasi (via portalClient terisolasi)
  async getMushafPage(
    page: number,
    mushaf: string = "madinah-15"
  ): Promise<PortalMushafPage> {
    if (page < 1 || page > 604) {
      throw new Error(`Nomor halaman mushaf tidak valid: ${page}. Harus antara 1–604.`);
    }
    try {
      const response = await portalClient.get<{
        success: boolean;
        data: PortalMushafPage;
      }>(`/quran/page/${page}`, {
        params: { mushaf },
      });
      if (!response.data?.success || !response.data.data) {
        throw new Error(`Gagal memuat halaman mushaf ${page}`);
      }
      return response.data.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, `Gagal memuat halaman mushaf ${page}`));
    }
  },

  // 14. Tagihan & Pembayaran SPP / Syahriah Santri
  async getTagihan(): Promise<PortalTagihanResponse> {
    try {
      const response = await portalClient.get<GlobalResponse<PortalTagihanResponse>>(
        "/portal/tagihan"
      );
      return (
        response.data.data || {
          label_spp: "Syahriah",
          active_count: 0,
          payment_info: {
            daftar_rekening_bank: [],
            online_payment_enabled: false,
            payment_gateway_provider: "OFF",
            biaya_admin_ditanggung: "WALI",
            kontak_bendahara_wa: null,
            nama_bendahara: "Bendahara Lembaga",
          },
          tagihan: [],
        }
      );
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal memuat tagihan santri"));
    }
  },

  async createTagihanCheckout(
    idTagihan: number,
    payload: { metode: "QRIS" | "VIRTUAL_ACCOUNT"; nominal_bayar?: number }
  ): Promise<{
    id_pembayaran: number;
    payment_ref: string;
    provider: string;
    checkout_url: string;
    payment_token: string;
    nominal_bayar: number;
  }> {
    try {
      const response = await portalClient.post(`/portal/tagihan/${idTagihan}/checkout`, payload);
      return response.data.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal membuat tautan pembayaran"));
    }
  },

  async createTagihanBuktiUploadUrl(
    idTagihan: number,
    payload: { file_name: string; content_type: string }
  ): Promise<{ url: string; uploadUrl?: string; storageKey: string }> {
    try {
      const response = await portalClient.post(
        `/portal/tagihan/${idTagihan}/bukti-upload-url`,
        payload
      );
      return response.data.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal menyiapkan unggahan bukti transfer"));
    }
  },

  async submitTagihanTransferManual(
    idTagihan: number,
    payload: {
      nominal_bayar: number;
      bukti_transfer_key: string;
      bank_pengirim?: string;
      catatan?: string;
    }
  ) {
    try {
      const response = await portalClient.post(`/portal/tagihan/${idTagihan}/transfer`, payload);
      return response.data.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal mengirim bukti transfer"));
    }
  },

  async getTagihanKuitansi(idPembayaran: number): Promise<KuitansiDigital> {
    try {
      const response = await portalClient.get<GlobalResponse<KuitansiDigital>>(
        `/portal/tagihan/kuitansi/${idPembayaran}`
      );
      if (!response.data.data) {
        throw new Error("Kuitansi tidak ditemukan");
      }
      return response.data.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal memuat kuitansi digital"));
    }
  },

  // 15. Buku Penghubung & Mutaba'ah Rumah (1-Tap)
  async getBukuPenghubung(idSantri?: number): Promise<PortalBukuPenghubungResponse> {
    try {
      const response = await portalClient.get<GlobalResponse<PortalBukuPenghubungResponse>>(
        "/portal/buku-penghubung",
        { params: idSantri ? { id_santri: idSantri } : undefined }
      );
      if (!response.data.data) {
        throw new Error("Data Buku Penghubung tidak tersedia");
      }
      return response.data.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal memuat Buku Penghubung"));
    }
  },

  async submitMutabaahCheckin(payload: {
    id_santri: number;
    kelancaran: KelancaranSimakan;
    catatan_wali?: string | null;
  }) {
    try {
      const response = await portalClient.post("/portal/buku-penghubung/checkin", payload);
      return response.data.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal menyimpan simakan hari ini"));
    }
  },
};
