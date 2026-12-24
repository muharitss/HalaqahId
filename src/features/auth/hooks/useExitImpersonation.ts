import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/features/auth/components/auth-provider";
import { Role } from "@/types/domain/enums";

export function useExitImpersonation() {
  const navigate = useNavigate();
  const { user, stopImpersonating } = useAuth();

  return useCallback(async () => {
    const originalRole = user?.originalUser?.role;
    await stopImpersonating();

    if (originalRole === Role.SUPERADMIN) {
      navigate("/superadmin");
    } else if (originalRole === Role.ADMIN || originalRole === Role.KOORDINATOR_TAHFIZ) {
      navigate("/kepala-muhafidz");
    } else {
      navigate("/login");
    }
  }, [user?.originalUser?.role, stopImpersonating, navigate]);
}
