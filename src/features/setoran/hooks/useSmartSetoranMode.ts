import { useState, useEffect, useRef, useCallback } from "react";
import {
  setoranService,
  type SetoranCheckResult,
} from "../api/services/setoranService";
import { type SetoranRecord } from "../types";
import axios from "axios";

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

export type FormMode = "idle" | "create" | "edit";

export interface ResolvedSetoranCheck {
  mode: "create" | "edit";
  recordId: number | null;
  existingData: SetoranRecord | null;
  existingRecords: SetoranRecord[];
  isMultiJuz: boolean;
  multiJuzCount: number;
}

export function resolveCheckSetoranResult(
  data?: SetoranCheckResult | null,
): ResolvedSetoranCheck {
  if (!data || !data.exists) {
    return {
      mode: "create",
      recordId: null,
      existingData: null,
      existingRecords: [],
      isMultiJuz: false,
      multiJuzCount: 0,
    };
  }

  const candidateList = (
    data.segments ??
    data.setorans ??
    data.setoran_list ??
    data.records ??
    []
  ).filter((item): item is SetoranRecord => Boolean(item));

  const primary = data.setoran ?? candidateList[0] ?? null;
  if (!primary) {
    return {
      mode: "create",
      recordId: null,
      existingData: null,
      existingRecords: [],
      isMultiJuz: false,
      multiJuzCount: 0,
    };
  }

  const normalizedRecords =
    candidateList.length > 0 ? candidateList : [primary];

  const distinctJuz = new Set(
    normalizedRecords
      .map((r) => r.juz)
      .filter((juz): juz is number => typeof juz === "number" && juz > 0),
  );
  const reportedCount = Math.max(
    normalizedRecords.length,
    data.total_segments ?? 0,
    data.count ?? 0,
  );
  const isMultiJuz = Boolean(
    data.is_multi_juz || reportedCount > 1 || distinctJuz.size > 1,
  );

  return {
    mode: "edit",
    recordId: primary.id_setoran,
    existingData: primary,
    existingRecords: normalizedRecords,
    isMultiJuz,
    multiJuzCount: isMultiJuz
      ? Math.max(reportedCount, 2)
      : normalizedRecords.length,
  };
}

export interface SmartSetoranModeState {
  /** Mode saat ini: idle (belum trigger), create (data belum ada), edit (data ditemukan) */
  mode: FormMode;
  /** true saat request GET /setoran/check sedang berjalan */
  isChecking: boolean;
  /** Pesan error saat pengecekan gagal (network/timeout) */
  checkError: string | null;
  /** id_setoran yang ditemukan saat mode = edit */
  recordId: number | null;
  /** Seluruh data setoran yang ditemukan, untuk pre-fill form */
  existingData: SetoranRecord | null;
  /** Semua segmen setoran yang ditemukan (mendukung setoran multi-juz) */
  existingRecords: SetoranRecord[];
  /** true jika hasil check terdeteksi memiliki lebih dari satu segmen / juz */
  isMultiJuz: boolean;
  /** Jumlah segmen pada setoran multi-juz (0 saat mode create/idle) */
  multiJuzCount: number;
}

export interface SmartSetoranModeActions {
  /** Panggil saat Santri berubah */
  setSelectedSantriId: (id: number | null) => void;
  /** Panggil saat Tanggal berubah */
  setSelectedTanggal: (tanggal: string | null) => void;
  /** Panggil saat Sesi berubah */
  setSelectedSesiId: (id: number | null) => void;
  /** Panggil saat Kategori berubah */
  setSelectedKategoriId: (id: number | null) => void;
  /** Reset ke state awal (setelah submit sukses) */
  resetMode: () => void;
  /** Trigger pengecekan ulang secara manual */
  retryCheck: () => void;
}

// ─────────────────────────────────────────────────────────────────────────────
// Hook
// ─────────────────────────────────────────────────────────────────────────────

const DEBOUNCE_MS = 400;

