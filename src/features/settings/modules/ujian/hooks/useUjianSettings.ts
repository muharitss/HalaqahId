import { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  type ExamTemplate,
  type ExamSchedule,
  type ExamMode,
  normalizeInputSchema,
  ujianService,
} from "@/features/setoran/api/ujian-api";
import { rubrikService } from "@/features/rubrik/api";
import type { RubrikTemplate } from "@/features/rubrik/types";
import { halaqahManagementService } from "@/features/halaqah/api/halaqahManagementService";
import { toast } from "sonner";
import { addDays, format, parseISO, startOfMonth, endOfMonth, startOfWeek, endOfWeek } from "date-fns";
import {
  DEFAULT_PREDIKAT_RULES,
  buildFormulaContext,
  evaluateFormula,
  resolvePredikat,
  validateFormulaSyntax,
  validateFormulaVariables,
  type PredikatRule,
  type SchemaField,
} from "../utils/evaluateFormula";
import {
  parseUjianTabParam,
  type UjianSettingsTab,
} from "../utils/ujianPreviewUtils";

export type { SchemaField, PredikatRule };

export function useUjianSettings() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();

  const activeTab: UjianSettingsTab = parseUjianTabParam(searchParams.get("tab"));
  const setActiveTab = useCallback(
    (tab: UjianSettingsTab) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (tab === "templates") {
            next.delete("tab");
          } else {
            next.set("tab", tab);
          }
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );
  const [isCreating, setIsCreating] = useState(false);
  const [editingTemplateId, setEditingTemplateId] = useState<number | null>(null);
  const [isEditingLockedTemplate, setIsEditingLockedTemplate] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<ExamTemplate | null>(null);

  // Form State Template
  const [tipeUjian, setTipeUjianState] = useState<"PEKANAN" | "BULANAN" | "HARIAN" | "KUSTOM">("KUSTOM");
  const [metodePenilaian, setMetodePenilaian] = useState<"FORMULA" | "RUBRIK">("FORMULA");
  const [selectedRubrikId, setSelectedRubrikId] = useState<number | null>(null);
  const [kkm, setKkm] = useState<number>(70);
  const [predikatRules, setPredikatRules] = useState<PredikatRule[]>(DEFAULT_PREDIKAT_RULES);
  const [deskripsi, setDeskripsi] = useState("");
  const [filterJenisKategori, setFilterJenisKategori] = useState<string[]>([]);
  const [soalAcakTanpaDetail, setSoalAcakTanpaDetail] = useState(false);

  const setTipeUjian = (val: "PEKANAN" | "BULANAN" | "HARIAN" | "KUSTOM") => {
    setTipeUjianState(val);
    if (val === "BULANAN") {
      setSoalAcakTanpaDetail(true);
    }
  };

  const [namaUjian, setNamaUjian] = useState("");
  const [examMode, setExamMode] = useState<ExamMode>("MULTI_SOAL");
  const [jumlahSoal, setJumlahSoal] = useState(3);
  const [formulaExpression, setFormulaExpression] = useState(
    "100 - (total_salah_jali * 5) - (total_salah_khafi * 2)",
  );
  const [schemaFields, setSchemaFields] = useState<SchemaField[]>([
    { key: "salah_jali", label: "Salah Jali", type: "COUNTER", min: 0, default: 0, isKeyUnlocked: false },
    { key: "salah_khafi", label: "Salah Khafi", type: "COUNTER", min: 0, default: 0, isKeyUnlocked: false },
    { key: "catatan", label: "Catatan Soal", type: "TEXTAREA", isKeyUnlocked: false },
  ]);

  // Simulator State
  const [simQuestions, setSimQuestions] = useState<Array<Record<string, any>>>([]);
  const [simActiveQuestionIdx, setSimActiveQuestionIdx] = useState(0);
  const [simRubrikValues, setSimRubrikValues] = useState<Record<number, number>>({});

  // Calendar State
  const [currentMonth, setCurrentMonth] = useState<Date>(new Date());
  const [isJadwalModalOpen, setIsJadwalModalOpen] = useState(false);
  const [isEditJadwalOpen, setIsEditJadwalOpen] = useState(false);
  const [selectedSchedule, setSelectedSchedule] = useState<ExamSchedule | null>(null);

  // Form State Jadwal
  const [jadwalTitle, setJadwalTitle] = useState("");
  const [jadwalTemplateId, setJadwalTemplateId] = useState<string>("");
  const [jadwalDate, setJadwalDate] = useState("");
  const [periodeStart, setPeriodeStart] = useState("");
  const [periodeEnd, setPeriodeEnd] = useState("");
  const [jadwalStatus, setJadwalStatus] = useState<"DRAFT" | "AKTIF" | "SELESAI" | "DIBATALKAN">("DRAFT");
  const [jadwalNotes, setJadwalNotes] = useState("");
  const [targetHalaqahIds, setTargetHalaqahIds] = useState<number[]>([]);

  // Queries
  const {
    data: templates = [],
    isLoading: isLoadingTemplates,
    error: errorTemplates,
  } = useQuery<ExamTemplate[]>({
    queryKey: ["exam-templates"],
    queryFn: async () => {
      const res = await ujianService.getExamTemplates({ include_inactive: true });
      return (res.data || []) as ExamTemplate[];
    },
  });

  const { data: rubrikList = [] } = useQuery<RubrikTemplate[]>({
    queryKey: ["rubrik-list-ujian"],
    queryFn: async () => {
      const res = await rubrikService.getAll("UJIAN");
      return res.data || [];
    },
  });

  const { data: halaqahList = [] } = useQuery({
    queryKey: ["halaqah-list-ujian"],
    queryFn: async () => {
      return (await halaqahManagementService.getAllHalaqah()) || [];
    },
  });

  const { data: schedules = [], isLoading: isLoadingSchedules } = useQuery<ExamSchedule[]>({
    queryKey: ["exam-schedules", currentMonth.toISOString()],
    queryFn: async () => {
      const start = startOfWeek(startOfMonth(currentMonth), { weekStartsOn: 1 }).toISOString();
      const end = endOfWeek(endOfMonth(currentMonth), { weekStartsOn: 1 }).toISOString();
      const res = await ujianService.getExamSchedules({ start_date: start, end_date: end });
      return (res.data || []) as ExamSchedule[];
    },
  });

  const selectedRubrik = useMemo(
    () => rubrikList.find((r) => r.id_rubrik === selectedRubrikId) || null,
    [rubrikList, selectedRubrikId],
  );

  useEffect(() => {
    if (!selectedRubrik?.kriteria) return;
    setSimRubrikValues((prev) => {
      const next: Record<number, number> = {};
      for (const k of selectedRubrik.kriteria) {
        next[k.id_kriteria] = prev[k.id_kriteria] ?? Math.round((k.skala_min + k.skala_max) / 2);
      }
      return next;
    });
  }, [selectedRubrik]);

  const applyPresetPekanan = () => {
    setNamaUjian("Ujian Pekanan Hafalan");
    setTipeUjian("PEKANAN");
    setMetodePenilaian("FORMULA");
    setExamMode("SINGLE_PASS");
    setJumlahSoal(1);
    setFormulaExpression("100 - (jumlah_kesalahan * 2)");
    setFilterJenisKategori(["ZIYADAH", "TASMI", "BACAAN"]);
    setSoalAcakTanpaDetail(false);
    setKkm(70);
    setSchemaFields([
      { key: "jumlah_kesalahan", label: "Jumlah Kesalahan", type: "COUNTER", min: 0, default: 0, isKeyUnlocked: false },
    ]);
  };

  const applyPresetBulanan = () => {
    setNamaUjian("Ujian Bulanan Hafalan");
    setTipeUjian("BULANAN");
    setMetodePenilaian("FORMULA");
    setExamMode("MULTI_SOAL");
    setJumlahSoal(5);
    setFormulaExpression("100 - (total_jumlah_kesalahan * 2)");
    setFilterJenisKategori(["ZIYADAH", "TASMI", "BACAAN"]);
    setSoalAcakTanpaDetail(true);
    setKkm(70);
    setSchemaFields([
      { key: "jumlah_kesalahan", label: "Jumlah Kesalahan", type: "COUNTER", min: 0, default: 0, isKeyUnlocked: false },
    ]);
  };

  const applyPresetTasmiRubrik = () => {
    setNamaUjian("Tasmi' Kenaikan Juz");
    setTipeUjian("KUSTOM");
    setMetodePenilaian("RUBRIK");
    setExamMode("SINGLE_PASS");
    setJumlahSoal(1);
    setSoalAcakTanpaDetail(false);
    setFilterJenisKategori(["ZIYADAH", "TASMI"]);
    setKkm(75);
    if (rubrikList.length > 0) {
      setSelectedRubrikId(rubrikList[0].id_rubrik);
    }
  };

  const resetForm = () => {
    setEditingTemplateId(null);
    setIsEditingLockedTemplate(false);
    setNamaUjian("");
    setDeskripsi("");
    setTipeUjian("KUSTOM");
    setMetodePenilaian("FORMULA");
    setSelectedRubrikId(null);
    setKkm(70);
    setPredikatRules(DEFAULT_PREDIKAT_RULES);
    setFilterJenisKategori([]);
    setSoalAcakTanpaDetail(false);
    setExamMode("MULTI_SOAL");
    setJumlahSoal(3);
    setFormulaExpression("100 - (total_salah_jali * 5) - (total_salah_khafi * 2)");
    setSchemaFields([
      { key: "salah_jali", label: "Salah Jali", type: "COUNTER", min: 0, default: 0, isKeyUnlocked: false },
      { key: "salah_khafi", label: "Salah Khafi", type: "COUNTER", min: 0, default: 0, isKeyUnlocked: false },
      { key: "catatan", label: "Catatan Soal", type: "TEXTAREA", isKeyUnlocked: false },
    ]);
    setSimActiveQuestionIdx(0);
  };

  const loadTemplateIntoForm = (temp: ExamTemplate, asDuplicate: boolean) => {
    setEditingTemplateId(asDuplicate ? null : temp.id_template);
    setIsEditingLockedTemplate(!asDuplicate && (temp._count?.jadwal ?? 0) > 0);
    setNamaUjian(asDuplicate ? `${temp.nama_template} (Salinan)` : temp.nama_template);
    setDeskripsi(temp.deskripsi || "");
    setTipeUjianState(temp.tipe_ujian || "KUSTOM");
    setMetodePenilaian(temp.metode_penilaian || "FORMULA");
    setSelectedRubrikId(temp.id_rubrik ?? null);
    setExamMode(temp.jenis_ujian || "SINGLE_PASS");
    setJumlahSoal(temp.jumlah_soal || (temp.jenis_ujian === "MULTI_SOAL" ? 3 : 1));
    setSoalAcakTanpaDetail(Boolean(temp.soal_acak_tanpa_detail));
    setFilterJenisKategori(temp.filter_jenis_kategori || []);
    setKkm(temp.aturan_kelulusan?.kkm ?? 70);
    setPredikatRules(
      temp.aturan_kelulusan?.predikat_rules && temp.aturan_kelulusan.predikat_rules.length > 0
        ? temp.aturan_kelulusan.predikat_rules
        : DEFAULT_PREDIKAT_RULES,
    );
    setFormulaExpression(temp.formula_expression || "100 - (jumlah_kesalahan * 2)");
    const normSchema = normalizeInputSchema(temp.input_schema);
    setSchemaFields(
      normSchema.length > 0
        ? normSchema.map((f) => ({ ...f, isKeyUnlocked: false }))
        : [{ key: "jumlah_kesalahan", label: "Jumlah Kesalahan", type: "COUNTER", min: 0, default: 0, isKeyUnlocked: false }],
    );
    setSimActiveQuestionIdx(0);
    setIsCreating(true);
  };

  const handleEditTemplate = (temp: ExamTemplate) => loadTemplateIntoForm(temp, false);
  const handleDuplicateTemplate = (temp: ExamTemplate) => loadTemplateIntoForm(temp, true);

  // Mutations
  const createTemplateMutation = useMutation({
    mutationFn: (data: any) => ujianService.createExamTemplate(data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["exam-templates"] });
      toast.success("Templat ujian berhasil ditambahkan!");
      resetForm();
      setIsCreating(false);
    },
    onError: (err: Error) => toast.error(err.message || "Gagal menambahkan templat"),
  });

  const updateTemplateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) =>
      ujianService.updateExamTemplate(id, data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["exam-templates"] });
      toast.success("Templat ujian berhasil diperbarui!");
      resetForm();
      setIsCreating(false);
    },
    onError: (err: Error) => toast.error(err.message || "Gagal memperbarui templat"),
  });

  const toggleTemplateMutation = useMutation({
    mutationFn: (id: number) => ujianService.toggleExamTemplate(id),
    onSuccess: (res) => {
      void queryClient.invalidateQueries({ queryKey: ["exam-templates"] });
      toast.success(res.data?.is_aktif ? "Templat diaktifkan" : "Templat dinonaktifkan");
    },
    onError: (err: Error) => toast.error(err.message || "Gagal mengubah status templat"),
  });

  const deleteTemplateMutation = useMutation({
    mutationFn: (id: number) => ujianService.deleteExamTemplate(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["exam-templates"] });
      toast.success("Templat ujian berhasil dihapus!");
      setIsDeleteOpen(false);
      setSelectedTemplate(null);
    },
    onError: (err: Error) => toast.error(err.message || "Gagal menghapus templat"),
  });

  const createScheduleMutation = useMutation({
    mutationFn: (payload: any) => ujianService.createExamSchedule(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["exam-schedules"] });
      toast.success("Jadwal ujian berhasil dibuat!");
      setIsJadwalModalOpen(false);
      clearJadwalForm();
    },
    onError: (err: Error) => toast.error(err.message || "Gagal membuat jadwal ujian"),
  });

  const updateScheduleMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: any }) =>
      ujianService.updateExamSchedule(id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["exam-schedules"] });
      toast.success("Jadwal ujian berhasil diperbarui!");
      setIsEditJadwalOpen(false);
      setSelectedSchedule(null);
    },
    onError: (err: Error) => toast.error(err.message || "Gagal memperbarui jadwal"),
  });

  const deleteScheduleMutation = useMutation({
    mutationFn: (id: number) => ujianService.deleteExamSchedule(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["exam-schedules"] });
      toast.success("Jadwal ujian berhasil dihapus!");
      setIsEditJadwalOpen(false);
      setSelectedSchedule(null);
    },
    onError: (err: Error) => toast.error(err.message || "Gagal menghapus jadwal"),
  });

  const lockSnapshotMutation = useMutation({
    mutationFn: (id: number) => ujianService.lockSnapshot(id),
    onSuccess: (res: any) => {
      void queryClient.invalidateQueries({ queryKey: ["exam-schedules"] });
      void queryClient.invalidateQueries({ queryKey: ["exam-schedules-all"] });
      setSelectedSchedule((prev) => (prev ? { ...prev, is_snapshot_locked: true } : prev));
      toast.success(
        `Snapshot berhasil dikunci untuk ${res.data?.santri_count || 0} santri!`,
      );
    },
    onError: (err: Error) => toast.error(err.message || "Gagal mengunci snapshot materi"),
  });

  const clearJadwalForm = () => {
    setJadwalTitle("");
    setJadwalTemplateId("");
    setJadwalDate("");
    setPeriodeStart("");
    setPeriodeEnd("");
    setJadwalStatus("DRAFT");
    setJadwalNotes("");
    setTargetHalaqahIds([]);
  };

  const handleExamModeChange = (mode: ExamMode) => {
    setExamMode(mode);
    if (mode === "SINGLE_PASS") {
      setFormulaExpression("100 - (jumlah_kesalahan * 2)");
      setSchemaFields([
        { key: "jumlah_kesalahan", label: "Jumlah Kesalahan", type: "COUNTER", min: 0, default: 0, isKeyUnlocked: false },
      ]);
      setJumlahSoal(1);
    } else {
      setFormulaExpression("100 - (total_salah_jali * 5) - (total_salah_khafi * 2)");
      setSchemaFields([
        { key: "salah_jali", label: "Salah Jali", type: "COUNTER", min: 0, default: 0, isKeyUnlocked: false },
        { key: "salah_khafi", label: "Salah Khafi", type: "COUNTER", min: 0, default: 0, isKeyUnlocked: false },
        { key: "catatan", label: "Catatan Soal", type: "TEXTAREA", isKeyUnlocked: false },
      ]);
      setJumlahSoal(3);
    }
    setSimActiveQuestionIdx(0);
  };

  const handleOpenDelete = (temp: ExamTemplate) => {
    setSelectedTemplate(temp);
    setIsDeleteOpen(true);
  };

  const handleToggleTemplateActive = (temp: ExamTemplate) => {
    toggleTemplateMutation.mutate(temp.id_template);
  };

  const handleAddSchemaField = () => {
    setSchemaFields((prev) => [
      ...prev,
      { key: "", label: "", type: "COUNTER", min: 0, default: 0, isKeyUnlocked: false },
    ]);
  };

  const handleRemoveSchemaField = (index: number) => {
    setSchemaFields((prev) => prev.filter((_, i) => i !== index));
  };

  const handleFieldChange = (index: number, updatedField: Partial<SchemaField>) => {
    setSchemaFields((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], ...updatedField } as SchemaField;
      return updated;
    });
  };

  const normalizeSchemaKey = (value: string) =>
    value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9_]/g, "_")
      .replace(/_+/g, "_")
      .replace(/^_+|_+$/g, "");

  const handleLabelChange = (index: number, label: string) => {
    const field = schemaFields[index];
    if (field.isKeyUnlocked) handleFieldChange(index, { label });
    else handleFieldChange(index, { label, key: normalizeSchemaKey(label) });
  };

  const handleToggleKeyLock = (index: number) => {
    setSchemaFields((prev) => {
      const updated = [...prev];
      const field = updated[index];
      const nextUnlocked = !field.isKeyUnlocked;
      updated[index] = {
        ...field,
        isKeyUnlocked: nextUnlocked,
        key: nextUnlocked ? field.key : normalizeSchemaKey(field.label),
      };
      return updated;
    });
  };

  const handleKeyManualChange = (index: number, value: string) => {
    handleFieldChange(index, { key: normalizeSchemaKey(value) });
  };

  const handleInsertToken = (token: string) => {
    setFormulaExpression((prev) => {
      const cleanPrev = prev.trim();
      if (cleanPrev.length === 0) return token;
      const lastChar = cleanPrev[cleanPrev.length - 1];
      const isOperator = ["+", "-", "*", "/", "(", ")"].includes(token);
      const isLastCharOperator = ["+", "-", "*", "/", "(", ")"].includes(lastChar);
      if (isOperator || isLastCharOperator) return `${prev} ${token}`;
      return `${prev} - ${token}`;
    });
  };

  useEffect(() => {
    setSimQuestions((prev) =>
      Array.from({ length: jumlahSoal }, (_, qIdx) => {
        const existingQuestion = prev[qIdx] || {};
        const questionValues: Record<string, any> = {};
        schemaFields.forEach((field) => {
          if (field.key && field.type !== "TEXTAREA") {
            questionValues[field.key] =
              existingQuestion[field.key] !== undefined
                ? existingQuestion[field.key]
                : field.default !== undefined
                  ? field.default
                  : 0;
          }
        });
        return questionValues;
      }),
    );
    if (simActiveQuestionIdx >= jumlahSoal) setSimActiveQuestionIdx(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jumlahSoal, schemaFields]);

  const simContext = useMemo(
    () =>
      buildFormulaContext(
        examMode,
        simQuestions[0] || {},
        simQuestions.map((q) => ({ input_data: q })),
        schemaFields,
      ),
    [simQuestions, examMode, schemaFields],
  );

  const simulationResult = useMemo(() => {
    if (metodePenilaian === "RUBRIK") {
      if (!selectedRubrik?.kriteria || selectedRubrik.kriteria.length === 0) {
        return { success: false, result: 0, predikat: "-", isLulus: false, error: "Pilih rubrik UJIAN terlebih dahulu" };
      }
      const totalBobot = selectedRubrik.kriteria.reduce((s, k) => s + k.bobot, 0);
      if (Math.abs(totalBobot - 100) > 0.001) {
        return {
          success: false,
          result: 0,
          predikat: "-",
          isLulus: false,
          error: `Total bobot rubrik harus 100% (saat ini ${totalBobot}%)`,
        };
      }
      const weightedSum = selectedRubrik.kriteria.reduce((sum, k) => {
        const val = simRubrikValues[k.id_kriteria] ?? k.skala_min;
        const max = k.skala_max > 0 ? k.skala_max : 100;
        return sum + k.bobot * ((val / max) * 100);
      }, 0);
      const score = Math.round((weightedSum / totalBobot) * 100) / 100;
      return {
        success: true,
        result: score,
        predikat: resolvePredikat(score, { kkm, predikat_rules: predikatRules }),
        isLulus: score >= kkm,
        error: null,
      };
    }

    const syntax = validateFormulaSyntax(formulaExpression);
    if (!syntax.valid) {
      return { success: false, result: 0, predikat: "-", isLulus: false, error: syntax.error || "Rumus tidak valid" };
    }
    const vars = validateFormulaVariables(formulaExpression, examMode, schemaFields);
    if (!vars.valid) {
      return {
        success: false,
        result: 0,
        predikat: "-",
        isLulus: false,
        error: `Variabel tidak dikenal: ${vars.unknown.join(", ")}`,
      };
    }
    try {
      const value = evaluateFormula(formulaExpression, simContext);
      const normalizedValue = Math.max(0, Math.min(100, Math.round(value * 100) / 100));
      return {
        success: true,
        result: normalizedValue,
        predikat: resolvePredikat(normalizedValue, { kkm, predikat_rules: predikatRules }),
        isLulus: normalizedValue >= kkm,
        error: null,
      };
    } catch {
      return { success: false, result: 0, predikat: "-", isLulus: false, error: "Rumus tidak valid" };
    }
  }, [metodePenilaian, selectedRubrik, simRubrikValues, formulaExpression, examMode, schemaFields, simContext, kkm, predikatRules]);

  const handleSimQuestionValueChange = (qIndex: number, key: string, value: number) => {
    setSimQuestions((prev) => {
      const updated = [...prev];
      if (updated[qIndex]) updated[qIndex] = { ...updated[qIndex], [key]: value };
      return updated;
    });
  };

  const handleSimCounterDelta = (qIndex: number, key: string, delta: number, min = 0) => {
    const curVal = simQuestions[qIndex]?.[key] ?? 0;
    handleSimQuestionValueChange(qIndex, key, Math.max(min, curVal + delta));
  };

  const handleCreateTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaUjian.trim()) {
      toast.warning("Nama ujian tidak boleh kosong");
      return;
    }
    if (kkm < 0 || kkm > 100 || Number.isNaN(kkm)) {
      toast.warning("Nilai KKM harus antara 0 dan 100");
      return;
    }

    if (editingTemplateId && isEditingLockedTemplate) {
      updateTemplateMutation.mutate({
        id: editingTemplateId,
        data: {
          nama_template: namaUjian.trim(),
          deskripsi: deskripsi.trim() || undefined,
        },
      });
      return;
    }

    if (metodePenilaian === "RUBRIK") {
      if (!selectedRubrikId) {
        toast.warning("Pilih rubrik UJIAN terlebih dahulu");
        return;
      }
    } else {
      if (!formulaExpression.trim()) {
        toast.warning("Rumus penilaian tidak boleh kosong");
        return;
      }
      const invalidField = schemaFields.find((f) => !f.key.trim() || !f.label.trim());
      if (invalidField) {
        toast.warning("Harap isi semua key dan label kriteria input");
        return;
      }
      const keys = schemaFields.map((f) => f.key.trim());
      if (new Set(keys).size !== keys.length) {
        toast.warning("Setiap key variabel kriteria harus unik (tidak boleh duplikat)");
        return;
      }
      if (!simulationResult.success) {
        toast.warning(simulationResult.error || "Periksa rumus sebelum menyimpan");
        return;
      }
    }

    const payload = {
      nama_template: namaUjian.trim(),
      deskripsi: deskripsi.trim() || undefined,
      jenis_ujian: examMode,
      tipe_ujian: tipeUjian,
      metode_penilaian: metodePenilaian,
      id_rubrik: metodePenilaian === "RUBRIK" ? selectedRubrikId : null,
      filter_jenis_kategori: filterJenisKategori,
      jumlah_soal: jumlahSoal,
      soal_acak_tanpa_detail: soalAcakTanpaDetail,
      formula_expression: metodePenilaian === "FORMULA" ? formulaExpression : null,
      aturan_kelulusan: {
        kkm: Number(kkm),
        predikat_rules: predikatRules.map((r) => ({ min: Number(r.min), label: r.label.trim() })),
      },
      input_schema:
        metodePenilaian === "FORMULA"
          ? schemaFields.map(({ key, label, type, min, max, default: def }) => ({
              key,
              label,
              type,
              ...(min !== undefined && { min }),
              ...(max !== undefined && { max }),
              ...(def !== undefined && { default: def }),
            }))
          : [],
    };

    if (editingTemplateId) {
      updateTemplateMutation.mutate({ id: editingTemplateId, data: payload });
    } else {
      createTemplateMutation.mutate(payload);
    }
  };

  const handleDeleteTemplate = () => {
    if (selectedTemplate) deleteTemplateMutation.mutate(selectedTemplate.id_template);
  };

  const calendarDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(currentMonth), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(currentMonth), { weekStartsOn: 1 });
    const days: Date[] = [];
    let day = start;
    while (day <= end) {
      days.push(day);
      day = addDays(day, 1);
    }
    return days;
  }, [currentMonth]);

  const handleDayClick = (day: Date) => {
    setJadwalDate(format(day, "yyyy-MM-dd"));
    setPeriodeStart(format(startOfMonth(day), "yyyy-MM-dd"));
    setPeriodeEnd(format(endOfMonth(day), "yyyy-MM-dd"));
    setTargetHalaqahIds([]);
    setIsJadwalModalOpen(true);
  };

  const handleCreateJadwal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!jadwalTitle.trim() || !jadwalTemplateId || !jadwalDate || !periodeStart || !periodeEnd) {
      toast.warning("Lengkapi judul, templat, tanggal ujian, dan periode");
      return;
    }
    if (periodeStart > periodeEnd) {
      toast.warning("Periode awal tidak boleh melebihi periode akhir");
      return;
    }
    createScheduleMutation.mutate({
      id_template: Number(jadwalTemplateId),
      judul_jadwal: jadwalTitle.trim(),
      tanggal_ujian: jadwalDate,
      periode_start: periodeStart,
      periode_end: periodeEnd,
      status: jadwalStatus,
      target_halaqah_ids: targetHalaqahIds.length > 0 ? targetHalaqahIds : null,
      catatan: jadwalNotes,
    });
  };

  const handleScheduleClick = (schedule: ExamSchedule, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedSchedule(schedule);
    setJadwalTitle(schedule.judul_jadwal);
    setJadwalTemplateId(schedule.id_template.toString());
    setJadwalDate(format(parseISO(schedule.tanggal_ujian), "yyyy-MM-dd"));
    setPeriodeStart(format(parseISO(schedule.periode_start), "yyyy-MM-dd"));
    setPeriodeEnd(format(parseISO(schedule.periode_end), "yyyy-MM-dd"));
    setJadwalStatus(schedule.status);
    setJadwalNotes(schedule.catatan || "");
    setTargetHalaqahIds(schedule.target_halaqah_ids || []);
    setIsEditJadwalOpen(true);
  };

  const handleUpdateJadwal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSchedule) return;
    if (!jadwalTitle.trim() || !jadwalDate || !periodeStart || !periodeEnd) {
      toast.warning("Judul, tanggal ujian, dan periode wajib diisi");
      return;
    }
    if (periodeStart > periodeEnd) {
      toast.warning("Periode awal tidak boleh melebihi periode akhir");
      return;
    }
    const isLocked = Boolean(selectedSchedule.is_snapshot_locked || selectedSchedule.has_hasil);
    const payload = isLocked
      ? {
          judul_jadwal: jadwalTitle.trim(),
          status: jadwalStatus,
          catatan: jadwalNotes,
        }
      : {
          judul_jadwal: jadwalTitle.trim(),
          id_template: Number(jadwalTemplateId),
          tanggal_ujian: jadwalDate,
          periode_start: periodeStart,
          periode_end: periodeEnd,
          status: jadwalStatus,
          target_halaqah_ids: targetHalaqahIds.length > 0 ? targetHalaqahIds : null,
          catatan: jadwalNotes,
        };
    updateScheduleMutation.mutate({ id: selectedSchedule.id_jadwal, payload });
  };

  const handleDeleteJadwal = () => {
    if (selectedSchedule) deleteScheduleMutation.mutate(selectedSchedule.id_jadwal);
  };

  const handleLockSnapshot = () => {
    if (selectedSchedule) lockSnapshotMutation.mutate(selectedSchedule.id_jadwal);
  };

  const getTemplateDisplayName = (template: ExamTemplate) =>
    template.nama_template?.trim() || template.nama_ujian?.trim() || "Templat tanpa nama";

  return {
    navigate,
    activeTab,
    setActiveTab,
    isCreating,
    setIsCreating,
    editingTemplateId,
    isEditingLockedTemplate,
    isDeleteOpen,
    setIsDeleteOpen,
    selectedTemplate,
    setSelectedTemplate,
    tipeUjian,
    setTipeUjian,
    metodePenilaian,
    setMetodePenilaian,
    selectedRubrikId,
    setSelectedRubrikId,
    selectedRubrik,
    rubrikList,
    kkm,
    setKkm,
    predikatRules,
    setPredikatRules,
    deskripsi,
    setDeskripsi,
    filterJenisKategori,
    setFilterJenisKategori,
    soalAcakTanpaDetail,
    setSoalAcakTanpaDetail,
    namaUjian,
    setNamaUjian,
    examMode,
    setExamMode,
    jumlahSoal,
    setJumlahSoal,
    formulaExpression,
    setFormulaExpression,
    schemaFields,
    setSchemaFields,
    simQuestions,
    setSimQuestions,
    simActiveQuestionIdx,
    setSimActiveQuestionIdx,
    simRubrikValues,
    setSimRubrikValues,
    currentMonth,
    setCurrentMonth,
    isJadwalModalOpen,
    setIsJadwalModalOpen,
    isEditJadwalOpen,
    setIsEditJadwalOpen,
    selectedSchedule,
    setSelectedSchedule,
    jadwalTitle,
    setJadwalTitle,
    jadwalTemplateId,
    setJadwalTemplateId,
    jadwalDate,
    setJadwalDate,
    periodeStart,
    setPeriodeStart,
    periodeEnd,
    setPeriodeEnd,
    jadwalStatus,
    setJadwalStatus,
    jadwalNotes,
    setJadwalNotes,
    targetHalaqahIds,
    setTargetHalaqahIds,
    halaqahList,
    templates,
    isLoadingTemplates,
    errorTemplates,
    schedules,
    isLoadingSchedules,
    isCreatingTemplate: createTemplateMutation.isPending || updateTemplateMutation.isPending,
    isDeletingTemplate: deleteTemplateMutation.isPending,
    isCreatingSchedule: createScheduleMutation.isPending,
    isUpdatingSchedule: updateScheduleMutation.isPending,
    isDeletingSchedule: deleteScheduleMutation.isPending,
    isLockingSnapshot: lockSnapshotMutation.isPending,
    applyPresetPekanan,
    applyPresetBulanan,
    applyPresetTasmiRubrik,
    resetForm,
    clearJadwalForm,
    handleExamModeChange,
    handleOpenDelete,
    handleEditTemplate,
    handleDuplicateTemplate,
    handleToggleTemplateActive,
    handleAddSchemaField,
    handleRemoveSchemaField,
    handleFieldChange,
    handleLabelChange,
    handleToggleKeyLock,
    handleKeyManualChange,
    handleInsertToken,
    simContext,
    simulationResult,
    handleSimQuestionValueChange,
    handleSimCounterDelta,
    handleCreateTemplate,
    handleDeleteTemplate,
    calendarDays,
    handleDayClick,
    handleCreateJadwal,
    handleScheduleClick,
    handleUpdateJadwal,
    handleDeleteJadwal,
    handleLockSnapshot,
    getTemplateDisplayName,
  };
}
