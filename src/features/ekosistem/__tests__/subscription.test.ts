import { describe, it, expect } from "vitest";
import {
  formatRupiah,
  calculatePlanTotal,
  formatFeatureLabel,
  getQuotaStatusMeta,
  getInvoiceStatusMeta,
  getSubscriptionStatusMeta,
} from "../utils/subscription";

describe("subscription utility helpers", () => {
  it("formats IDR amounts and returns 'Gratis' for zero", () => {
    expect(formatRupiah(0)).toBe("Gratis");
    expect(formatRupiah("0.00")).toBe("Gratis");
    expect(formatRupiah(499000)).toMatch(/499\.000/);
  });

  it("calculates total billing amount across durations", () => {
    expect(calculatePlanTotal(499000, 1)).toBe(499000);
    expect(calculatePlanTotal("499000.00", 6)).toBe(2994000);
    expect(calculatePlanTotal(0, 12)).toBe(0);
  });

  it("maps internal feature codes to human-readable Indonesian labels", () => {
    expect(formatFeatureLabel("AI_VERIFIKASI")).toBe("Verifikasi AI Setoran");
    expect(formatFeatureLabel("PORTAL_WALI")).toBe("Portal Wali & Santri");
    expect(formatFeatureLabel("ijazah")).toBe("E-Ijazah Hafalan");
    expect(formatFeatureLabel("CUSTOM_CODE")).toBe("Custom Code");
  });

  it("returns explicit accessible status metadata for quota metrics", () => {
    expect(getQuotaStatusMeta({ current: 10, limit: 100, status: "normal", is_exceeded: false })).toMatchObject({
      label: "Aman",
      tone: "normal",
    });
    expect(getQuotaStatusMeta({ current: 85, limit: 100, status: "warning", is_exceeded: false })).toMatchObject({
      label: "Mendekati Batas",
      tone: "warning",
    });
    expect(getQuotaStatusMeta({ current: 110, limit: 100, status: "exceeded", is_exceeded: true })).toMatchObject({
      label: "Melebihi Kuota",
      tone: "exceeded",
    });
    expect(getQuotaStatusMeta({ current: 12, limit: null, status: "unlimited", is_exceeded: false })).toMatchObject({
      label: "Tanpa Batas",
      tone: "unlimited",
    });
  });

  it("returns clear status labels for invoices and subscriptions", () => {
    expect(getInvoiceStatusMeta("PAID").label).toBe("Lunas");
    expect(getInvoiceStatusMeta("PENDING").label).toBe("Menunggu Pembayaran");
    expect(getInvoiceStatusMeta("EXPIRED").label).toBe("Kedaluwarsa");
    expect(getInvoiceStatusMeta("FAILED").label).toBe("Gagal");

    expect(getSubscriptionStatusMeta("AKTIF").label).toBe("Aktif");
    expect(getSubscriptionStatusMeta("TRIAL").label).toBe("Masa Uji Coba");
    expect(getSubscriptionStatusMeta("PAST_DUE").label).toBe("Menunggu Pembayaran");
    expect(getSubscriptionStatusMeta("CANCELLED").label).toBe("Dibatalkan");
  });
});
