import { describe, it, expect, afterEach } from "vitest";
import {
  buildTenantAccessUrl,
  getTenantSlugFromUrl,
  isApexTenantFallback,
} from "../tenant";

describe("getTenantSlugFromUrl", () => {
  const originalWindow = (globalThis as any).window;

  const setLocation = (hostname: string, search: string = "", protocol = "https:", port = "") => {
    (globalThis as any).window = {
      location: {
        protocol,
        hostname,
        port,
        search,
        origin: `${protocol}//${hostname}${port ? `:${port}` : ""}`,
      },
    };
  };

  afterEach(() => {
    (globalThis as any).window = originalWindow;
  });

  it("should extract tenant from query param ?tenant=pesantren-a", () => {
    setLocation("halaqah-id.vercel.app", "?tenant=pesantren-a");
    expect(getTenantSlugFromUrl()).toBe("pesantren-a");
  });

  it("should ignore Vercel platform hostname halaqah-id.vercel.app and fallback to default", () => {
    setLocation("halaqah-id.vercel.app");
    expect(getTenantSlugFromUrl()).toBe("default");
  });

  it("should ignore backend host halaqahid-be.vercel.app and fallback to default", () => {
    setLocation("halaqahid-be.vercel.app");
    expect(getTenantSlugFromUrl()).toBe("default");
  });

  it("should resolve tenant subdomain on custom domain pesantren-a.halaqah.id", () => {
    setLocation("pesantren-a.halaqah.id");
    expect(getTenantSlugFromUrl()).toBe("pesantren-a");
  });

  it("should fallback to default on root custom domain halaqah.id", () => {
    setLocation("halaqah.id");
    expect(getTenantSlugFromUrl()).toBe("default");
  });

  it("should resolve localhost subdomain pesantren-a.localhost", () => {
    setLocation("pesantren-a.localhost");
    expect(getTenantSlugFromUrl()).toBe("pesantren-a");
  });

  it("should fallback to default on localhost", () => {
    setLocation("localhost");
    expect(getTenantSlugFromUrl()).toBe("default");
  });

  it("should ignore reserved subdomains like admin.halaqah.id and fallback to default", () => {
    setLocation("admin.halaqah.id");
    expect(getTenantSlugFromUrl()).toBe("default");
  });

  it("should ignore IPv4 and IPv6 hostnames and fallback to default", () => {
    setLocation("127.0.0.1");
    expect(getTenantSlugFromUrl()).toBe("default");
    expect(isApexTenantFallback()).toBe(true);

    setLocation("::1");
    expect(getTenantSlugFromUrl()).toBe("default");
  });

  describe("isApexTenantFallback", () => {
    it("should return true on root/platform/localhost/reserved hostnames", () => {
      setLocation("halaqah.id");
      expect(isApexTenantFallback()).toBe(true);

      setLocation("halaqah-id.vercel.app");
      expect(isApexTenantFallback()).toBe(true);

      setLocation("localhost");
      expect(isApexTenantFallback()).toBe(true);

      setLocation("admin.halaqah.id");
      expect(isApexTenantFallback()).toBe(true);
    });

    it("should return false on tenant subdomains or explicit ?tenant= param", () => {
      setLocation("pesantren-a.halaqah.id");
      expect(isApexTenantFallback()).toBe(false);

      setLocation("pesantren-a.localhost");
      expect(isApexTenantFallback()).toBe(false);

      setLocation("halaqah.id", "?tenant=pesantren-a");
      expect(isApexTenantFallback()).toBe(false);
    });
  });

  describe("buildTenantAccessUrl", () => {
    it("uses unified apex /login URL on Vercel and localhost hostnames", () => {
      setLocation("halaqah-id.vercel.app");
      expect(buildTenantAccessUrl("al-hikmah")).toEqual({
        url: "https://halaqah-id.vercel.app/login",
        mode: "apex",
      });

      setLocation("localhost", "", "http:", "5173");
      expect(buildTenantAccessUrl("al-hikmah")).toEqual({
        url: "http://localhost:5173/login",
        mode: "apex",
      });
    });

    it("uses tenant subdomain /login URL on custom domains", () => {
      setLocation("halaqah.id");
      expect(buildTenantAccessUrl("al-hikmah")).toEqual({
        url: "https://al-hikmah.halaqah.id/login",
        mode: "subdomain",
      });

      setLocation("app.halaqah.id");
      expect(buildTenantAccessUrl("al-hikmah")).toEqual({
        url: "https://al-hikmah.halaqah.id/login",
        mode: "subdomain",
      });
    });
  });
});
