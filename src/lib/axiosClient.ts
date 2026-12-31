import axios from "axios";
import { getTenantSlugFromUrl, isApexTenantFallback } from "@/utils/tenant";

const axiosClient = axios.create({
  baseURL: import.meta.env?.VITE_API_URL || "/api",
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

const PUBLIC_PAGE_PREFIXES = [
  "/",
  "/about",
  "/features",
  "/contact",
  "/faq",
  "/blog",
  "/login",
  "/register",
  "/register-tenant",
  "/verify-email",
  "/forgot-password",
  "/reset-password",
  "/display",
  "/portal",
  "/ijazah/verify",
  "/ppdb",
  "/privacy-policy",
  "/aplikasi-halaqah",
  "/aplikasi-tahfidz",
  "/aplikasi-rumah-tahfidz",
  "/aplikasi-pondok-pesantren",
  "/aplikasi-tpq",
  "/aplikasi-setoran-hafalan",
  "/administrasi-tahfidz",
  "/monitoring-hafalan-santri",
];

function isPublicPathname(pathname: string): boolean {
  if (pathname === "/") return true;
  if (/^\/[^/]+\/portal(\/|$)/.test(pathname)) return true;
  return PUBLIC_PAGE_PREFIXES.some(
    (prefix) => prefix !== "/" && (pathname === prefix || pathname.startsWith(`${prefix}/`))
  );
}

// shortcut: token storage stays in localStorage until halaqahid-be:alfin HttpOnly cookie auth is deployed to production.
axiosClient.interceptors.request.use(
  (config) => {
    const requestMethod = (config.method || "get").toLowerCase();
    const requestPath = (config.url || "").split("?")[0];
    const isPublicBlogRequest =
      requestMethod === "get" &&
      (requestPath === "/blog/posts" ||
        requestPath.startsWith("/blog/posts/") ||
        requestPath === "/blog/categories" ||
        requestPath === "/blog/tags");

    const isPublicPlatformRequest =
      (requestMethod === "get" &&
        (requestPath === "/landing/sections" ||
          requestPath === "/seo/settings" ||
          requestPath === "/seo/check")) ||
      (requestMethod === "post" && requestPath === "/landing/contact");

    if (
      isPublicBlogRequest ||
      isPublicPlatformRequest ||
      requestPath.startsWith("/onboarding/") ||
      requestPath.startsWith("/ppdb/public/")
    ) {
      return config;
    }

    const isAuthBypassRequest =
      requestPath.includes("/login") ||
      requestPath.includes("/forgot-password") ||
      requestPath.includes("/reset-password") ||
      requestPath.includes("/verify-email") ||
      requestPath.includes("/resend-verification") ||
      requestPath.includes("/refresh");

    let token: string | null = null;
    let parsedUser: {
      token?: string;
      id_sekolah?: number | null;
      id_tenant?: number | null;
      tenant_slug?: string | null;
      isImpersonating?: boolean;
    } | null = null;

    if (!isAuthBypassRequest) {
      const userStr = localStorage.getItem("user");
      if (userStr) {
        try {
          parsedUser = JSON.parse(userStr);
          token = parsedUser?.token ?? null;
          if (parsedUser?.id_sekolah) {
            config.headers["X-Sekolah-Id"] = String(parsedUser.id_sekolah);
          }
          if (parsedUser?.id_tenant) {
            config.headers["X-Tenant-Id"] = String(parsedUser.id_tenant);
          }
        } catch (e) {
          console.error("Gagal parse user:", e);
        }
      }
    } else {
      delete config.headers["X-Sekolah-Id"];
      delete config.headers["X-Tenant-Id"];
      delete config.headers.Authorization;
    }

    if (!isAuthBypassRequest && parsedUser?.isImpersonating) {
      if (parsedUser.tenant_slug) {
        config.headers["X-Tenant-Slug"] = parsedUser.tenant_slug;
      } else {
        delete config.headers["X-Tenant-Slug"];
      }
      delete config.headers["X-Tenant-Mode"];
    } else if (isApexTenantFallback()) {
      config.headers["X-Tenant-Mode"] = "apex";
      delete config.headers["X-Tenant-Slug"];
    } else {
      const tenantSlug = getTenantSlugFromUrl();
      if (tenantSlug) {
        config.headers["X-Tenant-Slug"] = tenantSlug;
      }
    }

    if (!isAuthBypassRequest) {
      if (!token) {
        token = localStorage.getItem("token");
      }

      if (!token) {
        const superadminStr = localStorage.getItem("superadmin_session");
        if (superadminStr) {
          try {
            const superadmin = JSON.parse(superadminStr);
            token = superadmin.token;
          } catch (e) {
            console.error("Gagal parse superadmin:", e);
          }
        }
      }
    }

    const displayToken =
      sessionStorage.getItem("display_token") || localStorage.getItem("display_token");
    if (displayToken && config.url?.includes("/display/") && !config.headers["x-display-token"]) {
      config.headers["x-display-token"] = displayToken;
    }

    if (token && !isAuthBypassRequest) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

interface QueueItem {
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
}

let isRefreshing = false;
let failedQueue: QueueItem[] = [];

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach((item) => {
    if (error) {
      item.reject(error);
    } else if (token) {
      item.resolve(token);
    }
  });
  failedQueue = [];
};

const performLogout = () => {
  localStorage.removeItem("user");
  localStorage.removeItem("superadmin_session");
  localStorage.removeItem("token");
  localStorage.removeItem("refresh_token");
  localStorage.removeItem("user_sekolah_list");
  sessionStorage.clear();
  delete axiosClient.defaults.headers.common.Authorization;
  window.location.href = "/login?reason=session_expired";
};

// Response interceptor: handle 402 subscription paywall, public 401s, and body/cookie refresh token rotation
axiosClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config as (typeof error.config & { _retry?: boolean }) | undefined;

    if (error.response?.status === 402 && typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("halaqah:subscription-required", {
          detail: error.response?.data || {},
        })
      );
      return Promise.reject(error);
    }

    if (error.response?.status === 401) {
      const pathname = window.location.pathname;
      const isPublicPage = isPublicPathname(pathname);

      const url = originalRequest?.url || "";
      const isAuthOrPublicApi =
        url.includes("/login") ||
        url.includes("/logout") ||
        url.includes("/refresh") ||
        url.includes("/register") ||
        url.includes("/verify-email") ||
        url.includes("/resend-verification") ||
        url.includes("/forgot-password") ||
        url.includes("/reset-password") ||
        url.includes("/onboarding/") ||
        url.includes("/display/") ||
        url.includes("/portal/");

      if (isAuthOrPublicApi || isPublicPage) {
        return Promise.reject(error);
      }

      const userStr = localStorage.getItem("user");
      let refreshToken: string | null = null;
      let isImpersonating = false;
      if (userStr) {
        try {
          const user = JSON.parse(userStr);
          refreshToken = user?.refresh_token || null;
          isImpersonating = Boolean(user?.isImpersonating);
        } catch (e) {
          console.error("Gagal membaca refresh token dari storage:", e);
        }
      }
      if (!refreshToken && !isImpersonating) {
        refreshToken = localStorage.getItem("refresh_token");
      }

      if ((!refreshToken && !isImpersonating) || originalRequest?._retry) {
        performLogout();
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise<string>((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            if (originalRequest) {
              originalRequest.headers = originalRequest.headers || {};
              originalRequest.headers.Authorization = `Bearer ${token}`;
              return axiosClient(originalRequest);
            }
            return Promise.reject(error);
          })
          .catch((err) => Promise.reject(err));
      }

      if (originalRequest) {
        originalRequest._retry = true;
      }
      isRefreshing = true;

      try {
        const refreshBody =
          isImpersonating && !refreshToken
            ? { impersonation_only: true }
            : { refresh_token: refreshToken };
        const refreshResponse = await axiosClient.post<{
          success: boolean;
          message: string;
          data: { token: string; refresh_token?: string; isImpersonating?: boolean };
        }>("/halaqah/auth/refresh", refreshBody);

        if (isImpersonating && refreshResponse.data.data?.isImpersonating !== true) {
          throw new Error("Impersonation session expired");
        }

        const newToken = refreshResponse.data.data.token;
        const newRefreshToken = refreshResponse.data.data.refresh_token;

        if (userStr) {
          try {
            const latestUserRaw = localStorage.getItem("user") || userStr;
            const user = JSON.parse(latestUserRaw);
            localStorage.setItem(
              "user",
              JSON.stringify({
                ...user,
                token: newToken,
                ...(newRefreshToken !== undefined ? { refresh_token: newRefreshToken } : {}),
              })
            );
          } catch {
            // ignore
          }
        }

        if (localStorage.getItem("token")) {
          localStorage.setItem("token", newToken);
        }
        if (newRefreshToken && localStorage.getItem("refresh_token")) {
          localStorage.setItem("refresh_token", newRefreshToken);
        }

        axiosClient.defaults.headers.common.Authorization = `Bearer ${newToken}`;
        if (typeof window !== "undefined") {
          window.dispatchEvent(
            new CustomEvent("halaqah:token-refreshed", {
              detail: { token: newToken, refresh_token: newRefreshToken },
            })
          );
        }
        processQueue(null, newToken);

        if (originalRequest) {
          originalRequest.headers = originalRequest.headers || {};
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return axiosClient(originalRequest);
        }
      } catch (refreshErr: unknown) {
        processQueue(refreshErr, null);
        performLogout();
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default axiosClient;
