import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/features/auth/components/auth-provider";
import { useAuthStore } from "@/store/useAuthStore";
import { Role } from "@/types/domain/enums";

export function useExitImpersonation() {
  const navigate = useNavigate();
  const { stopImpersonating } = useAuth();

  return useCallback(async () => {
    await stopImpersonating();
    const state = useAuthStore.getState();

    // If stop failed and we are still impersonating, stay on the current view
    if (state.isImpersonating) {
      return;
    }

    const restoredRole = state.user?.role;
    if (!restoredRole) {
      navigate("/login");
    } else if (restoredRole === Role.SUPERADMIN) {
      navigate("/superadmin");
    } else if (restoredRole === Role.ADMIN || restoredRole === Role.KOORDINATOR_TAHFIZ) {
      navigate("/kepala-muhafidz");
    } else {
      navigate("/muhafidz");
    }
  }, [stopImpersonating, navigate]);
}
