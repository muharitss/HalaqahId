import axiosClient from "@/lib/axiosClient";
import { getErrorMessage } from "@/utils/error";
import { type Santri, type SantriWali, type HubunganWali, type CreateSantriData, type UpdateSantriData } from "../../types";

export const santriService = {
  // 1. Create Santri
  async create(data: CreateSantriData): Promise<Santri> {
    try {
      const response = await axiosClient.post("/santri", data);
      return response.data.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal menambah santri"));
    }
  },

  // 2. Get Santri List (Auto-Filter berdasarkan role)
  async getAll(): Promise<Santri[]> {
    try {
      const response = await axiosClient.get("/santri", { params: { limit: 1000 } });
      return response.data.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal mengambil data santri"));
    }
  },

  // 3. Get Santri by ID
  async getById(id: number): Promise<Santri> {
    try {
      const response = await axiosClient.get(`/santri/${id}`);
      return response.data.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal mengambil data santri"));
    }
  },

  // 4. Update Santri
  async update(id: number, data: UpdateSantriData): Promise<Santri> {
    try {
      const response = await axiosClient.patch(`/santri/${id}`, data);
      return response.data.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal memperbarui santri"));
    }
  },

  // 5. Soft Delete Santri
  async delete(id: number): Promise<void> {
    try {
      await axiosClient.delete(`/santri/${id}`);
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal menghapus santri"));
    }
  },

  // 5.5 Restore Santri
  async restore(id: number): Promise<void> {
    try {
      await axiosClient.patch(`/santri/${id}/restore`);
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal mengembalikan santri"));
    }
  },

  // 6. Search Santri
  async search(query: string): Promise<Santri[]> {
    try {
      const santriList = await this.getAll();
      return santriList.filter(s => 
        s.nama_santri.toLowerCase().includes(query.toLowerCase()) ||
        (s.nomor_telepon && s.nomor_telepon.includes(query))
      );
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal mencari santri"));
    }
  },

  async getByHalaqahId(idHalaqah: number): Promise<Santri[]> {
    try {
      const response = await axiosClient.get(`/halaqah/${idHalaqah}`);
      const data = response.data.data;

      if (data && Array.isArray(data.santri)) {
        return data.santri;
      }
      
      return []; 
    } catch (error: unknown) {
      console.error("Error getByHalaqahId:", error);
      return []; 
    }
  },

  // ── Wali Santri Management ──
  async getWaliList(santriId: number): Promise<SantriWali[]> {
    const response = await axiosClient.get(`/santri/${santriId}/wali`);
    return response.data.data || [];
  },

  async createWali(
    santriId: number,
    payload: {
      nama_wali: string;
      hubungan: HubunganWali;
      no_telepon?: string;
      email?: string;
      is_primary_contact?: boolean;
      wa_opt_in?: boolean;
    }
  ): Promise<SantriWali> {
    const response = await axiosClient.post(`/santri/${santriId}/wali`, payload);
    return response.data.data;
  },

  async updateWali(
    santriId: number,
    waliId: number,
    payload: Partial<{
      nama_wali: string;
      hubungan: HubunganWali;
      no_telepon?: string;
      email?: string;
      is_primary_contact?: boolean;
      wa_opt_in?: boolean;
    }>
  ): Promise<SantriWali> {
    const response = await axiosClient.put(`/santri/${santriId}/wali/${waliId}`, payload);
    return response.data.data;
  },

  async deleteWali(santriId: number, waliId: number): Promise<void> {
    await axiosClient.delete(`/santri/${santriId}/wali/${waliId}`);
  },

  // ── Akademik & Riwayat Santri ──
  async getRiwayatHalaqah(santriId: number): Promise<any[]> {
    const response = await axiosClient.get(`/santri/${santriId}/riwayat-halaqah`);
    return response.data.data || [];
  },

  async getRiwayatAkademik(santriId: number): Promise<any[]> {
    const response = await axiosClient.get(`/santri/${santriId}/riwayat-akademik`);
    return response.data.data || [];
  },

  async naikLevel(santriId: number, payload: { id_level_baru: number; catatan?: string }): Promise<any> {
    const response = await axiosClient.post(`/santri/${santriId}/naik-level`, payload);
    return response.data.data;
  },
};
