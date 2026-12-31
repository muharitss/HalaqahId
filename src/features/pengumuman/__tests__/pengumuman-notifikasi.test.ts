import { describe, it, expect } from "vitest";
import { pengumumanFormSchema } from "../modules/form/validation/pengumumanSchema";
import { PENGUMUMAN_TEMPLATES } from "../constants/pengumumanTemplates";
import {
  classifyNotification,
  resolveNotificationTarget,
  groupNotificationsByCategory,
  formatAudienceSummary,
} from "../utils/notificationHelpers";
import { Role } from "@/types/domain/enums";

describe("Track 1 — FE pengumuman & actionable notifications", () => {
  it("pengumumanFormSchema accepts SANTRI with null target_id (Semua Wali Santri) and still rejects HALAQAH null", () => {
    expect(
      pengumumanFormSchema.safeParse({
        judul: "Undangan Rapat Wali",
        isi: "Mohon hadir pada hari Sabtu.",
        prioritas: "PENTING",
        is_pinned: false,
        target_type: "SANTRI",
        target_id: null,
      }).success
    ).toBe(true);

    expect(
      pengumumanFormSchema.safeParse({
        judul: "Info Santri Invalid",
        isi: "Mohon hadir pada hari Sabtu.",
        prioritas: "NORMAL",
        is_pinned: false,
        target_type: "SANTRI",
        target_id: 0,
      }).success
    ).toBe(false);

    expect(
      pengumumanFormSchema.safeParse({
        judul: "Info Halaqah",
        isi: "Mohon hadir pada hari Sabtu.",
        prioritas: "NORMAL",
        is_pinned: false,
        target_type: "HALAQAH",
        target_id: null,
      }).success
    ).toBe(false);
  });

  it("provides at least 4 ready-to-use ma'had templates", () => {
    expect(PENGUMUMAN_TEMPLATES.length).toBeGreaterThanOrEqual(4);
    for (const tpl of PENGUMUMAN_TEMPLATES) {
      expect(tpl.judul.length).toBeGreaterThanOrEqual(3);
      expect(tpl.isi.length).toBeGreaterThanOrEqual(10);
      expect(["NORMAL", "PENTING", "URGENT"]).toContain(tpl.prioritas);
    }
  });

  it("classifies and routes IZIN and PENGUMUMAN notifications accurately by role", () => {
    const izinNotif = {
      id_notifikasi: 1,
      judul: "Pengajuan Izin: Ahmad",
      pesan: "Sakit demam",
      channel: "IN_APP",
      status: "SENT",
      is_read: false,
      created_at: new Date().toISOString(),
      template: { key: "IZIN_DIAJUKAN" },
      data: { category: "IZIN", status: "PENDING", entity_id: 12 },
    };

    expect(classifyNotification(izinNotif)).toBe("IZIN");
    expect(resolveNotificationTarget(izinNotif, Role.KOORDINATOR_TAHFIZ)).toEqual({
      path: "/kepala-muhafidz/izin?status=PENDING",
      label: "Tinjau Izin",
    });
    expect(resolveNotificationTarget(izinNotif, Role.MUHAFIZ)).toEqual({
      path: "/muhafidz/izin",
      label: "Lihat Izin",
    });

    const pengumumanNotif = {
      id_notifikasi: 2,
      judul: "Pengumuman Baru: Libur",
      pesan: "Libur Ramadhan",
      channel: "IN_APP",
      status: "SENT",
      is_read: false,
      created_at: new Date().toISOString(),
      template: { key: "PENGUMUMAN_BARU" },
    };
    expect(classifyNotification(pengumumanNotif)).toBe("PENGUMUMAN");
    expect(resolveNotificationTarget(pengumumanNotif, Role.ADMIN)).toEqual({
      path: "/kepala-muhafidz/pengumuman",
      label: "Baca Pengumuman",
    });
    expect(resolveNotificationTarget(pengumumanNotif, Role.MUHAFIZ)).toEqual({
      path: "/muhafidz/pengumuman",
      label: "Baca Pengumuman",
    });
  });

  it("groups notifications in priority order and omits empty groups", () => {
    const now = new Date().toISOString();
    const groups = groupNotificationsByCategory([
      {
        id_notifikasi: 3,
        judul: "Info umum",
        pesan: "Pemeliharaan sistem",
        channel: "IN_APP",
        status: "SENT",
        is_read: true,
        created_at: now,
      },
      {
        id_notifikasi: 1,
        judul: "Pengajuan Izin",
        pesan: "Sakit",
        channel: "IN_APP",
        status: "SENT",
        is_read: false,
        created_at: now,
        category: "IZIN",
      },
    ]);

    expect(groups.map((g) => g.category)).toEqual(["IZIN", "LAINNYA"]);
    expect(groups[0].label).toBe("Perizinan Santri");
    expect(groups[0].unreadCount).toBe(1);
    expect(groups[1].label).toBe("Aktivitas Lainnya");
    expect(groups[1].unreadCount).toBe(0);
  });

  it("formats audience summary clearly", () => {
    expect(formatAudienceSummary(undefined)).toBe("Semua (Staf & Wali Santri)");
    expect(formatAudienceSummary([{ target_type: "ALL", target_id: null }])).toBe(
      "Semua (Staf & Wali Santri)"
    );
    expect(formatAudienceSummary([{ target_type: "SANTRI", target_id: null }])).toBe(
      "Wali Santri"
    );
    expect(
      formatAudienceSummary([
        { target_type: "HALAQAH", target_id: 5, target_label: "Halaqah Usman" },
      ])
    ).toBe("Halaqah Usman");
  });
});
