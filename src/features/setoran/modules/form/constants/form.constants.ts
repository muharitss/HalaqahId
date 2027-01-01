export function getTodayString(
  timeZone?: string | null,
  now: Date = new Date()
): string {
  const candidateTz = timeZone?.trim() || "Asia/Jakarta";
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: candidateTz,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(now);
  } catch {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Jakarta",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(now);
  }
}

export function getFormDefaults(timeZone?: string | null) {
  return {
    id_santri: undefined as number | undefined,
    id_sesi: undefined as number | undefined,
    juz: 1,
    id_kategori: undefined as number | undefined,
    surat_mulai: "",
    ayat_mulai: undefined as number | undefined,
    surat_selesai: "",
    ayat_selesai: undefined as number | undefined,
    tanggal_setoran: getTodayString(timeZone),
    taqwim: undefined as number | undefined,
    keterangan: "",
    custom_values: {} as Record<string, any>,
  };
}

export const FORM_DEFAULTS = getFormDefaults();

export const DRAFT_STORAGE_KEY = "setoran_form_draft";
export const TEMP_STORAGE_KEY = "setoran_form_temp";
export const MUSHAF_SELECTION_KEY = "mushaf_selection_pending";
export const DRAFT_EXPIRY_MS = 10 * 60 * 1000;