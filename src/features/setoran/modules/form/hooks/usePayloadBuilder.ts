import {
  type JenisKontenSetoran,
  type MushafSelection,
  type SetoranAudioUploadInput,
  type SetoranFormFields,
  type SetoranKesalahanAyatInput,
  type SetoranPayload,
} from "../../../types";
import { SURAH_IDS } from "@/utils/daftarSurah";
import { findJuzBySurahAndAyah } from "../utils/findJuz";

export interface BuildPayloadOptions {
  jenisKonten?: JenisKontenSetoran;
  kesalahanAyat?: SetoranKesalahanAyatInput[];
  audioRecords?: SetoranAudioUploadInput[];
  removeAudioIds?: number[];
}

export function buildPayload(
  values: SetoranFormFields,
  mushafSelection: MushafSelection | null,
  hasRubrik: boolean = true,
  options?: BuildPayloadOptions
): SetoranPayload {
  const jenisKonten: JenisKontenSetoran = options?.jenisKonten ?? "QURAN";

  const rubrikField =
    hasRubrik && values.nilai_kriteria && Object.keys(values.nilai_kriteria).length > 0
      ? {
          nilai_kriteria: Object.entries(values.nilai_kriteria).map(([id_kriteria, nilai]) => ({
            id_kriteria: Number(id_kriteria),
            nilai: Number(nilai),
          })),
        }
      : {};

  const kesalahanField =
    options?.kesalahanAyat !== undefined
      ? {
          kesalahan_ayat: options.kesalahanAyat.map((k) => ({
            id_ayat_global: k.id_ayat_global,
            jenis_kesalahan: k.jenis_kesalahan,
            catatan: k.catatan?.trim() || null,
          })),
        }
      : {};

  const audioField =
    options?.audioRecords && options.audioRecords.length > 0
      ? { audio_records: options.audioRecords }
      : {};

  const removeAudioField =
    options?.removeAudioIds && options.removeAudioIds.length > 0
      ? { remove_audio_ids: options.removeAudioIds }
      : {};

  if (jenisKonten !== "QURAN") {
    const customValuesObj = values.custom_values || {};
    return {
      id_santri: values.id_santri,
      id_sesi: values.id_sesi,
      id_kategori: values.id_kategori,
      tanggal_setoran: values.tanggal_setoran,
      taqwim: values.taqwim,
      keterangan: values.keterangan,
      nama_kitab: values.nama_kitab?.trim() || null,
      nomor_hadits: values.nomor_hadits?.trim() || null,
      judul_materi: values.judul_materi?.trim() || null,
      custom_values: Object.keys(customValuesObj).length > 0 ? customValuesObj : null,
      ...rubrikField,
      ...audioField,
      ...removeAudioField,
    };
  }

  const suratMulai = values.surat_mulai || "";
  const suratSelesai = values.surat_selesai || suratMulai;
  const ayatMulai = values.ayat_mulai ?? 1;
  const ayatSelesai = values.ayat_selesai ?? ayatMulai;

  const startSuratId = SURAH_IDS[suratMulai];
  const endSuratId = suratSelesai ? SURAH_IDS[suratSelesai] : startSuratId;
  if (!startSuratId || !endSuratId) {
    throw new Error("Nama surah tidak valid");
  }
  const startGlobal = startSuratId * 10000 + ayatMulai;
  const endGlobal = endSuratId * 10000 + ayatSelesai;

  let finalStartSuratId = startSuratId;
  let finalStartSuratName = suratMulai;
  let finalStartAyat = ayatMulai;
  let finalEndSuratId = endSuratId;
  let finalEndSuratName = suratSelesai;
  let finalEndAyat = ayatSelesai;

  if (startGlobal > endGlobal) {
    finalStartSuratId = endSuratId;
    finalStartSuratName = suratSelesai;
    finalStartAyat = ayatSelesai;
    finalEndSuratId = startSuratId;
    finalEndSuratName = suratMulai;
    finalEndAyat = ayatMulai;
  }

  const calculatedJuz = findJuzBySurahAndAyah(
    finalStartSuratName,
    finalStartAyat
  );

  const customValuesObj = {
    ...(values.custom_values || {}),
    ...(mushafSelection &&
      mushafSelection.isPartialAyah && {
        is_partial_ayah: true,
        start_word_pos: mushafSelection.startWordPosition,
        end_word_pos: mushafSelection.endWordPosition,
        start_word_text: mushafSelection.startWordText,
        end_word_text: mushafSelection.endWordText,
      }),
  };

  let startPage = mushafSelection?.startPage ?? undefined;
  let startLine = mushafSelection?.startLine ?? undefined;
  let endPage = mushafSelection?.endPage ?? undefined;
  let endLine = mushafSelection?.endLine ?? undefined;

  if (startPage !== undefined && endPage !== undefined) {
    if (
      startPage > endPage ||
      (startPage === endPage &&
        startLine !== undefined &&
        endLine !== undefined &&
        startLine > endLine)
    ) {
      const tempPage = startPage;
      startPage = endPage;
      endPage = tempPage;

      const tempLine = startLine;
      startLine = endLine;
      endLine = tempLine;
    }
  }

  return {
    id_santri: values.id_santri,
    id_sesi: values.id_sesi,
    juz: calculatedJuz,
    surat:
      finalStartSuratName === finalEndSuratName
        ? finalStartSuratName
        : `${finalStartSuratName} - ${finalEndSuratName}`,
    ayat: `${finalStartAyat}-${finalEndAyat}`,
    id_kategori: values.id_kategori,
    tanggal_setoran: values.tanggal_setoran,
    taqwim: values.taqwim,
    keterangan: values.keterangan,
    custom_values: Object.keys(customValuesObj).length > 0 ? customValuesObj : null,
    start_surat_id: finalStartSuratId,
    start_ayat: finalStartAyat,
    end_surat_id: finalEndSuratId,
    end_ayat: finalEndAyat,
    ...rubrikField,
    ...kesalahanField,
    ...audioField,
    ...removeAudioField,
    ...(mushafSelection && {
      start_page: startPage,
      start_line: startLine,
      end_page: endPage,
      end_line: endLine,
      total_baris: mushafSelection.totalBaris,
    }),
  };
}
