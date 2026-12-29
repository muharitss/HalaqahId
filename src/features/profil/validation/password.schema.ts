import { z } from "zod";

const MAX_PASSWORD_BYTES = 72;

export const gantiPasswordSchema = z
  .object({
    password_lama: z.string().min(1, "Password lama harus diisi"),
    password_baru: z
      .string()
      .min(8, "Password baru minimal 8 karakter")
      .refine(
        (value) => new TextEncoder().encode(value).length <= MAX_PASSWORD_BYTES,
        `Password baru maksimal ${MAX_PASSWORD_BYTES} karakter`
      ),
    konfirmasi_password: z.string().min(1, "Konfirmasi password harus diisi"),
  })
  .refine((data) => data.password_baru === data.konfirmasi_password, {
    message: "Konfirmasi password tidak cocok",
    path: ["konfirmasi_password"],
  })
  .refine((data) => data.password_baru !== data.password_lama, {
    message: "Password baru tidak boleh sama dengan password saat ini",
    path: ["password_baru"],
  });

export type GantiPasswordSchemaValues = z.infer<typeof gantiPasswordSchema>;
