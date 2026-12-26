import { describe, it, expect, vi, beforeEach } from "vitest";
import axiosClient from "@/lib/axiosClient";
import { evaluasiService } from "@/features/evaluasi/api/evaluasiService";
import { portalOtpSchema } from "@/features/portal/validation/portal.schema";
import { pengumumanFormSchema } from "@/features/pengumuman/modules/form/validation/pengumumanSchema";
import { extractModalSubscriptionDetail } from "@/components/custom/SubscriptionRequiredModal";

describe("Audit Features 51-60 Frontend Regression Suite", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("51: verifyIjazahPublic calls /ijazah/verify with query param nomor (safe for slashes)", async () => {
    const getSpy = vi.spyOn(axiosClient, "get").mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          valid: true,
          status_sah: "SAH_TERVERIFIKASI",
          nomor_ijazah: "PTH/2026/0001",
          nama_santri: "Ahmad",
          nama_sekolah: "Pesantren",
          predikat: "Mumtaz",
          total_juz: 30,
          tanggal_diterbitkan: "2026-10-01",
          verification_hash: "abc123",
        },
      },
    } as never);

    const res = await evaluasiService.verifyIjazahPublic("PTH/2026/0001");
    expect(getSpy).toHaveBeenCalledWith("/ijazah/verify", {
      params: { nomor: "PTH/2026/0001" },
    });
    expect(res.nomor_ijazah).toBe("PTH/2026/0001");
  });

  it("53: pengumumanFormSchema requires target_id for non-ALL targets and validates date order", () => {
    const missingTarget = pengumumanFormSchema.safeParse({
      judul: "Pengumuman Halaqah",
      isi: "Isi pengumuman valid",
      prioritas: "NORMAL",
      is_pinned: false,
      target_type: "HALAQAH",
      target_id: null,
    });
    expect(missingTarget.success).toBe(false);

    const invalidDates = pengumumanFormSchema.safeParse({
      judul: "Pengumuman Tanggal",
      isi: "Isi pengumuman valid",
      prioritas: "NORMAL",
      is_pinned: false,
      target_type: "ALL",
      target_id: null,
      tanggal_mulai: "2026-12-20T10:00",
      tanggal_selesai: "2026-12-10T10:00",
    });
    expect(invalidDates.success).toBe(false);

    const valid = pengumumanFormSchema.safeParse({
      judul: "Pengumuman Valid",
      isi: "Isi pengumuman valid",
      prioritas: "PENTING",
      is_pinned: true,
      target_type: "HALAQAH",
      target_id: 5,
      tanggal_mulai: "2026-12-10T10:00",
      tanggal_selesai: "2026-12-20T10:00",
    });
    expect(valid.success).toBe(true);
  });

  it("58: portalOtpSchema accepts only 6 numeric digits", () => {
    expect(portalOtpSchema.safeParse({ otp: "12345" }).success).toBe(false);
    expect(portalOtpSchema.safeParse({ otp: "12345a" }).success).toBe(false);
    expect(portalOtpSchema.safeParse({ otp: "123456" }).success).toBe(true);
  });

  it("60: extractModalSubscriptionDetail reads nested backend 402 data payload", () => {
    const info = extractModalSubscriptionDetail({
      message: "Fitur 'ijazah' tidak tersedia",
      data: {
        required_feature: "ijazah",
        current_plan: "Free Tier",
      },
    });
    expect(info.message).toBe("Fitur 'ijazah' tidak tersedia");
    expect(info.requiredFeature).toBe("ijazah");
    expect(info.currentPlan).toBe("Free Tier");
  });
});
