import { describe, it, expect } from "vitest";
import {
  appendFeedbackChip,
  buildKabarWaliMessage,
  buildSessionWrapUpSummaryText,
  buildWhatsAppShareUrl,
  getSuggestedFeedbackChips,
  sortWorkspaceQueueItems,
} from "../utils/ustadzWorkflowHelpers";
import type { WorkspaceSantriItem } from "../types";

const makeItem = (overrides: Partial<WorkspaceSantriItem>): WorkspaceSantriItem => ({
  id_santri: 1,
  nama_santri: "Santri",
  id_halaqah: 1,
  name_halaqah: "Halaqah A",
  absensi_status: null,
  sudah_setor: false,
  setoran_hari_ini: null,
  setoran_terakhir: null,
  target_progress: null,
  ...overrides,
});

describe("ustadzWorkflowHelpers", () => {
  it("getSuggestedFeedbackChips returns positive chips when taqwim is 0 and warning chips for mistakes", () => {
    const clean = getSuggestedFeedbackChips(0, [], true);
    expect(clean.some((c) => c.tone === "positive")).toBe(true);

    const warn = getSuggestedFeedbackChips(
      3,
      [
        { id_ayat_global: 10, jenis_kesalahan: "TAJWID" },
        { id_ayat_global: 11, jenis_kesalahan: "MAKHRAJ" },
      ],
      true
    );
    expect(warn.some((c) => c.label.includes("mad/ghunnah"))).toBe(true);
    expect(warn.some((c) => c.label.includes("makhraj"))).toBe(true);
    expect(warn.some((c) => c.label.includes("Ulangi"))).toBe(true);
  });

  it("appendFeedbackChip joins cleanly and avoids duplicates", () => {
    const first = appendFeedbackChip("", "Bacaan lancar dan mutqin");
    expect(first).toBe("Bacaan lancar dan mutqin");
    const second = appendFeedbackChip(first, "Siap lanjut");
    expect(second).toBe("Bacaan lancar dan mutqin • Siap lanjut");
    const duplicate = appendFeedbackChip(second, "siap lanjut");
    expect(duplicate).toBe(second);
  });

  it("sortWorkspaceQueueItems orders priority queue correctly", () => {
    const items: WorkspaceSantriItem[] = [
      makeItem({ id_santri: 1, nama_santri: "Zaid", absensi_status: "IZIN", sudah_setor: false }),
      makeItem({ id_santri: 2, nama_santri: "Budi", absensi_status: "HADIR", sudah_setor: true }),
      makeItem({ id_santri: 3, nama_santri: "Ali", absensi_status: "HADIR", sudah_setor: false, needs_attention: false }),
      makeItem({ id_santri: 4, nama_santri: "Umar", absensi_status: "HADIR", sudah_setor: false, needs_attention: true }),
      makeItem({ id_santri: 5, nama_santri: "Salman", absensi_status: null, sudah_setor: false }),
    ];

    const prioritized = sortWorkspaceQueueItems(items, "priority").map((i) => i.id_santri);
    expect(prioritized).toEqual([4, 3, 5, 2, 1]);

    const alpha = sortWorkspaceQueueItems(items, "name").map((i) => i.nama_santri);
    expect(alpha).toEqual(["Ali", "Budi", "Salman", "Umar", "Zaid"]);
  });

  it("buildKabarWaliMessage builds polite messages for all 4 templates", () => {
    const apresiasi = buildKabarWaliMessage({
      templateType: "APRESIASI",
      namaWali: "Bpk. Ahmad",
      namaSantri: "Zaid",
      materiSummary: "Al-Mulk (1-5)",
      taqwim: 0,
    });
    expect(apresiasi).toContain("Bpk. Ahmad");
    expect(apresiasi).toContain("0 kesalahan");

    const evaluasi = buildKabarWaliMessage({
      templateType: "EVALUASI",
      namaSantri: "Zaid",
      materiSummary: "Al-Mulk (6-10)",
      taqwim: 3,
      keterangan: "Perbaiki hukum mad",
    });
    expect(evaluasi).toContain("3 catatan koreksi");
    expect(evaluasi).toContain("Perbaiki hukum mad");

    const kehadiran = buildKabarWaliMessage({
      templateType: "KEHADIRAN",
      namaSantri: "Umar",
      absensiStatus: "ALFA",
      daysSinceLast: 4,
    });
    expect(kehadiran).toContain("ALFA");
    expect(kehadiran).toContain("4 hari belum ada setoran");

    const pekanan = buildKabarWaliMessage({
      templateType: "PEKANAN",
      namaSantri: "Bilal",
      materiSummary: "An-Naba (1-20)",
      targetText: "10 baris/hari",
    });
    expect(pekanan).toContain("Target berjalan: 10 baris/hari");
  });

  it("buildWhatsAppShareUrl normalizes 08xx to 628xx and encodes text", () => {
    const url = buildWhatsAppShareUrl("0812-3456-7890", "Assalamu'alaikum, tes & cek");
    expect(url).toBe(
      "https://wa.me/6281234567890?text=Assalamu'alaikum%2C%20tes%20%26%20cek"
    );
    expect(buildWhatsAppShareUrl("", "Halo")).toBeNull();
  });

  it("buildSessionWrapUpSummaryText includes attendance, setoran, attention, and handover note", () => {
    const text = buildSessionWrapUpSummaryText({
      tanggal: "2026-12-30",
      sesiName: "Ba'da Subuh",
      halaqahLabel: "Halaqah Abu Bakar",
      summary: {
        total_santri: 2,
        sudah_setor: 1,
        belum_setor: 1,
        hadir: 1,
        izin: 0,
        sakit: 0,
        alfa: 1,
        terlambat: 0,
        setoran_lancar: 1,
        rata_rata_taqwim: 0,
        perlu_perhatian: 1,
      },
      items: [
        makeItem({ id_santri: 1, nama_santri: "Zaid", absensi_status: "HADIR", sudah_setor: true }),
        makeItem({
          id_santri: 2,
          nama_santri: "Umar",
          absensi_status: "ALFA",
          sudah_setor: false,
          needs_attention: true,
          attention_reasons: ["Alfa pada sesi ini"],
        }),
      ],
      catatanHandover: "Tolong tindak lanjut Umar besok pagi.",
    });

    expect(text).toContain("Ba'da Subuh");
    expect(text).toContain("Hadir 1");
    expect(text).toContain("Belum Setor (1): Umar");
    expect(text).toContain("Tolong tindak lanjut Umar besok pagi.");
  });
});
