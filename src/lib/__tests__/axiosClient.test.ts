import { describe, it, expect, beforeEach, afterEach } from "vitest";
import axiosClient from "../axiosClient";

type RequestInterceptor = {
  fulfilled: (config: Record<string, unknown>) => Record<string, unknown>;
};

function getRequestFulfilled() {
  const handlers = (axiosClient.interceptors.request as unknown as {
    handlers: RequestInterceptor[];
  }).handlers;
  return handlers[0].fulfilled;
}

describe("axiosClient tenant headers on Vercel apex", () => {
  const originalWindow = (globalThis as { window?: unknown }).window;
  const originalLocalStorage = (globalThis as { localStorage?: unknown }).localStorage;
  const originalSessionStorage = (globalThis as { sessionStorage?: unknown }).sessionStorage;
  let store: Map<string, string>;

  beforeEach(() => {
    store = new Map<string, string>();
    const mockStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
      clear: () => {
        store.clear();
      },
    };
    (globalThis as { localStorage?: unknown }).localStorage = mockStorage;
    (globalThis as { sessionStorage?: unknown }).sessionStorage = mockStorage;
    (globalThis as { window?: unknown }).window = {
      location: {
        protocol: "https:",
        hostname: "halaqah-id.vercel.app",
        port: "",
        search: "",
        pathname: "/login",
        origin: "https://halaqah-id.vercel.app",
      },
    };
  });

  afterEach(() => {
    (globalThis as { window?: unknown }).window = originalWindow;
    (globalThis as { localStorage?: unknown }).localStorage = originalLocalStorage;
    (globalThis as { sessionStorage?: unknown }).sessionStorage = originalSessionStorage;
  });

  it("strips stale X-Tenant-Id, X-Sekolah-Id, Authorization, and X-Tenant-Slug on /login", () => {
    store.set(
      "user",
      JSON.stringify({
        token: "stale-jwt-token",
        id_tenant: 99,
        id_sekolah: 12,
        tenant_slug: "suspended-school",
        isImpersonating: false,
      })
    );

    const runInterceptor = getRequestFulfilled();
    const config = runInterceptor({
      method: "post",
      url: "/halaqah/auth/login",
      headers: {
        "X-Tenant-Id": "99",
        "X-Tenant-Slug": "default",
        "X-Sekolah-Id": "12",
        Authorization: "Bearer stale-jwt-token",
      },
    });

    const headers = config.headers as Record<string, unknown>;
    expect(headers["X-Tenant-Mode"]).toBe("apex");
    expect(headers["X-Tenant-Id"]).toBeUndefined();
    expect(headers["X-Tenant-Slug"]).toBeUndefined();
    expect(headers["X-Sekolah-Id"]).toBeUndefined();
    expect(headers.Authorization).toBeUndefined();
  });

  it("sends X-Tenant-Mode: apex and X-Tenant-Id without X-Tenant-Slug: default for authenticated apex requests", () => {
    store.set(
      "user",
      JSON.stringify({
        token: "active-jwt-token",
        id_tenant: 5,
        id_sekolah: 8,
        tenant_slug: "al-hikmah",
        isImpersonating: false,
      })
    );

    const runInterceptor = getRequestFulfilled();
    const config = runInterceptor({
      method: "get",
      url: "/santri",
      headers: {
        "X-Tenant-Slug": "default",
      },
    });

    const headers = config.headers as Record<string, unknown>;
    expect(headers["X-Tenant-Mode"]).toBe("apex");
    expect(headers["X-Tenant-Id"]).toBe("5");
    expect(headers["X-Sekolah-Id"]).toBe("8");
    expect(headers["X-Tenant-Slug"]).toBeUndefined();
    expect(headers.Authorization).toBe("Bearer active-jwt-token");
  });
});
