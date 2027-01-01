"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import {
  BookOpen,
  ClipboardCheck,
  ClipboardList,
  FileText,
  HelpCircle,
  Sparkles,
  UserCheck,
  Users,
} from "lucide-react";
import { type DriveStep } from "driver.js";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { FeatureGate } from "@/components/ui/FeatureGate";
import { useFeature } from "@/lib/hooks/useFeature";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useAnyPermission } from "@/lib/hooks/usePermission";
import { useAbsensiMutation } from "@/features/absensi/api/mutations/useAbsensiMutation";
import type { AbsensiStatusType } from "@/features/absensi/validation/absensi.schema";
import { useTour } from "@/hooks/useTour";
import { sekolahService, type KategoriSetoranResponse } from "@/features/sekolah";
import { getErrorMessage } from "@/utils/error";

import { useSetoran } from "../hooks/useSetoran";
import { useSmartSetoranMode } from "../hooks/useSmartSetoranMode";
import { useVoiceSetoran } from "../hooks/useVoiceSetoran";
import { VoiceCommandBar } from "../components/VoiceCommandBar";
import { VoicePreviewStrip } from "../components/VoicePreviewStrip";
import { VoiceBatchReviewCard } from "../components/VoiceBatchReviewCard";
import { useWorkspaceContext } from "../api/queries/useWorkspaceContext";
import { setoranService } from "../api/services/setoranService";
import { isOfflineOrNetworkError } from "../api/mutations/useUpdateSetoran";
import { buildDefaultRubrikScores } from "../modules/form/utils/rubrikDefaults";
import { DynamicExamForm } from "../components/DynamicExamForm";
import {
  CheckErrorBanner,
  CheckingIndicator,
  EditModeBanner,
  ModeBadge,
} from "../components/SetoranModeBanner";
import { SantriQueuePanel } from "../components/SantriQueuePanel";
import { SantriContextCard } from "../components/SantriContextCard";
import { KabarWaliSheet } from "../components/KabarWaliSheet";
import { SessionWrapUpSheet } from "../components/SessionWrapUpSheet";
import { MushafPanel } from "../components/MushafPanel";
import {
  TahfidzAiPanel,
  type TahfidzAiApplyPayload,
} from "../components/TahfidzAiPanel";
import { SetoranFormCore } from "../modules/form/components/SetoranFormCore";
import {
  MAX_PENDING_AUDIO,
  type PendingAudioClip,
} from "../modules/form/components/SetoranAudioField";
import { useDynamicSchema } from "../modules/form/hooks/useDynamicSchema";
import { useFormInit } from "../modules/form/hooks/useFormInit";
import {
  parseAiHandoffParams,
  useDraftManager,
  wrapScopedDraft,
} from "../modules/form/hooks/useDraftManager";
import { buildPayload } from "../modules/form/hooks/usePayloadBuilder";
import { findJuzBySurahAndAyah } from "../modules/form/utils/findJuz";
import {
  DRAFT_STORAGE_KEY,
  getTodayString,
  MUSHAF_SELECTION_KEY,
  TEMP_STORAGE_KEY,
} from "../modules/form/constants/form.constants";
import { getJenisKontenBadgeLabel } from "../utils/formatSetoranMateri";
import {
  computeContinueFromLast,
  pickNextQueueSantri,
  syncTaqwimWithMistakes,
} from "../utils/workspaceHelpers";
import { getSurahNumberByName } from "@/utils/daftarSurah";
import type {
  JenisKontenSetoran,
  MushafSelection,
  SetoranAudioRecord,
  SetoranAudioUploadInput,
  SetoranKesalahanAyatInput,
  SetoranPayload,
  WorkspaceSantriItem,
} from "../types";

type RightPanelMode = "none" | "mushaf" | "ai";

