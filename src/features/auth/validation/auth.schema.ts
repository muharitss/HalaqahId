import * as z from "zod";

export const MAX_PASSWORD_BYTES = 72;

export function isWithinPasswordByteLimit(password: string): boolean {
  return new TextEncoder().encode(password).length <= MAX_PASSWORD_BYTES;
}

export const loginSchema = z.object({
  email: z.string().trim().min(1, "Email wajib diisi").email("Format email tidak valid"),
  password: z.string().min(1, "Password wajib diisi").min(8, "Password minimal 8 karakter"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().min(1, "Email wajib diisi").email("Format email tidak valid"),
});

export const resetPasswordPublicSchema = z
  .object({
    password_baru: z
      .string()
      .min(8, "Password baru minimal 8 karakter")
      .refine(isWithinPasswordByteLimit, "Password maksimal 72 karakter (byte)"),
    confirmPassword: z.string().min(1, "Konfirmasi password wajib diisi"),
  })
  .refine((data) => data.password_baru === data.confirmPassword, {
    message: "Password tidak cocok",
    path: ["confirmPassword"],
  });

export type LoginFormValues = z.infer<typeof loginSchema>;
export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordPublicFormValues = z.infer<typeof resetPasswordPublicSchema>;

