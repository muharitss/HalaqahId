import { describe, it, expect } from "vitest";
import { Role } from "@/types/domain/enums";
import type { AuthUser } from "@/types/domain/auth";
import {
  extractPlatformHealthSummary,
  getMuhafizHalaqahSummary,
  getSettingsHeaderConfig,
  matchesSettingsSearch,
  resolveImpersonationBackLabel,
  resolveSettingsBasePath,
  resolveSettingsRoleVariant,
} from "../utils/settings-hub.utils";

function makeUser(overrides: Partial<AuthUser> = {}): AuthUser {
  return {
    id_user: 1,
    name: "Pengguna Uji",
    email: "user@halaqah.id",
    role: Role.MUHAFIZ,
    is_verified: true,
    ...overrides,
  };
}

describe("settings-hub.utils", () => {
  it("resolves all 5 role variants accurately", () => {
    expect(
      resolveSettingsRoleVariant(
        makeUser({
          role: Role.SUPERADMIN,
          is_platform_tenant: true,
          id_sekolah: null,
        })
      )
    ).toBe("PLATFORM_SUPERADMIN");

    expect(
      resolveSettingsRoleVariant(
        makeUser({
          role: Role.SUPERADMIN,
          is_platform_tenant: false,
          id_sekolah: 2,
        })
      )
    ).toBe("TENANT_SUPERADMIN");

    expect(resolveSettingsRoleVariant(makeUser({ role: Role.ADMIN }))).toBe(
      "ADMIN"
    );
    expect(
      resolveSettingsRoleVariant(makeUser({ role: Role.KOORDINATOR_TAHFIZ }))
    ).toBe("KOORDINATOR_TAHFIZ");
    expect(resolveSettingsRoleVariant(makeUser({ role: Role.MUHAFIZ }))).toBe(
      "MUHAFIZ"
    );
    expect(resolveSettingsRoleVariant(null)).toBe("MUHAFIZ");
  });

  it("returns appropriate header config per role variant (no dead-end Audit Log on Muhafiz)", () => {
    const platform = getSettingsHeaderConfig("PLATFORM_SUPERADMIN");
    expect(platform.title).toBe("Pengaturan Platform");
    expect(platform.showSearch).toBe(true);
    expect(platform.showAuditLog).toBe(true);
    expect(platform.auditLogPath).toBe("/superadmin/audit-logs");

    const tenant = getSettingsHeaderConfig("TENANT_SUPERADMIN");
    expect(tenant.title).toBe("Pengaturan Tenant");
    expect(tenant.showAuditLog).toBe(true);
    expect(tenant.auditLogPath).toBe("/superadmin/audit-logs");

    const admin = getSettingsHeaderConfig("ADMIN");
    expect(admin.title).toBe("Pengaturan");
    expect(admin.showSearch).toBe(true);
    expect(admin.auditLogPath).toBe("/kepala-muhafidz/audit-logs");

    const koord = getSettingsHeaderConfig("KOORDINATOR_TAHFIZ");
    expect(koord.title).toBe("Pengaturan");
    expect(koord.showAuditLog).toBe(true);
    expect(koord.auditLogPath).toBe("/kepala-muhafidz/audit-logs");

    const muhafiz = getSettingsHeaderConfig("MUHAFIZ");
    expect(muhafiz.title).toBe("Pengaturan");
    expect(muhafiz.showSearch).toBe(false);
    expect(muhafiz.showAuditLog).toBe(false);
    expect(muhafiz.auditLogPath).toBeNull();
  });

  it("matches settings search against title, description, and keywords", () => {
    const item = {
      title: "Portal Developer & Webhook",
      description: "API Client dan secret key",
      keywords: "hmac integrasi eksternal",
    };
    expect(matchesSettingsSearch(item, "")).toBe(true);
    expect(matchesSettingsSearch(item, "   ")).toBe(true);
    expect(matchesSettingsSearch(item, "webhook")).toBe(true);
    expect(matchesSettingsSearch(item, "SECRET KEY")).toBe(true);
    expect(matchesSettingsSearch(item, "hmac")).toBe(true);
    expect(matchesSettingsSearch(item, "notifikasi")).toBe(false);
  });

  it("extracts platform health summary cleanly", () => {
    expect(extractPlatformHealthSummary(null)).toEqual({
      isMaintenance: false,
      connectedIntegrationsCount: 0,
    });

    expect(
      extractPlatformHealthSummary([
        {
          key: "maintenance_mode",
          value: "true",
          description: "",
          updated_at: "",
        },
        {
          key: "openai_api_key",
          value: "sk-123",
          description: "",
          updated_at: "",
        },
        {
          key: "wa_api_key",
          value: "  ",
          description: "",
          updated_at: "",
        },
        {
          key: "smtp_host",
          value: "smtp-relay.brevo.com",
          description: "",
          updated_at: "",
        },
      ])
    ).toEqual({
      isMaintenance: true,
      connectedIntegrationsCount: 2,
    });
  });

  it("summarizes muhafiz halaqah assignment accurately", () => {
    expect(getMuhafizHalaqahSummary(null)).toEqual({
      hasHalaqah: false,
      primaryName: null,
      count: 0,
    });

    expect(
      getMuhafizHalaqahSummary(makeUser({ has_halaqah: false, halaqahs: [] }))
    ).toEqual({
      hasHalaqah: false,
      primaryName: null,
      count: 0,
    });

    expect(
      getMuhafizHalaqahSummary(
        makeUser({
          has_halaqah: true,
          halaqah: { id_halaqah: 7, name_halaqah: "Halaqah Abu Bakar" },
        })
      )
    ).toEqual({
      hasHalaqah: true,
      primaryName: "Halaqah Abu Bakar",
      count: 1,
    });

    expect(
      getMuhafizHalaqahSummary(
        makeUser({
          has_halaqah: true,
          halaqahs: [
            { id_halaqah: 1, name_halaqah: "Halaqah Umar" },
            { id_halaqah: 2, name_halaqah: "Halaqah Utsman" },
          ],
        })
      )
    ).toEqual({
      hasHalaqah: true,
      primaryName: "Halaqah Umar",
      count: 2,
    });
  });

  it("resolves settings basePath per role cleanly", () => {
    expect(resolveSettingsBasePath(makeUser({ role: Role.SUPERADMIN }))).toBe(
      "/superadmin/settings"
    );
    expect(resolveSettingsBasePath(makeUser({ role: Role.ADMIN }))).toBe(
      "/kepala-muhafidz/settings"
    );
    expect(
      resolveSettingsBasePath(makeUser({ role: Role.KOORDINATOR_TAHFIZ }))
    ).toBe("/kepala-muhafidz/settings");
    expect(resolveSettingsBasePath(makeUser({ role: Role.MUHAFIZ }))).toBe(
      "/muhafidz/settings"
    );
    expect(resolveSettingsBasePath(null)).toBe("/muhafidz/settings");
  });

  it("resolves impersonation back label from originalUser role", () => {
    expect(
      resolveImpersonationBackLabel(
        makeUser({
          role: Role.MUHAFIZ,
          originalUser: {
            id_user: 99,
            name: "Root",
            role: Role.SUPERADMIN,
          },
        })
      )
    ).toBe("Kembali ke Superadmin");

    expect(
      resolveImpersonationBackLabel(
        makeUser({
          role: Role.MUHAFIZ,
          originalUser: {
            id_user: 10,
            name: "Kepala",
            role: Role.ADMIN,
          },
        })
      )
    ).toBe("Kembali ke Admin");

    expect(resolveImpersonationBackLabel(null)).toBe("Kembali ke Admin");
  });
});
