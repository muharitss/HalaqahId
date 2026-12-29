import { create } from "zustand";
import { type LoginFormValues } from "@/features/auth/validation/auth.schema";
import { authService } from "@/features/auth/api/services/authService";
import { Role, isKepalaRole } from "@/types/domain/enums";
import { type AuthUser } from "@/types/domain/auth";
import { type UserSekolahItem } from "@/types/domain/sekolah";
import { sekolahService } from "@/features/sekolah/api/services/sekolahService";
import { queryClient } from "@/lib/react-query";
import axiosClient from "@/lib/axiosClient";
import { toast } from "sonner";

interface AuthState {
  user: AuthUser | null;
  isLoading: boolean;
  isImpersonating: boolean;
  sekolahList: UserSekolahItem[];
  activeSekolah: UserSekolahItem["sekolah"] | null;
  login: (values: LoginFormValues) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  impersonate: (impersonatedUser: AuthUser, originalUser: AuthUser) => Promise<void>;
  stopImpersonating: () => Promise<void>;
  isAdmin: () => boolean;
  isKepala: () => boolean;
  switchSekolah: (id_sekolah: number) => Promise<void>;
  fetchUserSchools: () => Promise<void>;
}

const extractTenantIdFromToken = (token?: string): number | null => {
  if (!token) return null;
  try {
    const parts = token.split(".");
    if (parts.length === 3) {
      const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
      const jsonPayload = decodeURIComponent(
        atob(base64)
          .split("")
          .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
          .join("")
      );
      const parsed = JSON.parse(jsonPayload);
      return typeof parsed.id_tenant === "number" ? parsed.id_tenant : null;
    }
  } catch {
    // ignore parse error
  }
  return null;
};

const saveUserToStorage = (userData: AuthUser | null) => {
  if (userData) {
    localStorage.setItem("user", JSON.stringify(userData));
  } else {
    localStorage.removeItem("user");
  }
};

const saveSuperadminSession = (superadminData: AuthUser) => {
  if (isKepalaRole(superadminData.role)) {
    localStorage.setItem(
      "superadmin_session",
      JSON.stringify({
        id_user: superadminData.id_user,
        token: superadminData.token,
        refresh_token: superadminData.refresh_token,
        name: superadminData.name,
        email: superadminData.email,
        role: superadminData.role,
        roles: superadminData.roles,
        permissions: superadminData.permissions,
        id_sekolah: superadminData.id_sekolah,
        id_tenant: superadminData.id_tenant,
        tenant_slug: superadminData.tenant_slug,
        is_platform_tenant: superadminData.is_platform_tenant,
        is_verified: superadminData.is_verified,
      })
    );
  }
};

const getInitialUser = (): AuthUser | null => {
  try {
    const saved = localStorage.getItem("user");
    return saved ? (JSON.parse(saved) as AuthUser) : null;
  } catch {
    return null;
  }
};

const getInitialSekolahList = (): UserSekolahItem[] => {
  try {
    const saved = localStorage.getItem("user_sekolah_list");
    return saved ? (JSON.parse(saved) as UserSekolahItem[]) : [];
  } catch {
    return [];
  }
};

const initialUser = getInitialUser();
const initialSekolahList = getInitialSekolahList();
const initialActiveSekolah =
  initialSekolahList.find((s) => s.id_sekolah === initialUser?.id_sekolah)?.sekolah ||
  initialSekolahList.find((s) => s.is_primary)?.sekolah ||
  (initialSekolahList.length > 0 ? initialSekolahList[0].sekolah : null);

// Deduplicate concurrent refreshUser() calls (e.g. React StrictMode double mount)
let refreshUserInFlight: Promise<void> | null = null;

