import { z } from "zod";

export const portalLoginSchema = z.object({
  slug_sekolah: z
    .string()
    .trim()
    .min(1, "Slug sekolah wajib diisi"),
  nis: z
    .string()
    .trim()
    .min(1, "Nomor Induk Santri (NIS) wajib diisi"),
  no_telepon: z
    .string()
    .trim()
    .min(9, "Nomor telepon wali minimal 9 digit")
    .regex(/^[0-9+-\s]+$/, "Format nomor telepon tidak valid"),
});

export type PortalLoginFormData = z.infer<typeof portalLoginSchema>;

export const portalOtpSchema = z.object({
  otp: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Kode OTP harus terdiri dari 6 digit angka"),
});

export type PortalOtpFormData = z.infer<typeof portalOtpSchema>;

export const portalAjukanIzinSchema = z
  .object({
    jenis: z.enum(["SAKIT", "IZIN", "KELUARGA", "LAINNYA"], {
      message: "Pilih jenis izin",
    }),
    alasan: z
      .string()
      .trim()
      .min(3, "Alasan izin minimal 3 karakter")
      .max(500, "Alasan izin maksimal 500 karakter"),
    tanggal_mulai: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal mulai wajib diisi"),
    tanggal_selesai: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal selesai wajib diisi"),
  })
  .superRefine((data, ctx) => {
    const start = new Date(`${data.tanggal_mulai}T00:00:00Z`);
    const end = new Date(`${data.tanggal_selesai}T00:00:00Z`);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return;
    if (end < start) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["tanggal_selesai"],
        message: "Tanggal selesai tidak boleh sebelum tanggal mulai",
      });
      return;
    }
    const diffDays =
      Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    if (diffDays > 90) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["tanggal_selesai"],
        message: "Durasi izin maksimal 90 hari",
      });
    }
  });

export type PortalAjukanIzinFormData = z.infer<typeof portalAjukanIzinSchema>;
