"use client";

import { useState, useMemo, useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Form } from "@/components/ui/form";
import { type Santri } from "@/features/santri/types";
import { type SesiHalaqah } from "@/types/domain/sesi-halaqah";
import { type SetoranPayload, type MushafSelection } from "../../../types";
import { setoranService } from "../../../api/services/setoranService";
import { sekolahService, type KategoriSetoranResponse } from "@/features/sekolah";
import { useSmartSetoranMode } from "../../../hooks/useSmartSetoranMode";
import { useFormInit } from "../hooks/useFormInit";
import { useDynamicSchema } from "../hooks/useDynamicSchema";
import { useDraftManager, wrapScopedDraft, parseAiHandoffParams } from "../hooks/useDraftManager";
import { Button } from "@/components/ui/button";
import { buildPayload } from "../hooks/usePayloadBuilder";
import { findJuzBySurahAndAyah } from "../utils/findJuz";
import { TEMP_STORAGE_KEY, DRAFT_STORAGE_KEY, MUSHAF_SELECTION_KEY } from "../constants/form.constants";
import { useAuth } from "@/features/auth/hooks/useAuth";

import { getErrorMessage } from "@/utils/error";

import { SantriSelector } from "./SantriSelector";
import { SesiSelector } from "./SesiSelector";
import { KategoriSelector } from "./KategoriSelector";
import { TanggalInput } from "./TanggalInput";
import { MushafToolbar } from "./MushafToolbar";
import { JuzSelector } from "./JuzSelector";
import { RangeInput } from "./RangeInput";
import { DynamicFields } from "./DynamicFields";
import { KeteranganInput } from "./KeteranganInput";
import { FormFooter } from "./FormFooter";
import { CheckErrorBanner, CheckingIndicator, EditModeBanner } from "../../../components/SetoranModeBanner";
import { RubrikScoring } from "../../../components/RubrikScoring";
import { useFeature } from "@/lib/hooks/useFeature";


interface SetoranFormProps {
  santriList: Santri[];
  sesiList: SesiHalaqah[];
  onSubmit: (data: SetoranPayload) => Promise<{ success: boolean; offlineQueued?: boolean }>;
  onUpdate?: (id: number, data: Partial<SetoranPayload>) => Promise<{ success: boolean }>;
  onValidationChange?: (isValid: boolean) => void;
  onModeChange?: (
    mode: import("../../../hooks/useSmartSetoranMode").FormMode
  ) => void;
  onCheckingChange?: (isChecking: boolean) => void;
}