export const useAuthStore = create<AuthState>((set, get) => ({
  user: initialUser,
  isLoading: false,
  isImpersonating: initialUser?.isImpersonating || false,
  sekolahList: initialSekolahList,
  activeSekolah: initialActiveSekolah,

  isAdmin: () => get().user?.role === Role.SUPERADMIN,
  isKepala: () => (get().user ? isKepalaRole(get().user!.role) : false),

  fetchUserSchools: async () => {
    const currentUser = get().user;
    if (!currentUser?.id_user) return;
    try {
      const response = await sekolahService.getUserSchools(currentUser.id_user);
      const list = response.data || [];
      const active =
        list.find((s) => s.id_sekolah === currentUser.id_sekolah)?.sekolah ||
        list.find((s) => s.is_primary)?.sekolah ||
        (list.length > 0 ? list[0].sekolah : null);
      set({ sekolahList: list, activeSekolah: active });
      localStorage.setItem("user_sekolah_list", JSON.stringify(list));
    } catch (error) {
      console.warn("Gagal memuat daftar sekolah user:", error);
    }
  },

  switchSekolah: async (id_sekolah: number) => {
    const currentUser = get().user;
    if (!currentUser?.id_user) return;
    try {
      const res = await sekolahService.switchUserSchool(currentUser.id_user, id_sekolah);
      const switchedData = res.data;
      const newToken = switchedData?.token || currentUser.token;

      const currentLatestRaw = localStorage.getItem("user");
      let latestRefreshToken = currentUser.refresh_token;
      if (currentLatestRaw) {
        try {
          const parsedLatest = JSON.parse(currentLatestRaw) as AuthUser;
          if (parsedLatest.refresh_token) {
            latestRefreshToken = parsedLatest.refresh_token;
          }
        } catch {
          // ignore
        }
      }

      const updatedUser: AuthUser = {
        ...currentUser,
        id_sekolah,
        token: newToken,
        refresh_token: latestRefreshToken,
        id_halaqah: null,
        halaqah: null,
        halaqahs: [],
      };

      const updatedList = get().sekolahList.map((item) => ({
        ...item,
        is_primary: item.id_sekolah === id_sekolah,
      }));

      const active =
        switchedData?.sekolah ||
        updatedList.find((s) => s.id_sekolah === id_sekolah)?.sekolah ||
        null;

      set({
        user: updatedUser,
        sekolahList: updatedList,
        activeSekolah: active,
      });

      saveUserToStorage(updatedUser);
      localStorage.setItem("user_sekolah_list", JSON.stringify(updatedList));
      localStorage.removeItem("halaqah_offline_bootstrap_v1");

      refreshUserInFlight = null;
      await get().refreshUser();
      await queryClient.resetQueries();
      toast.success(
        `Berhasil beralih ke ${active?.nama_sekolah || "sekolah terpilih"}`
      );
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "Gagal beralih sekolah";
      toast.error(msg);
      throw error;
    }
  },

  login: async (values: LoginFormValues) => {
    refreshUserInFlight = null;
    const response = await authService.login(values);

    if (!response.success) {
      throw new Error(response.message || "Login gagal");
    }

    queryClient.clear();

    const userPayload = response.data.user;
    const token = response.data.token;
    const tenantIdFromToken = extractTenantIdFromToken(token);

    const userData: AuthUser = {
      ...userPayload,
      id_tenant: userPayload.id_tenant ?? tenantIdFromToken ?? null,
      token,
      refresh_token: response.data.refresh_token,
      name: userPayload.name || "User",
      isImpersonating: false,
      roles: userPayload.roles || (userPayload.role ? [userPayload.role] : []),
      permissions: userPayload.permissions || [],
    };

    set({ user: userData, isImpersonating: false });
    saveUserToStorage(userData);

    await get().fetchUserSchools();
  },

  logout: () => {
    refreshUserInFlight = null;
    const user = get().user;
    const token = user?.token || localStorage.getItem("token");
    const refreshToken = user?.refresh_token || localStorage.getItem("refresh_token");

    axiosClient
      .post(
        "/halaqah/auth/logout",
        refreshToken ? { refresh_token: refreshToken } : {},
        token ? { headers: { Authorization: `Bearer ${token}` } } : undefined
      )
      .catch(() => {});

    delete axiosClient.defaults.headers.common.Authorization;

    set({
      user: null,
      isLoading: false,
      isImpersonating: false,
      sekolahList: [],
      activeSekolah: null,
    });
    localStorage.removeItem("user");
    localStorage.removeItem("user_sekolah_list");
    localStorage.removeItem("superadmin_session");
    localStorage.removeItem("token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("halaqah_offline_bootstrap_v1");
    sessionStorage.clear();
    queryClient.clear();
  },

  refreshUser: async () => {
    if (refreshUserInFlight) {
      return refreshUserInFlight;
    }

    const savedData = localStorage.getItem("user");

    if (!savedData) {
      set({ isLoading: false });
      return;
    }

    refreshUserInFlight = (async () => {
      try {
        const parsedData = JSON.parse(savedData) as AuthUser;

        // Set initial user state from localStorage immediately to prevent layout thrashing
        set({ user: parsedData, isImpersonating: parsedData.isImpersonating || false });

        try {
          const response = await authService.getCurrentUser();
          const userData = response.data?.user || response.data;

          if (!userData) {
            throw new Error("No user data received from API");
          }

          const apiUser = userData as Partial<AuthUser>;
          const isImpFromApi =
            apiUser.isImpersonating !== undefined
              ? apiUser.isImpersonating
              : parsedData.isImpersonating;
          const originalUserFromApi =
            apiUser.isImpersonating === false
              ? undefined
              : apiUser.originalUser
                ? {
                    ...parsedData.originalUser,
                    ...apiUser.originalUser,
                  }
                : parsedData.originalUser;

          // Re-read latest tokens from localStorage in case axios rotated them while getCurrentUser was in flight
          let latestToken = parsedData.token;
          let latestRefreshToken = parsedData.refresh_token;
          try {
            const latestRaw = localStorage.getItem("user");
            if (latestRaw) {
              const latestParsed = JSON.parse(latestRaw) as AuthUser;
              if (latestParsed.token) latestToken = latestParsed.token;
              if (latestParsed.refresh_token !== undefined) {
                latestRefreshToken = latestParsed.refresh_token;
              }
            }
          } catch {
            // ignore
          }

          const fullUser: AuthUser = {
            ...userData,
            id_tenant:
              userData.id_tenant ??
              parsedData.id_tenant ??
              extractTenantIdFromToken(latestToken) ??
              null,
            tenant_slug: userData.tenant_slug ?? parsedData.tenant_slug ?? null,
            foto_url:
              userData.foto_url !== undefined
                ? userData.foto_url
                : parsedData.foto_url ?? null,
            foto:
              userData.foto_url !== undefined
                ? userData.foto_url
                : parsedData.foto ?? null,
            avatarUrl:
              userData.foto_url !== undefined
                ? userData.foto_url ?? undefined
                : parsedData.avatarUrl,
            token: latestToken,
            refresh_token: latestRefreshToken,
            name: userData.name || "User",
            isImpersonating: Boolean(isImpFromApi),
            originalUser: originalUserFromApi,
            roles: userData.roles || (userData.role ? [userData.role] : parsedData.roles || []),
            permissions: userData.permissions || parsedData.permissions || [],
          };

          set({ user: fullUser, isImpersonating: fullUser.isImpersonating || false });
          saveUserToStorage(fullUser);

          await get().fetchUserSchools();
        } catch (error: unknown) {
          console.error("Failed to fetch user from API:", error);
          if (typeof error === "object" && error !== null && "response" in error) {
            const resp = (error as { response?: { status?: number } }).response;
            if (resp?.status === 401) {
              get().logout();
            }
          }
        }
      } catch (error) {
        console.error("Failed to parse user data:", error);
        get().logout();
      } finally {
        set({ isLoading: false });
        refreshUserInFlight = null;
      }
    })();

    return refreshUserInFlight;
  },

  impersonate: async (impersonatedUser: AuthUser, originalUser: AuthUser) => {
    if (get().isImpersonating) {
      return;
    }

    if (isKepalaRole(originalUser.role)) {
      saveSuperadminSession(originalUser);
    }

    queryClient.clear();
    localStorage.removeItem("user_sekolah_list");
    delete axiosClient.defaults.headers.common.Authorization;

    const userData: AuthUser = {
      ...impersonatedUser,
      id_tenant:
        impersonatedUser.id_tenant ?? extractTenantIdFromToken(impersonatedUser.token) ?? null,
      tenant_slug: impersonatedUser.tenant_slug ?? null,
      isImpersonating: true,
      roles: impersonatedUser.roles || (impersonatedUser.role ? [impersonatedUser.role] : []),
      permissions: impersonatedUser.permissions || [],
      originalUser: {
        id_user: originalUser.id_user,
        role: originalUser.role,
        name: originalUser.name,
        token: originalUser.token,
        id_tenant: originalUser.id_tenant,
      },
    };

    set({
      user: userData,
      isImpersonating: true,
      sekolahList: [],
      activeSekolah: null,
    });
    saveUserToStorage(userData);

    await get().fetchUserSchools();
  },

  stopImpersonating: async () => {
    const currentUser = get().user;
    const impersonatedUserId = currentUser?.id_user;
    const superadminSessionRaw = localStorage.getItem("superadmin_session");

    let restoredFromApi: { user: AuthUser; token: string } | null = null;
    try {
      const stopRes = await authService.stopImpersonateUser(
        impersonatedUserId ? { targetUserId: impersonatedUserId } : {}
      );
      if (stopRes?.data?.user && stopRes?.data?.token) {
        restoredFromApi = stopRes.data;
      }
    } catch (error: unknown) {
      const status =
        typeof error === "object" && error !== null && "response" in error
          ? (error as { response?: { status?: number } }).response?.status
          : undefined;
      if (status === 401) {
        get().logout();
        return;
      }
      console.error("Gagal mencatat log stop impersonasi di backend:", error);
      toast.error("Gagal menghentikan sesi impersonasi. Silakan coba lagi.");
      return;
    }

    let sessionData: Partial<AuthUser> | null = null;
    if (superadminSessionRaw) {
      try {
        sessionData = JSON.parse(superadminSessionRaw) as Partial<AuthUser>;
      } catch (error) {
        console.error("Failed to parse superadmin session:", error);
      }
    }

    if (!restoredFromApi && !sessionData) {
      get().logout();
      return;
    }

    const restoredUser: AuthUser = restoredFromApi
      ? {
          ...restoredFromApi.user,
          token: restoredFromApi.token,
          refresh_token: sessionData?.refresh_token,
          id_tenant:
            restoredFromApi.user.id_tenant ??
            extractTenantIdFromToken(restoredFromApi.token) ??
            sessionData?.id_tenant ??
            null,
          isImpersonating: false,
          originalUser: undefined,
        }
      : {
          ...(sessionData as AuthUser),
          role: sessionData?.role || currentUser?.originalUser?.role || Role.SUPERADMIN,
          id_tenant: sessionData?.id_tenant ?? currentUser?.originalUser?.id_tenant ?? null,
          isImpersonating: false,
          originalUser: undefined,
        };

    queryClient.clear();
    localStorage.removeItem("superadmin_session");
    localStorage.removeItem("user_sekolah_list");
    localStorage.removeItem("token");
    localStorage.removeItem("halaqah_offline_bootstrap_v1");
    delete axiosClient.defaults.headers.common.Authorization;

    set({
      user: restoredUser,
      isImpersonating: false,
      sekolahList: [],
      activeSekolah: null,
    });
    saveUserToStorage(restoredUser);

    if (!restoredFromApi) {
      try {
        const response = await authService.getCurrentUser();
        const userData = response.data?.user || response.data;
        if (userData) {
          const updatedUser: AuthUser = {
            ...restoredUser,
            ...userData,
            isImpersonating: false,
            originalUser: undefined,
          };
          set({ user: updatedUser, isImpersonating: false });
          saveUserToStorage(updatedUser);
        }
      } catch (error) {
        console.warn("Failed to refresh superadmin token:", error);
      }
    }

    await get().fetchUserSchools();
  },
}));

if (typeof window !== "undefined") {
  window.addEventListener("halaqah:token-refreshed", ((event: CustomEvent<{ token?: string; refresh_token?: string }>) => {
    const current = useAuthStore.getState().user;
    if (!current || !event.detail?.token) return;
    const updated: AuthUser = {
      ...current,
      token: event.detail.token,
      ...(event.detail.refresh_token !== undefined
        ? { refresh_token: event.detail.refresh_token }
        : {}),
    };
    useAuthStore.setState({ user: updated });
  }) as EventListener);
}
