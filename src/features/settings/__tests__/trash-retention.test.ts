import { describe, it, expect } from "vitest";
import {
  TRASH_RETENTION_DAYS,
  getTrashRetentionInfo,
  resolveTrashTab,
} from "../hooks/useTrashSection";

const MS_PER_DAY = 86_400_000;

describe("trash retention and role-adaptive tab helpers", () => {
  const fixedNow = new Date("2027-01-02T12:00:00.000Z");

  it("uses a 30-day retention window", () => {
    expect(TRASH_RETENTION_DAYS).toBe(30);
  });

  it("returns null for missing or invalid deleted_at timestamps", () => {
    expect(getTrashRetentionInfo(null, fixedNow)).toBeNull();
    expect(getTrashRetentionInfo(undefined, fixedNow)).toBeNull();
    expect(getTrashRetentionInfo("", fixedNow)).toBeNull();
    expect(getTrashRetentionInfo("not-a-date", fixedNow)).toBeNull();
  });

  it("calculates non-urgent remaining days for recently deleted items", () => {
    const fiveDaysAgo = new Date(fixedNow.getTime() - 5 * MS_PER_DAY).toISOString();
    const info = getTrashRetentionInfo(fiveDaysAgo, fixedNow);
    expect(info).not.toBeNull();
    expect(info?.daysRemaining).toBe(25);
    expect(info?.remainingLabel).toBe("25 hari lagi");
    expect(info?.isUrgent).toBe(false);
    expect(info?.deletedDateLabel).toMatch(/2026/);
  });

  it("flags items with 7 or fewer days remaining as urgent", () => {
    const twentyFiveDaysAgo = new Date(fixedNow.getTime() - 25 * MS_PER_DAY).toISOString();
    const info = getTrashRetentionInfo(twentyFiveDaysAgo, fixedNow);
    expect(info).toMatchObject({
      daysRemaining: 5,
      remainingLabel: "5 hari lagi",
      isUrgent: true,
    });
  });

  it("clamps expired items past 30 days to 0 and marks them for cleanup", () => {
    const fortyDaysAgo = new Date(fixedNow.getTime() - 40 * MS_PER_DAY).toISOString();
    const info = getTrashRetentionInfo(fortyDaysAgo, fixedNow);
    expect(info).toMatchObject({
      daysRemaining: 0,
      remainingLabel: "Segera dibersihkan",
      isUrgent: true,
    });
  });

  it("clamps future timestamps to the full 30-day retention window", () => {
    const tomorrow = new Date(fixedNow.getTime() + MS_PER_DAY).toISOString();
    const info = getTrashRetentionInfo(tomorrow, fixedNow);
    expect(info).toMatchObject({
      daysRemaining: 30,
      remainingLabel: "30 hari lagi",
      isUrgent: false,
    });
  });

  it("resolves valid tabs adaptively per role with safe fallbacks", () => {
    // Superadmin
    expect(resolveTrashTab(null, { isSuperadmin: true, canManageUjian: false })).toBe("sekolah");
    expect(resolveTrashTab("muhafiz", { isSuperadmin: true, canManageUjian: false })).toBe("muhafiz");
    expect(resolveTrashTab("halaqah", { isSuperadmin: true, canManageUjian: true })).toBe("sekolah");
    expect(resolveTrashTab("invalid", { isSuperadmin: true, canManageUjian: false })).toBe("sekolah");

    // Kepala (non-superadmin with ujian management)
    expect(resolveTrashTab(null, { isSuperadmin: false, canManageUjian: true })).toBe("muhafiz");
    expect(resolveTrashTab("halaqah", { isSuperadmin: false, canManageUjian: true })).toBe("halaqah");
    expect(resolveTrashTab("ujian-template", { isSuperadmin: false, canManageUjian: true })).toBe(
      "ujian-template"
    );
    expect(resolveTrashTab("ujian-jadwal", { isSuperadmin: false, canManageUjian: true })).toBe(
      "ujian-jadwal"
    );
    expect(resolveTrashTab("sekolah", { isSuperadmin: false, canManageUjian: true })).toBe("muhafiz");

    // Non-superadmin without ujian management
    expect(resolveTrashTab(null, { isSuperadmin: false, canManageUjian: false })).toBe("muhafiz");
    expect(resolveTrashTab("halaqah", { isSuperadmin: false, canManageUjian: false })).toBe("halaqah");
    expect(resolveTrashTab("ujian-template", { isSuperadmin: false, canManageUjian: false })).toBe(
      "muhafiz"
    );
    expect(resolveTrashTab("ujian-jadwal", { isSuperadmin: false, canManageUjian: false })).toBe(
      "muhafiz"
    );
  });
});
