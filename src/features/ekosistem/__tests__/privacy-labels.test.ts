import { describe, it, expect } from "vitest";
import {
  DEFAULT_CONSENT_TYPES,
  DEFAULT_DATA_RIGHTS,
  PRIVACY_CONSENT_LABELS,
  PRIVACY_RIGHT_LABELS,
  formatConsentTypeLabel,
  formatDataRightLabel,
} from "../pages/PrivacyPage";

describe("UU PDP privacy label mappings", () => {
  it("preserves original API enum codes in defaults", () => {
    expect(DEFAULT_CONSENT_TYPES).toEqual([
      "DATA_SANTRI",
      "WA_NOTIFIKASI",
      "AUDIO_SETORAN",
      "DISPLAY_MASKED",
    ]);
    expect(DEFAULT_DATA_RIGHTS).toEqual([
      "ACCESS",
      "PORTABILITY_EXPORT",
      "RECTIFICATION",
      "ERASURE",
    ]);
  });

  it("maps every consent enum to exact human-readable Indonesian labels", () => {
    expect(PRIVACY_CONSENT_LABELS).toEqual({
      DATA_SANTRI: "Data Pokok Santri",
      WA_NOTIFIKASI: "Notifikasi WhatsApp Wali",
      AUDIO_SETORAN: "Rekaman Audio Setoran",
      DISPLAY_MASKED: "Display TV Tersamarkan",
    });

    expect(formatConsentTypeLabel("DATA_SANTRI")).toBe("Data Pokok Santri");
    expect(formatConsentTypeLabel("WA_NOTIFIKASI")).toBe("Notifikasi WhatsApp Wali");
    expect(formatConsentTypeLabel("AUDIO_SETORAN")).toBe("Rekaman Audio Setoran");
    expect(formatConsentTypeLabel("DISPLAY_MASKED")).toBe("Display TV Tersamarkan");
  });

  it("maps every data subject right enum to exact human-readable Indonesian labels", () => {
    expect(PRIVACY_RIGHT_LABELS).toEqual({
      ACCESS: "Hak Akses Data",
      PORTABILITY_EXPORT: "Ekspor Portabilitas JSON",
      RECTIFICATION: "Perbaikan Data",
      ERASURE: "Hak Penghapusan PII",
    });

    expect(formatDataRightLabel("ACCESS")).toBe("Hak Akses Data");
    expect(formatDataRightLabel("PORTABILITY_EXPORT")).toBe("Ekspor Portabilitas JSON");
    expect(formatDataRightLabel("RECTIFICATION")).toBe("Perbaikan Data");
    expect(formatDataRightLabel("ERASURE")).toBe("Hak Penghapusan PII");
  });

  it("normalizes casing/whitespace and provides friendly fallback for unknown codes", () => {
    expect(formatConsentTypeLabel("  data_santri  ")).toBe("Data Pokok Santri");
    expect(formatDataRightLabel("  portability_export ")).toBe("Ekspor Portabilitas JSON");
    expect(formatConsentTypeLabel("RIWAYAT_KESEHATAN")).toBe("Riwayat Kesehatan");
    expect(formatDataRightLabel("objection_processing")).toBe("Objection Processing");
  });
});
