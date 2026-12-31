import { describe, expect, it } from "vitest";
import {
  formatRuleScheduleBadge,
  parseWaInlineFormatting,
  renderWaPreview,
} from "../utils/waCenterUtils";

describe("waCenterUtils", () => {
  it("merender token variabel ke dalam preview WhatsApp", () => {
    const out = renderWaPreview("Assalamu'alaikum *{nama_wali}*, ananda {nama_santri}");
    expect(out).toContain("Siti Aminah");
    expect(out).toContain("Ahmad Rayyan");
  });

  it("mem-parse format tebal (*bold*) dan miring (_italic_) WhatsApp", () => {
    const parts = parseWaInlineFormatting("Halo *Ahmad* dan _catatan_ ya");
    expect(parts).toEqual([
      { text: "Halo ", style: "normal" },
      { text: "Ahmad", style: "bold" },
      { text: " dan ", style: "normal" },
      { text: "catatan", style: "italic" },
      { text: " ya", style: "normal" },
    ]);
  });

  it("memformat label jadwal aturan sesuai zona waktu sekolah", () => {
    expect(
      formatRuleScheduleBadge(
        {
          id_rule: 1,
          rule_key: "ALPA",
          nama: "Notifikasi Alpa",
          deskripsi: "",
          is_enabled: true,
          dispatch_mode: "IMMEDIATE",
          schedule_day: null,
          schedule_time: null,
          delay_minutes: 15,
          id_template: 1,
          template_name: "Alpa",
        },
        "WIB"
      )
    ).toBe("Tunda 15 menit");

    expect(
      formatRuleScheduleBadge(
        {
          id_rule: 2,
          rule_key: "REKAP_PEKANAN",
          nama: "Rekap",
          deskripsi: "",
          is_enabled: true,
          dispatch_mode: "SCHEDULED",
          schedule_day: "FRI",
          schedule_time: "16:00",
          delay_minutes: 0,
          id_template: 2,
          template_name: "Rekap",
        },
        "WITA"
      )
    ).toBe("Jumat 16:00 WITA");
  });
});
