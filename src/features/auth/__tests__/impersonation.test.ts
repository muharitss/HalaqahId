import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const storage = new Map<string, string>();
const sessionMap = new Map<string, string>();

const mockLocalStorage = {
  getItem: (key: string) => storage.get(key) ?? null,
  setItem: (key: string, value: string) => {
    storage.set(key, String(value));
  },
  removeItem: (key: string) => {
    storage.delete(key);
  },
  clear: () => {
    storage.clear();
  },
};

const mockSessionStorage = {
  getItem: (key: string) => sessionMap.get(key) ?? null,
  setItem: (key: string, value: string) => {
    sessionMap.set(key, String(value));
  },
  removeItem: (key: string) => {
    sessionMap.delete(key);
  },
  clear: () => {
    sessionMap.clear();
  },
};

vi.stubGlobal("localStorage", mockLocalStorage);
vi.stubGlobal("sessionStorage", mockSessionStorage);
vi.stubGlobal("window", {
  location: {
    hostname: "app.halaqah.id",
    pathname: "/muhafidz",
    search: "",
    href: "https://app.halaqah.id/muhafidz",
  },
  dispatchEvent: vi.fn(),
});

const { mockAxiosPost, mockAxiosGet, mockGetUserSchools } = vi.hoisted(() => ({
  mockAxiosPost: vi.fn(),
  mockAxiosGet: vi.fn(),
  mockGetUserSchools: vi.fn().mockResolvedValue({ data: [] }),
}));

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    loading: vi.fn(),
    dismiss: vi.fn(),
  },
}));

vi.mock("@/features/sekolah/api/services/sekolahService", () => ({
  sekolahService: {
    getUserSchools: mockGetUserSchools,
    switchUserSchool: vi.fn(),
  },
}));

import axiosClient from "@/lib/axiosClient";
import { useAuthStore } from "@/store/useAuthStore";
import { Role } from "@/types/domain/enums";
import type { AuthUser } from "@/types/domain/auth";

