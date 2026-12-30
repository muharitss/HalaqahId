"use client";

import { useState, useEffect, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  type AutoRangeResult,
  type ExamSchedule,
  type ExamTemplate,
  type SubmitExamResponse,
  type SubmitExamPayload,
  normalizeInputSchema,
  ujianService,
} from "../api/ujian-api";
import { surahNumberToName } from "@/utils/mushafUtils";
import { SURAH_AYAH_COUNTS } from "../utils/workspaceHelpers";
import { RubrikScoring } from "./RubrikScoring";

const ALL_SURAHS = Array.from({ length: 114 }, (_, i) => {
  const num = i + 1;
  return { number: num, name: surahNumberToName(num) };
});

import { type Santri } from "@/features/santri/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Check,
  AlertCircle,
  Plus,
  Minus,
  Calculator,
  GraduationCap,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  RefreshCw,
  MapPin,
  Calendar,
  Clock,
  Award,
} from "lucide-react";
import { toast } from "sonner";
import { format, parseISO } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import {
  buildFormulaContext,
  evaluateFormula,
} from "@/features/settings/modules/ujian/utils/evaluateFormula";


interface DynamicExamFormProps {
  santriList: Santri[];
  sesiList: Array<{ id_sesi: number; nama_sesi: string }>;
  onSuccess: () => void;
}

type ExamInputValue = string | number;

interface MultiSoalQuestion {
  nomor_soal: number;
  start_surat_id: number;
  start_ayat: number;
  end_surat_id: number;
  end_ayat: number;
  materi_soal: string;
  input_values: Record<string, ExamInputValue>;
}

interface HalaqahOption {
  id: number;
  name: string;
}

const getDefaultInputValue = (field: ExamTemplate["input_schema"][number]): ExamInputValue => {
  if (field.default !== undefined) return field.default;
  return field.type === "TEXTAREA" ? "" : 0;
};

const createInitialInputs = (template: ExamTemplate): Record<string, ExamInputValue> => {
  const schema = normalizeInputSchema(template.input_schema);
  return schema.reduce<Record<string, ExamInputValue>>((acc, field) => {
    acc[field.key] = getDefaultInputValue(field);
    return acc;
  }, {});
};

const toTemplateFromSchedule = (schedule?: ExamSchedule): ExamTemplate | null => {
  if (!schedule?.template) return null;

  return {
    id_template: schedule.id_template,
    id_sekolah: schedule.id_sekolah,
    nama_template: schedule.template.nama_template,
    nama_ujian: schedule.template.nama_template,
    jenis_ujian: schedule.template.jenis_ujian,
    exam_mode: schedule.template.jenis_ujian,
    tipe_ujian: schedule.template.tipe_ujian,
    metode_penilaian: schedule.template.metode_penilaian || "FORMULA",
    id_rubrik: schedule.template.id_rubrik,
    rubrik: schedule.template.rubrik,
    filter_jenis_kategori: schedule.template.filter_jenis_kategori,
    jumlah_soal: schedule.template.jumlah_soal,
    soal_acak_tanpa_detail: schedule.template.soal_acak_tanpa_detail,
    input_schema: normalizeInputSchema(schedule.template.input_schema),
    formula_expression: schedule.template.formula_expression || "",
    aturan_kelulusan: schedule.template.aturan_kelulusan,
    is_aktif: true,
  };
};

