import { describe, expect, it } from "vitest";
import {
  buildWhatsAppShareUrl,
  computeCicilanPercent,
  formatPeriodeBulan,
  formatRupiah,
  getStatusTagihanMeta,
} from "../utils/format";

describe("keuangan utils", () => {
  it("memformat nominal Rupiah Indonesia dengan benar", () => {
    expect(formatRupiah(0)).toBe("Rp 0");
    expect(formatRupiah(250_000)).toBe("Rp 250.000");
    expect(formatRupiah(28_450_000)).toBe("Rp 28.450.000");
  });

  it("memformat periode YYYY-MM menjadi bahasa Indonesia", () => {
    expect(formatPeriodeBulan("2026-12")).toBe("Desember 2026");
    expect(formatPeriodeBulan("2027-01")).toBe("Januari 2027");
    expect(formatPeriodeBulan(null)).toBe("-");
  });

  it("menghitung persentase cicilan secara aman", () => {
    expect(computeCicilanPercent(600_000, 1_200_000)).toBe(50);
    expect(computeCicilanPercent(0, 0)).toBe(0);
    expect(computeCicilanPercent(500_000, 250_000)).toBe(100);
  });

  it("menyediakan label status lengkap untuk semua 6 status tagihan", () => {
    expect(getStatusTagihanMeta("LUNAS").label).toBe("Lunas");
    expect(getStatusTagihanMeta("BELUM_BAYAR").label).toBe("Belum Bayar");
    expect(getStatusTagihanMeta("MENUNGGU_VERIFIKASI").label).toBe("Menunggu Verifikasi");
    expect(getStatusTagihanMeta("CICILAN").label).toBe("Cicilan");
    expect(getStatusTagihanMeta("BEASISWA").label).toBe("Beasiswa · Rp 0");
    expect(getStatusTagihanMeta("BATAL").label).toBe("Dibatalkan");
  });

  it("membangun tautan WhatsApp dengan normalisasi awalan 0 ke 62", () => {
    const url = buildWhatsAppShareUrl("0812-3456-7890", "Assalamu'alaikum");
    expect(url).toContain("https://wa.me/6281234567890?text=");
    expect(url).toContain("Assalamu'alaikum");
  });
});
