import { create } from "zustand";
import { type LoginFormValues } from "@/features/auth/validation/auth.schema";
import { authService } from "@/features/auth/api/services/authService";
import { Role, isKepalaRole } from "@/types/domain/enums";
import { type AuthUser } from "@/types/domain/auth";
import { queryClient } from "@/lib/react-query";
import {
  clearAuthData,
  getInMemoryAccessToken,
  isApexDomain,
  setInMemoryAccessToken,
} from "@/lib/axiosClient";

interface AuthState {
  user: AuthUser | null;
  isLoading: boolean;
  isImpersonating: boolean;
  login: (values: LoginFormValues) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  impersonate: (impersonatedUser: AuthUser, originalUser: AuthUser) => Promise<void>;
  stopImpersonating: () => Promise<void>;
  isAdmin: () => boolean;
  isKepala: () => boolean;
}

const purgeLegacyTokenStorage = () => {
  try {
    localStorage.removeItem("token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("halaqah_refresh");
    localStorage.removeItem("superadmin_session");
    const userRaw = localStorage.getItem("user");
    if (userRaw) {
      const parsed = JSON.parse(userRaw);
      if (parsed && (parsed.token || parsed.refresh_token || parsed.originalUser)) {
        delete parsed.token;
        delete parsed.refresh_token;
        delete parsed.originalUser;
        localStorage.setItem("user", JSON.stringify(parsed));
      }
    }
  } catch {}
};

const syncTenantSlugStorage = (tenantSlug?: string | null) => {
  if (!tenantSlug || !isApexDomain()) return;
  try {
    localStorage.setItem("tenant_slug", tenantSlug);
    queryClient.invalidateQueries({ queryKey: ["tenant"] });
  } catch {}
};

// Deduplicate concurrent refreshUser() calls (e.g. React StrictMode double mount)
// so single-use refresh token rotation never races against itself.
let refreshUserInFlight: Promise<void> | null = null;

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isLoading: true,
  isImpersonating: false,

  isAdmin: () => get().user?.role === Role.SUPERADMIN,
  isKepala: () => (get().user ? isKepalaRole(get().user!.role) : false),

  login: async (values: LoginFormValues) => {
    refreshUserInFlight = null;
    const response = await authService.login(values);

    if (!response.success) {
      throw new Error(response.message || "Login gagal");
    }

    queryClient.clear();
    setInMemoryAccessToken(response.data.token);
    purgeLegacyTokenStorage();
    syncTenantSlugStorage(response.data.user.tenant_slug);

    const userData: AuthUser = {
      ...response.data.user,
      name: response.data.user.name || "User",
      isImpersonating: false,
      originalUser: response.data.user.originalUser ?? undefined,
    };

    set({ user: userData, isImpersonating: false });
  },

  logout: async () => {
    refreshUserInFlight = null;
    try {
      await authService.logout();
    } catch {
      // Non-blocking fallback
    } finally {
      clearAuthData();
      set({ user: null, isLoading: false, isImpersonating: false });
      queryClient.clear();
    }
  },

  refreshUser: async () => {
    if (refreshUserInFlight) {
      return refreshUserInFlight;
    }

    refreshUserInFlight = (async () => {
      purgeLegacyTokenStorage();

      try {
        let activeToken = getInMemoryAccessToken();
        let restoredImpersonating = false;

        if (!activeToken) {
          try {
            const refreshRes = await authService.refreshSession();
            const refreshedToken = refreshRes?.data?.token || (refreshRes as any)?.token;
            const refreshedTenantSlug =
              (refreshRes?.data as any)?.tenant_slug || (refreshRes as any)?.tenant_slug;
            syncTenantSlugStorage(refreshedTenantSlug);
            if ((refreshRes?.data as any)?.isImpersonating) {
              restoredImpersonating = true;
            }
            if (refreshedToken) {
              setInMemoryAccessToken(refreshedToken);
              activeToken = refreshedToken;
            }
          } catch {
            // Silent refresh failed (no active cookie session)
          }
        }

        if (!activeToken) {
          set({ user: null, isLoading: false, isImpersonating: false });
          return;
        }

        const response = await authService.getCurrentUser();
        const userData = response.data?.user || response.data;

        if (!userData) {
          throw new Error("No user data received from API");
        }

        syncTenantSlugStorage((userData as any).tenant_slug);

        const isImp = Boolean(
          restoredImpersonating ||
            (userData as any).isImpersonating ||
            (userData as any).originalUser ||
            get().isImpersonating
        );

        const currentOriginal = get().user?.originalUser;
        const fullUser: AuthUser = {
          ...userData,
          name: userData.name || "User",
          isImpersonating: isImp,
          originalUser: (userData as any).originalUser || currentOriginal || undefined,
        };

        set({ user: fullUser, isImpersonating: isImp });
        purgeLegacyTokenStorage();
      } catch (error: any) {
        if (error?.response?.status === 401) {
          clearAuthData();
          set({ user: null, isLoading: false, isImpersonating: false });
        } else {
          set({ user: null, isImpersonating: false });
        }
      } finally {
        set({ isLoading: false });
        refreshUserInFlight = null;
      }
    })();

    return refreshUserInFlight;
  },

  impersonate: async (impersonatedUser: AuthUser, originalUser: AuthUser) => {
    queryClient.clear();

    if (impersonatedUser.token) {
      setInMemoryAccessToken(impersonatedUser.token);
    }
    purgeLegacyTokenStorage();
    syncTenantSlugStorage(impersonatedUser.tenant_slug);

    const userData: AuthUser = {
      ...impersonatedUser,
      token: undefined,
      refresh_token: undefined,
      isImpersonating: true,
      originalUser: originalUser
        ? {
            id_user: originalUser.id_user,
            name: originalUser.name,
            role: originalUser.role,
          }
        : undefined,
    };

    set({ user: userData, isImpersonating: true });
  },

  stopImpersonating: async () => {
    const impersonatedUserId = get().user?.id_user;

    try {
      queryClient.clear();

      if (impersonatedUserId) {
        const res = await authService.stopImpersonateUser({ targetUserId: impersonatedUserId });
        const restored = (res as any)?.data;
        if (restored?.token) {
          setInMemoryAccessToken(restored.token);
        }
        if (restored?.user) {
          syncTenantSlugStorage(restored.user.tenant_slug);
          set({
            user: {
              ...restored.user,
              isImpersonating: false,
            },
            isImpersonating: false,
          });
          purgeLegacyTokenStorage();
          return;
        }
      }

      set({ isImpersonating: false });
      await get().refreshUser();
    } catch {
      await get().logout();
    }
  },
}));
