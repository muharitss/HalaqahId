import { describe, it, expect } from "vitest";
import { buildPayload } from "../modules/form/hooks/usePayloadBuilder";
import { parseScopedDraft, wrapScopedDraft } from "../modules/form/hooks/useDraftManager";
import { DRAFT_EXPIRY_MS } from "../modules/form/constants/form.constants";

describe("setoran form audit fixes", () => {
  const baseValues = {
    id_santri: 1,
    id_sesi: 2,
    juz: 1,
    id_kategori: 3,
    surat_mulai: "Al-Fatihah",
    ayat_mulai: 1,
    surat_selesai: "Al-Fatihah",
    ayat_selesai: 7,
    tanggal_setoran: "2026-04-10",
    taqwim: 0,
    keterangan: "Lancar",
    custom_values: {},
    nilai_kriteria: { 10: 95 },
  } as any;

  it("omits nilai_kriteria when hasRubrik is false and preserves taqwim = 0", () => {
    const payload = buildPayload(baseValues, null, false);
    expect(payload.taqwim).toBe(0);
    expect("nilai_kriteria" in payload).toBe(false);
  });

  it("includes nilai_kriteria when hasRubrik is true", () => {
    const payload = buildPayload(baseValues, null, true);
    expect(payload.nilai_kriteria).toEqual([{ id_kriteria: 10, nilai: 95 }]);
  });

  it("throws instead of silently defaulting to Al-Fatihah on invalid surah name", () => {
    expect(() =>
      buildPayload({ ...baseValues, surat_mulai: "Surah Tidak Ada" }, null, false)
    ).toThrow("Nama surah tidak valid");
  });

  it("enforces user/school scoping and expiry in parseScopedDraft", () => {
    const now = 1_700_000_000_000;
    const wrapped = wrapScopedDraft({ id_santri: 99 }, { userId: 10, sekolahId: 20 }, now);
    expect(wrapped.id_santri).toBe(99);
    expect(wrapped._meta).toEqual({ userId: 10, sekolahId: 20, savedAt: now });
    const raw = JSON.stringify(wrapped);

    expect(parseScopedDraft(raw, { userId: 10, sekolahId: 20 }, now + 1000)).toEqual({
      id_santri: 99,
    });
    expect(parseScopedDraft(raw, { userId: 11, sekolahId: 20 }, now + 1000)).toBeNull();
    expect(parseScopedDraft(raw, { userId: 10, sekolahId: 21 }, now + 1000)).toBeNull();
    expect(
      parseScopedDraft(raw, { userId: 10, sekolahId: 20 }, now + DRAFT_EXPIRY_MS + 1)
    ).toBeNull();
  });

  it("remains backward-compatible with legacy unscoped draft JSON", () => {
    expect(
      parseScopedDraft(JSON.stringify({ id_santri: 5, surat_mulai: "An-Nas" }), {
        userId: 10,
        sekolahId: 20,
      })
    ).toEqual({ id_santri: 5, surat_mulai: "An-Nas" });
  });
});