export function DynamicExamForm({ santriList, sesiList: _sesiList, onSuccess }: DynamicExamFormProps) {
  const queryClient = useQueryClient();
  const [selectedHalaqahId, setSelectedHalaqahId] = useState<number | null>(null);
  const [selectedSantriId, setSelectedSantriId] = useState<number | null>(null);
  const [selectedJadwalId, setSelectedJadwalId] = useState<number | null>(null);
  const [singlePassInputs, setSinglePassInputs] = useState<Record<string, ExamInputValue>>({});
  const [rubrikValues, setRubrikValues] = useState<Record<number, number>>({});
  const [multiSoalQuestions, setMultiSoalQuestions] = useState<MultiSoalQuestion[]>([]);
  const [activeQuestionIndex, setActiveQuestionIndex] = useState(0);
  const [catatanUjian, setCatatanUjian] = useState("");
  const [result, setResult] = useState<SubmitExamResponse | null>(null);
  const [loading, setLoading] = useState(false);

  const halaqahList = useMemo<HalaqahOption[]>(() => {
    const map = new Map<number, string>();

    santriList.forEach((santri) => {
      if (!santri.id_halaqah) return;
      map.set(
        santri.id_halaqah,
        santri.halaqah?.name_halaqah || `Halaqah ${santri.id_halaqah}`
      );
    });

    return Array.from(map, ([id, name]) => ({ id, name })).sort((a, b) =>
      a.name.localeCompare(b.name, "id")
    );
  }, [santriList]);

  useEffect(() => {
    if (selectedHalaqahId || halaqahList.length !== 1) return;
    setSelectedHalaqahId(halaqahList[0].id);
  }, [halaqahList, selectedHalaqahId]);

  const filteredSantriList = useMemo(() => {
    if (!selectedHalaqahId) return [];
    return santriList.filter((santri) => santri.id_halaqah === selectedHalaqahId);
  }, [santriList, selectedHalaqahId]);

  const { data: schedules = [], isLoading: loadingSchedules } = useQuery<ExamSchedule[]>({
    queryKey: ["exam-schedules-active"],
    queryFn: async () => {
      const res = await ujianService.getExamSchedules();
      return (res.data || []).filter((schedule) => schedule.status === "AKTIF");
    },
  });

  const selectedSchedule = useMemo(() => {
    return schedules.find((schedule) => schedule.id_jadwal === selectedJadwalId) || null;
  }, [schedules, selectedJadwalId]);

  const isExamToday = useMemo(() => {
    if (!selectedSchedule) return true;
    try {
      const todayStr = format(new Date(), "yyyy-MM-dd");
      const examDateStr = format(parseISO(selectedSchedule.tanggal_ujian), "yyyy-MM-dd");
      return todayStr === examDateStr;
    } catch {
      return true;
    }
  }, [selectedSchedule]);

  const template = useMemo(() => toTemplateFromSchedule(selectedSchedule || undefined), [selectedSchedule]);

  useEffect(() => {
    if (!selectedJadwalId) return;
    if (!schedules.some((schedule) => schedule.id_jadwal === selectedJadwalId)) {
      setSelectedJadwalId(null);
    }
  }, [schedules, selectedJadwalId]);



  // ── 5. QUERY AUTORANGE / SNAPSHOT STATISTICS ──
  const shouldFetchRange = !!selectedSantriId && !!selectedJadwalId && !!selectedSchedule;
  const { data: rangeData, isLoading: rangeLoading, refetch: refetchRange } = useQuery<AutoRangeResult>({
    queryKey: ["auto-range-exam", selectedSantriId, selectedJadwalId],
    queryFn: async () => {
      if (!selectedSantriId || !selectedJadwalId || !selectedSchedule) return { found: false };
      const res = await ujianService.getAutoRange(selectedSantriId, selectedJadwalId, {
        periode_start: selectedSchedule.periode_start,
        periode_end: selectedSchedule.periode_end,
      });
      return res.data as AutoRangeResult;
    },
    enabled: shouldFetchRange,
  });

  // ── 6. INITIALIZE GRADING FORMS WHEN TEMPLATE CHANGES ──
  useEffect(() => {
    if (!template) return;

    if (template.metode_penilaian === "RUBRIK" && template.rubrik?.kriteria) {
      const initialRubrik: Record<number, number> = {};
      template.rubrik.kriteria.forEach((k) => {
        initialRubrik[k.id_kriteria] = k.skala_min;
      });
      setRubrikValues(initialRubrik);
    }

    if (template.jenis_ujian === "SINGLE_PASS") {
      setSinglePassInputs(createInitialInputs(template));
    } else {
      // MULTI_SOAL
      const numQuestions = template.jumlah_soal || 3; // Default 3 questions
      const initialQuestions = Array.from({ length: numQuestions }, (_, i) => {
        return {
          nomor_soal: i + 1,
          start_surat_id: template.soal_acak_tanpa_detail ? 0 : 1,
          start_ayat: template.soal_acak_tanpa_detail ? 0 : 1,
          end_surat_id: template.soal_acak_tanpa_detail ? 0 : 1,
          end_ayat: template.soal_acak_tanpa_detail ? 0 : 7,
          materi_soal: template.soal_acak_tanpa_detail 
            ? `Pertanyaan Acak #${i + 1}` 
            : "Al-Fatihah Ayat 1 - 7",
          input_values: createInitialInputs(template),
        };
      });
      setMultiSoalQuestions(initialQuestions);
      setActiveQuestionIndex(0);
    }
    setResult(null);
  }, [template]);

  // ── 7. GRADING INPUT CHANGE HANDLERS ──
  const handleSinglePassChange = (key: string, value: any) => {
    setSinglePassInputs(prev => ({ ...prev, [key]: value }));
  };

  const handleSinglePassCounter = (key: string, delta: number, min = 0) => {
    const cur = Number(singlePassInputs[key]) || 0;
    handleSinglePassChange(key, Math.max(min, cur + delta));
  };

  const handleMultiSoalInputChange = (qIdx: number, key: string, value: any) => {
    setMultiSoalQuestions(prev => {
      const updated = [...prev];
      updated[qIdx] = {
        ...updated[qIdx],
        input_values: { ...updated[qIdx].input_values, [key]: value }
      };
      return updated;
    });
  };

  const handleMultiSoalCounter = (qIdx: number, key: string, delta: number, min = 0) => {
    const cur = Number(multiSoalQuestions[qIdx]?.input_values[key]) || 0;
    handleMultiSoalInputChange(qIdx, key, Math.max(min, cur + delta));
  };

  // ── 8. DYNAMIC REAL-TIME SCORE PREVIEW ──
  const previewScore = useMemo(() => {
    if (!template) return 0;

    if (template.metode_penilaian === "RUBRIK") {
      const kriteria = template.rubrik?.kriteria || [];
      if (kriteria.length === 0) return 0;
      let weightedNormalizedSum = 0;
      let totalWeight = 0;
      for (const k of kriteria) {
        const val = rubrikValues[k.id_kriteria] ?? k.skala_min;
        const weight = k.bobot > 0 ? k.bobot : 1;
        const maxScale = k.skala_max > 0 ? k.skala_max : 100;
        const normalized = (val / maxScale) * 100;
        weightedNormalizedSum += normalized * weight;
        totalWeight += weight;
      }
      const pct = totalWeight > 0 ? weightedNormalizedSum / totalWeight : 0;
      return Math.round(pct * 100) / 100;
    }

    if (!template.formula_expression) return 0;

    const context = buildFormulaContext(
      template.jenis_ujian,
      singlePassInputs,
      multiSoalQuestions.map((q) => ({ input_data: q.input_values })),
      normalizeInputSchema(template.input_schema),
    );

    try {
      const rawResult = evaluateFormula(template.formula_expression, context);
      return Math.max(0, Math.min(100, Math.round(rawResult * 100) / 100));
    } catch {
      return 0;
    }
  }, [template, singlePassInputs, multiSoalQuestions, rubrikValues]);

  // ── 9. SUBMIT RESULT ──
  const handleSubmit = async () => {
    if (!selectedJadwalId || !selectedSantriId) {
      toast.error("Silakan lengkapi pemilihan santri dan jadwal terlebih dahulu");
      return;
    }

    if (
      template &&
      template.metode_penilaian !== "RUBRIK" &&
      template.jenis_ujian !== "SINGLE_PASS" &&
      !template.soal_acak_tanpa_detail
    ) {
      const invalidQuestion = multiSoalQuestions.find((q) => {
        const startMax = SURAH_AYAH_COUNTS[q.start_surat_id - 1] ?? 286;
        const endMax = SURAH_AYAH_COUNTS[q.end_surat_id - 1] ?? 286;
        if (q.start_ayat < 1 || q.start_ayat > startMax) return true;
        if (q.end_ayat < 1 || q.end_ayat > endMax) return true;
        if (q.start_surat_id > q.end_surat_id) return true;
        if (q.start_surat_id === q.end_surat_id && q.start_ayat > q.end_ayat) return true;
        return false;
      });
      if (invalidQuestion) {
        const startMax = SURAH_AYAH_COUNTS[invalidQuestion.start_surat_id - 1] ?? 286;
        const endMax = SURAH_AYAH_COUNTS[invalidQuestion.end_surat_id - 1] ?? 286;
        toast.error(
          `Soal #${invalidQuestion.nomor_soal}: Rentang surah/ayat tidak valid (ayat awal maks ${startMax}, ayat akhir maks ${endMax})`
        );
        return;
      }
    }

    setLoading(true);
    try {
      const payload: SubmitExamPayload = {
        id_jadwal: selectedJadwalId,
        id_santri: selectedSantriId,
        catatan: catatanUjian || undefined,
        tipe_percobaan: "UTAMA",
        nilai_kriteria:
          template?.metode_penilaian === "RUBRIK"
            ? (template.rubrik?.kriteria || []).map((k) => ({
                id_kriteria: k.id_kriteria,
                nilai: rubrikValues[k.id_kriteria] ?? k.skala_min,
              }))
            : undefined,
        input_data:
          template?.metode_penilaian !== "RUBRIK" && template?.jenis_ujian === "SINGLE_PASS"
            ? singlePassInputs
            : undefined,
        questions:
          template?.metode_penilaian !== "RUBRIK" && template?.jenis_ujian !== "SINGLE_PASS"
            ? multiSoalQuestions.map((q) => ({
                nomor_soal: q.nomor_soal,
                deskripsi_soal: q.materi_soal,
                start_surat_id: template?.soal_acak_tanpa_detail ? undefined : q.start_surat_id,
                start_ayat: template?.soal_acak_tanpa_detail ? undefined : q.start_ayat,
                end_surat_id: template?.soal_acak_tanpa_detail ? undefined : q.end_surat_id,
                end_ayat: template?.soal_acak_tanpa_detail ? undefined : q.end_ayat,
                input_data: q.input_values,
              }))
            : undefined,
      };

      const res = await ujianService.submitExam(payload);
      if (res.success && res.data) {
        setResult(res.data);
        void queryClient.invalidateQueries({ queryKey: ["exam-report"] });
        void queryClient.invalidateQueries({ queryKey: ["santri-ujian-history"] });
        toast.success("Ujian berhasil diselesaikan dan disimpan!");
      } else {
        toast.error(res.message || "Gagal menyimpan hasil ujian");
      }
    } catch (err: any) {
      toast.error(err.message || "Terjadi kesalahan saat menyimpan");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setResult(null);
    setSelectedSantriId(null);
    setSelectedJadwalId(null);
    setCatatanUjian("");
    onSuccess();
  };

  // ── 10. RENDER RESULTS VIEW ──
  if (result) {
    return (
      <Card className="border-2 border-emerald-500/20 shadow-xl overflow-hidden animate-in zoom-in-95 duration-300">
        <div className="bg-emerald-500/5 p-8 text-center space-y-3 border-b">
          <GraduationCap className="h-16 w-16 mx-auto text-emerald-500 animate-bounce" />
          <CardTitle className="text-2xl font-black text-foreground">Hasil Evaluasi Ujian</CardTitle>
          <CardDescription className="text-muted-foreground text-sm">
            Ujian selesai dinilai secara otomatis oleh Grading Engine.
          </CardDescription>
        </div>
        <CardContent className="p-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-background rounded-xl p-5 border text-center space-y-1 shadow-sm">
              <span className="text-xs text-muted-foreground uppercase font-bold tracking-wider">Nilai Akhir</span>
              <p className="text-4xl font-extrabold text-primary">{result.nilai_akhir}</p>
            </div>
            <div className="bg-background rounded-xl p-5 border text-center space-y-1 shadow-sm">
              <span className="text-xs text-muted-foreground uppercase font-bold tracking-wider">Predikat</span>
              <p className="text-2xl font-black text-emerald-600">{result.predikat}</p>
            </div>
            <div className="bg-background rounded-xl p-5 border text-center space-y-1 shadow-sm">
              <span className="text-xs text-muted-foreground uppercase font-bold tracking-wider">Hasil Kelulusan</span>
              <p className={`text-2xl font-black ${result.is_lulus ? "text-green-600" : "text-destructive"}`}>
                {result.is_lulus ? "LULUS" : "TIDAK LULUS"}
              </p>
            </div>
          </div>

          {template?.metode_penilaian === "RUBRIK" && template.rubrik?.kriteria && (
            <div className="bg-background rounded-xl p-5 border space-y-3 shadow-xs">
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Check className="h-4 w-4 text-primary" /> Rincian Nilai Rubrik Penilaian ({template.rubrik.nama})
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                {template.rubrik.kriteria.map((k) => (
                  <div key={k.id_kriteria} className="p-3 rounded-lg bg-muted/20 border text-xs flex justify-between items-center">
                    <div>
                      <p className="font-semibold text-foreground">{k.nama}</p>
                      <p className="text-[10px] text-muted-foreground">Bobot: {k.bobot}%</p>
                    </div>
                    <span className="text-base font-extrabold text-primary ml-2">
                      {rubrikValues[k.id_kriteria] ?? k.skala_min}
                      <span className="text-[10px] text-muted-foreground font-normal"> / {k.skala_max}</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="bg-muted/30 rounded-xl p-5 space-y-2 border border-dashed text-xs">
            <h4 className="font-bold text-sm text-foreground flex items-center gap-2">
              <Check className="h-4 w-4 text-emerald-500" /> Hasil Penilaian Sistem
            </h4>
            <p className="text-muted-foreground leading-relaxed">
              Hasil Ujian atas nama santri terpilih telah disimpan dan diverifikasi. Laporan dan statistik perkembangan hafalan santri akan otomatis diperbarui mengacu pada data snapshot yang terkunci pada ujian ini.
            </p>
          </div>
          <div className="flex gap-4">
            <Button onClick={handleReset} className="w-full h-11 font-bold">
              Kembali ke Menu Utama
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* ── ALUR SELEKSI: Halaqah -> Santri -> Jadwal ── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="space-y-1.5">
          <Label className="text-xs font-bold text-foreground">1. Pilih Halaqah</Label>
          <Select
            key={`halaqah-${halaqahList.length}`}
            value={selectedHalaqahId?.toString() || undefined}
            onValueChange={(val) => {
              setSelectedHalaqahId(Number(val));
              setSelectedSantriId(null);
              setSelectedJadwalId(null);
            }}
          >
            <SelectTrigger className="h-10 text-xs">
              <SelectValue placeholder="Pilih Halaqah" />
            </SelectTrigger>
            <SelectContent>
              {halaqahList.map((h) => (
                <SelectItem key={h.id} value={h.id.toString()}>{h.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-bold text-foreground">2. Pilih Santri</Label>
          <Select
            key={`santri-${selectedHalaqahId || 'none'}`}
            value={selectedSantriId?.toString() || undefined}
            onValueChange={(val) => {
              setSelectedSantriId(Number(val));
              setSelectedJadwalId(null);
            }}
            disabled={!selectedHalaqahId}
          >
            <SelectTrigger className="h-10 text-xs">
              <SelectValue placeholder={selectedHalaqahId ? "Pilih Santri" : "Pilih halaqah dahulu"} />
            </SelectTrigger>
            <SelectContent>
              {filteredSantriList.map((s) => (
                <SelectItem key={s.id_santri} value={s.id_santri.toString()}>{s.nama_santri}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-bold text-foreground">3. Pilih Jadwal Ujian</Label>
          <Select
            key={`jadwal-${selectedSantriId || 'none'}`}
            value={selectedJadwalId?.toString() || undefined}
            onValueChange={(val) => setSelectedJadwalId(Number(val))}
            disabled={!selectedSantriId || loadingSchedules}
          >
            <SelectTrigger className="h-10 text-xs">
              <SelectValue placeholder={selectedSantriId ? "Pilih Jadwal Ujian" : "Pilih santri dahulu"} />
            </SelectTrigger>
            <SelectContent>
              {schedules.map((s) => {
                const examDateStr = s.tanggal_ujian ? format(parseISO(s.tanggal_ujian), "dd/MM/yyyy") : "";
                return (
                  <SelectItem key={s.id_jadwal} value={s.id_jadwal.toString()}>
                    {s.judul_jadwal} {examDateStr ? `(${examDateStr})` : ""}
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* ── SCHEDULE DETAILS SUMMARY ── */}
      {selectedSchedule && (
        <div className="space-y-4">
          {!isExamToday && (
            <div className="bg-amber-50 border border-amber-200 text-amber-700 p-4 rounded-xl flex items-start gap-3 text-xs">
              <AlertCircle className="h-5 w-5 shrink-0 text-amber-500 mt-0.5" />
              <div>
                <p className="font-bold text-sm">Perhatian: Tanggal Pelaksanaan Ujian Berbeda</p>
                <p className="text-amber-600 mt-1">
                  Jadwal ujian ini dibuat untuk tanggal <strong>{format(parseISO(selectedSchedule.tanggal_ujian), "d MMMM yyyy", { locale: idLocale })}</strong>, sedangkan hari ini adalah tanggal <strong>{format(new Date(), "d MMMM yyyy", { locale: idLocale })}</strong>. Pastikan Anda menilai jadwal ujian yang tepat.
                </p>
              </div>
            </div>
          )}
          <Card className="bg-muted/15 border shadow-sm">
            <CardContent className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="space-y-2">
                <h3 className="font-extrabold text-foreground text-sm flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-primary" /> Detail Jadwal Ujian
                </h3>
                <div className="grid grid-cols-3 gap-2">
                  <span className="text-muted-foreground font-semibold">Ujian:</span>
                  <span className="col-span-2 font-bold text-foreground">{selectedSchedule.judul_jadwal}</span>
                  <span className="text-muted-foreground font-semibold">Tanggal:</span>
                  <span className="col-span-2 font-bold text-foreground">
                    {format(parseISO(selectedSchedule.tanggal_ujian), "d MMMM yyyy", { locale: idLocale })}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="font-extrabold text-foreground text-sm flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-primary" /> Periode Setoran Diuji
                </h3>
                <div className="grid grid-cols-3 gap-2">
                  <span className="text-muted-foreground font-semibold">Mulai:</span>
                  <span className="col-span-2 font-bold text-foreground">
                    {format(parseISO(selectedSchedule.periode_start), "d MMMM yyyy", { locale: idLocale })}
                  </span>
                  <span className="text-muted-foreground font-semibold">Selesai:</span>
                  <span className="col-span-2 font-bold text-foreground">
                    {format(parseISO(selectedSchedule.periode_end), "d MMMM yyyy", { locale: idLocale })}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ── AUTOCALCULATION RANGE DISPLAY ── */}
      {shouldFetchRange && (
        <div className={`rounded-xl border p-4 space-y-2.5 transition-all ${
          rangeData?.found ? "bg-emerald-500/5 border-emerald-200 dark:border-emerald-800" : "bg-muted/20 border-dashed"
        }`}>
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-primary" />
              Materi & Statistik Setoran Santri (Kalkulasi Otomatis / Snapshot)
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={() => refetchRange()}
              disabled={rangeLoading}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${rangeLoading ? "animate-spin" : ""}`} />
            </Button>
          </div>

          {rangeLoading ? (
            <div className="text-xs text-muted-foreground animate-pulse">Menghitung materi setoran santri...</div>
          ) : rangeData?.found ? (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-7 space-y-1">
                <span className="text-[10px] text-muted-foreground block font-bold uppercase">Rentang Ayat Hafalan:</span>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-extrabold text-foreground">
                    {rangeData.start_surat_id ? `${surahNumberToName(rangeData.start_surat_id)} Ayat ${rangeData.start_ayat}` : `Juz ${rangeData.start_juz}`}
                  </span>
                  <span className="text-muted-foreground font-black">→</span>
                  <span className="text-sm font-extrabold text-foreground">
                    {rangeData.end_surat_id ? `${surahNumberToName(rangeData.end_surat_id)} Ayat ${rangeData.end_ayat}` : `Juz ${rangeData.end_juz}`}
                  </span>
                </div>
              </div>
              <div className="md:col-span-5 grid grid-cols-3 gap-2 text-center text-[10px]">
                <div className="bg-background border rounded-lg p-2 flex flex-col justify-center items-center shadow-xs">
                  <span className="text-muted-foreground font-semibold">Total</span>
                  <span className="text-xs font-black text-foreground">{rangeData.total_halaman} Hlm</span>
                </div>
                <div className="bg-background border rounded-lg p-2 flex flex-col justify-center items-center shadow-xs">
                  <span className="text-muted-foreground font-semibold">Setoran</span>
                  <span className="text-xs font-black text-foreground">{rangeData.count_setoran}x</span>
                </div>
                <div className="bg-background border rounded-lg p-2 flex flex-col justify-center items-center shadow-xs">
                  <span className="text-muted-foreground font-semibold">Keaktifan</span>
                  <span className="text-xs font-black text-foreground">{rangeData.jumlah_hari_setor} Hari</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-xs text-muted-foreground italic leading-relaxed">
              {rangeData?.message || "Tidak ada setoran ditemukan pada periode jadwal ini. Sistem akan menonaktifkan kalkulasi otomatis untuk santri ini."}
            </div>
          )}
        </div>
      )}

      {/* ── EXAM GRADING FORM AREA ── */}
      {template && (
        <div className="space-y-6 animate-in fade-in duration-300">
          {template.metode_penilaian === "RUBRIK" ? (
            /* ── RUBRIK SCORING UI ── */
            <div className="space-y-4">
              <RubrikScoring
                rubrikId={template.id_rubrik || undefined}
                rubrikNama={template.rubrik?.nama}
                kriteria={template.rubrik?.kriteria || []}
                values={rubrikValues}
                onChange={setRubrikValues}
              />
            </div>
          ) : template.jenis_ujian === "SINGLE_PASS" ? (
            /* ── SINGLE_PASS UI ── */
            <Card className="border border-primary/10 shadow-sm overflow-hidden">
              <div className="bg-primary/5 px-6 py-3 border-b flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-primary" />
                  <span className="font-black text-primary text-sm tracking-wider uppercase">Penilaian Single Pass</span>
                </div>
                <Badge variant="outline" className="text-[9px] font-black uppercase">
                  KKM: {template.aturan_kelulusan?.kkm || 70}
                </Badge>
              </div>
              <CardContent className="p-8">
                <div className="flex flex-col items-center gap-6">
                  {template.input_schema.filter(f => f.type === "COUNTER").map((field) => {
                    const value = singlePassInputs[field.key] || 0;
                    return (
                      <div key={field.key} className="flex flex-col items-center gap-4">
                        <Label className="text-xs font-extrabold uppercase text-muted-foreground tracking-widest">{field.label}</Label>
                        <div className="flex items-center gap-6">
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="h-14 w-14 rounded-2xl text-lg shadow-sm border-2 hover:bg-destructive/5 hover:border-destructive"
                            onClick={() => handleSinglePassCounter(field.key, -1, field.min)}
                            disabled={value === 0}
                          >
                            <Minus className="h-5 w-5" />
                          </Button>

                          <div className="flex flex-col items-center">
                            <Input
                              type="number"
                              min={0}
                              value={value}
                              onChange={(e) => handleSinglePassChange(field.key, Math.max(0, Number(e.target.value) || 0))}
                              className="text-4xl font-black text-center h-20 w-32 border-2 rounded-2xl bg-background focus:border-primary"
                            />
                          </div>

                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="h-14 w-14 rounded-2xl text-lg shadow-sm border-2 hover:bg-primary/5 hover:border-primary"
                            onClick={() => handleSinglePassCounter(field.key, 1, field.min)}
                          >
                            <Plus className="h-5 w-5" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}

                  {/* Render non-counter fields if any */}
                  {template.input_schema.filter(f => f.type !== "COUNTER").map((field) => {
                    if (field.type === "SLIDER") {
                      const val = Number(singlePassInputs[field.key] ?? field.min ?? 0);
                      return (
                        <div key={field.key} className="w-full max-w-sm space-y-2 bg-muted/10 p-3 rounded-lg border">
                          <div className="flex justify-between items-center text-xs font-bold text-muted-foreground uppercase">
                            <Label>{field.label}</Label>
                            <span className="font-mono font-black text-primary">{val}</span>
                          </div>
                          <input
                            type="range"
                            min={field.min ?? 0}
                            max={field.max ?? 100}
                            value={val}
                            onChange={(e) => handleSinglePassChange(field.key, Number(e.target.value))}
                            className="w-full accent-primary h-1.5 bg-muted rounded appearance-none cursor-pointer"
                          />
                          <div className="flex justify-between text-[10px] text-muted-foreground">
                            <span>{field.min ?? 0}</span>
                            <span>{field.max ?? 100}</span>
                          </div>
                        </div>
                      );
                    }
                    if (field.type === "TEXTAREA") {
                      return (
                        <div key={field.key} className="w-full max-w-sm space-y-1.5 bg-muted/10 p-3 rounded-lg border">
                          <Label className="text-xs font-bold text-muted-foreground uppercase">{field.label}</Label>
                          <Textarea
                            placeholder={`Masukkan ${field.label.toLowerCase()}...`}
                            value={String(singlePassInputs[field.key] ?? "")}
                            onChange={(e) => handleSinglePassChange(field.key, e.target.value)}
                            rows={2}
                            className="text-xs resize-none bg-background"
                          />
                        </div>
                      );
                    }
                    const value = singlePassInputs[field.key] ?? 0;
                    return (
                      <div key={field.key} className="w-full max-w-sm space-y-1 bg-muted/10 p-3 rounded-lg border">
                        <Label className="text-xs font-bold text-muted-foreground uppercase">{field.label}</Label>
                        <Input
                          type="number"
                          min={field.min}
                          max={field.max}
                          value={value}
                          onChange={(e) => handleSinglePassChange(field.key, Number(e.target.value) || 0)}
                          className="h-9 font-bold bg-background text-center mt-1"
                        />
                      </div>
                    );
                  })}

                  {/* Live preview score bar */}
                  <div className="w-full max-w-sm border-t pt-4 border-dashed mt-2">
                    <div className="flex items-center justify-between text-xs mb-2">
                      <span className="text-muted-foreground font-semibold flex items-center gap-1">
                        <Award className="h-4.5 w-4.5 text-primary" /> Perkiraan Nilai:
                      </span>
                      <code className="text-primary font-mono font-bold text-sm bg-primary/5 border px-2 py-0.5 rounded">
                        {previewScore}
                      </code>
                    </div>
                    <div className="bg-muted rounded-full h-3 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          previewScore >= 90 ? "bg-emerald-500" :
                          previewScore >= (template.aturan_kelulusan?.kkm || 70) ? "bg-primary" :
                          previewScore >= 60 ? "bg-amber-500" : "bg-destructive"
                        }`}
                        style={{ width: `${previewScore}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[9px] text-muted-foreground mt-1.5 font-bold uppercase tracking-wider">
                      <span>0 (Rasib)</span>
                      <span className={previewScore >= (template.aturan_kelulusan?.kkm || 70) ? "text-primary font-extrabold" : "text-destructive font-extrabold"}>
                        {previewScore >= (template.aturan_kelulusan?.kkm || 70) ? "LULUS" : "TIDAK LULUS"}
                      </span>
                      <span>100 (Mumtaz)</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : (
            /* ── MULTI_SOAL UI ── */
            <div className="space-y-4">
              <Card className="border border-primary/10 shadow-sm relative overflow-hidden bg-card">
                <div className="bg-primary/5 px-6 py-3.5 flex justify-between items-center border-b">
                  <span className="font-black text-primary text-xs tracking-wider uppercase">
                    Soal Uji Ke-{activeQuestionIndex + 1} dari {multiSoalQuestions.length}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 px-2.5 text-xs font-semibold"
                      onClick={() => setActiveQuestionIndex(prev => Math.max(0, prev - 1))}
                      disabled={activeQuestionIndex === 0}
                    >
                      <ChevronLeft className="h-4 w-4 mr-1 inline" /> Prev
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 px-2.5 text-xs font-semibold"
                      onClick={() => setActiveQuestionIndex(prev => Math.min(multiSoalQuestions.length - 1, prev + 1))}
                      disabled={activeQuestionIndex === multiSoalQuestions.length - 1}
                    >
                      Next <ChevronRight className="h-4 w-4 ml-1 inline" />
                    </Button>
                  </div>
                </div>

                <CardContent className="p-5 space-y-5">
                  {!template.soal_acak_tanpa_detail ? (
                    <div className="space-y-3 bg-muted/10 p-4 rounded-xl border border-dashed">
                      <Label className="text-[10px] font-black uppercase tracking-wider text-primary">
                        Materi Uji Al-Quran (Ruang Lingkup Soal #{activeQuestionIndex + 1})
                      </Label>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        <div className="space-y-1">
                          <Label className="text-[10px] font-bold text-muted-foreground">Surah Mulai</Label>
                          <Select
                            value={multiSoalQuestions[activeQuestionIndex]?.start_surat_id?.toString() || "1"}
                            onValueChange={(val) => {
                              const surahNum = Number(val);
                              const maxAyat = SURAH_AYAH_COUNTS[surahNum - 1] ?? 7;
                              setMultiSoalQuestions(prev => {
                                const updated = [...prev];
                                const cur = updated[activeQuestionIndex];
                                const nextEndSurat = surahNum > cur.end_surat_id ? surahNum : cur.end_surat_id;
                                const nextStartAyat = Math.min(cur.start_ayat || 1, maxAyat);
                                const endMax = SURAH_AYAH_COUNTS[nextEndSurat - 1] ?? 7;
                                const nextEndAyat = Math.min(cur.end_ayat || Math.min(maxAyat, 7), endMax);
                                updated[activeQuestionIndex] = {
                                  ...cur,
                                  start_surat_id: surahNum,
                                  end_surat_id: nextEndSurat,
                                  start_ayat: nextStartAyat,
                                  end_ayat: nextEndAyat,
                                  materi_soal: `${surahNumberToName(surahNum)} ${nextStartAyat} → ${surahNumberToName(nextEndSurat)} ${nextEndAyat}`,
                                };
                                return updated;
                              });
                            }}
                          >
                            <SelectTrigger className="bg-background h-9 text-xs"><SelectValue placeholder="Pilih Surah" /></SelectTrigger>
                            <SelectContent className="max-h-[200px]">
                              {ALL_SURAHS.map((s) => (
                                <SelectItem key={s.number} value={s.number.toString()}>{s.number}. {s.name}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[10px] font-bold text-muted-foreground">
                            Ayat Mulai (maks {SURAH_AYAH_COUNTS[(multiSoalQuestions[activeQuestionIndex]?.start_surat_id || 1) - 1] ?? 7})
                          </Label>
                          <Input
                            type="number"
                            min={1}
                            max={SURAH_AYAH_COUNTS[(multiSoalQuestions[activeQuestionIndex]?.start_surat_id || 1) - 1] ?? 7}
                            value={multiSoalQuestions[activeQuestionIndex]?.start_ayat ?? 1}
                            onChange={(e) => {
                              const curSurat = multiSoalQuestions[activeQuestionIndex]?.start_surat_id || 1;
                              const maxAyat = SURAH_AYAH_COUNTS[curSurat - 1] ?? 7;
                              const val = Math.min(maxAyat, Math.max(1, Number(e.target.value) || 1));
                              setMultiSoalQuestions(prev => {
                                const updated = [...prev];
                                const cur = updated[activeQuestionIndex];
                                updated[activeQuestionIndex] = {
                                  ...cur,
                                  start_ayat: val,
                                  materi_soal: `${surahNumberToName(cur.start_surat_id)} ${val} → ${surahNumberToName(cur.end_surat_id)} ${cur.end_ayat}`,
                                };
                                return updated;
                              });
                            }}
                            className="bg-background font-bold text-center h-9 text-xs"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[10px] font-bold text-muted-foreground">Surah Selesai</Label>
                          <Select
                            value={multiSoalQuestions[activeQuestionIndex]?.end_surat_id?.toString() || "1"}
                            onValueChange={(val) => {
                              const surahNum = Number(val);
                              const maxAyat = SURAH_AYAH_COUNTS[surahNum - 1] ?? 7;
                              setMultiSoalQuestions(prev => {
                                const updated = [...prev];
                                const cur = updated[activeQuestionIndex];
                                const nextEndAyat = Math.min(cur.end_ayat || Math.min(maxAyat, 7), maxAyat);
                                updated[activeQuestionIndex] = {
                                  ...cur,
                                  end_surat_id: surahNum,
                                  end_ayat: nextEndAyat,
                                  materi_soal: `${surahNumberToName(cur.start_surat_id)} ${cur.start_ayat} → ${surahNumberToName(surahNum)} ${nextEndAyat}`,
                                };
                                return updated;
                              });
                            }}
                          >
                            <SelectTrigger className="bg-background h-9 text-xs"><SelectValue placeholder="Pilih Surah" /></SelectTrigger>
                            <SelectContent className="max-h-[200px]">
                              {ALL_SURAHS.map((s) => (
                                <SelectItem key={s.number} value={s.number.toString()}>{s.number}. {s.name}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[10px] font-bold text-muted-foreground">
                            Ayat Selesai (maks {SURAH_AYAH_COUNTS[(multiSoalQuestions[activeQuestionIndex]?.end_surat_id || 1) - 1] ?? 7})
                          </Label>
                          <Input
                            type="number"
                            min={1}
                            max={SURAH_AYAH_COUNTS[(multiSoalQuestions[activeQuestionIndex]?.end_surat_id || 1) - 1] ?? 7}
                            value={multiSoalQuestions[activeQuestionIndex]?.end_ayat ?? 7}
                            onChange={(e) => {
                              const curEndSurat = multiSoalQuestions[activeQuestionIndex]?.end_surat_id || 1;
                              const maxAyat = SURAH_AYAH_COUNTS[curEndSurat - 1] ?? 7;
                              const val = Math.min(maxAyat, Math.max(1, Number(e.target.value) || 1));
                              setMultiSoalQuestions(prev => {
                                const updated = [...prev];
                                const cur = updated[activeQuestionIndex];
                                updated[activeQuestionIndex] = {
                                  ...cur,
                                  end_ayat: val,
                                  materi_soal: `${surahNumberToName(cur.start_surat_id)} ${cur.start_ayat} → ${surahNumberToName(cur.end_surat_id)} ${val}`,
                                };
                                return updated;
                              });
                            }}
                            className="bg-background font-bold text-center h-9 text-xs"
                          />
                        </div>
                      </div>
                      <div className="text-[10px] text-muted-foreground font-semibold flex items-center gap-1.5 pt-1.5 border-t border-dashed">
                        <span>Hasil materi otomatis:</span>
                        <code className="bg-background border px-2 py-0.5 rounded font-mono text-primary font-bold">
                          {multiSoalQuestions[activeQuestionIndex]?.materi_soal}
                        </code>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-primary/5 border border-primary/10 rounded-xl p-4 flex items-center gap-3 text-xs">
                      <AlertCircle className="h-5 w-5 text-primary shrink-0 animate-pulse" />
                      <div className="space-y-0.5">
                        <span className="font-extrabold text-foreground block">Ujian Soal Acak (Ujian Bulanan)</span>
                        <span className="text-muted-foreground">Muhafiz menanyakan soal secara acak. Tidak perlu mencatat detail surat/ayat di sistem, cukup input hasil penilaian kesalahan di bawah ini.</span>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {template.input_schema.map((field: any) => {
                      const value = multiSoalQuestions[activeQuestionIndex]?.input_values[field.key];
                      if (field.type === "COUNTER") {
                        return (
                          <div key={field.key} className="space-y-2 bg-muted/20 p-4 rounded-xl border flex flex-col justify-between">
                            <Label className="font-bold text-xs text-muted-foreground uppercase tracking-wide">{field.label}</Label>
                            <div className="flex items-center justify-between mt-2">
                              <Button variant="outline" size="icon" type="button" className="h-9 w-9 rounded-lg shadow-sm" onClick={() => handleMultiSoalCounter(activeQuestionIndex, field.key, -1, field.min)}>
                                <Minus className="h-4.5 w-4.5" />
                              </Button>
                              <span className="text-xl font-black text-foreground w-10 text-center">{value ?? 0}</span>
                              <Button variant="outline" size="icon" type="button" className="h-9 w-9 rounded-lg shadow-sm" onClick={() => handleMultiSoalCounter(activeQuestionIndex, field.key, 1, field.min)}>
                                <Plus className="h-4.5 w-4.5" />
                              </Button>
                            </div>
                          </div>
                        );
                      }
                      if (field.type === "SLIDER") {
                        const sliderVal = Number(value ?? field.min ?? 0);
                        return (
                          <div key={field.key} className="space-y-2 bg-muted/20 p-4 rounded-xl border flex flex-col justify-between">
                            <div className="flex items-center justify-between">
                              <Label className="font-bold text-xs text-muted-foreground uppercase tracking-wide">{field.label}</Label>
                              <span className="text-sm font-black font-mono text-primary">{sliderVal}</span>
                            </div>
                            <input
                              type="range"
                              min={field.min ?? 0}
                              max={field.max ?? 100}
                              value={sliderVal}
                              onChange={(e) => handleMultiSoalInputChange(activeQuestionIndex, field.key, Number(e.target.value))}
                              className="w-full accent-primary h-1.5 bg-muted rounded appearance-none cursor-pointer"
                            />
                            <div className="flex justify-between text-[10px] text-muted-foreground">
                              <span>{field.min ?? 0}</span>
                              <span>{field.max ?? 100}</span>
                            </div>
                          </div>
                        );
                      }
                      if (field.type === "NUMBER") {
                        return (
                          <div key={field.key} className="space-y-2 bg-muted/20 p-4 rounded-xl border flex flex-col justify-between">
                            <Label className="font-bold text-xs text-muted-foreground uppercase tracking-wide" htmlFor={`field-${field.key}`}>{field.label}</Label>
                            <Input id={`field-${field.key}`} type="number" min={field.min ?? 0} max={field.max ?? 100} value={value ?? 0} onChange={(e) => handleMultiSoalInputChange(activeQuestionIndex, field.key, Number(e.target.value))} className="h-9 text-xs font-bold text-center bg-background" />
                          </div>
                        );
                      }
                      if (field.type === "TEXTAREA") {
                        return (
                          <div key={field.key} className="col-span-1 md:col-span-2 space-y-1">
                            <Label className="font-bold text-xs text-foreground">{field.label}</Label>
                            <Textarea placeholder={`Masukkan ${field.label.toLowerCase()}...`} value={value ?? ""} onChange={(e) => handleMultiSoalInputChange(activeQuestionIndex, field.key, e.target.value)} rows={2} className="text-xs resize-none" />
                          </div>
                        );
                      }
                      return null;
                    })}
                  </div>
                </CardContent>
              </Card>

              {/* Soal Keypad Selector */}
              <div className="flex flex-wrap gap-2 justify-center py-2">
                {multiSoalQuestions.map((_, index) => (
                  <Button
                    key={index}
                    variant={activeQuestionIndex === index ? "default" : "outline"}
                    size="sm"
                    onClick={() => setActiveQuestionIndex(index)}
                    className="w-9 h-9 font-bold rounded-lg shadow-sm text-xs"
                  >
                    {index + 1}
                  </Button>
                ))}
              </div>

              {/* Live Preview Score for Multi Soal */}
              <div className="bg-muted/15 border rounded-xl p-4 flex flex-col items-center gap-3 w-full">
                <div className="flex items-center justify-between text-xs w-full max-w-sm">
                  <span className="text-muted-foreground font-bold flex items-center gap-1 uppercase tracking-wider">
                    <Award className="h-4.5 w-4.5 text-primary" /> Nilai Akhir (Akumulasi):
                  </span>
                  <code className="text-primary font-mono font-bold text-sm bg-primary/5 border px-2 py-0.5 rounded">
                    {previewScore}
                  </code>
                </div>
                <div className="bg-muted rounded-full h-2.5 overflow-hidden w-full max-w-sm">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      previewScore >= 90 ? "bg-emerald-500" :
                      previewScore >= (template.aturan_kelulusan?.kkm || 70) ? "bg-primary" :
                      previewScore >= 60 ? "bg-amber-500" : "bg-destructive"
                    }`}
                    style={{ width: `${previewScore}%` }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Catatan Kesimpulan Penguji */}
          <div className="space-y-1.5 border-t pt-4">
            <Label htmlFor="exam-notes" className="font-bold text-xs text-foreground">
              Catatan Penguji / Kesimpulan Hasil Evaluasi
            </Label>
            <Textarea
              id="exam-notes"
              placeholder="Tulis catatan penutup atau saran bagi hafalan santri..."
              value={catatanUjian}
              onChange={(e) => setCatatanUjian(e.target.value)}
              rows={2}
              className="text-xs resize-none"
            />
          </div>

          <div className="flex flex-col md:flex-row items-center justify-between gap-4 border-t pt-6">
            <div className="flex items-start gap-2 text-muted-foreground italic text-[10px] max-w-md">
              <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0 text-primary" />
              <p className="leading-relaxed">
                Menyimpan hasil ujian akan mengunci nilai dan menduplikasi data setoran menjadi snapshot materi secara permanen.{" "}
                {template.metode_penilaian === "RUBRIK" ? (
                  <span>Metode: Rubrik Terbobot (KKM {template.aturan_kelulusan?.kkm ?? 70}).</span>
                ) : (
                  <span>Rumus: <code>{template.formula_expression}</code>.</span>
                )}
              </p>
            </div>
            <Button
              onClick={handleSubmit}
              disabled={loading || !selectedSantriId}
              className="w-full md:w-auto px-12 h-11 font-bold shadow-lg shadow-primary/20 flex items-center justify-center gap-2 text-xs"
            >
              <Calculator className="h-4 w-4" />
              {loading ? "Menghitung & Menyimpan..." : "Selesaikan & Hitung Nilai"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
