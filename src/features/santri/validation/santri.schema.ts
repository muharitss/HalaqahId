import { z } from "zod";
import type { CreateSantriData, JenisKelamin, StatusSantri } from "../types";

const PHONE_REGEX = /^[0-9+\-\s()]+$/;
const DATE_YYYY_MM_DD_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const isValidPastOrTodayDate = (val: string): boolean => {
  if (!DATE_YYYY_MM_DD_REGEX.test(val)) return false;
  const [y, m, d] = val.split("-").map(Number);
  const currentYear = new Date().getFullYear();
  if (y < 1900 || y > currentYear) return false;
  const utc = new Date(Date.UTC(y, m - 1, d));
  if (utc.getUTCFullYear() !== y || utc.getUTCMonth() !== m - 1 || utc.getUTCDate() !== d) {
    return false;
  }
  const todayIso = new Date().toISOString().slice(0, 10);
  return val <= todayIso;
};

export interface SantriFormPayload {
  nama_santri: string;
  nomor_induk_santri?: string | null;
  status?: StatusSantri;
  nomor_telepon?: string | null;
  jenis_kelamin?: JenisKelamin | null;
  tempat_lahir?: string | null;
  tanggal_lahir?: string | null;
  negara_asal?: string | null;
  alamat?: string | null;
  catatan_khusus?: string | null;
  id_target: number | null;
  id_level?: number | null;
  id_halaqah?: number;
}

export const santriFormSchema = z.object({
  nama_santri: z
    .string()
    .trim()
    .min(1, "Nama santri wajib diisi")
    .max(150, "Nama santri maksimal 150 karakter"),
  nomor_induk_santri: z
    .string()
    .trim()
    .max(50, "NIS maksimal 50 karakter")
    .nullable()
    .optional(),
  status: z
    .enum(["AKTIF", "LULUS", "KELUAR", "CUTI"], {
      error: "Status santri tidak valid",
    })
    .default("AKTIF"),
  nomor_telepon: z
    .string()
    .trim()
    .nullable()
    .optional()
    .refine(
      (val) => {
        if (!val || val.length === 0) return true;
        return val.length <= 30 && PHONE_REGEX.test(val);
      },
      {
        message: "Format nomor telepon tidak valid (hanya angka, +, -, spasi, tanda kurung, maks 30 karakter)",
      }
    ),
  jenis_kelamin: z
    .enum(["LAKI_LAKI", "PEREMPUAN"], {
      error: "Jenis kelamin tidak valid",
    })
    .nullable()
    .optional(),
  tempat_lahir: z.string().trim().nullable().optional(),
  tanggal_lahir: z
    .string()
    .trim()
    .nullable()
    .optional()
    .refine(
      (val) => {
        if (!val || val.length === 0) return true;
        return isValidPastOrTodayDate(val);
      },
      {
        message: "Tanggal lahir tidak valid (gunakan format YYYY-MM-DD dan tidak melebihi hari ini)",
      }
    ),
  negara_asal: z.string().trim().nullable().optional(),
  alamat: z.string().trim().nullable().optional(),
  catatan_khusus: z.string().trim().nullable().optional(),
  id_target: z.number().int().positive("Target tidak valid").nullable().optional(),
  id_level: z.number().int().positive("Level tidak valid").nullable().optional(),
  id_halaqah: z.number().int().positive("Pilih halaqah terlebih dahulu").optional(),
});

export function buildCreateSantriPayload(
  data: SantriFormPayload,
  fallbackHalaqahId?: number
): CreateSantriData {
  const resolvedHalaqahId =
    data.id_halaqah && data.id_halaqah > 0
      ? data.id_halaqah
      : fallbackHalaqahId && fallbackHalaqahId > 0
        ? fallbackHalaqahId
        : undefined;

  const payload: CreateSantriData = {
    nama_santri: data.nama_santri.trim(),
    nomor_induk_santri: data.nomor_induk_santri?.trim() || null,
    status: data.status || "AKTIF",
    nomor_telepon: data.nomor_telepon?.trim() || null,
    jenis_kelamin: data.jenis_kelamin ?? null,
    tempat_lahir: data.tempat_lahir?.trim() || null,
    tanggal_lahir: data.tanggal_lahir?.trim() || null,
    negara_asal: data.negara_asal?.trim() || null,
    alamat: data.alamat?.trim() || null,
    catatan_khusus: data.catatan_khusus?.trim() || null,
    id_target: data.id_target ?? null,
    id_level: data.id_level ?? null,
  };

  if (resolvedHalaqahId !== undefined) {
    payload.id_halaqah = resolvedHalaqahId;
  }

  return payload;
}