export function InputSetoranPage({
  hideHeader = false,
}: {
  hideHeader?: boolean;
}) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const isAiEnabled = useFeature("AI_VERIFIKASI");
  const isVoiceEnabled = useFeature("VOICE_SETORAN");
  const canWriteAbsensi = useAnyPermission([
    "absensi:santri:create-own",
    "absensi:santri:create-all",
  ]);
  const { submitAbsensiBulk, isSubmitting: isAbsensiUpdating } = useAbsensiMutation();
  const {
    santriList,
    sesiList,
    loading,
    fetchSantri,
    addSetoran,
    updateSetoran,
  } = useSetoran();

  const [activeTab, setActiveTab] = useState<"setoran" | "ujian">("setoran");
  const [selectedHalaqahId, setSelectedHalaqahId] = useState<number | null>(null);
  const [queueCollapsed, setQueueCollapsed] = useState(false);
  const [rightPanel, setRightPanel] = useState<RightPanelMode>("none");
  const [mushafInteractionMode, setMushafInteractionMode] = useState<"range" | "mistake">("range");
  const [mushafInitialPage, setMushafInitialPage] = useState<number | null>(null);
  const [mobileQueueOpen, setMobileQueueOpen] = useState(false);
  const [mobilePanelOpen, setMobilePanelOpen] = useState<RightPanelMode>("none");
  const [kabarWaliTarget, setKabarWaliTarget] = useState<WorkspaceSantriItem | null>(null);
  const [wrapUpOpen, setWrapUpOpen] = useState(false);
  const hasAppliedQueryParamsRef = useRef(false);

  const [mushafSelection, setMushafSelection] = useState<MushafSelection | null>(null);
  const [rubrikScores, setRubrikScores] = useState<Record<number, number>>({});
  const [taqwim, setTaqwim] = useState<number>(0);
  const [mistakes, setMistakes] = useState<SetoranKesalahanAyatInput[]>([]);
  const [existingAudio, setExistingAudio] = useState<SetoranAudioRecord[]>([]);
  const [removedAudioIds, setRemovedAudioIds] = useState<number[]>([]);
  const [pendingAudioClips, setPendingAudioClips] = useState<PendingAudioClip[]>([]);
  const [isUploadingAudio, setIsUploadingAudio] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== "undefined" ? navigator.onLine : true
  );

  const pendingAdvanceRef = useRef(false);
  const isSubmittingRef = useRef(false);
  const pendingVoiceBatchRecordRef = useRef(false);

  const draftScope = useMemo(
    () => ({ userId: user?.id_user, sekolahId: user?.id_sekolah }),
    [user?.id_user, user?.id_sekolah]
  );

  const { data: kategoriList = [] } = useQuery<KategoriSetoranResponse[]>({
    queryKey: ["kategori-setoran"],
    queryFn: async () => {
      const res = await sekolahService.getKategori();
      return res.data || [];
    },
  });

  const [activeJenisKonten, setActiveJenisKonten] = useState<JenisKontenSetoran>("QURAN");
  const { customFields, schema, schoolTimezone } = useDynamicSchema(activeJenisKonten);
  const { form } = useFormInit(customFields, schema, draftScope, schoolTimezone);
  const smartMode = useSmartSetoranMode();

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
  const prevSmartMode = useRef(smartMode.mode);

  useDraftManager(form, setMushafSelection, draftScope, setRubrikScores);

  // Listen to online/offline status for audio UI
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const selectedSantriId = form.watch("id_santri");
  const selectedSesiId = form.watch("id_sesi");
  const selectedTanggal = form.watch("tanggal_setoran");
  const selectedKategoriId = form.watch("id_kategori");
  const watchSuratMulai = form.watch("surat_mulai");
  const watchAyatMulai = form.watch("ayat_mulai");
  const watchAyatSelesai = form.watch("ayat_selesai");

  // Auto-select first category if empty
  useEffect(() => {
    if (!selectedKategoriId && kategoriList.length > 0) {
      form.setValue("id_kategori", kategoriList[0].id_kategori);
    }
  }, [selectedKategoriId, kategoriList, form]);

  // Apply deep-link query params (?sesi=, ?santri=, ?halaqah=) once on mount
  useEffect(() => {
    if (hasAppliedQueryParamsRef.current) return;
    const sesiParam = Number(searchParams.get("sesi"));
    const santriParam = Number(searchParams.get("santri"));
    const halaqahParam = Number(searchParams.get("halaqah"));
    if (Number.isInteger(halaqahParam) && halaqahParam > 0) {
      setSelectedHalaqahId(halaqahParam);
    }
    if (Number.isInteger(sesiParam) && sesiParam > 0) {
      form.setValue("id_sesi", sesiParam);
    }
    if (Number.isInteger(santriParam) && santriParam > 0) {
      form.setValue("id_santri", santriParam);
    }
    hasAppliedQueryParamsRef.current = true;
  }, [searchParams, form]);

  const selectedKategoriObj = useMemo(
    () => kategoriList.find((k) => k.id_kategori === selectedKategoriId),
    [kategoriList, selectedKategoriId]
  );

  const jenisKonten: JenisKontenSetoran =
    (selectedKategoriObj?.jenis_konten as JenisKontenSetoran) || "QURAN";
  const isQuran = jenisKonten === "QURAN";

  useEffect(() => {
    setActiveJenisKonten(jenisKonten);
    if (jenisKonten !== "QURAN") {
      setRightPanel("none");
      setMobilePanelOpen("none");
    }
  }, [jenisKonten]);

  // Workspace Context query
  const workspaceQuery = useWorkspaceContext(
    {
      tanggal: selectedTanggal || undefined,
      id_sesi: selectedSesiId || undefined,
      id_kategori: selectedKategoriId || undefined,
      id_halaqah: selectedHalaqahId || undefined,
    },
    activeTab === "setoran"
  );
  const workspace = workspaceQuery.data;
  const audioStorageConfigured = workspace?.audio_storage_configured ?? true;

  // Auto-select first unsubmitted santri when none selected
  useEffect(() => {
    if (
      !selectedSantriId &&
      !initialAiHandoff?.santriId &&
      workspace?.items &&
      workspace.items.length > 0
    ) {
      const firstCandidate =
        workspace.items.find((i) => !i.sudah_setor && i.absensi_status === "HADIR") ||
        workspace.items.find((i) => !i.sudah_setor) ||
        workspace.items[0];
      if (firstCandidate) {
        form.setValue("id_santri", firstCandidate.id_santri);
      }
    }
  }, [selectedSantriId, workspace?.items, initialAiHandoff?.santriId, form]);

  const selectedSantriContext = useMemo(
    () => workspace?.items?.find((i) => i.id_santri === selectedSantriId) ?? null,
    [workspace?.items, selectedSantriId]
  );

  // Sync mushaf initial page from santri's last setoran when switching santri
  useEffect(() => {
    if (selectedSantriContext?.setoran_terakhir?.end_page) {
      setMushafInitialPage(selectedSantriContext.setoran_terakhir.end_page);
    } else if (selectedSantriContext?.setoran_terakhir?.start_page) {
      setMushafInitialPage(selectedSantriContext.setoran_terakhir.start_page);
    }
  }, [selectedSantriId, selectedSantriContext?.setoran_terakhir?.end_page, selectedSantriContext?.setoran_terakhir?.start_page]);

  // Auto juz calculation for Quran
  useEffect(() => {
    if (
      isQuran &&
      watchSuratMulai &&
      typeof watchAyatMulai === "number" &&
      watchAyatMulai > 0
    ) {
      const calculatedJuz = findJuzBySurahAndAyah(watchSuratMulai, watchAyatMulai);
      if (calculatedJuz !== form.getValues("juz")) {
        form.setValue("juz", calculatedJuz);
      }
    }
  }, [isQuran, watchSuratMulai, watchAyatMulai, form]);

  // Rubrik setup
  const isRubrikEnabled = useFeature("RUBRIK");
  const activeRubrik = selectedKategoriObj?.rubrik ?? null;
  const rubrikKriteria = useMemo(() => activeRubrik?.kriteria || [], [activeRubrik]);
  const hasRubrik = isRubrikEnabled && rubrikKriteria.length > 0;

  useEffect(() => {
    if (hasRubrik) {
      const currentScores = form.getValues("nilai_kriteria");
      const next = buildDefaultRubrikScores(rubrikKriteria, currentScores, true);
      setRubrikScores(next);
      form.setValue("nilai_kriteria", next);
    } else {
      setRubrikScores({});
      form.setValue("nilai_kriteria", undefined);
    }
  }, [selectedKategoriId, hasRubrik, rubrikKriteria, form]);

  // Filter sesi by selected halaqah or santri
  const activeHalaqahForSesi = selectedHalaqahId ?? selectedSantriContext?.id_halaqah ?? null;
  const filteredSesiList = useMemo(() => {
    if (!activeHalaqahForSesi) return sesiList;
    return sesiList.filter(
      (s) =>
        !s.halaqahs ||
        s.halaqahs.length === 0 ||
        s.halaqahs.some((h) => h.id_halaqah === activeHalaqahForSesi)
    );
  }, [sesiList, activeHalaqahForSesi]);

  useEffect(() => {
    if (
      selectedSesiId &&
      filteredSesiList.length > 0 &&
      !filteredSesiList.some((s) => s.id_sesi === selectedSesiId)
    ) {
      form.setValue("id_sesi", undefined as any);
    }
  }, [selectedSesiId, filteredSesiList, form]);

  const selectedSesiObj = filteredSesiList.find((s) => s.id_sesi === selectedSesiId);
  const isSessionValid = useMemo(() => {
    if (!selectedSesiObj?.hari || selectedSesiObj.hari.length === 0) return true;
    const targetDate = selectedTanggal
      ? (() => {
          const [y, m, d] = selectedTanggal.split("-").map(Number);
          return new Date(y, m - 1, d);
        })()
      : new Date();
    const jsDay = targetDate.getDay();
    return selectedSesiObj.hari.includes(jsDay === 0 ? 7 : jsDay);
  }, [selectedSesiObj, selectedTanggal]);

  // Sync smart mode
  useEffect(() => smartMode.setSelectedSantriId(selectedSantriId ?? null), [selectedSantriId, smartMode.setSelectedSantriId]);
  useEffect(() => smartMode.setSelectedSesiId(selectedSesiId ?? null), [selectedSesiId, smartMode.setSelectedSesiId]);
  useEffect(() => smartMode.setSelectedTanggal(selectedTanggal ?? null), [selectedTanggal, smartMode.setSelectedTanggal]);
  useEffect(() => smartMode.setSelectedKategoriId(selectedKategoriId ?? null), [selectedKategoriId, smartMode.setSelectedKategoriId]);
  useEffect(() => setBannerDismissed(false), [smartMode.mode]);

  const clearExtras = useCallback(() => {
    setTaqwim(0);
    setMistakes([]);
    setExistingAudio([]);
    setRemovedAudioIds([]);
    setPendingAudioClips((prev) => {
      prev.forEach((c) => URL.revokeObjectURL(c.previewUrl));
      return [];
    });
    setMushafSelection(null);
  }, []);

  const buildDefaultCustomValues = useCallback(() => {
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
  }, [customFields]);

  const resetFormFieldsForCreate = useCallback(
    (nextSantriId?: number) => {
      const defaultRubrik = hasRubrik
        ? buildDefaultRubrikScores(rubrikKriteria)
        : undefined;
      form.reset({
        ...form.getValues(),
        ...(nextSantriId !== undefined ? { id_santri: nextSantriId } : {}),
        juz: 1,
        surat_mulai: "",
        surat_selesai: "",
        ayat_mulai: undefined as any,
        ayat_selesai: undefined as any,
        nama_kitab: "",
        nomor_hadits: "",
        judul_materi: "",
        taqwim: 0,
        keterangan: "",
        custom_values: buildDefaultCustomValues(),
        nilai_kriteria: defaultRubrik,
      });
      setRubrikScores(defaultRubrik ?? {});
      form.setValue("nilai_kriteria", defaultRubrik);
      clearExtras();
    },
    [hasRubrik, rubrikKriteria, form, buildDefaultCustomValues, clearExtras]
  );

  const applyExistingSetoranData = useCallback(() => {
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
    form.setValue("ayat_mulai", data.start_ayat || parseInt(ayatParts[0], 10) || 1);
    form.setValue("ayat_selesai", data.end_ayat || parseInt(ayatParts[1], 10) || 1);
    form.setValue("nama_kitab", data.nama_kitab || "");
    form.setValue("nomor_hadits", data.nomor_hadits || "");
    form.setValue("judul_materi", data.judul_materi || "");
    form.setValue("taqwim", data.taqwim ?? 0);
    form.setValue("keterangan", data.keterangan || "");
    if (data.custom_values) form.setValue("custom_values", data.custom_values as any);
    const targetKategori =
      kategoriList.find((k) => k.id_kategori === data.id_kategori) ?? selectedKategoriObj;
    const targetKriteria = isRubrikEnabled
      ? targetKategori?.rubrik?.kriteria || []
      : [];
    const loaded: Record<number, number> = {};
    if (data.nilai_kriteria && Array.isArray(data.nilai_kriteria)) {
      for (const nk of data.nilai_kriteria) loaded[nk.id_kriteria] = nk.nilai;
    }
    if (targetKriteria.length > 0) {
      const nextScores = buildDefaultRubrikScores(targetKriteria, loaded, true);
      setRubrikScores(nextScores);
      form.setValue("nilai_kriteria", nextScores);
    } else {
      setRubrikScores({});
      form.setValue("nilai_kriteria", undefined);
    }
    const loadedMistakes: SetoranKesalahanAyatInput[] = Array.isArray(data.kesalahan_ayat)
      ? data.kesalahan_ayat.map((k) => ({
          id_ayat_global: k.id_ayat_global,
          jenis_kesalahan: k.jenis_kesalahan,
          catatan: k.catatan ?? null,
          surah_name: k.ayat?.surah?.nama_latin,
          nomor_ayat: k.ayat?.nomor_ayat,
          halaman: k.ayat?.halaman ?? null,
        }))
      : [];
    setMistakes(loadedMistakes);
    setTaqwim(syncTaqwimWithMistakes(data.taqwim ?? 0, loadedMistakes.length));
    setExistingAudio(Array.isArray(data.audio_records) ? data.audio_records : []);
    setRemovedAudioIds([]);
    setPendingAudioClips([]);
    form.trigger();
    setAiHandoffPreserved(false);
  }, [smartMode.existingData, form, kategoriList, selectedKategoriObj, isRubrikEnabled]);

  // Pre-fill when smart mode enters edit or resets when leaving edit
  useEffect(() => {
    if (isRestoringDraft.current) {
      if (smartMode.mode !== "idle") {
        isRestoringDraft.current = false;
        prevSmartMode.current = smartMode.mode;
      }
      return;
    }

    if (smartMode.mode === "edit" && smartMode.existingData) {
      applyExistingSetoranData();
    } else if (smartMode.mode === "create" && prevSmartMode.current === "edit") {
      resetFormFieldsForCreate();
    }

    if (smartMode.mode !== "idle") {
      prevSmartMode.current = smartMode.mode;
    }
  }, [smartMode.mode, smartMode.existingData]);

  // Persist lightweight session selection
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

  const nextSantri = useMemo(
    () => pickNextQueueSantri(workspace?.items || [], selectedSantriId),
    [workspace?.items, selectedSantriId]
  );

  const handleSelectSantriFromQueue = (item: WorkspaceSantriItem) => {
    if (item.id_santri === selectedSantriId) {
      setMobileQueueOpen(false);
      return;
    }
    sessionStorage.removeItem(DRAFT_STORAGE_KEY);
    sessionStorage.removeItem(MUSHAF_SELECTION_KEY);
    resetFormFieldsForCreate(item.id_santri);
    setMobileQueueOpen(false);
  };

  const validateQuickAbsensiContext = (): string | null => {
    if (!selectedSesiId) {
      toast.error("Pilih sesi halaqah terlebih dahulu untuk mencatat absensi.");
      return null;
    }
    if (!isSessionValid) {
      toast.error(
        `Sesi "${selectedSesiObj?.nama_sesi || ""}" tidak dijadwalkan pada tanggal ini.`
      );
      return null;
    }
    const todayStr = getTodayString(schoolTimezone);
    const dateStr = selectedTanggal || todayStr;
    if (dateStr > todayStr) {
      toast.error("Tanggal absensi tidak boleh di masa depan.");
      return null;
    }
    return dateStr;
  };

  const handleQuickAbsensi = async (santriId: number, status: AbsensiStatusType) => {
    if (!canWriteAbsensi) return;
    const dateStr = validateQuickAbsensiContext();
    if (!dateStr || !selectedSesiId) return;
    try {
      await submitAbsensiBulk([
        {
          id_santri: santriId,
          id_sesi: selectedSesiId,
          status,
          tanggal: dateStr,
        },
      ]);
      queryClient.invalidateQueries({ queryKey: ["setoran-workspace-context"] });
    } catch {
      // Error toast already handled by useAbsensiMutation
    }
  };

  const handleBulkHadirWorkspace = async () => {
    if (!canWriteAbsensi) return;
    const dateStr = validateQuickAbsensiContext();
    if (!dateStr || !selectedSesiId) return;
    const unrecorded = (workspace?.items ?? []).filter((i) => !i.absensi_status);
    if (unrecorded.length === 0) return;
    try {
      await submitAbsensiBulk(
        unrecorded.map((i) => ({
          id_santri: i.id_santri,
          id_sesi: selectedSesiId,
          status: "HADIR" as const,
          tanggal: dateStr,
        }))
      );
      queryClient.invalidateQueries({ queryKey: ["setoran-workspace-context"] });
    } catch {
      // Error toast already handled by useAbsensiMutation
    }
  };

  const handleContinueFromLast = () => {
    const nextRange = computeContinueFromLast(
      selectedSantriContext?.setoran_terakhir,
      selectedSantriContext?.target_progress?.arah
    );
    if (!nextRange) return;
    setMushafSelection(null);
    sessionStorage.removeItem(MUSHAF_SELECTION_KEY);
    form.setValue("juz", nextRange.juz);
    form.setValue("surat_mulai", nextRange.surat_mulai);
    form.setValue("ayat_mulai", nextRange.ayat_mulai);
    form.setValue("surat_selesai", nextRange.surat_selesai);
    form.setValue("ayat_selesai", nextRange.ayat_selesai);
    if (nextRange.suggestedPage) {
      setMushafInitialPage(nextRange.suggestedPage);
    }
    toast.success(`Dilanjutkan dari ${nextRange.surat_mulai} ayat ${nextRange.ayat_mulai}`);
  };

  const handleApplyMushafSelection = (sel: MushafSelection) => {
    setMushafSelection(sel);
    form.setValue("surat_mulai", sel.startSurahName);
    form.setValue("ayat_mulai", sel.startAyah);
    form.setValue("surat_selesai", sel.endSurahName);
    form.setValue("ayat_selesai", sel.endAyah);
    form.setValue("juz", findJuzBySurahAndAyah(sel.startSurahName, sel.startAyah));
  };

  const handleAddMistake = (mistake: SetoranKesalahanAyatInput) => {
    setMistakes((prev) => {
      const next = [...prev, mistake];
      setTaqwim((curr) => {
        const synced = syncTaqwimWithMistakes(curr, next.length);
        form.setValue("taqwim", synced);
        return synced;
      });
      return next;
    });
  };

  const handleMistakesChange = (next: SetoranKesalahanAyatInput[]) => {
    setMistakes(next);
    setTaqwim((curr) => {
      const synced = syncTaqwimWithMistakes(curr, next.length);
      form.setValue("taqwim", synced);
      return synced;
    });
  };

  const handleTaqwimChange = (next: number) => {
    const clamped = syncTaqwimWithMistakes(next, mistakes.length);
    setTaqwim(clamped);
    form.setValue("taqwim", clamped);
  };

  const voiceSetoran = useVoiceSetoran({
    form,
    santriList: workspace?.items ?? [],
    kategoriList,
    rubrikKriteria,
    selectedHalaqahId,
    selectedSesiId,
    selectedKategoriId,
    selectedTanggal,
    selectedSantriId,
    selectedSantriName: selectedSantriContext?.nama_santri ?? null,
    taqwim,
    mistakes,
    rubrikScores,
    mushafSelection,
    isOnline,
    onTaqwimChange: setTaqwim,
    onMistakesChange: setMistakes,
    onRubrikScoresChange: setRubrikScores,
    onMushafSelectionChange: setMushafSelection,
    onOpenMushafMistakes: isQuran ? () => toggleRightPanel("mushaf", "mistake") : undefined,
  });

  const activeExistingAudioCount = useMemo(
    () => existingAudio.filter((a) => !removedAudioIds.includes(a.id_audio)).length,
    [existingAudio, removedAudioIds]
  );

  const handleAddPendingAudioClip = useCallback(
    (clip: PendingAudioClip) => {
      const remainingQuota = Math.max(0, MAX_PENDING_AUDIO - activeExistingAudioCount);
      if (remainingQuota <= 0) {
        URL.revokeObjectURL(clip.previewUrl);
        toast.warning(
          `Batas maksimal ${MAX_PENDING_AUDIO} rekaman audio per setoran telah tercapai.`
        );
        return;
      }
      setPendingAudioClips((prev) => {
        if (prev.length >= remainingQuota) {
          URL.revokeObjectURL(clip.previewUrl);
          toast.warning(
            `Batas maksimal ${MAX_PENDING_AUDIO} rekaman audio per setoran telah tercapai.`
          );
          return prev;
        }
        return [...prev, clip];
      });
    },
    [activeExistingAudioCount]
  );

  const handleApplyAiPayload = (payload: TahfidzAiApplyPayload) => {
    setMushafSelection(null);
    sessionStorage.removeItem(MUSHAF_SELECTION_KEY);
    form.setValue("surat_mulai", payload.startSurahName);
    form.setValue("ayat_mulai", payload.startAyah);
    form.setValue("surat_selesai", payload.endSurahName);
    form.setValue("ayat_selesai", payload.endAyah);
    form.setValue("juz", findJuzBySurahAndAyah(payload.startSurahName, payload.startAyah));

    if (payload.note) {
      const existingNote = (form.getValues("keterangan") || "").trim();
      const merged =
        payload.noteMode === "replace" || !existingNote
          ? payload.note
          : `${existingNote}\n${payload.note}`;
      form.setValue("keterangan", merged);
    }

    if (payload.mistakes.length > 0) {
      setMistakes((prev) => {
        const existingKeys = new Set(prev.map((m) => `${m.id_ayat_global}:${m.jenis_kesalahan}`));
        const additions = payload.mistakes.filter(
          (m) => !existingKeys.has(`${m.id_ayat_global}:${m.jenis_kesalahan}`)
        );
        const next = [...prev, ...additions];
        setTaqwim((curr) => {
          const synced = syncTaqwimWithMistakes(curr, next.length);
          form.setValue("taqwim", synced);
          return synced;
        });
        return next;
      });
    }

    if (payload.audioClip) {
      handleAddPendingAudioClip(payload.audioClip);
    }

    setMobilePanelOpen("none");
    toast.success("Hasil Tahfidz AI diterapkan ke form setoran");
  };

  const toggleRightPanel = (target: "mushaf" | "ai", mode?: "range" | "mistake") => {
    if (!isQuran) return;
    if (mode) setMushafInteractionMode(mode);
    const isMobile = typeof window !== "undefined" && window.innerWidth < 1024;
    if (isMobile) {
      setMobilePanelOpen((prev) => (prev === target && !mode ? "none" : target));
      return;
    }
    setRightPanel((prev) => (prev === target && !mode ? "none" : target));
  };

  const handleFormSubmit = async (values: any) => {
    if (isSubmittingRef.current) return;
    if (!isSessionValid) {
      toast.error(
        `Sesi "${selectedSesiObj?.nama_sesi || ""}" tidak dijadwalkan pada tanggal ${selectedTanggal || "hari ini"}.`
      );
      return;
    }

    isSubmittingRef.current = true;
    try {
      let uploadedAudio: SetoranAudioUploadInput[] = [];
      const currentlyOnline =
        isOnline && (typeof navigator === "undefined" || navigator.onLine);
      if (pendingAudioClips.length > 0) {
        if (!currentlyOnline) {
          toast.warning(
            "Koneksi offline: rekaman audio tidak dapat diunggah saat ini dan tetap dipertahankan di perangkat. Sambungkan internet lalu simpan ulang, atau hapus lampiran audio untuk menyimpan setoran tanpa audio secara offline."
          );
          return;
        }
        if (!audioStorageConfigured) {
          toast.warning(
            "Penyimpanan audio server belum dikonfigurasi. Rekaman lokal tetap dipertahankan — hapus lampiran audio jika ingin menyimpan setoran tanpa audio."
          );
          return;
        }
        setIsUploadingAudio(true);
        try {
          uploadedAudio = await Promise.all(
            pendingAudioClips.map((clip) =>
              setoranService.uploadAudioBlob(clip.blob, clip.fileName, clip.durationSec)
            )
          );
        } catch (err) {
          if (isOfflineOrNetworkError(err)) {
            toast.error(
              "Koneksi terputus saat mengunggah rekaman audio. Rekaman lokal tetap dipertahankan — silakan coba lagi saat online."
            );
          } else {
            toast.error(getErrorMessage(err, "Gagal mengunggah rekaman audio setoran"));
          }
          return;
        } finally {
          setIsUploadingAudio(false);
        }
      }

      let payload: SetoranPayload;
      try {
        payload = buildPayload(
          { ...values, taqwim },
          mushafSelection,
          hasRubrik,
          {
            jenisKonten,
            kesalahanAyat: isQuran ? mistakes : undefined,
            audioRecords: uploadedAudio,
            removeAudioIds: removedAudioIds,
          }
        );
      } catch (err) {
        toast.error(getErrorMessage(err, "Data setoran tidak valid"));
        return;
      }

      if (smartMode.mode === "edit" && smartMode.recordId) {
        const res = await updateSetoran(smartMode.recordId, payload);
        if (res.success) {
          sessionStorage.removeItem(DRAFT_STORAGE_KEY);
          sessionStorage.removeItem(MUSHAF_SELECTION_KEY);
          if (uploadedAudio.length > 0 || pendingAudioClips.length === 0) {
            setPendingAudioClips((prev) => {
              prev.forEach((c) => URL.revokeObjectURL(c.previewUrl));
              return [];
            });
          }
          setRemovedAudioIds([]);
          if (isVoiceEnabled) {
            voiceSetoran.notifySetoranSaved();
          }
          if (!res.offlineQueued) {
            smartMode.retryCheck();
          }
        }
        return;
      }

      const result = await addSetoran(payload);
      if (result.success) {
        sessionStorage.removeItem(DRAFT_STORAGE_KEY);
        sessionStorage.removeItem(MUSHAF_SELECTION_KEY);
        const shouldAdvance = pendingAdvanceRef.current && Boolean(nextSantri);
        pendingAdvanceRef.current = false;
        const shouldAutoRecordNext = pendingVoiceBatchRecordRef.current;
        pendingVoiceBatchRecordRef.current = false;

        if (isVoiceEnabled) {
          voiceSetoran.notifySetoranSaved();
        }

        const nextTargetSantriId =
          shouldAdvance && nextSantri
            ? nextSantri.id_santri
            : form.getValues("id_santri");
        resetFormFieldsForCreate(nextTargetSantriId);
        if (!result.offlineQueued) {
          smartMode.retryCheck();
        }
        if (shouldAdvance && nextSantri) {
          toast.info(`Beralih ke antrean berikutnya: ${nextSantri.nama_santri}`);
        }
        if (shouldAutoRecordNext && isVoiceEnabled) {
          void voiceSetoran.startVoiceCapture(true);
        }
      }
    } finally {
      pendingAdvanceRef.current = false;
      pendingVoiceBatchRecordRef.current = false;
      isSubmittingRef.current = false;
    }
  };

  const handleSubmitAndAdvance = () => {
    pendingAdvanceRef.current = true;
    const formEl = document.getElementById("setoran-workspace-form") as HTMLFormElement | null;
    formEl?.requestSubmit();
  };

  // Keyboard shortcut Ctrl/Cmd + Enter
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && activeTab === "setoran") {
        e.preventDefault();
        const formEl = document.getElementById("setoran-workspace-form") as HTMLFormElement | null;
        formEl?.requestSubmit();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeTab]);

  const steps: DriveStep[] = [
    {
      element: '[data-tour="setoran-tabs-nav"]',
      popover: {
        title: "Ruang Kerja Setoran Terpadu",
        description:
          "Beralih antara Input Setoran Harian (dengan Antrean Santri, Mushaf, dan Tahfidz AI) atau Ujian Tahfiz.",
        side: "bottom",
        align: "start",
      },
    },
    {
      element: '[data-tour="setoran-session-bar"]',
      popover: {
        title: "Bar Sesi & Panel Bantu",
        description:
          "Pilih sesi, kategori (Al-Quran, Hadits, Matan, dll), dan tanggal. Gunakan tombol Mushaf atau Tahfidz AI di sisi kanan.",
        side: "bottom",
        align: "center",
      },
    },
    {
      element: '[data-tour="setoran-form-card"]',
      popover: {
        title: "Formulir Adaptif",
        description:
          "Catat materi, jumlah kesalahan (taqwim), kesalahan per ayat, rubrik penilaian, hingga rekaman audio setoran.",
        side: "top",
        align: "center",
      },
    },
  ];

  const { restartTour } = useTour({
    tourKey: "tour_setoran",
    steps,
    userId: user?.id_user,
    autoStart: true,
    ready: !loading,
  });

  const isEditMode = smartMode.mode === "edit";
  const isSubmitting = loading || isUploadingAudio || smartMode.isChecking;
  const activeSurahIdForAi = watchSuratMulai ? getSurahNumberByName(watchSuratMulai) : null;

  return (
    <div className="w-full space-y-4">
      {!hideHeader && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground mb-0">
                Setoran Hafalan
              </h3>
              <ModeBadge mode={smartMode.mode} />
              <Button
                onClick={restartTour}
                variant="ghost"
                size="icon"
                className="h-6 w-6 text-muted-foreground hover:text-primary rounded-full"
                title="Mulai Panduan Setoran"
              >
                <HelpCircle className="h-4 w-4" />
              </Button>
            </div>
            <p className="text-sm text-muted-foreground mt-0.5 mb-0">
              Ruang kerja halaqah terpadu untuk menyimak antrean santri, mushaf, dan evaluasi bacaan.
            </p>
          </div>
        </div>
      )}

      {/* Navigasi Tab */}
      <div className="flex flex-wrap gap-2 border-b border-border pb-3" data-tour="setoran-tabs-nav">
        <Button
          variant={activeTab === "setoran" ? "default" : "outline"}
          size="sm"
          onClick={() => setActiveTab("setoran")}
          className="font-semibold flex items-center gap-2 h-9"
        >
          <ClipboardList className="h-4 w-4" />
          Setoran Harian
        </Button>
        <FeatureGate code="UJIAN">
          <Button
            variant={activeTab === "ujian" ? "default" : "outline"}
            size="sm"
            onClick={() => setActiveTab("ujian")}
            className="font-semibold flex items-center gap-2 h-9"
          >
            <FileText className="h-4 w-4" />
            Ujian Tahfiz
          </Button>
        </FeatureGate>
      </div>

      {activeTab === "setoran" ? (
        <div className="space-y-3">
          {/* ── Top Session Bar ── */}
          <div
            data-tour="setoran-session-bar"
            className="rounded-xl border border-border bg-card p-3 flex flex-col xl:flex-row xl:items-end justify-between gap-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 flex-1">
              {workspace?.halaqah_options && workspace.halaqah_options.length > 1 ? (
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Halaqah
                  </label>
                  <Select
                    value={selectedHalaqahId ? String(selectedHalaqahId) : "ALL"}
                    onValueChange={(v) =>
                      setSelectedHalaqahId(v === "ALL" ? null : Number(v))
                    }
                  >
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue placeholder="Semua Halaqah" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL" className="text-xs">
                        Semua Halaqah
                      </SelectItem>
                      {workspace.halaqah_options.map((h) => (
                        <SelectItem key={h.id_halaqah} value={String(h.id_halaqah)} className="text-xs">
                          {h.name_halaqah}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : null}

              <div className="space-y-1">
                <label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Sesi Halaqah
                </label>
                <Select
                  value={selectedSesiId ? String(selectedSesiId) : ""}
                  onValueChange={(v) => form.setValue("id_sesi", v ? Number(v) : undefined)}
                >
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue placeholder="Pilih sesi..." />
                  </SelectTrigger>
                  <SelectContent>
                    {filteredSesiList.map((s) => (
                      <SelectItem key={s.id_sesi} value={String(s.id_sesi)} className="text-xs">
                        {s.nama_sesi}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Kategori Setoran
                </label>
                <Select
                  value={selectedKategoriId ? String(selectedKategoriId) : ""}
                  onValueChange={(v) => form.setValue("id_kategori", Number(v))}
                >
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue placeholder="Pilih kategori..." />
                  </SelectTrigger>
                  <SelectContent>
                    {kategoriList.map((k) => (
                      <SelectItem key={k.id_kategori} value={String(k.id_kategori)} className="text-xs">
                        <div className="flex items-center gap-1.5">
                          <span>{k.nama_kategori}</span>
                          <Badge variant="secondary" className="text-[9px] px-1 py-0 h-4">
                            {getJenisKontenBadgeLabel(k.jenis_konten)}
                          </Badge>
                          {k.rubrik ? <ClipboardCheck className="h-3 w-3 text-primary" /> : null}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Tanggal Setoran
                </label>
                <Input
                  type="date"
                  value={selectedTanggal || ""}
                  onChange={(e) => form.setValue("tanggal_setoran", e.target.value)}
                  className="h-9 text-xs"
                />
              </div>
            </div>

            {/* Right Panel Toggles (Desktop) */}
            <div className="hidden lg:flex items-center gap-2 shrink-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 text-xs font-semibold gap-1.5"
                onClick={() => setWrapUpOpen(true)}
                title="Lihat Ringkasan & Rekap Tutup Sesi"
              >
                <UserCheck className="h-3.5 w-3.5" />
                Ringkasan Sesi
              </Button>
              <Button
                type="button"
                variant={rightPanel === "mushaf" ? "default" : "outline"}
                size="sm"
                className="h-9 text-xs font-semibold gap-1.5"
                disabled={!isQuran}
                title={!isQuran ? "Tersedia untuk kategori Al-Quran" : "Buka Panel Mushaf 15 Baris"}
                onClick={() => toggleRightPanel("mushaf")}
              >
                <BookOpen className="h-3.5 w-3.5" />
                Mushaf
              </Button>
              <FeatureGate code="AI_VERIFIKASI">
                <Button
                  type="button"
                  variant={rightPanel === "ai" ? "default" : "outline"}
                  size="sm"
                  className="h-9 text-xs font-semibold gap-1.5"
                  disabled={!isQuran}
                  title={!isQuran ? "Tersedia untuk kategori Al-Quran" : "Buka Panel Tahfidz AI"}
                  onClick={() => toggleRightPanel("ai")}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Tahfidz AI
                </Button>
              </FeatureGate>
            </div>
          </div>

          {/* ── Mobile Quick Strip (< 1024px) ── */}
          <div className="flex lg:hidden items-center gap-2 overflow-x-auto pb-0.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 text-xs gap-1.5 shrink-0"
              onClick={() => setMobileQueueOpen(true)}
            >
              <Users className="h-3.5 w-3.5 text-primary" />
              Antrean ({workspace?.summary.sudah_setor ?? 0}/{workspace?.summary.total_santri ?? 0})
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 text-xs gap-1.5 shrink-0"
              onClick={() => setWrapUpOpen(true)}
            >
              <UserCheck className="h-3.5 w-3.5" />
              Ringkasan
            </Button>
            <Button
              type="button"
              variant={mobilePanelOpen === "mushaf" ? "default" : "outline"}
              size="sm"
              className="h-8 text-xs gap-1.5 shrink-0"
              disabled={!isQuran}
              onClick={() => toggleRightPanel("mushaf")}
            >
              <BookOpen className="h-3.5 w-3.5" />
              Mushaf
            </Button>
            <FeatureGate code="AI_VERIFIKASI">
              <Button
                type="button"
                variant={mobilePanelOpen === "ai" ? "default" : "outline"}
                size="sm"
                className="h-8 text-xs gap-1.5 shrink-0"
                disabled={!isQuran}
                onClick={() => toggleRightPanel("ai")}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Tahfidz AI
              </Button>
            </FeatureGate>
          </div>

          {/* ── 3-Zone Split Workspace ── */}
          <div className="flex flex-col lg:flex-row gap-4 items-start">
            {/* Left: Collapsible Santri Queue (Desktop) */}
            <div className="hidden lg:block shrink-0">
              <SantriQueuePanel
                items={workspace?.items || []}
                summary={workspace?.summary}
                selectedSantriId={selectedSantriId || null}
                onSelectSantri={handleSelectSantriFromQueue}
                isLoading={workspaceQuery.isLoading}
                collapsed={queueCollapsed}
                onToggleCollapse={() => setQueueCollapsed((prev) => !prev)}
                canWriteAbsensi={canWriteAbsensi}
                onQuickAbsensi={handleQuickAbsensi}
                onBulkHadir={handleBulkHadirWorkspace}
                isAbsensiUpdating={isAbsensiUpdating}
              />
            </div>

            {/* Center: Voice Command Strip + Context Card + Unified SetoranFormCore */}
            <div className="flex-1 min-w-0 w-full space-y-3" data-tour="setoran-form-card">
              {isVoiceEnabled ? (
                <div className="space-y-2">
                  <VoiceCommandBar
                    variant="desktop"
                    voiceState={voiceSetoran.voiceState}
                    operationalMode={voiceSetoran.operationalMode}
                    onOperationalModeChange={voiceSetoran.setOperationalMode}
                    isRecording={voiceSetoran.recorder.isRecording}
                    isLocked={voiceSetoran.recorder.isLocked}
                    isNearLimit={voiceSetoran.recorder.isNearLimit}
                    elapsedMs={voiceSetoran.recorder.elapsedMs}
                    audioLevel={voiceSetoran.recorder.audioLevel}
                    batchQueueCount={voiceSetoran.batchQueue.length}
                    quickTextOpen={voiceSetoran.quickTextOpen}
                    onQuickTextOpenChange={voiceSetoran.setQuickTextOpen}
                    isOnline={isOnline}
                    onStartCapture={(locked) => void voiceSetoran.startVoiceCapture(locked)}
                    onStopCapture={voiceSetoran.stopVoiceCapture}
                    onCancel={voiceSetoran.cancelVoice}
                    onToggleLock={voiceSetoran.recorder.toggleLock}
                    onSubmitQuickText={voiceSetoran.parseQuickText}
                  />
                  <VoicePreviewStrip
                    voiceState={voiceSetoran.voiceState}
                    result={voiceSetoran.lastResult}
                    errorMessage={voiceSetoran.errorMessage}
                    dirtyGuard={voiceSetoran.dirtyGuard}
                    onSelectSantri={voiceSetoran.selectSantriCandidate}
                    onApplyWarningFix={voiceSetoran.applyWarningFix}
                    onUndo={voiceSetoran.undoLastApply}
                    onDiscard={voiceSetoran.discardPreview}
                    onRetryMic={() => void voiceSetoran.startVoiceCapture(false)}
                    onOpenQuickText={() => voiceSetoran.setQuickTextOpen(true)}
                    onOpenMushafMistakes={voiceSetoran.openMushafMistakes}
                    onConfirmDiscardAndSwitch={voiceSetoran.confirmDiscardAndSwitch}
                    onConfirmSaveDraftAndSwitch={voiceSetoran.confirmSaveDraftAndSwitch}
                    onCancelSwitch={voiceSetoran.cancelSwitch}
                  />
                  {voiceSetoran.operationalMode === "batch" ? (
                    <VoiceBatchReviewCard
                      result={voiceSetoran.lastResult}
                      santriName={selectedSantriContext?.nama_santri ?? null}
                      absensiStatus={selectedSantriContext?.absensi_status ?? null}
                      kategoriName={selectedKategoriObj?.nama_kategori ?? null}
                      isSubmitting={isSubmitting}
                      hasAmbiguity={Boolean(
                        voiceSetoran.lastResult?.ambiguities.some((a) => a.code === "SANTRI_AMBIGUOUS"),
                      )}
                      queue={voiceSetoran.batchQueue}
                      onSaveAndRecordNext={() => {
                        pendingAdvanceRef.current = true;
                        pendingVoiceBatchRecordRef.current = true;
                        const formEl = document.getElementById("setoran-workspace-form") as HTMLFormElement | null;
                        formEl?.requestSubmit();
                      }}
                      onQueueForLater={voiceSetoran.queueCurrentForLater}
                      onLoadQueuedItem={voiceSetoran.loadQueuedItem}
                      onRemoveQueuedItem={voiceSetoran.removeQueuedItem}
                    />
                  ) : null}
                </div>
              ) : null}

              <SantriContextCard
                santri={selectedSantriContext}
                jenisKonten={jenisKonten}
                onContinueFromLast={handleContinueFromLast}
                isEditMode={isEditMode}
                canWriteAbsensi={canWriteAbsensi}
                onQuickAbsensi={handleQuickAbsensi}
                isAbsensiUpdating={isAbsensiUpdating}
                onOpenKabarWali={(item) => setKabarWaliTarget(item)}
              />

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
                    santriName={selectedSantriContext?.nama_santri}
                    tanggal={selectedTanggal}
                    sesiName={selectedSesiObj?.nama_sesi}
                    isMultiJuz={smartMode.isMultiJuz}
                    multiJuzCount={smartMode.multiJuzCount}
                    onDismiss={() => setBannerDismissed(true)}
                  />
                )}
              {!smartMode.isChecking &&
                !smartMode.checkError &&
                smartMode.mode === "edit" &&
                aiHandoffPreserved && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200">
                    <span>Rentang dan catatan dari Tahfidz AI sedang dipertahankan.</span>
                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs bg-background"
                        onClick={applyExistingSetoranData}
                      >
                        Muat Data Sebelumnya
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

              <SetoranFormCore
                mode="workspace"
                formId="setoran-workspace-form"
                form={form}
                jenisKonten={jenisKonten}
                customFields={customFields}
                mushafSelection={mushafSelection}
                setMushafSelection={setMushafSelection}
                activeRubrik={activeRubrik}
                rubrikScores={rubrikScores}
                onRubrikScoresChange={setRubrikScores}
                taqwim={taqwim}
                onTaqwimChange={handleTaqwimChange}
                mistakes={mistakes}
                onMistakesChange={handleMistakesChange}
                setoranId={smartMode.recordId}
                existingAudio={existingAudio}
                removedAudioIds={removedAudioIds}
                onToggleRemoveExistingAudio={(idAudio) =>
                  setRemovedAudioIds((prev) =>
                    prev.includes(idAudio)
                      ? prev.filter((id) => id !== idAudio)
                      : [...prev, idAudio]
                  )
                }
                pendingAudioClips={pendingAudioClips}
                onAddPendingAudioClip={handleAddPendingAudioClip}
                onRemovePendingAudioClip={(id) =>
                  setPendingAudioClips((prev) => {
                    const target = prev.find((c) => c.id === id);
                    if (target) URL.revokeObjectURL(target.previewUrl);
                    return prev.filter((c) => c.id !== id);
                  })
                }
                audioStorageConfigured={audioStorageConfigured}
                isOffline={!isOnline}
                isSessionValid={isSessionValid}
                sesiName={selectedSesiObj?.nama_sesi}
                isEditMode={isEditMode}
                isSubmitting={isSubmitting}
                onSubmitForm={handleFormSubmit}
                onSubmitAndAdvance={handleSubmitAndAdvance}
                canAdvance={Boolean(nextSantri)}
                nextSantriName={nextSantri?.nama_santri}
                onOpenMushafRange={isQuran ? () => toggleRightPanel("mushaf", "range") : undefined}
                onOpenMushafMistakes={isQuran ? () => toggleRightPanel("mushaf", "mistake") : undefined}
                onOpenTahfidzAi={isQuran && isAiEnabled ? () => toggleRightPanel("ai") : undefined}
                userId={user?.id_user ?? null}
                voiceFieldHighlights={isVoiceEnabled ? voiceSetoran.fieldHighlights : undefined}
                voiceFlashActive={isVoiceEnabled ? voiceSetoran.flashActive : false}
              />

              {isVoiceEnabled ? (
                <VoiceCommandBar
                  variant="mobile"
                  voiceState={voiceSetoran.voiceState}
                  operationalMode={voiceSetoran.operationalMode}
                  onOperationalModeChange={voiceSetoran.setOperationalMode}
                  isRecording={voiceSetoran.recorder.isRecording}
                  isLocked={voiceSetoran.recorder.isLocked}
                  isNearLimit={voiceSetoran.recorder.isNearLimit}
                  elapsedMs={voiceSetoran.recorder.elapsedMs}
                  audioLevel={voiceSetoran.recorder.audioLevel}
                  batchQueueCount={voiceSetoran.batchQueue.length}
                  quickTextOpen={voiceSetoran.quickTextOpen}
                  onQuickTextOpenChange={voiceSetoran.setQuickTextOpen}
                  isOnline={isOnline}
                  onStartCapture={(locked) => void voiceSetoran.startVoiceCapture(locked)}
                  onStopCapture={voiceSetoran.stopVoiceCapture}
                  onCancel={voiceSetoran.cancelVoice}
                  onToggleLock={voiceSetoran.recorder.toggleLock}
                  onSubmitQuickText={voiceSetoran.parseQuickText}
                />
              ) : null}
            </div>

            {/* Right: Exclusive Mushaf / Tahfidz AI Panel (Desktop) */}
            {isQuran && rightPanel === "mushaf" ? (
              <div className="hidden lg:block shrink-0">
                <MushafPanel
                  initialPage={mushafInitialPage}
                  selection={mushafSelection}
                  onApplySelection={handleApplyMushafSelection}
                  interactionMode={mushafInteractionMode}
                  onInteractionModeChange={setMushafInteractionMode}
                  mistakes={mistakes}
                  onAddMistake={handleAddMistake}
                  onClose={() => setRightPanel("none")}
                />
              </div>
            ) : null}

            {isQuran && isAiEnabled && rightPanel === "ai" ? (
              <div className="hidden lg:block shrink-0">
                <TahfidzAiPanel
                  selectedSantriId={selectedSantriId || null}
                  hasManualRange={Boolean(activeSurahIdForAi && watchAyatMulai)}
                  initialSurahId={activeSurahIdForAi}
                  initialStartAyah={watchAyatMulai ?? null}
                  initialEndAyah={watchAyatSelesai ?? null}
                  audioStorageConfigured={audioStorageConfigured}
                  onApply={handleApplyAiPayload}
                  onClose={() => setRightPanel("none")}
                />
              </div>
            ) : null}
          </div>

          {/* ── Mobile Bottom Sheet: Antrean Santri ── */}
          <Sheet open={mobileQueueOpen} onOpenChange={setMobileQueueOpen}>
            <SheetContent side="bottom" className="h-[80vh] p-0 flex flex-col">
              <SheetHeader className="sr-only">
                <SheetTitle>Antrean Santri</SheetTitle>
              </SheetHeader>
              <SantriQueuePanel
                items={workspace?.items || []}
                summary={workspace?.summary}
                selectedSantriId={selectedSantriId || null}
                onSelectSantri={handleSelectSantriFromQueue}
                isLoading={workspaceQuery.isLoading}
                isSheetMode
                canWriteAbsensi={canWriteAbsensi}
                onQuickAbsensi={handleQuickAbsensi}
                onBulkHadir={handleBulkHadirWorkspace}
                isAbsensiUpdating={isAbsensiUpdating}
              />
            </SheetContent>
          </Sheet>

          {/* ── Mobile Full-Screen Drawer: Mushaf ── */}
          <Sheet
            open={mobilePanelOpen === "mushaf"}
            onOpenChange={(open) => !open && setMobilePanelOpen("none")}
          >
            <SheetContent side="right" className="w-full sm:max-w-lg p-0 flex flex-col">
              <SheetHeader className="sr-only">
                <SheetTitle>Panel Mushaf 15 Baris</SheetTitle>
              </SheetHeader>
              <MushafPanel
                initialPage={mushafInitialPage}
                selection={mushafSelection}
                onApplySelection={handleApplyMushafSelection}
                interactionMode={mushafInteractionMode}
                onInteractionModeChange={setMushafInteractionMode}
                mistakes={mistakes}
                onAddMistake={handleAddMistake}
                onClose={() => setMobilePanelOpen("none")}
                isDrawer
              />
            </SheetContent>
          </Sheet>

          {/* ── Mobile Full-Screen Drawer: Tahfidz AI ── */}
          <Sheet
            open={mobilePanelOpen === "ai"}
            onOpenChange={(open) => !open && setMobilePanelOpen("none")}
          >
            <SheetContent side="right" className="w-full sm:max-w-lg p-0 flex flex-col">
              <SheetHeader className="sr-only">
                <SheetTitle>Panel Tahfidz AI</SheetTitle>
              </SheetHeader>
              <TahfidzAiPanel
                selectedSantriId={selectedSantriId || null}
                hasManualRange={Boolean(activeSurahIdForAi && watchAyatMulai)}
                initialSurahId={activeSurahIdForAi}
                initialStartAyah={watchAyatMulai ?? null}
                initialEndAyah={watchAyatSelesai ?? null}
                audioStorageConfigured={audioStorageConfigured}
                onApply={handleApplyAiPayload}
                onClose={() => setMobilePanelOpen("none")}
                isDrawer
              />
            </SheetContent>
          </Sheet>

          {/* ── Kabar Wali Sheet ── */}
          <KabarWaliSheet
            open={Boolean(kabarWaliTarget)}
            onOpenChange={(open) => {
              if (!open) setKabarWaliTarget(null);
            }}
            target={kabarWaliTarget}
            jenisKonten={jenisKonten}
          />

          {/* ── Session Wrap-Up Sheet ── */}
          <SessionWrapUpSheet
            open={wrapUpOpen}
            onOpenChange={setWrapUpOpen}
            workspace={workspace}
            sesiName={selectedSesiObj?.nama_sesi}
            halaqahLabel={
              selectedHalaqahId
                ? workspace?.halaqah_options.find((h) => h.id_halaqah === selectedHalaqahId)?.name_halaqah
                : workspace?.halaqah_options.map((h) => h.name_halaqah).join(", ")
            }
            onSelectSantri={handleSelectSantriFromQueue}
            onOpenKabarWali={(item) => setKabarWaliTarget(item)}
          />
        </div>
      ) : (
        <FeatureGate
          code="UJIAN"
          fallback={
            <div className="p-8 text-center text-muted-foreground text-sm">
              Fitur ujian tidak diaktifkan untuk lembaga ini.
            </div>
          }
        >
          <Card>
            <CardHeader>
              <CardTitle>Evaluasi &amp; Ujian Tahfiz</CardTitle>
              <CardDescription>
                Form penilaian ujian santri tahfiz berdasarkan jadwal pelaksanaan aktif.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <DynamicExamForm
                santriList={santriList}
                sesiList={sesiList}
                onSuccess={() => {
                  setActiveTab("setoran");
                  fetchSantri();
                }}
              />
            </CardContent>
          </Card>
        </FeatureGate>
      )}
    </div>
  );
}
