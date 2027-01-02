import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { profileService } from "../services/profile.service";
import { useAuthStore } from "@/store/useAuthStore";
import type { GantiPasswordFormValues } from "../../types";

export function useGantiPasswordMutation() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (values: GantiPasswordFormValues) => {
      if (values.password_baru !== values.konfirmasi_password) {
        throw new Error("Konfirmasi password baru tidak cocok.");
      }
      return profileService.gantiPassword({
        password_lama: values.password_lama,
        password_baru: values.password_baru,
      });
    },
    onSuccess: async () => {
      await queryClient.cancelQueries();
      toast.success("Password berhasil diubah. Silakan masuk kembali dengan password baru.");
      useAuthStore.getState().logout();
      navigate("/login?reason=password_changed", { replace: true });
    },
    onError: (error: unknown) => {
      const msg = error instanceof Error ? error.message : "Gagal mengganti password";
      toast.error(msg);
    },
  });
}
