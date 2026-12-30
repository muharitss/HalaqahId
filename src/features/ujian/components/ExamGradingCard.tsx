import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle2,
  Loader2,
  Minus,
  Plus,
  RotateCcw,
  Save,
  ArrowRight,
  Lock,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RubrikScoring } from "@/features/setoran/components/RubrikScoring";
import { surahNumberToName } from "@/utils/mushafUtils";
import { SURAH_AYAH_COUNTS } from "@/features/setoran/utils/workspaceHelpers";
import {
  buildFormulaContext,
  evaluateFormula,
  resolvePredikat,
} from "@/features/settings/modules/ujian/utils/evaluateFormula";
import {
  normalizeInputSchema,
  ujianService,
  type AutoRangeResult,
  type ExamSchedule,
  type PesertaItem,
  type TipePercobaan,
} from "@/features/setoran/api/ujian-api";
import type { MushafSelection } from "@/features/setoran/types";
import { cn } from "@/lib/utils";

const ALL_SURAHS = Array.from({ length: 114 }, (_, i) => ({
  id: i + 1,
  name: surahNumberToName(i + 1),
  maxAyat: SURAH_AYAH_COUNTS[i] ?? 286,
}));

export interface QuestionDraft {
  nomor_soal: number;
  start_surat_id: number;
  start_ayat: number;
  end_surat_id: number;
  end_ayat: number;
  deskripsi_soal: string;
  input_data: Record<string, any>;
}

interface ExamGradingCardProps {
  schedule: ExamSchedule;
  peserta: PesertaItem;
  autoRange: AutoRangeResult | null;
  loadingRange: boolean;
  modeOverride?: "normal" | "remedial" | "revisi";
  canManage: boolean;
  roleBasePath: string;
  pendingMushafSelection: MushafSelection | null;
  onMushafSelectionConsumed: () => void;
  onActiveQuestionChange?: (idx: number) => void;
  onSaved: (opts: { advanceNext: boolean; affectedRaporCount?: number }) => void;
}