describe("Frontend Impersonation Lifecycle", () => {
  const originalAdapter = axiosClient.defaults.adapter;

  beforeEach(() => {
    storage.clear();
    sessionMap.clear();
    vi.clearAllMocks();
    delete axiosClient.defaults.headers.common.Authorization;
    useAuthStore.setState({
      user: null,
      isLoading: false,
      isImpersonating: false,
      sekolahList: [],
      activeSekolah: null,
    });
    mockGetUserSchools.mockResolvedValue({ data: [] });
  });

  afterEach(() => {
    axiosClient.defaults.adapter = originalAdapter;
  });

  it("login() does NOT save superadmin_session to localStorage", async () => {
    vi.spyOn(axiosClient, "post").mockImplementation(mockAxiosPost);
    mockAxiosPost.mockResolvedValueOnce({
      data: {
        success: true,
        message: "ok",
        data: {
          user: {
            id_user: 1,
            name: "Platform Superadmin",
            email: "super@halaqah.id",
            role: Role.SUPERADMIN,
            id_tenant: 1,
            id_sekolah: null,
            roles: ["SUPERADMIN"],
            permissions: ["muhafiz:manage"],
          },
          token: "super-jwt-token",
          refresh_token: "super-refresh-token",
        },
      },
    });

    await useAuthStore.getState().login({
      email: "super@halaqah.id",
      password: "Password123!",
    });

    expect(localStorage.getItem("superadmin_session")).toBeNull();
    expect(useAuthStore.getState().user?.id_user).toBe(1);
    expect(useAuthStore.getState().isImpersonating).toBe(false);
  });

  it("impersonate() saves superadmin_session with refresh_token & id_sekolah, preserves target fields, fetches target schools, and blocks nested overwrite", async () => {
    const adminUser: AuthUser = {
      id_user: 1,
      name: "Admin",
      email: "admin@halaqah.id",
      role: Role.ADMIN,
      id_sekolah: 10,
      id_tenant: 2,
      tenant_slug: "yayasan-dua",
      token: "admin-jwt",
      refresh_token: "admin-refresh",
      roles: ["ADMIN"],
      permissions: ["muhafiz:manage"],
    };

    const targetMuhafiz: AuthUser = {
      id_user: 30,
      name: "Muhafiz T3",
      email: "m3@t3.id",
      role: Role.MUHAFIZ,
      id_sekolah: 300,
      id_tenant: 3,
      tenant_slug: "yayasan-tiga",
      token: "imp-jwt",
      roles: ["MUHAFIZ"],
      permissions: ["santri:view-own", "setoran:create-own"],
      has_halaqah: true,
    };

    mockGetUserSchools.mockResolvedValueOnce({
      data: [{ id_sekolah: 300, is_primary: true, sekolah: { id_sekolah: 300, nama_sekolah: "Sekolah 300" } }],
    });

    await useAuthStore.getState().impersonate(targetMuhafiz, adminUser);

    const savedSuper = JSON.parse(localStorage.getItem("superadmin_session") || "{}");
    expect(savedSuper.id_user).toBe(1);
    expect(savedSuper.refresh_token).toBe("admin-refresh");
    expect(savedSuper.id_sekolah).toBe(10);

    const current = useAuthStore.getState().user!;
    expect(useAuthStore.getState().isImpersonating).toBe(true);
    expect(current.permissions).toEqual(["santri:view-own", "setoran:create-own"]);
    expect(current.tenant_slug).toBe("yayasan-tiga");
    expect(current.id_tenant).toBe(3);
    expect(mockGetUserSchools).toHaveBeenCalledWith(30);
    expect(useAuthStore.getState().activeSekolah?.id_sekolah).toBe(300);

    // Attempt nested impersonation -> must be ignored and keep original superadmin_session
    await useAuthStore.getState().impersonate(
      { ...targetMuhafiz, id_user: 99, name: "Nested" },
      current
    );
    expect(useAuthStore.getState().user?.id_user).toBe(30);
    expect(JSON.parse(localStorage.getItem("superadmin_session") || "{}").id_user).toBe(1);
  });

  it("stopImpersonating() calls backend BEFORE swapping localStorage.user and applies restoredSession with retained refresh_token", async () => {
    localStorage.setItem(
      "superadmin_session",
      JSON.stringify({
        id_user: 1,
        name: "Platform Superadmin",
        email: "super@halaqah.id",
        role: Role.SUPERADMIN,
        id_tenant: 1,
        id_sekolah: null,
        token: "old-expired-jwt",
        refresh_token: "orig-refresh-token",
      })
    );
    const impUser: AuthUser = {
      id_user: 30,
      name: "Muhafiz",
      email: "m@t2.id",
      role: Role.MUHAFIZ,
      id_sekolah: 10,
      id_tenant: 2,
      token: "active-imp-jwt",
      isImpersonating: true,
      originalUser: {
        id_user: 1,
        name: "Platform Superadmin",
        role: Role.SUPERADMIN,
        token: "old-expired-jwt",
        id_tenant: 1,
      },
    };
    localStorage.setItem("user", JSON.stringify(impUser));
    useAuthStore.setState({ user: impUser, isImpersonating: true });

    let tokenSeenDuringStop: string | undefined;
    const postSpy = vi.spyOn(axiosClient, "post").mockImplementation(async (url) => {
      if (url === "/halaqah/auth/impersonate-stop") {
        const storedDuringCall = JSON.parse(localStorage.getItem("user") || "{}");
        tokenSeenDuringStop = storedDuringCall.token;
        return {
          data: {
            success: true,
            message: "ok",
            data: {
              user: {
                id_user: 1,
                name: "Platform Superadmin",
                email: "super@halaqah.id",
                role: Role.SUPERADMIN,
                id_tenant: 1,
                id_sekolah: null,
                roles: ["SUPERADMIN"],
                permissions: ["muhafiz:manage"],
              },
              token: "fresh-super-jwt",
            },
          },
        };
      }
      throw new Error(`Unexpected POST ${url}`);
    });

    await useAuthStore.getState().stopImpersonating();

    expect(postSpy).toHaveBeenCalledWith("/halaqah/auth/impersonate-stop", { targetUserId: 30 });
    expect(tokenSeenDuringStop).toBe("active-imp-jwt");
    expect(localStorage.getItem("superadmin_session")).toBeNull();
    expect(useAuthStore.getState().isImpersonating).toBe(false);
    expect(useAuthStore.getState().user?.token).toBe("fresh-super-jwt");
    expect(useAuthStore.getState().user?.refresh_token).toBe("orig-refresh-token");
    expect(mockGetUserSchools).toHaveBeenCalledWith(1);
  });

  it("logout() during impersonation (no refresh_token) still calls POST /halaqah/auth/logout with Bearer header", () => {
    const impUser: AuthUser = {
      id_user: 30,
      name: "Muhafiz",
      email: "m@t2.id",
      role: Role.MUHAFIZ,
      token: "active-imp-jwt",
      isImpersonating: true,
    };
    localStorage.setItem("user", JSON.stringify(impUser));
    useAuthStore.setState({ user: impUser, isImpersonating: true });

    const postSpy = vi.spyOn(axiosClient, "post").mockResolvedValue({ data: { success: true } });

    useAuthStore.getState().logout();

    expect(postSpy).toHaveBeenCalledWith(
      "/halaqah/auth/logout",
      {},
      { headers: { Authorization: "Bearer active-imp-jwt" } }
    );
    expect(localStorage.getItem("user")).toBeNull();
    expect(localStorage.getItem("superadmin_session")).toBeNull();
  });

  it("axiosClient uses impersonated user tenant_slug (and clears X-Tenant-Mode) and does not restore stale superadmin_session on 401", async () => {
    let capturedHeaders: Record<string, unknown> = {};
    axiosClient.defaults.adapter = async (config) => {
      capturedHeaders = { ...(config.headers as Record<string, unknown>) };
      return {
        data: { success: true, data: {} },
        status: 200,
        statusText: "OK",
        headers: {},
        config,
      };
    };

    localStorage.setItem(
      "user",
      JSON.stringify({
        id_user: 30,
        role: Role.MUHAFIZ,
        id_tenant: 3,
        tenant_slug: "yayasan-tiga",
        id_sekolah: 300,
        token: "imp-jwt",
        isImpersonating: true,
      })
    );
    await axiosClient.get("/santri");
    expect(capturedHeaders["X-Tenant-Slug"]).toBe("yayasan-tiga");
    expect(capturedHeaders["X-Tenant-Id"]).toBe("3");
    expect(capturedHeaders["X-Tenant-Mode"]).toBeUndefined();

    // Without tenant_slug on impersonated user, URL default slug must NOT be sent
    localStorage.setItem(
      "user",
      JSON.stringify({
        id_user: 30,
        role: Role.MUHAFIZ,
        id_tenant: 3,
        id_sekolah: 300,
        token: "imp-jwt",
        isImpersonating: true,
      })
    );
    await axiosClient.get("/santri");
    expect(capturedHeaders["X-Tenant-Slug"]).toBeUndefined();
    expect(capturedHeaders["X-Tenant-Id"]).toBe("3");

    // Simulate unrecoverable 401 with stale superadmin_session present
    localStorage.setItem("superadmin_session", JSON.stringify({ id_user: 1, token: "stale" }));
    localStorage.setItem(
      "user",
      JSON.stringify({ id_user: 30, role: Role.MUHAFIZ, token: "expired", isImpersonating: false })
    );
    axiosClient.defaults.adapter = async (config) => {
      const err = new Error("Unauthorized") as Error & {
        config: typeof config;
        response: { status: number; data: unknown };
      };
      err.config = config;
      err.response = { status: 401, data: {} };
      throw err;
    };

    await expect(axiosClient.get("/santri")).rejects.toThrow();
    expect(localStorage.getItem("user")).toBeNull();
    expect(localStorage.getItem("superadmin_session")).toBeNull();
    expect(window.location.href).toBe("/login?reason=session_expired");

    // Restore mockGetUserSchools reference usage to satisfy lint
    expect(mockAxiosGet).not.toHaveBeenCalled();
  });

  it("stopImpersonating() preserves session and superadmin_session on non-401 backend failure", async () => {
    localStorage.setItem(
      "superadmin_session",
      JSON.stringify({ id_user: 1, role: Role.SUPERADMIN, token: "orig-jwt" })
    );
    const impUser: AuthUser = {
      id_user: 30,
      name: "Muhafiz",
      email: "m@t2.id",
      role: Role.MUHAFIZ,
      id_sekolah: 10,
      id_tenant: 2,
      token: "active-imp-jwt",
      isImpersonating: true,
    };
    localStorage.setItem("user", JSON.stringify(impUser));
    useAuthStore.setState({ user: impUser, isImpersonating: true });

    vi.spyOn(axiosClient, "post").mockRejectedValueOnce(
      Object.assign(new Error("Server error"), { response: { status: 500 } })
    );

    await useAuthStore.getState().stopImpersonating();

    expect(useAuthStore.getState().isImpersonating).toBe(true);
    expect(localStorage.getItem("superadmin_session")).not.toBeNull();
  });

  it("refreshUser() preserves rotated token written to localStorage while getCurrentUser was in flight", async () => {
    const initialUser: AuthUser = {
      id_user: 10,
      name: "Admin",
      email: "admin@halaqah.id",
      role: Role.ADMIN,
      id_tenant: 2,
      token: "old-token",
      refresh_token: "old-refresh",
    };
    localStorage.setItem("user", JSON.stringify(initialUser));

    vi.spyOn(axiosClient, "get").mockImplementationOnce(async () => {
      // Simulate axios interceptor rotating tokens during /auth/me
      localStorage.setItem(
        "user",
        JSON.stringify({
          ...initialUser,
          token: "rotated-token",
          refresh_token: "rotated-refresh",
        })
      );
      return {
        data: {
          success: true,
          data: {
            user: { ...initialUser, name: "Admin Updated" },
          },
        },
      } as any;
    });

    await useAuthStore.getState().refreshUser();

    expect(useAuthStore.getState().user?.token).toBe("rotated-token");
    expect(useAuthStore.getState().user?.refresh_token).toBe("rotated-refresh");
    expect(useAuthStore.getState().user?.name).toBe("Admin Updated");
  });
});
