import { describe, it, expect } from "vitest";
import {
  computeDirtyCount,
  filterRoles,
  formatRoleCode,
  validateRoleInput,
} from "../roleUtils";
import type { RoleItem } from "../../types";

const SAMPLE_ROLES: RoleItem[] = [
  {
    id_role: 1,
    nama_role: "Superadmin",
    kode_role: "SUPERADMIN",
    is_system: true,
    id_tenant: 1,
  },
  {
    id_role: 2,
    nama_role: "Admin",
    kode_role: "ADMIN",
    is_system: true,
    id_tenant: 1,
  },
  {
    id_role: 3,
    nama_role: "Koordinator Putra",
    kode_role: "KOORDINATOR_PUTRA",
    is_system: false,
    id_tenant: 1,
  },
];

describe("roleUtils", () => {
  it("computes symmetric permission diff count", () => {
    expect(computeDirtyCount(["a", "b"], ["a", "b"])).toBe(0);
    expect(computeDirtyCount(["a", "b"], ["b", "c"])).toBe(2);
    expect(computeDirtyCount([], ["a", "b", "c"])).toBe(3);
  });

  it("formats role codes to uppercase snake case capped at 50 chars", () => {
    expect(formatRoleCode("Koordinator Tahfidz Putra!")).toBe(
      "KOORDINATOR_TAHFIDZ_PUTRA"
    );
    expect(formatRoleCode("  a   b  ").length).toBeLessThanOrEqual(50);
    expect(formatRoleCode("A".repeat(80)).length).toBe(50);
  });

  it("validates nama_role and kode_role bounds and pattern", () => {
    expect(validateRoleInput("", "").valid).toBe(false);
    expect(validateRoleInput("A", "1BAD").valid).toBe(false);
    expect(validateRoleInput("A".repeat(101), "VALID_CODE").namaError).toBeDefined();
    expect(validateRoleInput("Valid Name", "VALID_CODE_2").valid).toBe(true);
  });

  it("filters roles by type and search query", () => {
    expect(filterRoles(SAMPLE_ROLES, "system", "").map((r) => r.kode_role)).toEqual([
      "SUPERADMIN",
      "ADMIN",
    ]);
    expect(filterRoles(SAMPLE_ROLES, "custom", "").map((r) => r.kode_role)).toEqual([
      "KOORDINATOR_PUTRA",
    ]);
    expect(filterRoles(SAMPLE_ROLES, "all", "putra").map((r) => r.id_role)).toEqual([
      3,
    ]);
  });
});