export function ExamGradingCard({
  schedule,
  peserta,
  autoRange,
  loadingRange,
  modeOverride = "normal",
  canManage,
  roleBasePath,
  pendingMushafSelection,
  onMushafSelectionConsumed,
  onActiveQuestionChange,
  onSaved,
}: ExamGradingCardProps) {
  const template = schedule.template;
  const metode = template?.metode_penilaian || "FORMULA";
  const jenis = template?.jenis_ujian || "SINGLE_PASS";
  const schemaFields = useMemo(
    () => normalizeInputSchema(template?.input_schema),
    [template?.input_schema],
  );
  const aturan = template?.aturan_kelulusan || {};
  const kkm = aturan.kkm !== undefined ? Number(aturan.kkm) : 70;
  const rubrikKriteria = useMemo(
    () => template?.rubrik?.kriteria || [],
    [template?.rubrik?.kriteria],
  );

  const hasilTerakhir = peserta.hasil_terakhir;
  const isLockedIjazah = Boolean(hasilTerakhir?.sudah_ijazah);
  const canRevise =
    Boolean(hasilTerakhir) &&
    !isLockedIjazah &&
    !hasilTerakhir?.has_remedial_child &&
    schedule.status !== "DIBATALKAN" &&
    (schedule.status === "AKTIF" || (schedule.status === "SELESAI" && canManage));

  const effectiveMode: "new" | "remedial" | "revisi" | "readonly" = useMemo(() => {
    if (isLockedIjazah) return "readonly";
    if (modeOverride === "revisi" && canRevise) return "revisi";
    if (modeOverride === "remedial" && hasilTerakhir && !hasilTerakhir.is_lulus) return "remedial";
    if (!hasilTerakhir) return "new";
    if (!hasilTerakhir.is_lulus && schedule.status === "AKTIF") return "remedial";
    return "readonly";
  }, [isLockedIjazah, modeOverride, canRevise, hasilTerakhir, schedule.status]);

  const [isRevisiMode, setIsRevisiMode] = useState(modeOverride === "revisi");
  const [tipePercobaan, setTipePercobaan] = useState<TipePercobaan>("UTAMA");
  const [alasanRevisi, setAlasanRevisi] = useState("");
  const [catatan, setCatatan] = useState("");
  const [singleInputs, setSingleInputs] = useState<Record<string, any>>({});
  const [rubrikValues, setRubrikValues] = useState<Record<number, number>>({});
  const [questions, setQuestions] = useState<QuestionDraft[]>([]);
  const [activeQuestionIdx, setActiveQuestionIdx] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const activeMode = isRevisiMode && canRevise ? "revisi" : effectiveMode;

  useEffect(() => {
    setIsRevisiMode(modeOverride === "revisi" && canRevise);
  }, [modeOverride, canRevise, peserta.id_santri, schedule.id_jadwal]);

  // Reset form fields cleanly when santri/schedule changes
  useEffect(() => {
    const defaultInputs: Record<string, any> = {};
    for (const f of schemaFields) {
      defaultInputs[f.key] = f.default !== undefined ? f.default : f.type === "TEXTAREA" ? "" : 0;
    }
    setSingleInputs(defaultInputs);

    const initRubrik: Record<number, number> = {};
    for (const k of rubrikKriteria) {
      initRubrik[k.id_kriteria] = k.skala_min;
    }
    setRubrikValues(initRubrik);

    const qCount = Math.max(1, template?.jumlah_soal || 3);
    const defaultSurat = autoRange?.start_surat_id || 1;
    const maxAyat = SURAH_AYAH_COUNTS[defaultSurat - 1] ?? 7;
    setQuestions(
      Array.from({ length: qCount }, (_, idx) => ({
        nomor_soal: idx + 1,
        start_surat_id: defaultSurat,
        start_ayat: 1,
        end_surat_id: defaultSurat,
        end_ayat: Math.min(maxAyat, 7),
        deskripsi_soal: "",
        input_data: { ...defaultInputs },
      })),
    );
    setActiveQuestionIdx(0);
    setCatatan("");
    setAlasanRevisi("");
    setTipePercobaan(
      hasilTerakhir && !hasilTerakhir.is_lulus ? "REMEDIAL" : "UTAMA",
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [peserta.id_santri, schedule.id_jadwal]);

  // Apply Mushaf selection into active MULTI_SOAL question
  useEffect(() => {
    if (!pendingMushafSelection) return;
    if (metode === "FORMULA" && jenis === "MULTI_SOAL" && !template?.soal_acak_tanpa_detail) {
      setQuestions((prev) =>
        prev.map((q, idx) =>
          idx === activeQuestionIdx
            ? {
                ...q,
                start_surat_id: pendingMushafSelection.startSurahNumber,
                start_ayat: pendingMushafSelection.startAyah,
                end_surat_id: pendingMushafSelection.endSurahNumber,
                end_ayat: pendingMushafSelection.endAyah,
              }
            : q,
        ),
      );
      toast.success(
        `Rentang diterapkan ke Soal #${activeQuestionIdx + 1}: ${pendingMushafSelection.startSurahName} ${pendingMushafSelection.startAyah} → ${pendingMushafSelection.endSurahName} ${pendingMushafSelection.endAyah}`,
      );
    }
    onMushafSelectionConsumed();
  }, [
    pendingMushafSelection,
    activeQuestionIdx,
    metode,
    jenis,
    template?.soal_acak_tanpa_detail,
    onMushafSelectionConsumed,
  ]);

  useEffect(() => {
    onActiveQuestionChange?.(activeQuestionIdx);
  }, [activeQuestionIdx, onActiveQuestionChange]);

  // Live score preview
  const liveScore = useMemo(() => {
    if (metode === "RUBRIK") {
      let weightedSum = 0;
      let totalBobot = 0;
      for (const k of rubrikKriteria) {
        const val = Number(rubrikValues[k.id_kriteria] ?? k.skala_min);
        const max = k.skala_max > 0 ? k.skala_max : 100;
        const normalized = Math.min(Math.max(val / max, 0), 1) * 100;
        weightedSum += normalized * (k.bobot > 0 ? k.bobot : 1);
        totalBobot += k.bobot > 0 ? k.bobot : 1;
      }
      return totalBobot > 0 ? Math.round((weightedSum / totalBobot) * 100) / 100 : 0;
    }

    const ctx = buildFormulaContext(
      jenis,
      singleInputs,
      questions.map((q) => ({ input_data: q.input_data })),
      schemaFields,
    );
    const raw = evaluateFormula(template?.formula_expression || "0", ctx);
    return Math.max(0, Math.min(100, Math.round(raw * 100) / 100));
  }, [metode, jenis, rubrikKriteria, rubrikValues, singleInputs, questions, schemaFields, template?.formula_expression]);

  const livePredikat = useMemo(() => resolvePredikat(liveScore, aturan), [liveScore, aturan]);
  const liveLulus = liveScore >= kkm;

  const snapshotDisplay = useMemo(() => {
    const src = autoRange || peserta.snapshot;
    if (!src) return null;
    const startName = src.start_surat_id ? surahNumberToName(src.start_surat_id) : null;
    const endName = src.end_surat_id ? surahNumberToName(src.end_surat_id) : null;
    if (startName && endName) {
      return `${startName} ${src.start_ayat ?? 1} → ${endName} ${src.end_ayat ?? 1}`;
    }
    if (src.start_juz || src.end_juz) {
      return `Juz ${src.start_juz ?? "-"} → Juz ${src.end_juz ?? "-"}`;
    }
    return "Belum ada setoran pada periode";
  }, [autoRange, peserta.snapshot]);

  const updateQuestionField = (idx: number, patch: Partial<QuestionDraft>) => {
    setQuestions((prev) => prev.map((q, i) => (i === idx ? { ...q, ...patch } : q)));
  };

  const updateQuestionInput = (idx: number, key: string, value: any) => {
    setQuestions((prev) =>
      prev.map((q, i) =>
        i === idx ? { ...q, input_data: { ...q.input_data, [key]: value } } : q,
      ),
    );
  };

  const validateQuestionsClient = (): string | null => {
    if (metode !== "FORMULA" || jenis !== "MULTI_SOAL" || template?.soal_acak_tanpa_detail) {
      return null;
    }
    for (const q of questions) {
      const sMax = SURAH_AYAH_COUNTS[q.start_surat_id - 1] ?? 286;
      const eMax = SURAH_AYAH_COUNTS[q.end_surat_id - 1] ?? 286;
      if (q.start_ayat < 1 || q.start_ayat > sMax) {
        return `Soal #${q.nomor_soal}: ayat awal harus 1–${sMax}`;
      }
      if (q.end_ayat < 1 || q.end_ayat > eMax) {
        return `Soal #${q.nomor_soal}: ayat akhir harus 1–${eMax}`;
      }
      if (
        q.start_surat_id > q.end_surat_id ||
        (q.start_surat_id === q.end_surat_id && q.start_ayat > q.end_ayat)
      ) {
        return `Soal #${q.nomor_soal}: rentang akhir tidak boleh mendahului awal`;
      }
    }
    return null;
  };

  const handleSave = async (advanceNext: boolean) => {
    const qErr = validateQuestionsClient();
    if (qErr) {
      toast.error(qErr);
      return;
    }
    if (activeMode === "revisi" && alasanRevisi.trim().length < 5) {
      toast.error("Alasan revisi wajib diisi minimal 5 karakter");
      return;
    }

    const nilaiKriteriaPayload =
      metode === "RUBRIK"
        ? rubrikKriteria.map((k) => ({
            id_kriteria: k.id_kriteria,
            nilai: Number(rubrikValues[k.id_kriteria] ?? k.skala_min),
          }))
        : undefined;

    const questionsPayload =
      metode === "FORMULA" && jenis === "MULTI_SOAL"
        ? questions.map((q) => ({
            nomor_soal: q.nomor_soal,
            ...(template?.soal_acak_tanpa_detail
              ? {}
              : {
                  start_surat_id: q.start_surat_id,
                  start_ayat: q.start_ayat,
                  end_surat_id: q.end_surat_id,
                  end_ayat: q.end_ayat,
                }),
            deskripsi_soal: q.deskripsi_soal,
            input_data: q.input_data,
          }))
        : undefined;

    setSubmitting(true);
    try {
      if (activeMode === "revisi" && hasilTerakhir) {
        const res = await ujianService.updateExamResult(hasilTerakhir.id_hasil, {
          alasan_revisi: alasanRevisi.trim(),
          catatan: catatan.trim() || undefined,
          input_data: metode === "FORMULA" && jenis === "SINGLE_PASS" ? singleInputs : undefined,
          nilai_kriteria: nilaiKriteriaPayload,
          questions: questionsPayload,
        });
        const affected = res.data?.affected_rapor_count ?? 0;
        toast.success(`Revisi hasil disimpan (${res.data?.nilai_akhir} · ${res.data?.predikat})`);
        if (affected > 0) {
          toast.warning(
            `${affected} rapor DRAFT mencakup tanggal ujian ini. Pertimbangkan regenerate rapor terkait.`,
          );
        }
        setIsRevisiMode(false);
        setAlasanRevisi("");
        onSaved({ advanceNext, affectedRaporCount: affected });
      } else {
        const finalAttempt: TipePercobaan =
          activeMode === "remedial" ? "REMEDIAL" : tipePercobaan === "SUSULAN" ? "SUSULAN" : "UTAMA";
        const res = await ujianService.submitExam({
          id_jadwal: schedule.id_jadwal,
          id_santri: peserta.id_santri,
          tipe_percobaan: finalAttempt,
          id_parent_hasil: finalAttempt === "REMEDIAL" ? hasilTerakhir?.id_hasil : undefined,
          catatan: catatan.trim() || undefined,
          input_data: metode === "FORMULA" && jenis === "SINGLE_PASS" ? singleInputs : undefined,
          nilai_kriteria: nilaiKriteriaPayload,
          questions: questionsPayload,
        });
        toast.success(`Hasil ujian tersimpan (${res.data?.nilai_akhir} · ${res.data?.predikat})`);
        onSaved({ advanceNext });
      }
    } catch (err: any) {
      toast.error(err?.message || "Gagal menyimpan hasil ujian");
    } finally {
      setSubmitting(false);
    }
  };

  const renderSchemaField = (
    field: (typeof schemaFields)[number],
    value: any,
    onChange: (v: any) => void,
  ) => {
    if (field.type === "TEXTAREA") {
      return (
        <div key={field.key} className="space-y-1 col-span-full">
          <Label className="text-xs">{field.label}</Label>
          <Textarea
            value={value ?? ""}
            onChange={(e) => onChange(e.target.value)}
            rows={2}
            className="text-xs"
            disabled={activeMode === "readonly"}
          />
        </div>
      );
    }
    if (field.type === "COUNTER") {
      const numVal = Number(value) || 0;
      const min = field.min ?? 0;
      return (
        <div key={field.key} className="p-3 rounded-lg border border-border bg-muted/20 flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-foreground">{field.label}</span>
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-7 w-7"
              disabled={activeMode === "readonly" || numVal <= min}
              onClick={() => onChange(Math.max(min, numVal - 1))}
            >
              <Minus className="h-3 w-3" />
            </Button>
            <Input
              type="number"
              value={numVal}
              disabled={activeMode === "readonly"}
              onChange={(e) => onChange(Math.max(min, Number(e.target.value) || 0))}
              className="h-7 w-14 text-center text-xs font-semibold tabular-nums"
            />
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-7 w-7"
              disabled={activeMode === "readonly"}
              onClick={() => onChange(numVal + 1)}
            >
              <Plus className="h-3 w-3" />
            </Button>
          </div>
        </div>
      );
    }
    return (
      <div key={field.key} className="space-y-1">
        <Label className="text-xs">{field.label}</Label>
        <Input
          type="number"
          value={value ?? ""}
          min={field.min}
          max={field.max}
          disabled={activeMode === "readonly"}
          onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))}
          className="h-8 text-xs tabular-nums"
        />
      </div>
    );
  };

  const activeQ = questions[activeQuestionIdx];
  const srcStats = autoRange || peserta.snapshot;

  return (
    <div className="flex flex-col rounded-xl border border-border bg-card overflow-hidden">
      {/* Santri & Snapshot Context Header */}
      <div className="p-4 border-b border-border space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base font-semibold text-foreground">{peserta.nama_santri}</h3>
              {hasilTerakhir && (
                <Badge
                  variant="outline"
                  className={cn(
                    "text-[11px]",
                    hasilTerakhir.is_lulus
                      ? "border-primary/30 bg-primary/10 text-primary"
                      : "border-amber-300 bg-amber-50 text-amber-700",
                  )}
                >
                  {hasilTerakhir.is_lulus ? "Lulus" : "Perlu remedial"} · {hasilTerakhir.nilai_akhir}
                </Badge>
              )}
              {isLockedIjazah && (
                <Badge variant="outline" className="text-[11px] gap-1">
                  <Award className="h-3 w-3" /> Ijazah terbit
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              {peserta.nomor_induk_santri ? `NIS ${peserta.nomor_induk_santri} · ` : ""}
              {peserta.nama_halaqah || "Tanpa halaqah"}
              {peserta.jumlah_percobaan > 0 ? ` · ${peserta.jumlah_percobaan} percobaan` : ""}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {!hasilTerakhir && activeMode === "new" && (
              <Select
                value={tipePercobaan}
                onValueChange={(v) => setTipePercobaan(v as TipePercobaan)}
              >
                <SelectTrigger className="h-8 w-28 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="UTAMA">Utama</SelectItem>
                  <SelectItem value="SUSULAN">Susulan</SelectItem>
                </SelectContent>
              </Select>
            )}
            {canRevise && !isRevisiMode && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 text-xs gap-1"
                onClick={() => setIsRevisiMode(true)}
              >
                <RotateCcw className="h-3.5 w-3.5" /> Revisi hasil
              </Button>
            )}
            {isRevisiMode && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-8 text-xs"
                onClick={() => setIsRevisiMode(false)}
              >
                Batal revisi
              </Button>
            )}
          </div>
        </div>

        {/* Snapshot bar */}
        <div className="rounded-lg bg-muted/40 border border-border px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <BookOpen className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
            {loadingRange ? (
              <span className="text-muted-foreground">Memuat cakupan materi...</span>
            ) : (
              <span className="font-medium text-foreground truncate">{snapshotDisplay}</span>
            )}
          </div>
          {srcStats && (
            <div className="flex items-center gap-3 text-[11px] text-muted-foreground tabular-nums">
              <span>{srcStats.total_halaman || 0} hlm</span>
              <span>
                {"jumlah_setoran" in srcStats
                  ? srcStats.jumlah_setoran || 0
                  : srcStats.count_setoran || 0}
                x setor
              </span>
              {srcStats.target_expected ? (
                <span>
                  Target: {srcStats.target_tercapai}/{srcStats.target_expected} {srcStats.target_satuan || ""}
                </span>
              ) : null}
            </div>
          )}
        </div>

        {/* Context banners */}
        {activeMode === "remedial" && hasilTerakhir && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              Percobaan remedial dari hasil #{hasilTerakhir.id_hasil} (nilai sebelumnya:{" "}
              <strong>{hasilTerakhir.nilai_akhir}</strong> · {hasilTerakhir.predikat}).
            </span>
          </div>
        )}
        {activeMode === "revisi" && hasilTerakhir && (
          <div className="rounded-lg border border-border bg-muted/50 px-3 py-2.5 space-y-2">
            <div className="text-xs font-medium text-foreground flex items-center gap-1.5">
              <RotateCcw className="h-3.5 w-3.5 text-primary" />
              Mode revisi hasil #{hasilTerakhir.id_hasil} (revisi ke-{(hasilTerakhir.revisi_ke || 0) + 1})
            </div>
            <Input
              value={alasanRevisi}
              onChange={(e) => setAlasanRevisi(e.target.value)}
              placeholder="Wajib: alasan revisi nilai (minimal 5 karakter)..."
              className="h-8 text-xs bg-card"
            />
          </div>
        )}
        {activeMode === "readonly" && isLockedIjazah && (
          <div className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5" /> Hasil telah digunakan untuk menerbitkan Ijazah dan terkunci.
            </span>
            <Link to={`${roleBasePath}/ijazah`} className="text-primary font-medium hover:underline">
              Lihat Ijazah →
            </Link>
          </div>
        )}
      </div>

      {/* Adaptive Grading Body */}
      <div className="p-4 space-y-4">
        {metode === "RUBRIK" ? (
          <div className={cn(activeMode === "readonly" && "opacity-75 pointer-events-none")}>
            <RubrikScoring
              rubrikId={template?.id_rubrik ?? undefined}
              rubrikNama={template?.rubrik?.nama}
              kriteria={rubrikKriteria}
              values={rubrikValues}
              onChange={setRubrikValues}
            />
          </div>
        ) : jenis === "MULTI_SOAL" ? (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {questions.map((q, idx) => (
                <button
                  key={q.nomor_soal}
                  type="button"
                  onClick={() => setActiveQuestionIdx(idx)}
                  className={cn(
                    "px-2.5 py-1 rounded-md text-xs font-medium border transition-colors",
                    activeQuestionIdx === idx
                      ? "bg-primary/10 text-primary border-primary/30"
                      : "bg-muted/40 text-muted-foreground border-border hover:bg-muted",
                  )}
                >
                  Soal #{q.nomor_soal}
                </button>
              ))}
            </div>
            {activeQ && (
              <div className="rounded-lg border border-border p-3.5 space-y-3">
                {!template?.soal_acak_tanpa_detail && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div className="space-y-1">
                      <Label className="text-[11px] text-muted-foreground">Surah awal</Label>
                      <Select
                        value={String(activeQ.start_surat_id)}
                        disabled={activeMode === "readonly"}
                        onValueChange={(v) => {
                          const sId = Number(v);
                          const max = SURAH_AYAH_COUNTS[sId - 1] ?? 7;
                          updateQuestionField(activeQuestionIdx, {
                            start_surat_id: sId,
                            start_ayat: Math.min(activeQ.start_ayat, max),
                            ...(sId > activeQ.end_surat_id
                              ? { end_surat_id: sId, end_ayat: Math.min(max, 7) }
                              : {}),
                          });
                        }}
                      >
                        <SelectTrigger className="h-8 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {ALL_SURAHS.map((s) => (
                            <SelectItem key={s.id} value={String(s.id)}>
                              {s.id}. {s.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px] text-muted-foreground">
                        Ayat awal (maks {SURAH_AYAH_COUNTS[activeQ.start_surat_id - 1] ?? 7})
                      </Label>
                      <Input
                        type="number"
                        min={1}
                        max={SURAH_AYAH_COUNTS[activeQ.start_surat_id - 1] ?? 7}
                        value={activeQ.start_ayat}
                        disabled={activeMode === "readonly"}
                        onChange={(e) =>
                          updateQuestionField(activeQuestionIdx, {
                            start_ayat: Number(e.target.value) || 1,
                          })
                        }
                        className="h-8 text-xs tabular-nums"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px] text-muted-foreground">Surah akhir</Label>
                      <Select
                        value={String(activeQ.end_surat_id)}
                        disabled={activeMode === "readonly"}
                        onValueChange={(v) => {
                          const eId = Number(v);
                          const max = SURAH_AYAH_COUNTS[eId - 1] ?? 7;
                          updateQuestionField(activeQuestionIdx, {
                            end_surat_id: eId,
                            end_ayat: Math.min(activeQ.end_ayat, max),
                          });
                        }}
                      >
                        <SelectTrigger className="h-8 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {ALL_SURAHS.map((s) => (
                            <SelectItem key={s.id} value={String(s.id)}>
                              {s.id}. {s.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px] text-muted-foreground">
                        Ayat akhir (maks {SURAH_AYAH_COUNTS[activeQ.end_surat_id - 1] ?? 7})
                      </Label>
                      <Input
                        type="number"
                        min={1}
                        max={SURAH_AYAH_COUNTS[activeQ.end_surat_id - 1] ?? 7}
                        value={activeQ.end_ayat}
                        disabled={activeMode === "readonly"}
                        onChange={(e) =>
                          updateQuestionField(activeQuestionIdx, {
                            end_ayat: Number(e.target.value) || 1,
                          })
                        }
                        className="h-8 text-xs tabular-nums"
                      />
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {schemaFields.map((field) =>
                    renderSchemaField(field, activeQ.input_data[field.key], (val) =>
                      updateQuestionInput(activeQuestionIdx, field.key, val),
                    ),
                  )}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {schemaFields.map((field) =>
              renderSchemaField(field, singleInputs[field.key], (val) =>
                setSingleInputs((prev) => ({ ...prev, [field.key]: val })),
              ),
            )}
          </div>
        )}

        {/* Live preview bar */}
        <div className="rounded-lg border border-border bg-muted/30 p-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div>
              <div className="text-[11px] text-muted-foreground">Pratinjau nilai akhir</div>
              <div className="text-xl font-bold text-foreground tabular-nums leading-tight">
                {liveScore}
                <span className="text-xs font-normal text-muted-foreground ml-1.5">
                  · {livePredikat}
                </span>
              </div>
            </div>
          </div>
          <Badge
            variant="outline"
            className={cn(
              "text-xs font-semibold px-2.5 py-1 gap-1",
              liveLulus
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-rose-50 text-rose-700 border-rose-300",
            )}
          >
            {liveLulus ? <CheckCircle2 className="h-3.5 w-3.5" /> : <AlertTriangle className="h-3.5 w-3.5" />}
            {liveLulus ? `Lulus (≥ ${kkm})` : `Belum lulus (< ${kkm})`}
          </Badge>
        </div>

        {/* Catatan */}
        <div className="space-y-1.5">
          <Label className="text-xs">Catatan penguji (opsional)</Label>
          <Textarea
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
            placeholder="Catatan kelancaran, tajwid, atau arahan murajaah..."
            rows={2}
            className="text-xs"
            disabled={activeMode === "readonly"}
          />
        </div>
      </div>

      {/* Footer */}
      <div className="px-4 py-3 border-t border-border bg-muted/20 flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] text-muted-foreground truncate">
          {metode === "RUBRIK"
            ? `Metode: Rubrik Terbobot (KKM ${kkm})`
            : `Rumus: ${template?.formula_expression || "-"} · KKM ${kkm}`}
        </span>
        {activeMode !== "readonly" && (
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8.5 text-xs gap-1.5"
              disabled={submitting}
              onClick={() => handleSave(false)}
            >
              {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              Simpan hasil
            </Button>
            <Button
              type="button"
              size="sm"
              className="h-8.5 text-xs gap-1.5"
              disabled={submitting}
              onClick={() => handleSave(true)}
            >
              Simpan & lanjut <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