export function SetoranForm({
  santriList,
  sesiList,
  onSubmit,
  onUpdate,
  onValidationChange,
  onModeChange,
  onCheckingChange,
}: SetoranFormProps) {
  const { user } = useAuth();
  const draftScope = useMemo(
    () => ({ userId: user?.id_user, sekolahId: user?.id_sekolah }),
    [user?.id_user, user?.id_sekolah]
  );
  const [mushafSelection, setMushafSelection] =
    useState<MushafSelection | null>(null);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const smartMode = useSmartSetoranMode();
  const { customFields, schema } = useDynamicSchema();
  const { form } = useFormInit(customFields, schema, draftScope);

  const [rubrikScores, setRubrikScores] = useState<Record<number, number>>({});

  const { data: kategoriList = [] } = useQuery<KategoriSetoranResponse[]>({
    queryKey: ["kategori-setoran"],
    queryFn: async () => {
      const res = await sekolahService.getKategori();
      return res.data || [];
    },
  });

  const initialAiHandoff = useMemo(
    () => (typeof window !== "undefined" ? parseAiHandoffParams(window.location.search) : null),
    []
  );
  const [aiHandoffPreserved, setAiHandoffPreserved] = useState(Boolean(initialAiHandoff));

  const isRestoringDraft = useRef(
    typeof window !== "undefined"
      ? !!(
          initialAiHandoff ||
          sessionStorage.getItem(DRAFT_STORAGE_KEY) ||
          sessionStorage.getItem(MUSHAF_SELECTION_KEY)
        )
      : false
  );

  const prevMode = useRef<import("../../../hooks/useSmartSetoranMode").FormMode>("idle");

  useDraftManager(form, setMushafSelection, draftScope, setRubrikScores);

  const applyExistingSetoranData = () => {
    if (!smartMode.existingData) return;
    const data = smartMode.existingData;
    const suratParts = (data.surat || "").split(" - ");
    const suratMulai = suratParts[0]?.trim() || "";
    const suratSelesai = suratParts[1]?.trim() || suratMulai;
    const ayatParts = (data.ayat || "1-1").split("-");

    form.setValue("id_kategori", data.id_kategori);
    form.setValue("juz", data.juz || 1);
    form.setValue("surat_mulai", suratMulai);
    form.setValue("surat_selesai", suratSelesai);
    form.setValue("ayat_mulai", data.start_ayat || parseInt(ayatParts[0]) || 1);
    form.setValue("ayat_selesai", data.end_ayat || parseInt(ayatParts[1]) || 1);
    form.setValue("taqwim", data.taqwim ?? undefined);
    form.setValue("keterangan", data.keterangan || "");
    if (data.custom_values) form.setValue("custom_values", data.custom_values as any);
    if (data.nilai_kriteria && Array.isArray(data.nilai_kriteria)) {
      const loaded: Record<number, number> = {};
      for (const nk of data.nilai_kriteria) {
        loaded[nk.id_kriteria] = nk.nilai;
      }
      setRubrikScores(loaded);
      form.setValue("nilai_kriteria", loaded);
    }
    form.trigger();
    setAiHandoffPreserved(false);
  };

  // Auto juz
  const watchSuratMulai = form.watch("surat_mulai");
  const watchAyatMulai = form.watch("ayat_mulai");
  useEffect(() => {
    if (
      watchSuratMulai &&
      typeof watchAyatMulai === "number" &&
      watchAyatMulai > 0
    ) {
      const calculatedJuz = findJuzBySurahAndAyah(
        watchSuratMulai,
        watchAyatMulai
      );
      if (calculatedJuz !== form.getValues("juz")) {
        form.setValue("juz", calculatedJuz);
      }
    }
  }, [watchSuratMulai, watchAyatMulai, form]);

  // Sync ke smartMode
  const selectedSantriId = form.watch("id_santri");
  const selectedSesiId = form.watch("id_sesi");
  const selectedTanggal = form.watch("tanggal_setoran");
  const selectedKategoriId = form.watch("id_kategori"); // angkat ke variabel agar tidak dipanggil dalam dep array

  const selectedKategoriObj = useMemo(() => {
    return kategoriList.find((k) => k.id_kategori === selectedKategoriId);
  }, [kategoriList, selectedKategoriId]);

  const isRubrikEnabled = useFeature("RUBRIK");
  const activeRubrik = selectedKategoriObj?.rubrik;
  const rubrikKriteria = useMemo(() => activeRubrik?.kriteria || [], [activeRubrik]);
  const hasRubrik = isRubrikEnabled && rubrikKriteria.length > 0;

  useEffect(() => {
    if (hasRubrik) {
      setRubrikScores((prev) => {
        const next: Record<number, number> = {};
        for (const k of rubrikKriteria) {
          next[k.id_kriteria] =
            prev[k.id_kriteria] !== undefined ? prev[k.id_kriteria] : k.skala_max;
        }
        form.setValue("nilai_kriteria", next);
        return next;
      });
    } else {
      setRubrikScores({});
      form.setValue("nilai_kriteria", undefined);
    }
  }, [selectedKategoriId, hasRubrik, rubrikKriteria]);

  useEffect(() => smartMode.setSelectedSantriId(selectedSantriId ?? null), [selectedSantriId, smartMode.setSelectedSantriId]);
  useEffect(() => smartMode.setSelectedSesiId(selectedSesiId ?? null), [selectedSesiId, smartMode.setSelectedSesiId]);
  useEffect(() => smartMode.setSelectedTanggal(selectedTanggal ?? null), [selectedTanggal, smartMode.setSelectedTanggal]);
  useEffect(() => smartMode.setSelectedKategoriId(selectedKategoriId ?? null), [selectedKategoriId, smartMode.setSelectedKategoriId]);
  useEffect(() => onModeChange?.(smartMode.mode), [smartMode.mode, onModeChange]);
  useEffect(() => onCheckingChange?.(smartMode.isChecking), [smartMode.isChecking, onCheckingChange]);
  useEffect(() => setBannerDismissed(false), [smartMode.mode]);

  const selectedSantriObj = useMemo(
    () => santriList.find((s) => s.id_santri === selectedSantriId),
    [santriList, selectedSantriId]
  );

  const filteredSesiList = useMemo(() => {
    if (!selectedSantriObj?.id_halaqah) return sesiList;
    return sesiList.filter(
      (s) =>
        !s.halaqahs ||
        s.halaqahs.length === 0 ||
        s.halaqahs.some((h) => h.id_halaqah === selectedSantriObj.id_halaqah)
    );
  }, [sesiList, selectedSantriObj?.id_halaqah]);

  useEffect(() => {
    if (
      selectedSesiId &&
      selectedSantriObj?.id_halaqah &&
      filteredSesiList.length > 0 &&
      !filteredSesiList.some((s) => s.id_sesi === selectedSesiId)
    ) {
      form.setValue("id_sesi", undefined as any);
    }
  }, [selectedSesiId, selectedSantriObj?.id_halaqah, filteredSesiList, form]);

  // Validasi sesi
  const selectedSesiObj = filteredSesiList.find((s) => s.id_sesi === selectedSesiId);
  const isTodayValidForSesi = useMemo(() => {
    if (
      !selectedSesiObj ||
      !selectedSesiObj.hari ||
      selectedSesiObj.hari.length === 0
    )
      return true;
    const targetDate = selectedTanggal
      ? (() => {
          const [y, m, d] = selectedTanggal.split("-").map(Number);
          return new Date(y, m - 1, d);
        })()
      : new Date();
    const jsDay = targetDate.getDay();
    return selectedSesiObj.hari.includes(jsDay === 0 ? 7 : jsDay);
  }, [selectedSesiObj, selectedTanggal]);

  useEffect(() => onValidationChange?.(isTodayValidForSesi), [isTodayValidForSesi]);

  // Pre-fill saat edit
  useEffect(() => {
    if (isRestoringDraft.current) {
      if (smartMode.mode !== "idle") {
        isRestoringDraft.current = false;
        prevMode.current = smartMode.mode;
      }
      return;
    }

    if (smartMode.mode === "edit" && smartMode.existingData) {
      const data = smartMode.existingData;
      const suratParts = (data.surat || "").split(" - ");
      const suratMulai = suratParts[0]?.trim() || "";
      const suratSelesai = suratParts[1]?.trim() || suratMulai;
      const ayatParts = (data.ayat || "1-1").split("-");

      form.setValue("id_kategori", data.id_kategori);
      form.setValue("juz", data.juz || 1);
      form.setValue("surat_mulai", suratMulai);
      form.setValue("surat_selesai", suratSelesai);
      form.setValue("ayat_mulai", data.start_ayat || parseInt(ayatParts[0]) || 1);
      form.setValue("ayat_selesai", data.end_ayat || parseInt(ayatParts[1]) || 1);
      form.setValue("taqwim", data.taqwim ?? undefined);
      form.setValue("keterangan", data.keterangan || "");
      if (data.custom_values) form.setValue("custom_values", data.custom_values as any);
      if (data.nilai_kriteria && Array.isArray(data.nilai_kriteria)) {
        const loaded: Record<number, number> = {};
        for (const nk of data.nilai_kriteria) {
          loaded[nk.id_kriteria] = nk.nilai;
        }
        setRubrikScores(loaded);
        form.setValue("nilai_kriteria", loaded);
      }
      form.trigger();
    } else if (smartMode.mode === "create" && prevMode.current === "edit") {
      form.setValue("juz", 1);
      form.setValue("surat_mulai", "");
      form.setValue("surat_selesai", "");
      form.setValue("ayat_mulai", undefined as any);
      form.setValue("ayat_selesai", undefined as any);
      form.setValue("taqwim", undefined);
      form.setValue("keterangan", "");
      setRubrikScores({});
      form.setValue("nilai_kriteria", undefined);
      setMushafSelection(null);
    }

    if (smartMode.mode !== "idle") {
      prevMode.current = smartMode.mode;
    }
  }, [smartMode.mode, smartMode.existingData]);

  // Simpan temp ke localStorage (user/school-scoped)
  useEffect(() => {
    if (selectedSantriId || selectedSesiId || selectedKategoriId) {
      localStorage.setItem(
        TEMP_STORAGE_KEY,
        JSON.stringify(
          wrapScopedDraft(
            {
              id_santri: selectedSantriId,
              id_sesi: selectedSesiId,
              id_kategori: selectedKategoriId,
            },
            draftScope
          )
        )
      );
    }
  }, [selectedSantriId, selectedSesiId, selectedKategoriId, draftScope]);

  const buildDefaultCustomValues = () => {
    const next: Record<string, any> = {};
    customFields.forEach((field) => {
      next[field.id] =
        field.defaultValue !== undefined
          ? field.defaultValue
          : field.type === "boolean"
            ? false
            : "";
    });
    return next;
  };

  // Submit handler
  const onFormSubmit = async (values: any) => {
    if (!isTodayValidForSesi) {
      toast.error(
        `Sesi "${selectedSesiObj?.nama_sesi || ""}" tidak dijadwalkan pada tanggal yang dipilih (${selectedTanggal || "hari ini"}).`
      );
      return;
    }

    let payload: SetoranPayload;
    try {
      payload = buildPayload(values, mushafSelection, hasRubrik);
    } catch (err) {
      toast.error(getErrorMessage(err, "Data setoran tidak valid"));
      return;
    }

    if (smartMode.mode === "edit" && smartMode.recordId) {
      if (onUpdate) {
        const res = await onUpdate(smartMode.recordId, payload);
        if (res.success) {
          sessionStorage.removeItem(DRAFT_STORAGE_KEY);
          sessionStorage.removeItem(MUSHAF_SELECTION_KEY);
          smartMode.retryCheck();
        }
        return;
      }
      try {
        await setoranService.updateSetoran(smartMode.recordId, payload);
        toast.success("Setoran berhasil diperbarui ✓");
        sessionStorage.removeItem(DRAFT_STORAGE_KEY);
        sessionStorage.removeItem(MUSHAF_SELECTION_KEY);
        smartMode.retryCheck();
      } catch (err: any) {
        toast.error(getErrorMessage(err, "Gagal memperbarui setoran"));
      }
      return;
    }

    const result = await onSubmit(payload);
    if (result.success) {
      sessionStorage.removeItem(DRAFT_STORAGE_KEY);
      sessionStorage.removeItem(MUSHAF_SELECTION_KEY);
      form.reset({
        ...form.getValues(),
        surat_mulai: "",
        surat_selesai: "",
        ayat_mulai: undefined as any,
        ayat_selesai: undefined as any,
        taqwim: undefined,
        keterangan: "",
        custom_values: buildDefaultCustomValues(),
      });
      setRubrikScores({});
      form.setValue("nilai_kriteria", undefined);
      setMushafSelection(null);
      if (!result.offlineQueued) {
        smartMode.retryCheck();
      }
    }
  };

  const selectedSantriName = selectedSantriObj?.nama_santri;
  const selectedSesiName = selectedSesiObj?.nama_sesi;

  return (
    <Form {...form}>
      <form
        id="setoran-form"
        onSubmit={form.handleSubmit(onFormSubmit)}
        className="space-y-4"
        aria-busy={smartMode.isChecking}
      >
        {/* Row 1: Santri, Sesi, Kategori, Tanggal */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <SantriSelector form={form} santriList={santriList} />
          <SesiSelector form={form} sesiList={filteredSesiList} />
          <KategoriSelector form={form} />
          <TanggalInput form={form} />
        </div>

        {/* Checking Indicator & Banners */}
        {smartMode.isChecking && <CheckingIndicator />}
        {!smartMode.isChecking && smartMode.checkError && (
          <CheckErrorBanner
            message={smartMode.checkError}
            onRetry={smartMode.retryCheck}
          />
        )}
        {!smartMode.isChecking &&
          !smartMode.checkError &&
          smartMode.mode === "edit" &&
          !bannerDismissed && (
            <EditModeBanner
              santriName={selectedSantriName}
              tanggal={selectedTanggal}
              sesiName={selectedSesiName}
              onDismiss={() => setBannerDismissed(true)}
            />
          )}
        {!smartMode.isChecking &&
          !smartMode.checkError &&
          smartMode.mode === "edit" &&
          aiHandoffPreserved && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200">
              <span>Rentang dan catatan dari Tahfidz AI sedang dipertahankan.</span>
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs bg-background"
                  onClick={applyExistingSetoranData}
                >
                  Muat Data Setoran Sebelumnya
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-7 text-xs"
                  onClick={() => setAiHandoffPreserved(false)}
                >
                  Tutup
                </Button>
              </div>
            </div>
          )}

        {/* Mushaf Toolbar */}
        <div data-tour="setoran-mushaf-toolbar">
          <MushafToolbar
            form={form}
            mushafSelection={mushafSelection}
            setMushafSelection={setMushafSelection}
          />
        </div>

        {/* Sesi Warning */}
        <FormFooter isValid={isTodayValidForSesi} sesiName={selectedSesiObj?.nama_sesi} />

        {/* Juz Selector */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <JuzSelector form={form} setMushafSelection={setMushafSelection} />
        </div>

        {/* Range Input */}
        <RangeInput form={form} setMushafSelection={setMushafSelection} />

        {/* Rubrik Scoring (jika kategori memiliki rubrik penilaian) */}
        {hasRubrik && activeRubrik && (
          <RubrikScoring
            rubrikId={activeRubrik.id_rubrik}
            rubrikNama={activeRubrik.nama}
            kriteria={rubrikKriteria}
            values={rubrikScores}
            onChange={(newScores) => {
              setRubrikScores(newScores);
              form.setValue("nilai_kriteria", newScores);
            }}
          />
        )}

        {/* Dynamic Fields */}
        <DynamicFields form={form} customFields={customFields} />

        {/* Keterangan */}
        <KeteranganInput form={form} />

        {/* Mushaf Selection Info */}
        {mushafSelection && (
          <div className="flex flex-col gap-1 text-xs text-primary bg-primary/10 border border-primary/20 px-3 py-2 rounded-lg w-fit">
            <div className="flex items-center gap-1.5">
              <span className="font-semibold">
                Terisi otomatis dari Mushaf: {mushafSelection.totalBaris} baris
              </span>
              <span>
                Hal. {mushafSelection.startPage}
                {mushafSelection.startPage !== mushafSelection.endPage &&
                  `–${mushafSelection.endPage}`}
              </span>
            </div>
            {mushafSelection.isPartialAyah && mushafSelection.startWordText && (
              <div className="text-[10px] text-muted-foreground border-t border-primary/10 pt-1 flex flex-col gap-0.5" dir="ltr">
                <span className="font-medium text-primary/80">Sebagian Ayat (Word range):</span>
                <span className="italic font-serif text-right text-xs" dir="rtl">
                  Dari "{mushafSelection.startWordText}" s.d. "{mushafSelection.endWordText}"
                </span>
              </div>
            )}
          </div>
        )}
      </form>
    </Form>
  );
}