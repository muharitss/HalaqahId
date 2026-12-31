import { z } from "zod";

export const pengumumanFormSchema = z
  .object({
    judul: z
      .string()
      .min(3, "Judul pengumuman minimal 3 karakter")
      .max(255, "Judul maksimal 255 karakter"),
    isi: z
      .string()
      .min(5, "Isi pengumuman minimal 5 karakter"),
    prioritas: z.enum(["NORMAL", "PENTING", "URGENT"]),
    is_pinned: z.boolean(),
    tanggal_mulai: z.string().optional().nullable(),
    tanggal_selesai: z.string().optional().nullable(),
    target_type: z.enum(["ALL", "HALAQAH", "LEVEL", "SANTRI", "ROLE", "USER"]),
    target_id: z.number().optional().nullable(),
  })
  .superRefine((data, ctx) => {
    if (data.target_type === "SANTRI") {
      if (
        data.target_id !== null &&
        data.target_id !== undefined &&
        (!Number.isInteger(data.target_id) || data.target_id <= 0)
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["target_id"],
          message: "Pilih santri tujuan yang valid",
        });
      }
    } else if (
      data.target_type !== "ALL" &&
      (!data.target_id || !Number.isInteger(data.target_id) || data.target_id <= 0)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["target_id"],
        message: "Pilih target tujuan pengumuman terlebih dahulu",
      });
    }
    if (data.tanggal_mulai && data.tanggal_selesai) {
      const start = new Date(data.tanggal_mulai);
      const end = new Date(data.tanggal_selesai);
      if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime()) && start > end) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["tanggal_selesai"],
          message: "Tanggal berakhir tidak boleh sebelum tanggal mulai",
        });
      }
    }
  });

export type PengumumanFormValues = z.infer<typeof pengumumanFormSchema>;

export const defaultPengumumanFormValues: PengumumanFormValues = {
  judul: "",
  isi: "",
  prioritas: "NORMAL",
  is_pinned: false,
  tanggal_mulai: null,
  tanggal_selesai: null,
  target_type: "ALL",
  target_id: null,
};
