import { describe, it, expect } from "vitest";
import {
  computeContinueFromLast,
  pickNextQueueSantri,
  syncTaqwimWithMistakes,
  mapAiManualTagToJenisKesalahan,
} from "../utils/workspaceHelpers";
import { formatSetoranMateri } from "../utils/formatSetoranMateri";
import { buildDynamicSchema } from "../modules/form/validation/setoran.schema";
import { buildPayload } from "../modules/form/hooks/usePayloadBuilder";
import type { WorkspaceSantriItem } from "../types";

describe("workspaceHelpers & multi-konten", () => {
  it("computeContinueFromLast advances within the same surah", () => {
    const res = computeContinueFromLast({
      id_setoran: 1,
      id_kategori: 1,
      end_surat_id: 2,
      end_ayat: 10,
      end_page: 3,
    });
    expect(res).toMatchObject({
      surat_mulai: "Al-Baqarah",
      ayat_mulai: 11,
      surat_selesai: "Al-Baqarah",
      ayat_selesai: 11,
      suggestedPage: 3,
    });
  });

  it("computeContinueFromLast rolls over to the next surah at the end of a surah", () => {
    const res = computeContinueFromLast({
      id_setoran: 1,
      id_kategori: 1,
      end_surat_id: 1,
      end_ayat: 7,
      end_page: 1,
    });
    expect(res).toMatchObject({
      surat_mulai: "Al-Baqarah",
      ayat_mulai: 1,
      surat_selesai: "Al-Baqarah",
      ayat_selesai: 1,
    });
  });

  it("pickNextQueueSantri skips sudah_setor and IZIN/SAKIT/ALFA first", () => {
    const items: WorkspaceSantriItem[] = [
      { id_santri: 1, nama_santri: "A", id_halaqah: 1, name_halaqah: "H", absensi_status: "HADIR", sudah_setor: true, setoran_hari_ini: null, setoran_terakhir: null, target_progress: null },
      { id_santri: 2, nama_santri: "B", id_halaqah: 1, name_halaqah: "H", absensi_status: "IZIN", sudah_setor: false, setoran_hari_ini: null, setoran_terakhir: null, target_progress: null },
      { id_santri: 3, nama_santri: "C", id_halaqah: 1, name_halaqah: "H", absensi_status: "HADIR", sudah_setor: false, setoran_hari_ini: null, setoran_terakhir: null, target_progress: null },
    ];
    expect(pickNextQueueSantri(items, 1)?.id_santri).toBe(3);
  });

  it("syncTaqwimWithMistakes never dips below mistake count", () => {
    expect(syncTaqwimWithMistakes(1, 3)).toBe(3);
    expect(syncTaqwimWithMistakes(5, 2)).toBe(5);
    expect(syncTaqwimWithMistakes(undefined, 0)).toBe(0);
  });

  it("mapAiManualTagToJenisKesalahan maps AI labels accurately", () => {
    expect(mapAiManualTagToJenisKesalahan("tajwid_error")).toBe("TAJWID");
    expect(mapAiManualTagToJenisKesalahan("makhraj")).toBe("MAKHRAJ");
    expect(mapAiManualTagToJenisKesalahan("harakat")).toBe("HARAKAT");
    expect(mapAiManualTagToJenisKesalahan("waqaf")).toBe("WAQAF");
    expect(mapAiManualTagToJenisKesalahan("missed_word")).toBe("LUPA");
  });

  it("formatSetoranMateri formats Quran, Hadits, Matan, and Doa/Dzikir", () => {
    expect(formatSetoranMateri({ surat: "Al-Mulk", ayat: "1-10", kategori: { jenis_konten: "QURAN" } })).toBe("Al-Mulk (1-10)");
    expect(formatSetoranMateri({ nama_kitab: "Arbain Nawawi", nomor_hadits: "1", judul_materi: "Niat", kategori: { jenis_konten: "HADITS" } })).toBe("Arbain Nawawi · No. 1 · Niat");
    expect(formatSetoranMateri({ nama_kitab: "Tuhfatul Athfal", judul_materi: "Bait 1-10", kategori: { jenis_konten: "MATAN" } })).toBe("Tuhfatul Athfal — Bait 1-10");
    expect(formatSetoranMateri({ judul_materi: "Doa Bangun Tidur", kategori: { jenis_konten: "DOA_DZIKIR" } })).toBe("Doa Bangun Tidur");
  });

  it("buildDynamicSchema validates HADITS without surah/ayat", () => {
    const schema = buildDynamicSchema([], "HADITS");
    const parsed = schema.safeParse({
      id_santri: 1,
      id_kategori: 5,
      tanggal_setoran: "2026-12-29",
      nama_kitab: "Arbain Nawawi",
      nomor_hadits: "1",
    });
    expect(parsed.success).toBe(true);
  });

  it("buildPayload omits surah/ayat for non-Quran jenisKonten", () => {
    const payload = buildPayload(
      {
        id_santri: 1,
        id_kategori: 5,
        tanggal_setoran: "2026-12-29",
        nama_kitab: "Arbain Nawawi",
        nomor_hadits: "1",
        judul_materi: "Niat",
        taqwim: 2,
      } as any,
      null,
      false,
      { jenisKonten: "HADITS" }
    );
    expect(payload.nama_kitab).toBe("Arbain Nawawi");
    expect(payload.start_surat_id).toBeUndefined();
    expect(payload.taqwim).toBe(2);
  });
});
