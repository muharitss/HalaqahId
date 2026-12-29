import { useEffect } from "react";
import { type MushafSelection } from "../../../types";
import { DRAFT_STORAGE_KEY, MUSHAF_SELECTION_KEY, DRAFT_EXPIRY_MS } from "../constants/form.constants";
import { findJuzBySurahAndAyah } from "../utils/findJuz";
import { surahNumberToName } from "@/utils/mushafUtils";
import type { DraftScope } from "./useFormInit";

export type ScopedDraftEnvelope<T extends Record<string, any> = Record<string, any>> = T & {
  _meta: {
    userId?: number | null;
    sekolahId?: number | null;
    savedAt: number;
  };
};

export function wrapScopedDraft<T extends Record<string, any>>(
  values: T,
  scope?: DraftScope,
  now = Date.now()
): ScopedDraftEnvelope<T> {
  return {
    ...values,
    _meta: {
      userId: scope?.userId ?? null,
      sekolahId: scope?.sekolahId ?? null,
      savedAt: now,
    },
  };
}

export function parseScopedDraft(
  rawJson: string | null,
  scope?: DraftScope,
  now = Date.now()
): Record<string, any> | null {
  if (!rawJson) return null;
  try {
    const parsed = JSON.parse(rawJson);
    if (!parsed || typeof parsed !== "object") return null;
    if (parsed._meta && typeof parsed._meta === "object") {
      const { userId, sekolahId, savedAt } = parsed._meta;
      if (!savedAt || now - savedAt >= DRAFT_EXPIRY_MS) return null;
      if (scope?.userId != null && userId != null && userId !== scope.userId) return null;
      if (scope?.sekolahId != null && sekolahId != null && sekolahId !== scope.sekolahId) return null;
      const { _meta, ...values } = parsed;
      return values;
    }
    return parsed;
  } catch {
    return null;
  }
}

export interface AiHandoffData {
  surahStartId: number;
  surahStartName: string;
  ayatMulai: number;
  surahEndId: number;
  surahEndName: string;
  ayatSelesai: number;
  juz: number | null;
  santriId?: number;
  catatan?: string;
}

const isValidSurahId = (n: number): boolean =>
  Number.isInteger(n) && n >= 1 && n <= 114;

const isValidPositiveInt = (n: number): boolean =>
  Number.isInteger(n) && n >= 1;

export function parseAiHandoffParams(search: string): AiHandoffData | null {
  if (!search) return null;
  const params = new URLSearchParams(search);

  const surahStartId = Number(params.get("surahId"));
  const rawAyatStart = params.get("ayatMulai") ?? params.get("ayat");
  const ayatMulai = Number(rawAyatStart);

  if (!isValidSurahId(surahStartId) || !rawAyatStart || !isValidPositiveInt(ayatMulai)) {
    return null;
  }

  const rawSurahEnd = Number(params.get("surahAkhirId"));
  const surahEndId = isValidSurahId(rawSurahEnd) ? rawSurahEnd : surahStartId;

  const rawAyatEnd = params.get("ayatSelesai");
  const parsedAyatEnd = rawAyatEnd !== null ? Number(rawAyatEnd) : ayatMulai;
  let ayatSelesai = isValidPositiveInt(parsedAyatEnd) ? parsedAyatEnd : ayatMulai;

  if (surahEndId === surahStartId && ayatSelesai < ayatMulai) {
    ayatSelesai = ayatMulai;
  }

  const rawSantri = Number(params.get("santriId"));
  const santriId = isValidPositiveInt(rawSantri) ? rawSantri : undefined;

  const rawCatatan = params.get("catatan")?.trim();
  const catatan = rawCatatan ? rawCatatan.slice(0, 300) : undefined;

  const surahStartName = surahNumberToName(surahStartId);
  const surahEndName = surahNumberToName(surahEndId);
  const juz = findJuzBySurahAndAyah(surahStartName, ayatMulai) ?? null;

  return {
    surahStartId,
    surahStartName,
    ayatMulai,
    surahEndId,
    surahEndName,
    ayatSelesai,
    juz,
    ...(santriId !== undefined ? { santriId } : {}),
    ...(catatan ? { catatan } : {}),
  };
}

