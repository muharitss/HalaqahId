import { describe, it, expect } from "vitest";
import { selectPrimaryMuhafiz } from "../modules/management/components/HalaqahListPanel";

describe("Feature 20 — Halaqah Multi-Muhafiz Display", () => {
  it("picks active UTAMA muhafiz even when demoted or inactive item appears first", () => {
    const chosen = selectPrimaryMuhafiz([
      { id_user: 1, name: "Mantan Utama", peran: "UTAMA", is_active: false },
      { id_user: 2, name: "Pendamping Aktif", peran: "PENDAMPING", is_active: true },
      { id_user: 3, name: "Utama Aktif", peran: "UTAMA", is_active: true },
    ]);

    expect(chosen?.id_user).toBe(3);
    expect(chosen?.name).toBe("Utama Aktif");
  });

  it("falls back to first active muhafiz when no active UTAMA exists", () => {
    const chosen = selectPrimaryMuhafiz([
      { id_user: 1, name: "Nonaktif", peran: "PENDAMPING", is_active: false },
      { id_user: 2, name: "Pendamping Aktif", peran: "PENDAMPING", is_active: true },
    ]);

    expect(chosen?.id_user).toBe(2);
  });

  it("falls back to legacy muhafiz when muhafiz_list is empty", () => {
    const chosen = selectPrimaryMuhafiz([], { id_user: 9, name: "Legacy Muhafiz" });
    expect(chosen?.id_user).toBe(9);
    expect(chosen?.peran).toBe("UTAMA");
  });
});
