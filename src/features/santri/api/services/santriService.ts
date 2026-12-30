import axiosClient from "@/lib/axiosClient";
import { getErrorMessage } from "@/utils/error";
import {
  type Santri,
  type CreateSantriData,
  type UpdateSantriData,
  type SantriListQueryParams,
  type SantriPaginationMeta,
  type RiwayatHalaqahItem,
  type PindahHalaqahRequest,
  type RiwayatAkademikItem,
  type NaikLevelRequest,
  type BatchNaikTahunRequest,
  type BatchNaikTahunResponse,
} from "../../types";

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

  // 2a. Get Santri List Paginated with server-side filters
  async getPaginated(
    params: SantriListQueryParams
  ): Promise<{ data: Santri[]; pagination: SantriPaginationMeta }> {
    try {
      const queryParams: Record<string, string | number> = {
        page: params.page ?? 1,
        limit: params.limit ?? 10,
      };
      if (params.search && params.search.trim()) {
        queryParams.search = params.search.trim();
      }
      if (params.status && params.status !== "ALL") {
        queryParams.status = params.status;
      }
      if (params.id_halaqah && params.id_halaqah !== "ALL") {
        queryParams.id_halaqah = params.id_halaqah;
      }
      if (params.id_level && params.id_level !== "ALL") {
        queryParams.id_level = params.id_level;
      }
      if (params.id_target && params.id_target !== "ALL") {
        queryParams.id_target = params.id_target;
      }

      const response = await axiosClient.get("/santri", { params: queryParams });
      const items: Santri[] = Array.isArray(response.data?.data) ? response.data.data : [];
      const meta: SantriPaginationMeta = response.data?.pagination ?? {
        page: Number(queryParams.page),
        limit: Number(queryParams.limit),
        total: items.length,
        totalPages: 1,
      };
      return { data: items, pagination: meta };
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal mengambil data santri"));
    }
  },

  // 2b. Get Santri List (Auto-Filter berdasarkan role, loops through pages if total > 100)
  async getAll(): Promise<Santri[]> {
    try {
      let page = 1;
      let allData: Santri[] = [];
      let totalPages = 1;
      do {
        const response = await axiosClient.get("/santri", { params: { page, limit: 100 } });
        const items = response.data?.data || [];
        allData = allData.concat(items);
        totalPages = response.data?.pagination?.totalPages || 1;
        page++;
      } while (page <= totalPages && page <= 100);
      return allData;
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

  async getByHalaqahId(idHalaqah: number): Promise<Santri[]> {
    try {
      const response = await axiosClient.get(`/halaqah/${idHalaqah}`);
      const data = response.data?.data || response.data;

      if (data && Array.isArray(data.santri)) {
        return data.santri.map((s: Santri) => ({
          ...s,
          id_halaqah: s.id_halaqah ?? idHalaqah,
        }));
      }
      
      return []; 
    } catch (error: unknown) {
      console.error("Error getByHalaqahId:", error);
      return []; 
    }
  },

  // 7. Get Riwayat Halaqah Santri
  async getRiwayatHalaqah(id: number): Promise<RiwayatHalaqahItem[]> {
    try {
      const response = await axiosClient.get(`/santri/${id}/riwayat-halaqah`);
      return response.data.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal mengambil riwayat halaqah santri"));
    }
  },

  // 8. Pindah Halaqah Santri
  async pindahHalaqah(id: number, data: PindahHalaqahRequest): Promise<unknown> {
    try {
      const response = await axiosClient.post(`/santri/${id}/pindah-halaqah`, data);
      return response.data.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal memindahkan santri"));
    }
  },

  // 9. Get Riwayat Akademik Santri
  async getRiwayatAkademik(id: number): Promise<RiwayatAkademikItem[]> {
    try {
      const response = await axiosClient.get(`/santri/${id}/riwayat-akademik`);
      return response.data.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal mengambil riwayat akademik santri"));
    }
  },

  // 10. Naik Level Santri
  async naikLevel(id: number, data: NaikLevelRequest): Promise<unknown> {
    try {
      const response = await axiosClient.post(`/santri/${id}/naik-level`, data);
      return response.data.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal menaikkan level santri"));
    }
  },

  // 11. Batch Naik Tahun Ajaran & Level
  async batchNaikTahun(data: BatchNaikTahunRequest): Promise<BatchNaikTahunResponse> {
    try {
      const response = await axiosClient.post("/batch/naik-tahun", data);
      return response.data.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal memproses batch kenaikan tahun ajaran"));
    }
  },
};
