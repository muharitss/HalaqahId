import axios, { type AxiosRequestConfig } from "axios";

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

// In-memory access token storage (K6: never persist tokens or superadmin_session in localStorage)
let inMemoryAccessToken: string | null = null;

export function setInMemoryAccessToken(token: string | null) {
  inMemoryAccessToken = token;
  // Purge any legacy tokens from localStorage immediately
  try {
    localStorage.removeItem("token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("halaqah_refresh");
    localStorage.removeItem("superadmin_session");
  } catch {}
}

export function getInMemoryAccessToken(): string | null {
  if (inMemoryAccessToken) return inMemoryAccessToken;
  // Migrate any legacy/test-injected token from localStorage into memory and remove from storage
  try {
    const legacyToken = localStorage.getItem("token");
    if (legacyToken) {
      inMemoryAccessToken = legacyToken;
      localStorage.removeItem("token");
      localStorage.removeItem("refresh_token");
      localStorage.removeItem("halaqah_refresh");
      localStorage.removeItem("superadmin_session");
      return inMemoryAccessToken;
    }
  } catch {}
  return null;
}

const PLATFORM_APEX_SUFFIXES = [".vercel.app", ".netlify.app", ".pages.dev", ".onrender.com"];

/**
 * Extract tenant subdomain from both custom domains (tenant.halaqah.id)
 * and local dev hosts (tenant.localhost). Hosting platform URLs like
 * `<project>.vercel.app` are treated as apex domains rather than tenant slugs.
 */
export function extractHostSubdomain(hostname: string): string | null {
  try {
    const cleanHost = hostname.split(":")[0].toLowerCase();
    if (!cleanHost || /^\d+\.\d+\.\d+\.\d+$/.test(cleanHost)) return null;
    const parts = cleanHost.split(".");
    if (parts.length === 2 && parts[1] === "localhost") {
      const subdomain = parts[0];
      if (subdomain && subdomain !== "www" && subdomain !== "app" && subdomain !== "admin") {
        return subdomain;
      }
      return null;
    }
    if (parts.length === 3 && PLATFORM_APEX_SUFFIXES.some((suffix) => cleanHost.endsWith(suffix))) {
      return null;
    }
    if (parts.length > 2) {
      const subdomain = parts[0];
      if (subdomain && subdomain !== "www" && subdomain !== "app" && subdomain !== "admin") {
        return subdomain;
      }
    }
  } catch {}
  return null;
}

export function isApexDomain(): boolean {
  if (typeof window === "undefined") return true;
  return !extractHostSubdomain(window.location.hostname);
}

// Helper untuk deteksi tenant slug dari host / localStorage / default
export function resolveTenantSlug(): string {
  try {
    const hostSubdomain = extractHostSubdomain(window.location.hostname);
    if (hostSubdomain) return hostSubdomain;

    const stored = localStorage.getItem("tenant_slug");
    if (stored) return stored;
  } catch {}
  return (import.meta.env.VITE_DEFAULT_TENANT_SLUG as string) || "default";
}

export function clearAuthData() {
  inMemoryAccessToken = null;
  try {
    localStorage.removeItem("user");
    localStorage.removeItem("superadmin_session");
    localStorage.removeItem("token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("halaqah_refresh");
    if (isApexDomain()) {
      localStorage.removeItem("tenant_slug");
    }
    sessionStorage.clear();
  } catch {}
}

const PUBLIC_PAGE_PREFIXES = [
  "/",
  "/about",
  "/features",
  "/contact",
  "/faq",
  "/blog",
  "/login",
  "/register",
  "/verify-email",
  "/forgot-password",
  "/reset-password",
  "/display",
  "/portal",
  "/ijazah/verify",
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
  return PUBLIC_PAGE_PREFIXES.some(
    (prefix) => prefix !== "/" && (pathname === prefix || pathname.startsWith(`${prefix}/`))
  );
}

// Request interceptor untuk menambahkan token dan header tenant
axiosClient.interceptors.request.use(
  (config) => {
    const tenantSlug = resolveTenantSlug();
    if (tenantSlug) {
      config.headers["x-tenant-slug"] = tenantSlug;
    }

    if (isApexDomain() && config.url?.includes("/halaqah/auth/login")) {
      config.headers["x-tenant-mode"] = "apex";
    }

    const displayToken = sessionStorage.getItem("display_token") || localStorage.getItem("display_token");
    if (displayToken && config.url?.includes("/display/") && !config.headers["x-display-token"]) {
      config.headers["x-display-token"] = displayToken;
    }

    const token = getInMemoryAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Single-flight refresh token queue
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value?: any) => void;
  reject: (reason?: any) => void;
}> = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

// Response interceptor untuk handle token refresh via HttpOnly cookie, 401 public routes, dan 402 subscription paywall
axiosClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config as AxiosRequestConfig & { _retry?: boolean };

    if (error.response?.status === 402 && typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("halaqah:subscription-required", {
          detail: error.response?.data || {},
        })
      );
      return Promise.reject(error);
    }

    if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
      const pathname = window.location.pathname;
      const isPublicPage = isPublicPathname(pathname);

      const url = originalRequest.url || "";
      const isAuthOrPublicApi =
        url.includes("/login") ||
        url.includes("/refresh") ||
        url.includes("/register") ||
        url.includes("/forgot-password") ||
        url.includes("/reset-password") ||
        url.includes("/onboarding/") ||
        url.includes("/display/") ||
        url.includes("/portal/");

      if (isAuthOrPublicApi || isPublicPage) {
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            if (originalRequest.headers) {
              originalRequest.headers["Authorization"] = `Bearer ${token}`;
            }
            return axiosClient(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshResponse = await axios.post(
          `${axiosClient.defaults.baseURL}/halaqah/auth/refresh`,
          {},
          {
            withCredentials: true,
            headers: { "Content-Type": "application/json" },
          }
        );

        const newAccessToken =
          refreshResponse.data?.data?.token || refreshResponse.data?.token;

        if (!newAccessToken) {
          throw new Error("Token baru tidak ditemukan di response refresh");
        }

        setInMemoryAccessToken(newAccessToken);
        processQueue(null, newAccessToken);
        if (originalRequest.headers) {
          originalRequest.headers["Authorization"] = `Bearer ${newAccessToken}`;
        }
        return axiosClient(originalRequest);
      } catch (refreshErr) {
        processQueue(refreshErr, null);
        clearAuthData();
        window.location.href = "/login?reason=session_expired";
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default axiosClient;