export function useSmartSetoranMode(): SmartSetoranModeState &
  SmartSetoranModeActions {
  const [selectedSantriId, setSelectedSantriId] = useState<number | null>(null);
  const [selectedTanggal, setSelectedTanggal] = useState<string | null>(null);
  const [selectedSesiId, setSelectedSesiId] = useState<number | null>(null);
  const [selectedKategoriId, setSelectedKategoriId] = useState<number | null>(null);

  const [mode, setMode] = useState<FormMode>("idle");
  const [isChecking, setIsChecking] = useState(false);
  const [checkError, setCheckError] = useState<string | null>(null);
  const [recordId, setRecordId] = useState<number | null>(null);
  const [existingData, setExistingData] = useState<SetoranRecord | null>(null);
  const [existingRecords, setExistingRecords] = useState<SetoranRecord[]>([]);
  const [isMultiJuz, setIsMultiJuz] = useState(false);
  const [multiJuzCount, setMultiJuzCount] = useState(0);

  // Untuk mencegah race condition — batalkan request lama saat trigger baru masuk
  const abortControllerRef = useRef<AbortController | null>(null);
  // Debounce timer
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ─── Core check logic ────────────────────────────────────────────────────

  const runCheck = useCallback(
    async (
      santriId: number,
      tanggal: string,
      sesiId?: number | null,
      kategoriId?: number | null,
    ) => {
      // 1. Batalkan request sebelumnya (race condition prevention)
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      const controller = new AbortController();
      abortControllerRef.current = controller;
      const { signal } = controller;

      setIsChecking(true);
      setCheckError(null);

      try {
        const res = await setoranService.checkSetoran(
          {
            id_santri: santriId,
            tanggal,
            ...(sesiId ? { id_sesi: sesiId } : {}),
            ...(kategoriId ? { id_kategori: kategoriId } : {}),
          },
          signal,
        );

        if (signal.aborted) return;

        const resolved = resolveCheckSetoranResult(res.data);
        setMode(resolved.mode);
        setRecordId(resolved.recordId);
        setExistingData(resolved.existingData);
        setExistingRecords(resolved.existingRecords);
        setIsMultiJuz(resolved.isMultiJuz);
        setMultiJuzCount(resolved.multiJuzCount);
      } catch (err: unknown) {
        // AbortError = intentional cancellation, abaikan
        if (signal.aborted) return;
        if (axios.isCancel(err)) return;
        if (err instanceof Error && err.name === "AbortError") return;
        if (err instanceof Error && err.name === "CanceledError") return;

        console.error("[useSmartSetoranMode] Check failed:", err);
        setCheckError(
          "Gagal memeriksa riwayat setoran santri untuk tanggal ini. Silakan periksa koneksi internet Anda dan coba lagi.",
        );
        setMode("idle");
        setRecordId(null);
        setExistingData(null);
        setExistingRecords([]);
        setIsMultiJuz(false);
        setMultiJuzCount(0);
      } finally {
        if (!signal.aborted) {
          setIsChecking(false);
        }
      }
    },
    [],
  );

  // ─── Trigger saat salah satu field berubah ───────────────────────────────

  useEffect(() => {
    // Bersihkan debounce timer sebelumnya
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    if (!selectedSantriId || !selectedTanggal || !selectedKategoriId) {
      // Belum lengkap — reset ke idle
      setMode("idle");
      setCheckError(null);
      setRecordId(null);
      setExistingData(null);
      setExistingRecords([]);
      setIsMultiJuz(false);
      setMultiJuzCount(0);
      // Batalkan request yang sedang berjalan (jika ada)
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      return;
    }

    // Debounce: tunggu 400ms setelah user berhenti mengubah
    debounceTimerRef.current = setTimeout(() => {
      runCheck(
        selectedSantriId,
        selectedTanggal,
        selectedSesiId,
        selectedKategoriId,
      );
    }, DEBOUNCE_MS);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [selectedSantriId, selectedTanggal, selectedSesiId, selectedKategoriId, runCheck]);

  // ─── Cleanup saat unmount ────────────────────────────────────────────────

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  // ─── Actions ─────────────────────────────────────────────────────────────

  const resetMode = useCallback(() => {
    setMode("idle");
    setCheckError(null);
    setRecordId(null);
    setExistingData(null);
    setExistingRecords([]);
    setIsMultiJuz(false);
    setMultiJuzCount(0);
  }, []);

  const retryCheck = useCallback(() => {
    if (selectedSantriId && selectedTanggal && selectedKategoriId) {
      runCheck(
        selectedSantriId,
        selectedTanggal,
        selectedSesiId,
        selectedKategoriId,
      );
    }
  }, [selectedSantriId, selectedTanggal, selectedSesiId, selectedKategoriId, runCheck]);

  return {
    // State
    mode,
    isChecking,
    checkError,
    recordId,
    existingData,
    existingRecords,
    isMultiJuz,
    multiJuzCount,
    // Actions
    setSelectedSantriId,
    setSelectedTanggal,
    setSelectedSesiId,
    setSelectedKategoriId,
    resetMode,
    retryCheck,
  };
}
