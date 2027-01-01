import { describe, it, expect } from "vitest";
import { Role } from "@/types/domain/enums";
import {
  findActiveNavMatch,
  getAllNavigableItems,
  getMobileQuickItems,
  getNavigationGroups,
  getSettingsNavigationItems,
  isNavItemActive,
  isSettingsRouteActive,
} from "../navigation";

describe("navigation config (3-tier IA)", () => {
  it("keeps sidebars slim across all roles without settings duplication", () => {
    const adminGroups = getNavigationGroups(Role.ADMIN);
    const adminItems = adminGroups.flatMap((g) => g.items);
    expect(adminGroups).toHaveLength(3);
    expect(adminItems).toHaveLength(12);
    expect(adminItems.map((i) => i.path)).toContain("/kepala-muhafidz/santri");
    expect(adminItems.map((i) => i.path)).toContain("/kepala-muhafidz/ppdb");
    expect(adminItems.map((i) => i.path)).toContain("/kepala-muhafidz/keuangan");
    for (const item of adminItems) {
      expect(item.path).not.toMatch(/\/settings(\/|$)/);
      expect(item.path).not.toBe("/kepala-muhafidz/profil-sekolah");
      expect(item.path).not.toBe("/kepala-muhafidz/subscription");
      expect(item.path).not.toBe("/kepala-muhafidz/audit-logs");
    }

    const koordinatorGroups = getNavigationGroups(Role.KOORDINATOR_TAHFIZ);
    expect(koordinatorGroups).toHaveLength(3);
    expect(koordinatorGroups.flatMap((g) => g.items)).toHaveLength(12);

    const muhafizGroups = getNavigationGroups(Role.MUHAFIZ);
    const muhafizItems = muhafizGroups.flatMap((g) => g.items);
    expect(muhafizGroups).toHaveLength(2);
    expect(muhafizItems).toHaveLength(9);
    expect(muhafizItems.map((i) => i.path)).toContain("/muhafidz/tes-penempatan");
    expect(muhafizItems.map((i) => i.path)).toContain("/muhafidz/buku-penghubung");
    for (const item of muhafizItems) {
      expect(item.path).not.toMatch(/\/settings(\/|$)/);
    }

    const platformSuperGroups = getNavigationGroups(Role.SUPERADMIN, {
      isPlatformSuperadmin: true,
    });
    const platformSuperItems = platformSuperGroups.flatMap((g) => g.items);
    expect(platformSuperGroups).toHaveLength(2);
    expect(platformSuperItems).toHaveLength(6);
    for (const item of platformSuperItems) {
      expect(item.path).not.toMatch(/\/settings(\/|$)/);
    }

    const tenantSuperGroups = getNavigationGroups(Role.SUPERADMIN, {
      isPlatformSuperadmin: false,
    });
    const tenantSuperItems = tenantSuperGroups.flatMap((g) => g.items);
    expect(tenantSuperGroups).toHaveLength(2);
    expect(tenantSuperItems).toHaveLength(4);
    expect(tenantSuperItems.map((i) => i.path)).not.toContain("/superadmin/tenants");
    expect(tenantSuperItems.map((i) => i.path)).not.toContain("/superadmin/blog");
  });

  it("avoids path overlap between sidebar workspaces and settings hub (except intentionally handled /superadmin/roles)", () => {
    const checkNoOverlap = (role: Role, isPlatformSuperadmin = true) => {
      const sidebarPaths = new Set(
        getNavigationGroups(role, { isPlatformSuperadmin }).flatMap((g) =>
          g.items.flatMap((i) => [
            i.path,
            ...(i.subItems?.map((s) => s.path) ?? []),
          ])
        )
      );
      const settingsPaths = getSettingsNavigationItems(role, {
        isPlatformSuperadmin,
      }).map((s) => s.path);

      const overlaps = settingsPaths.filter((p) => sidebarPaths.has(p));
      if (role === Role.SUPERADMIN) {
        expect(overlaps).toEqual(["/superadmin/roles"]);
      } else {
        expect(overlaps).toEqual([]);
      }
    };

    checkNoOverlap(Role.ADMIN);
    checkNoOverlap(Role.KOORDINATOR_TAHFIZ);
    checkNoOverlap(Role.MUHAFIZ);
    checkNoOverlap(Role.SUPERADMIN, true);
    checkNoOverlap(Role.SUPERADMIN, false);
  });

  it("exposes all 4 previously orphaned pages inside subItems for Kepala and Muhafiz", () => {
    const kepalaSubPaths = getNavigationGroups(Role.ADMIN).flatMap((g) =>
      g.items.flatMap((i) => i.subItems?.map((s) => s.path) ?? [])
    );
    expect(kepalaSubPaths).toContain("/kepala-muhafidz/murajaah");
    expect(kepalaSubPaths).toContain("/kepala-muhafidz/events");
    expect(kepalaSubPaths).toContain("/kepala-muhafidz/dokumen");
    expect(kepalaSubPaths).toContain("/kepala-muhafidz/approvals");

    const muhafizSubPaths = getNavigationGroups(Role.MUHAFIZ).flatMap((g) =>
      g.items.flatMap((i) => i.subItems?.map((s) => s.path) ?? [])
    );
    expect(muhafizSubPaths).toContain("/muhafidz/murajaah");
    expect(muhafizSubPaths).toContain("/muhafidz/events");
    expect(muhafizSubPaths).toContain("/muhafidz/dokumen");
    expect(muhafizSubPaths).toContain("/muhafidz/approvals");
  });

  it("resolves active workspace match, sibling sub-nav, and drill-down routes accurately", () => {
    const kepalaGroups = getNavigationGroups(Role.ADMIN);

    const dashboardMatch = findActiveNavMatch(kepalaGroups, "/kepala-muhafidz");
    expect(dashboardMatch?.item.id).toBe("dashboard");
    expect(dashboardMatch?.showSubNav).toBe(false);

    const absensiMatch = findActiveNavMatch(kepalaGroups, "/kepala-muhafidz/absensi");
    expect(absensiMatch?.item.id).toBe("kehadiran");
    expect(absensiMatch?.subItem?.path).toBe("/kepala-muhafidz/absensi");
    expect(absensiMatch?.showSubNav).toBe(true);

    const izinMatch = findActiveNavMatch(kepalaGroups, "/kepala-muhafidz/izin");
    expect(izinMatch?.item.id).toBe("kehadiran");
    expect(izinMatch?.subItem?.path).toBe("/kepala-muhafidz/izin");
    expect(izinMatch?.showSubNav).toBe(true);

    const mushafMatch = findActiveNavMatch(
      kepalaGroups,
      "/kepala-muhafidz/setoran/mushaf"
    );
    expect(mushafMatch?.item.id).toBe("setoran-hafalan");
    expect(mushafMatch?.subItem?.path).toBe("/kepala-muhafidz/setoran");
    expect(mushafMatch?.showSubNav).toBe(true);

    const drilldownMatch = findActiveNavMatch(
      kepalaGroups,
      "/kepala-muhafidz/halaqah/5/absensi"
    );
    expect(drilldownMatch?.item.id).toBe("halaqah-sesi");
    expect(drilldownMatch?.subItem).toBeNull();
    expect(drilldownMatch?.showSubNav).toBe(false);

    const programAliasMatch = findActiveNavMatch(
      kepalaGroups,
      "/kepala-muhafidz/akademik/program"
    );
    expect(programAliasMatch?.item.id).toBe("akademik-program");
    expect(programAliasMatch?.subItem?.path).toBe("/kepala-muhafidz/program");
    expect(programAliasMatch?.showSubNav).toBe(true);

    const dashboardItem = kepalaGroups[0].items[0];
    expect(isNavItemActive(dashboardItem, "/kepala-muhafidz")).toBe(true);
    expect(isNavItemActive(dashboardItem, "/kepala-muhafidz/absensi")).toBe(false);
  });

  it("handles isSettingsRouteActive without double-highlighting sidebar items", () => {
    expect(isSettingsRouteActive(Role.ADMIN, "/kepala-muhafidz/settings")).toBe(true);
    expect(isSettingsRouteActive(Role.ADMIN, "/kepala-muhafidz/settings/rubrik")).toBe(true);
    expect(isSettingsRouteActive(Role.ADMIN, "/kepala-muhafidz/profil")).toBe(true);
    expect(isSettingsRouteActive(Role.ADMIN, "/kepala-muhafidz/profil-sekolah")).toBe(true);
    expect(isSettingsRouteActive(Role.ADMIN, "/kepala-muhafidz/subscription")).toBe(true);
    expect(isSettingsRouteActive(Role.ADMIN, "/kepala-muhafidz/audit-logs")).toBe(true);
    expect(isSettingsRouteActive(Role.ADMIN, "/kepala-muhafidz/developer")).toBe(true);
    expect(isSettingsRouteActive(Role.ADMIN, "/kepala-muhafidz/privacy")).toBe(true);
    expect(isSettingsRouteActive(Role.ADMIN, "/kepala-muhafidz/absensi")).toBe(false);

    // Superadmin: /roles and /audit-logs belong to main sidebar, not Settings footer
    expect(isSettingsRouteActive(Role.SUPERADMIN, "/superadmin/roles")).toBe(false);
    expect(isSettingsRouteActive(Role.SUPERADMIN, "/superadmin/audit-logs")).toBe(false);
    expect(isSettingsRouteActive(Role.SUPERADMIN, "/superadmin/settings")).toBe(true);
    expect(isSettingsRouteActive(Role.SUPERADMIN, "/superadmin/profil")).toBe(true);
    expect(isSettingsRouteActive(Role.SUPERADMIN, "/superadmin/developer")).toBe(true);
  });

  it("caps mobile quick items at 4 per role and deduplicates command search items", () => {
    expect(getMobileQuickItems(Role.SUPERADMIN).length).toBeLessThanOrEqual(4);
    expect(getMobileQuickItems(Role.ADMIN).length).toBeLessThanOrEqual(4);
    expect(getMobileQuickItems(Role.KOORDINATOR_TAHFIZ).length).toBeLessThanOrEqual(4);
    expect(getMobileQuickItems(Role.MUHAFIZ).length).toBeLessThanOrEqual(4);

    for (const role of [Role.SUPERADMIN, Role.ADMIN, Role.KOORDINATOR_TAHFIZ, Role.MUHAFIZ]) {
      const items = getAllNavigableItems(role, { isPlatformSuperadmin: true });
      const paths = items.map((i) => i.path);
      expect(new Set(paths).size).toBe(paths.length);
    }
  });
});
