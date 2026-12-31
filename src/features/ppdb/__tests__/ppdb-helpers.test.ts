import { describe, expect, it } from "vitest";
import { buildWaMeUrl, formatSeatLabel, interpolateWaPreview } from "../api/ppdb.api";
import { getPpdbStatusLabel } from "../components/PpdbStatusBadge";

describe("PPDB frontend helpers", () => {
  it("maps PPDB statuses to readable Indonesian labels", () => {
    expect(getPpdbStatusLabel("BARU_MASUK")).toBe("Baru Masuk");
    expect(getPpdbStatusLabel("PERLU_REVISI_BERKAS")).toBe("Perlu Revisi");
    expect(getPpdbStatusLabel("TERJADWAL_TES")).toBe("Terjadwal Tes");
    expect(getPpdbStatusLabel("TERKONVERSI")).toBe("Terkonversi");
  });

  it("interpolates WhatsApp templates safely", () => {
    const out = interpolateWaPreview("Halo {{nama_wali}}, ananda {{nama_santri}} ({{nis}}).", {
      nama_wali: "H. Hendra",
      nama_santri: "Rayyan",
      nis: "20260101",
    });
    expect(out).toBe("Halo H. Hendra, ananda Rayyan (20260101).");
  });

  it("builds normalized wa.me links and seat labels", () => {
    expect(buildWaMeUrl("0812-2345-6789", "Assalamu'alaikum")).toContain(
      "https://wa.me/6281223456789?text="
    );
    expect(buildWaMeUrl("123", "Halo")).toBeNull();
    expect(formatSeatLabel(4, 12)).toBe("Sisa 4 dari 12 kursi");
    expect(formatSeatLabel(0, 12)).toBe("Penuh");
    expect(formatSeatLabel(null, null)).toBe("Kursi tersedia");
  });
});
