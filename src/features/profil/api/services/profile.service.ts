import axiosClient from "@/lib/axiosClient";
import { uploadToCloudinary } from "@/lib/cloudinary";
import { getErrorMessage } from "@/utils/error";
import type { GlobalResponse } from "@/types/api/global-response";
import type {
  UserProfileData,
  UpdateProfilePayload,
  GantiPasswordFormValues,
  AvatarUploadResponse,
} from "../../types";

export const profileService = {
  /**
   * Mengambil data profil user yang sedang login sesuai API backend (/api/profil).
   */
  getProfile: async (): Promise<UserProfileData> => {
    try {
      const res = await axiosClient.get("/profil");

      const raw = res.data?.data || res.data;
      const profile = raw?.profile || {};
      const user = raw?.user || raw;

      return {
        id_user: user.id_user ?? raw.id_user,
        nama_lengkap: profile.nama_lengkap || user.name || raw.name || "",
        name: user.name || profile.nama_lengkap || raw.name || "",
        email: user.email || raw.email || "",
        role: user.role || raw.role,
        foto: profile.foto_url ?? user.foto ?? raw.foto ?? null,
        foto_url: profile.foto_url ?? user.foto_url ?? raw.foto_url ?? null,
        avatarUrl: profile.foto_url ?? user.avatarUrl ?? raw.avatarUrl ?? null,
        bio: profile.bio ?? user.bio ?? null,
        nomor_telepon: profile.no_telepon ?? user.nomor_telepon ?? raw.nomor_telepon ?? null,
        spesialisasi: profile.spesialisasi ?? user.spesialisasi ?? null,
        no_ijazah: profile.no_ijazah ?? user.no_ijazah ?? null,
        id_sekolah: user.id_sekolah ?? raw.id_sekolah ?? null,
        id_tenant: user.id_tenant ?? raw.id_tenant ?? null,
        is_verified: user.is_verified ?? raw.is_verified,
        has_halaqah: user.has_halaqah ?? raw.has_halaqah,
        id_halaqah: user.id_halaqah ?? raw.id_halaqah,
        halaqah: user.halaqah || raw.halaqah || null,
      };
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal memuat profil"));
    }
  },

  /**
   * Memperbarui profil user sesuai API backend (PUT /api/profil).
   */
  updateProfile: async (
    payload: UpdateProfilePayload
  ): Promise<Partial<UserProfileData>> => {
    try {
      const body: Record<string, unknown> = {};
      const nama = payload.nama_lengkap ?? payload.name;
      if (nama !== undefined) body.nama_lengkap = nama;
      const telp = payload.no_telepon ?? payload.nomor_telepon;
      if (telp !== undefined) body.no_telepon = telp;
      if (payload.bio !== undefined) body.bio = payload.bio;
      if (payload.spesialisasi !== undefined) body.spesialisasi = payload.spesialisasi;
      if (payload.no_ijazah !== undefined) body.no_ijazah = payload.no_ijazah;
      const foto =
        payload.foto_url !== undefined
          ? payload.foto_url
          : payload.foto !== undefined
          ? payload.foto
          : undefined;
      if (foto !== undefined) body.foto_url = foto;

      const res = await axiosClient.put("/profil", body);
      const raw = res.data?.data || res.data;
      const profile = raw?.profile || raw;

      const updated: Partial<UserProfileData> = {};
      if (raw.id_user !== undefined || profile.id_user !== undefined) {
        updated.id_user = raw.id_user ?? profile.id_user;
      }
      if (profile.nama_lengkap !== undefined) {
        updated.nama_lengkap = profile.nama_lengkap ?? "";
        updated.name = profile.nama_lengkap ?? "";
      }
      if (raw.email !== undefined) updated.email = raw.email;
      if (raw.role !== undefined) updated.role = raw.role;
      if (profile.foto_url !== undefined) {
        updated.foto = profile.foto_url;
        updated.foto_url = profile.foto_url;
        updated.avatarUrl = profile.foto_url;
      }
      if (profile.bio !== undefined) updated.bio = profile.bio;
      if (profile.no_telepon !== undefined) {
        updated.no_telepon = profile.no_telepon;
        updated.nomor_telepon = profile.no_telepon;
      }
      if (profile.spesialisasi !== undefined) updated.spesialisasi = profile.spesialisasi;
      if (profile.no_ijazah !== undefined) updated.no_ijazah = profile.no_ijazah;
      if (raw.id_sekolah !== undefined) updated.id_sekolah = raw.id_sekolah;
      if (raw.id_tenant !== undefined) updated.id_tenant = raw.id_tenant;
      if (raw.is_verified !== undefined) updated.is_verified = raw.is_verified;
      if (raw.has_halaqah !== undefined) updated.has_halaqah = raw.has_halaqah;
      if (raw.id_halaqah !== undefined) updated.id_halaqah = raw.id_halaqah;
      if (raw.halaqah !== undefined) updated.halaqah = raw.halaqah;

      return updated;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal memperbarui profil"));
    }
  },

  /**
   * Upload foto profil dan simpan URL ke backend (PUT /api/profil/foto).
   */
  uploadFoto: async (file: File): Promise<AvatarUploadResponse> => {
    try {
      const result = await uploadToCloudinary(file, "avatars");
      const finalUrl = result.secure_url;

      if (!finalUrl) {
        throw new Error("Gagal mendapatkan URL foto setelah upload.");
      }

      // Simpan URL foto ke profil via endpoint PUT /api/profil/foto
      await axiosClient.put("/profil/foto", { foto_url: finalUrl });

      return {
        url: finalUrl,
        secure_url: finalUrl,
      };
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal mengunggah foto profil"));
    }
  },

  /**
   * Ganti password user yang sedang login via backend /halaqah/auth/me/password.
   */
  gantiPassword: async (
    data: Omit<GantiPasswordFormValues, "konfirmasi_password">
  ): Promise<GlobalResponse<{ relogin_required?: boolean } | null>> => {
    try {
      const response = await axiosClient.patch(
        "/halaqah/auth/me/password",
        data
      );
      return response.data;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, "Gagal mengganti password"));
    }
  },
};