export function useDraftManager(
  form: any,
  setMushafSelection: (s: MushafSelection | null) => void,
  scope?: DraftScope,
  setRubrikScores?: (scores: Record<number, number>) => void,
  onAiHandoffApplied?: (data: AiHandoffData) => void
) {
  // Restore draft dari sessionStorage (Tahfidz AI query params selalu diprioritaskan)
  useEffect(() => {
    const aiHandoff = parseAiHandoffParams(window.location.search);
    if (aiHandoff) {
      // Clear stale draft/mushaf selection so AI handoff always takes precedence
      sessionStorage.removeItem(DRAFT_STORAGE_KEY);
      sessionStorage.removeItem(MUSHAF_SELECTION_KEY);
      setMushafSelection(null);

      if (aiHandoff.santriId !== undefined) {
        form.setValue("id_santri", aiHandoff.santriId);
      }
      form.setValue("surat_mulai", aiHandoff.surahStartName);
      form.setValue("surat_selesai", aiHandoff.surahEndName);
      form.setValue("ayat_mulai", aiHandoff.ayatMulai);
      form.setValue("ayat_selesai", aiHandoff.ayatSelesai);
      if (aiHandoff.juz) {
        form.setValue("juz", aiHandoff.juz);
      }
      if (aiHandoff.catatan) {
        form.setValue("keterangan", aiHandoff.catatan);
      }
      form.trigger([
        "id_santri",
        "juz",
        "surat_mulai",
        "surat_selesai",
        "ayat_mulai",
        "ayat_selesai",
        "keterangan",
      ]);
      onAiHandoffApplied?.(aiHandoff);

      return () => {
        const nextPath = window.location.pathname;
        const isGoingToMushaf = nextPath.endsWith("/setoran/mushaf");
        if (!isGoingToMushaf) {
          sessionStorage.removeItem(DRAFT_STORAGE_KEY);
          sessionStorage.removeItem(MUSHAF_SELECTION_KEY);
        }
      };
    }

    const draft = parseScopedDraft(sessionStorage.getItem(DRAFT_STORAGE_KEY), scope);
    if (draft) {
      Object.entries(draft).forEach(([key, val]) => {
        if (val !== undefined && val !== null) {
          form.setValue(key as any, val as any);
        }
      });
      if (
        setRubrikScores &&
        draft.nilai_kriteria &&
        typeof draft.nilai_kriteria === "object"
      ) {
        setRubrikScores(draft.nilai_kriteria as Record<number, number>);
      }
      form.trigger();
    }

    // Restore mushaf selection
    const stored = sessionStorage.getItem(MUSHAF_SELECTION_KEY);
    if (stored) {
      try {
        const { selection, juzNumber } = JSON.parse(stored);
        if (selection) {
          setMushafSelection(selection);
          form.setValue("surat_mulai", selection.startSurahName);
          form.setValue("surat_selesai", selection.endSurahName);
          form.setValue("ayat_mulai", selection.startAyah);
          form.setValue("ayat_selesai", selection.endAyah);
          const calculatedJuz =
            juzNumber ||
            findJuzBySurahAndAyah(
              selection.startSurahName,
              selection.startAyah
            );
          form.setValue("juz", calculatedJuz);
          form.trigger([
            "juz",
            "surat_mulai",
            "surat_selesai",
            "ayat_mulai",
            "ayat_selesai",
          ]);
        }
      } catch (err) {
        console.error("Gagal memulihkan mushaf selection:", err);
      }
    }

    return () => {
      const nextPath = window.location.pathname;
      const isGoingToMushaf = nextPath.endsWith("/setoran/mushaf");
      if (!isGoingToMushaf) {
        sessionStorage.removeItem(DRAFT_STORAGE_KEY);
        sessionStorage.removeItem(MUSHAF_SELECTION_KEY);
      }
    };
    // Restore draft hanya sekali saat komponen mount (bukan setiap perubahan URL)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Debounced auto-save draft saat form berubah
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const subscription = form.watch((values: Record<string, any>) => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        try {
          if (values.id_santri || values.surat_mulai || values.keterangan) {
            sessionStorage.setItem(
              DRAFT_STORAGE_KEY,
              JSON.stringify(wrapScopedDraft(values, scope))
            );
          }
        } catch {
          // ignore storage quota errors
        }
      }, 300);
    });
    return () => {
      if (timer) clearTimeout(timer);
      subscription?.unsubscribe?.();
    };
  }, [form, scope?.userId, scope?.sekolahId]);
}