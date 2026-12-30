import { describe, it, expect } from "vitest";
import {
  santriFormSchema,
  buildCreateSantriPayload,
} from "../validation/santri.schema";

describe("santriFormSchema", () => {
  it("accepts minimal valid santri data", () => {
    const result = santriFormSchema.safeParse({
      nama_santri: "Ahmad Fauzi",
      id_target: null,
      id_level: null,
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.nama_santri).toBe("Ahmad Fauzi");
      expect(result.data.status).toBe("AKTIF");
    }
  });

  it("accepts full valid payload with LAKI_LAKI/PEREMPUAN and valid YYYY-MM-DD date", () => {
    const male = santriFormSchema.safeParse({
      nama_santri: "Ahmad Fauzi",
      nomor_induk_santri: "20260001",
      status: "AKTIF",
      nomor_telepon: "+62 812-3456-7890",
      jenis_kelamin: "LAKI_LAKI",
      tempat_lahir: "Jakarta",
      tanggal_lahir: "2010-05-15",
      negara_asal: "Indonesia",
      alamat: "Jl. Tahfidz No. 1",
      catatan_khusus: "Tidak ada",
      id_target: 1,
      id_level: 2,
      id_halaqah: 3,
    });
    expect(male.success).toBe(true);

    const female = santriFormSchema.safeParse({
      nama_santri: "Aisyah",
      jenis_kelamin: "PEREMPUAN",
      id_target: null,
    });
    expect(female.success).toBe(true);
  });

  it("rejects legacy jenis_kelamin values L and P", () => {
    expect(
      santriFormSchema.safeParse({
        nama_santri: "Ahmad",
        jenis_kelamin: "L",
      }).success
    ).toBe(false);

    expect(
      santriFormSchema.safeParse({
        nama_santri: "Aisyah",
        jenis_kelamin: "P",
      }).success
    ).toBe(false);
  });

  it("rejects empty or overlong nama_santri and overlong NIS", () => {
    expect(santriFormSchema.safeParse({ nama_santri: "   " }).success).toBe(false);
    expect(
      santriFormSchema.safeParse({ nama_santri: "A".repeat(151) }).success
    ).toBe(false);
    expect(
      santriFormSchema.safeParse({
        nama_santri: "Ahmad",
        nomor_induk_santri: "1".repeat(51),
      }).success
    ).toBe(false);
  });

  it("rejects invalid phone characters or length > 30", () => {
    expect(
      santriFormSchema.safeParse({
        nama_santri: "Ahmad",
        nomor_telepon: "08123456 (WA)",
      }).success
    ).toBe(false);

    expect(
      santriFormSchema.safeParse({
        nama_santri: "Ahmad",
        nomor_telepon: "0".repeat(31),
      }).success
    ).toBe(false);
  });

  it("rejects invalid calendar dates, extended years, and future tanggal_lahir", () => {
    const tomorrow = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);

    for (const badDate of ["2026-02-31", "20010-05-15", "2010-5-5", tomorrow]) {
      expect(
        santriFormSchema.safeParse({
          nama_santri: "Ahmad",
          tanggal_lahir: badDate,
        }).success
      ).toBe(false);
    }
  });
});

describe("buildCreateSantriPayload", () => {
  it("omits id_halaqah (never outputs 0) when neither form nor fallback provides a positive ID", () => {
    const payload = buildCreateSantriPayload({
      nama_santri: "  Zaid  ",
      nomor_induk_santri: "  ",
      nomor_telepon: "   ",
      jenis_kelamin: "LAKI_LAKI",
      tempat_lahir: "  Bandung ",
      tanggal_lahir: "2012-01-10",
      id_target: null,
      id_level: null,
      id_halaqah: undefined,
    });

    expect(payload.id_halaqah).toBeUndefined();
    expect("id_halaqah" in payload).toBe(false);
    expect(payload.nama_santri).toBe("Zaid");
    expect(payload.nomor_induk_santri).toBeNull();
    expect(payload.nomor_telepon).toBeNull();
    expect(payload.tempat_lahir).toBe("Bandung");
  });

  it("uses fallbackHalaqahId when form id_halaqah is omitted or 0", () => {
    const payload = buildCreateSantriPayload(
      {
        nama_santri: "Umar",
        id_target: 2,
        id_halaqah: 0,
      },
      12
    );

    expect(payload.id_halaqah).toBe(12);
    expect(payload.id_target).toBe(2);
    expect(payload.status).toBe("AKTIF");
  });
});
