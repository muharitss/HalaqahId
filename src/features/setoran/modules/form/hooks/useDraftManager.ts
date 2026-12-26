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

export function useDraftManager(
  form: any,
  setMushafSelection: (s: MushafSelection | null) => void,
  scope?: DraftScope,
  setRubrikScores?: (scores: Record<number, number>) => void
) {
  // Restore draft dari sessionStorage
  useEffect(() => {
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
    } else {
      // Support pre-filling from Tahfidz AI (?surahId=2&ayat=255)
      const params = new URLSearchParams(window.location.search);
      const surahIdParam = Number(params.get("surahId"));
      const ayatParam = Number(params.get("ayat"));
      if (
        Number.isInteger(surahIdParam) &&
        surahIdParam >= 1 &&
        surahIdParam <= 114 &&
        Number.isInteger(ayatParam) &&
        ayatParam >= 1
      ) {
        const surahName = surahNumberToName(surahIdParam);
        form.setValue("surat_mulai", surahName);
        form.setValue("surat_selesai", surahName);
        form.setValue("ayat_mulai", ayatParam);
        form.setValue("ayat_selesai", ayatParam);
        const calculatedJuz = findJuzBySurahAndAyah(surahName, ayatParam);
        if (calculatedJuz) {
          form.setValue("juz", calculatedJuz);
        }
        form.trigger(["juz", "surat_mulai", "surat_selesai", "ayat_mulai", "ayat_selesai"]);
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