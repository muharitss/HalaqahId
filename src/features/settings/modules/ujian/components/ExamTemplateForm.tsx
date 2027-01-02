import { Link } from "react-router-dom";
import {
  ArrowLeft,
  GraduationCap,
  Calendar as CalendarIcon,
  BookOpen,
  ListOrdered,
  PlusCircle,
  Unlock,
  Lock,
  X,
  Play,
  CheckCircle,
  MinusIcon,
  PlusIcon,
  ClipboardCheck,
  AlertTriangle,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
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
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import type { RubrikTemplate } from "@/features/rubrik/types";
import type { PredikatRule, SchemaField } from "../utils/evaluateFormula";
import { cn } from "@/lib/utils";

interface ExamTemplateFormProps {
  editingTemplateId: number | null;
  isEditingLockedTemplate: boolean;
  resetForm: () => void;
  setIsCreating: (val: boolean) => void;
  applyPresetPekanan: () => void;
  applyPresetBulanan: () => void;
  applyPresetTasmiRubrik: () => void;
  namaUjian: string;
  setNamaUjian: (val: string) => void;
  deskripsi: string;
  setDeskripsi: (val: string) => void;
  tipeUjian: "PEKANAN" | "BULANAN" | "HARIAN" | "KUSTOM";
  setTipeUjian: (val: "PEKANAN" | "BULANAN" | "HARIAN" | "KUSTOM") => void;
  metodePenilaian: "FORMULA" | "RUBRIK";
  setMetodePenilaian: (val: "FORMULA" | "RUBRIK") => void;
  selectedRubrikId: number | null;
  setSelectedRubrikId: (val: number | null) => void;
  selectedRubrik: RubrikTemplate | null;
  rubrikList: RubrikTemplate[];
  kkm: number;
  setKkm: (val: number) => void;
  predikatRules: PredikatRule[];
  setPredikatRules: (rules: PredikatRule[]) => void;
  soalAcakTanpaDetail: boolean;
  setSoalAcakTanpaDetail: (val: boolean) => void;
  filterJenisKategori: string[];
  setFilterJenisKategori: (val: string[]) => void;
  examMode: "MULTI_SOAL" | "SINGLE_PASS";
  handleExamModeChange: (val: "MULTI_SOAL" | "SINGLE_PASS") => void;
  jumlahSoal: number;
  setJumlahSoal: (val: number) => void;
  handleAddSchemaField: () => void;
  schemaFields: SchemaField[];
  handleLabelChange: (index: number, label: string) => void;
  handleToggleKeyLock: (index: number) => void;
  handleKeyManualChange: (index: number, val: string) => void;
  handleFieldChange: (index: number, val: any) => void;
  handleRemoveSchemaField: (index: number) => void;
  formulaExpression: string;
  setFormulaExpression: (val: string | ((prev: string) => string)) => void;
  handleInsertToken: (token: string) => void;
  simQuestions: any[];
  simActiveQuestionIdx: number;
  setSimActiveQuestionIdx: (val: number) => void;
  simRubrikValues: Record<number, number>;
  setSimRubrikValues: (val: Record<number, number>) => void;
  simContext: Record<string, number>;
  simulationResult: {
    success: boolean;
    result: number;
    predikat: string;
    isLulus: boolean;
    error: string | null;
  };
  handleSimCounterDelta: (idx: number, key: string, delta: number, min?: number) => void;
  handleSimQuestionValueChange: (idx: number, key: string, val: number) => void;
  handleCreateTemplate: (e: React.FormEvent) => void;
  isCreatingTemplate: boolean;
}

export function ExamTemplateForm({
  editingTemplateId,
  isEditingLockedTemplate,
  resetForm,
  setIsCreating,
  applyPresetPekanan,
  applyPresetBulanan,
  applyPresetTasmiRubrik,
  namaUjian,
  setNamaUjian,
  deskripsi,
  setDeskripsi,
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
  soalAcakTanpaDetail,
  setSoalAcakTanpaDetail,
  filterJenisKategori,
  setFilterJenisKategori,
  examMode,
  handleExamModeChange,
  jumlahSoal,
  setJumlahSoal,
  handleAddSchemaField,
  schemaFields,
  handleLabelChange,
  handleToggleKeyLock,
  handleKeyManualChange,
  handleFieldChange,
  handleRemoveSchemaField,
  formulaExpression,
  setFormulaExpression,
  handleInsertToken,
  simQuestions,
  simActiveQuestionIdx,
  setSimActiveQuestionIdx,
  simRubrikValues,
  setSimRubrikValues,
  simContext,
  simulationResult,
  handleSimCounterDelta,
  handleSimQuestionValueChange,
  handleCreateTemplate,
  isCreatingTemplate,
}: ExamTemplateFormProps) {
  const locked = isEditingLockedTemplate;

  const updateRule = (idx: number, patch: Partial<PredikatRule>) => {
    setPredikatRules(predikatRules.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto animate-in fade-in duration-200">
      <div className="flex items-center gap-4 border-b pb-5">
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={() => {
            resetForm();
            setIsCreating(false);
          }}
          className="rounded-xl h-9 w-9 shrink-0 bg-card hover:bg-muted shadow-xs"
          aria-label="Kembali ke daftar templat"
          title="Kembali ke daftar templat"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        </Button>
        <div className="space-y-0.5">
          <h1 className="text-xl font-bold tracking-tight">
            {editingTemplateId ? "Edit templat ujian" : "Tambah templat ujian"}
          </h1>
          <p className="text-xs text-muted-foreground">
            Konfigurasi metode Formula atau Rubrik Ujian, KKM &amp; predikat, serta uji coba simulator.
          </p>
        </div>
      </div>

      {locked && (
        <Alert className="bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-950/30 dark:border-amber-900/50 dark:text-amber-300">
          <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          <AlertDescription className="text-xs">
            Templat ini sedang digunakan oleh jadwal <strong>AKTIF/SELESAI</strong>. Hanya nama dan
            deskripsi yang dapat diubah. Untuk mengubah struktur penilaian, gunakan aksi{" "}
            <strong>Duplikat</strong>.
          </AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleCreateTemplate} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT COLUMN */}
        <div className="lg:col-span-7 space-y-5">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Informasi utama ujian</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {!editingTemplateId && (
                <div className="space-y-2 border-b pb-4">
                  <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                    <GraduationCap className="h-3.5 w-3.5 text-primary" /> Preset cepat
                  </Label>
                  <div className="flex flex-wrap gap-2">
                    <Button type="button" variant="outline" size="sm" onClick={applyPresetPekanan} className="text-xs gap-1.5">
                      <CalendarIcon className="h-3.5 w-3.5" /> Pekanan (Single pass)
                    </Button>
                    <Button type="button" variant="outline" size="sm" onClick={applyPresetBulanan} className="text-xs gap-1.5">
                      <BookOpen className="h-3.5 w-3.5" /> Bulanan (Multi-soal)
                    </Button>
                    <Button type="button" variant="outline" size="sm" onClick={applyPresetTasmiRubrik} className="text-xs gap-1.5">
                      <ClipboardCheck className="h-3.5 w-3.5" /> Tasmi&apos; (Rubrik)
                    </Button>
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="exam-name" className="text-xs">Nama templat</Label>
                <Input
                  id="exam-name"
                  placeholder="Contoh: Ujian Pekanan Hafalan"
                  value={namaUjian}
                  onChange={(e) => setNamaUjian(e.target.value)}
                  required
                  className="h-9 text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="exam-desc" className="text-xs">Deskripsi (opsional)</Label>
                <Textarea
                  id="exam-desc"
                  placeholder="Catatan tujuan atau panduan ujian..."
                  value={deskripsi}
                  onChange={(e) => setDeskripsi(e.target.value)}
                  rows={2}
                  className="text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">Tipe ujian</Label>
                  <Select value={tipeUjian} onValueChange={(val: any) => setTipeUjian(val)} disabled={locked}>
                    <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PEKANAN">Ujian Pekanan</SelectItem>
                      <SelectItem value="BULANAN">Ujian Bulanan</SelectItem>
                      <SelectItem value="HARIAN">Ujian Harian</SelectItem>
                      <SelectItem value="KUSTOM">Kustom</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Metode penilaian</Label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      disabled={locked}
                      onClick={() => setMetodePenilaian("FORMULA")}
                      className={cn(
                        "h-9 rounded-md border text-xs font-medium transition-colors",
                        metodePenilaian === "FORMULA"
                          ? "bg-primary/10 text-primary border-primary/40"
                          : "bg-muted/30 text-muted-foreground border-border",
                      )}
                    >
                      Formula
                    </button>
                    <button
                      type="button"
                      disabled={locked}
                      onClick={() => setMetodePenilaian("RUBRIK")}
                      className={cn(
                        "h-9 rounded-md border text-xs font-medium transition-colors",
                        metodePenilaian === "RUBRIK"
                          ? "bg-primary/10 text-primary border-primary/40"
                          : "bg-muted/30 text-muted-foreground border-border",
                      )}
                    >
                      Rubrik
                    </button>
                  </div>
                </div>
              </div>

              {metodePenilaian === "RUBRIK" && (
                <div className="space-y-1.5 rounded-lg border border-border bg-muted/20 p-3">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-medium">Pilih rubrik bertipe UJIAN</Label>
                    <Link to="/kepala-muhafidz/settings/rubrik" className="text-[11px] text-primary hover:underline">
                      Kelola rubrik →
                    </Link>
                  </div>
                  <Select
                    value={selectedRubrikId ? String(selectedRubrikId) : ""}
                    onValueChange={(v) => setSelectedRubrikId(Number(v))}
                    disabled={locked}
                  >
                    <SelectTrigger className="h-9 text-xs bg-card">
                      <SelectValue placeholder="Pilih rubrik ujian (total bobot 100%)..." />
                    </SelectTrigger>
                    <SelectContent>
                      {rubrikList.map((r) => (
                        <SelectItem key={r.id_rubrik} value={String(r.id_rubrik)}>
                          {r.nama} ({r.kriteria?.length || 0} kriteria)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {rubrikList.length === 0 && (
                    <p className="text-[11px] text-amber-700">
                      Belum ada rubrik bertipe UJIAN. Buat terlebih dahulu di menu Kelola Rubrik.
                    </p>
                  )}
                </div>
              )}

              <div className="space-y-1.5">
                <Label className="text-xs">Filter kategori setoran snapshot</Label>
                <div className="flex flex-wrap gap-3 p-2.5 bg-muted/20 border rounded-lg">
                  {["ZIYADAH", "TASMI", "BACAAN", "MURAJAAH", "LAINNYA"].map((kat) => {
                    const checked = filterJenisKategori.includes(kat);
                    return (
                      <label key={kat} className="flex items-center gap-1.5 text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          disabled={locked}
                          checked={checked}
                          onChange={(e) =>
                            setFilterJenisKategori(
                              e.target.checked
                                ? [...filterJenisKategori, kat]
                                : filterJenisKategori.filter((x) => x !== kat),
                            )
                          }
                          className="rounded border-input h-3.5 w-3.5 accent-primary"
                        />
                        {kat}
                      </label>
                    );
                  })}
                </div>
              </div>

              {metodePenilaian === "FORMULA" && (
                <>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Mode soal</Label>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        disabled={locked}
                        onClick={() => handleExamModeChange("SINGLE_PASS")}
                        className={cn(
                          "flex flex-col gap-1 p-3 rounded-lg border text-left transition-colors",
                          examMode === "SINGLE_PASS"
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border text-muted-foreground hover:bg-muted/30",
                        )}
                      >
                        <div className="flex items-center gap-1.5">
                          <BookOpen className="h-4 w-4 shrink-0" />
                          <span className="text-xs font-semibold">Single pass</span>
                        </div>
                        <span className="text-[11px] leading-snug text-muted-foreground">
                          Satu penilaian global untuk seluruh cakupan. Cocok untuk <strong>Ujian Pekanan</strong>.
                        </span>
                      </button>
                      <button
                        type="button"
                        disabled={locked}
                        onClick={() => handleExamModeChange("MULTI_SOAL")}
                        className={cn(
                          "flex flex-col gap-1 p-3 rounded-lg border text-left transition-colors",
                          examMode === "MULTI_SOAL"
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border text-muted-foreground hover:bg-muted/30",
                        )}
                      >
                        <div className="flex items-center gap-1.5">
                          <ListOrdered className="h-4 w-4 shrink-0" />
                          <span className="text-xs font-semibold">Multi-soal</span>
                        </div>
                        <span className="text-[11px] leading-snug text-muted-foreground">
                          Penilaian per butir soal dengan agregasi otomatis. Cocok untuk <strong>Ujian Bulanan</strong>.
                        </span>
                      </button>
                    </div>
                  </div>

                  {examMode === "MULTI_SOAL" && (
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs">Jumlah soal uji</Label>
                        <Input
                          type="number"
                          min={1}
                          max={20}
                          disabled={locked}
                          value={jumlahSoal}
                          onChange={(e) => setJumlahSoal(Math.max(1, Number(e.target.value) || 1))}
                          className="h-9 text-xs tabular-nums"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">Input detail surah/ayat</Label>
                        <Select
                          disabled={locked}
                          value={soalAcakTanpaDetail ? "true" : "false"}
                          onValueChange={(v) => setSoalAcakTanpaDetail(v === "true")}
                        >
                          <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="false">Wajib isi rentang surah/ayat</SelectItem>
                            <SelectItem value="true">Acak (tanpa detail ayat)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>

          {/* KKM & Predikat Rules */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">KKM &amp; aturan predikat</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-3">
                <Label className="text-xs shrink-0">Nilai KKM kelulusan</Label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  disabled={locked}
                  value={kkm}
                  onChange={(e) => setKkm(Math.min(100, Math.max(0, Number(e.target.value) || 0)))}
                  className="h-8 w-24 text-xs font-semibold tabular-nums"
                />
                <span className="text-[11px] text-muted-foreground">Rentang 0–100</span>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label className="text-xs text-muted-foreground">Batas bawah predikat</Label>
                  {!locked && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 text-[11px]"
                      onClick={() => setPredikatRules([...predikatRules, { min: 0, label: "" }])}
                    >
                      + Tambah predikat
                    </Button>
                  )}
                </div>
                <div className="space-y-1.5">
                  {predikatRules.map((rule, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <Input
                        type="number"
                        min={0}
                        max={100}
                        disabled={locked}
                        value={rule.min}
                        onChange={(e) => updateRule(idx, { min: Number(e.target.value) || 0 })}
                        className="h-8 w-20 text-xs tabular-nums"
                        placeholder="Min"
                      />
                      <Input
                        disabled={locked}
                        value={rule.label}
                        onChange={(e) => updateRule(idx, { label: e.target.value })}
                        className="h-8 flex-1 text-xs"
                        placeholder="Label predikat (mis. Mumtaz)"
                      />
                      {!locked && predikatRules.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive"
                          onClick={() => setPredikatRules(predikatRules.filter((_, i) => i !== idx))}
                        >
                          <X className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Schema fields (FORMULA only) */}
          {metodePenilaian === "FORMULA" && (
            <Card>
              <CardHeader className="pb-3 flex flex-row items-center justify-between space-y-0">
                <CardTitle className="text-sm font-semibold">Kriteria input penilaian</CardTitle>
                {!locked && (
                  <Button type="button" variant="outline" size="sm" onClick={handleAddSchemaField} className="h-7 text-xs gap-1">
                    <PlusCircle className="h-3.5 w-3.5 text-primary" /> Tambah field
                  </Button>
                )}
              </CardHeader>
              <CardContent className="space-y-2.5">
                {schemaFields.map((field, idx) => (
                  <div key={idx} className="flex gap-2 items-end bg-muted/20 p-2.5 rounded-lg border">
                    <div className="grid grid-cols-12 gap-2 w-full">
                      <div className="col-span-5 space-y-1">
                        <Label className="text-[11px] text-muted-foreground">Label input</Label>
                        <Input
                          disabled={locked}
                          placeholder="Salah Jali"
                          value={field.label}
                          onChange={(e) => handleLabelChange(idx, e.target.value)}
                          required
                          className="h-8 text-xs"
                        />
                      </div>
                      <div className="col-span-4 space-y-1">
                        <Label className="text-[11px] text-muted-foreground flex items-center justify-between">
                          Key variabel
                          {!locked && (
                            <button type="button" onClick={() => handleToggleKeyLock(idx)} className="hover:text-primary">
                              {field.isKeyUnlocked ? <Unlock className="h-3 w-3 text-primary" /> : <Lock className="h-3 w-3" />}
                            </button>
                          )}
                        </Label>
                        <Input
                          disabled={locked || !field.isKeyUnlocked}
                          value={field.key}
                          onChange={(e) => handleKeyManualChange(idx, e.target.value)}
                          required
                          className="h-8 text-xs font-mono"
                        />
                      </div>
                      <div className="col-span-3 space-y-1">
                        <Label className="text-[11px] text-muted-foreground">Tipe UI</Label>
                        <Select
                          disabled={locked}
                          value={field.type}
                          onValueChange={(val: any) => handleFieldChange(idx, { type: val })}
                        >
                          <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="COUNTER">Counter (+/-)</SelectItem>
                            <SelectItem value="SLIDER">Slider</SelectItem>
                            <SelectItem value="NUMBER">Number</SelectItem>
                            <SelectItem value="TEXTAREA">Textarea</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    {!locked && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => handleRemoveSchemaField(idx)}
                        disabled={schemaFields.length <= 1}
                        className="h-8 w-8 text-destructive shrink-0"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>

        {/* RIGHT COLUMN — Formula/Rubrik preview & Simulator */}
        <div className="lg:col-span-5 space-y-5">
          {metodePenilaian === "FORMULA" && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold">Formula &amp; kalkulator</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Input
                  id="exam-formula"
                  disabled={locked}
                  placeholder="Tulis rumus di sini..."
                  value={formulaExpression}
                  onChange={(e) => setFormulaExpression(e.target.value)}
                  required
                  className="font-mono text-xs h-9"
                />
                {!locked && (
                  <div className="flex gap-1">
                    {["+", "-", "*", "/", "(", ")"].map((op) => (
                      <Button
                        key={op}
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleInsertToken(op)}
                        className="h-7 w-7 text-xs font-mono p-0"
                      >
                        {op}
                      </Button>
                    ))}
                  </div>
                )}
                <div className="border border-dashed rounded-lg p-2.5 bg-muted/20 space-y-2">
                  <span className="text-[11px] text-muted-foreground block">
                    Token variabel ({examMode === "MULTI_SOAL" ? "agregasi multi-soal" : "single pass"}):
                  </span>
                  <div className="space-y-1.5 max-h-28 overflow-y-auto">
                    {examMode === "SINGLE_PASS" ? (
                      <div className="flex flex-wrap gap-1">
                        {schemaFields
                          .filter((f) => f.key && f.type !== "TEXTAREA")
                          .map((f) => (
                            <Badge
                              key={f.key}
                              variant="secondary"
                              className="cursor-pointer font-mono text-[10px]"
                              onClick={() => !locked && handleInsertToken(f.key)}
                            >
                              {f.key}
                            </Badge>
                          ))}
                      </div>
                    ) : (
                      schemaFields
                        .filter((f) => f.key && f.type !== "TEXTAREA")
                        .map((f) => (
                          <div key={f.key} className="flex flex-wrap gap-1 items-center">
                            <span className="text-[10px] text-muted-foreground mr-1">{f.label}:</span>
                            {["total", "avg", "max", "min"].map((op) => {
                              const tok = `${op}_${f.key}`;
                              return (
                                <Badge
                                  key={tok}
                                  variant="secondary"
                                  className="cursor-pointer font-mono text-[10px]"
                                  onClick={() => !locked && handleInsertToken(tok)}
                                >
                                  {tok}
                                </Badge>
                              );
                            })}
                          </div>
                        ))
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Sandbox Simulator */}
          <Card>
            <CardHeader className="pb-3 flex flex-row justify-between items-center space-y-0">
              <CardTitle className="text-sm font-semibold flex items-center gap-1.5">
                <Play className="h-3.5 w-3.5 text-primary" /> Simulator nilai
              </CardTitle>
              {simulationResult.success ? (
                <Badge variant="outline" className="text-[10px] border-primary/30 bg-primary/10 text-primary">
                  <CheckCircle className="h-3 w-3 mr-1" /> Valid
                </Badge>
              ) : (
                <Badge variant="destructive" className="text-[10px]">
                  {simulationResult.error}
                </Badge>
              )}
            </CardHeader>
            <CardContent className="space-y-3">
              {metodePenilaian === "RUBRIK" ? (
                !selectedRubrik?.kriteria?.length ? (
                  <p className="text-xs text-muted-foreground py-4 text-center">
                    Pilih rubrik bertipe UJIAN untuk mencoba simulasi bobot kriteria.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {selectedRubrik.kriteria.map((k) => {
                      const val = simRubrikValues[k.id_kriteria] ?? k.skala_min;
                      return (
                        <div key={k.id_kriteria} className="space-y-1 p-2.5 rounded-lg border bg-muted/10">
                          <div className="flex justify-between text-xs">
                            <span className="font-medium">
                              {k.nama} <span className="text-muted-foreground">({k.bobot}%)</span>
                            </span>
                            <span className="font-semibold tabular-nums">
                              {val} / {k.skala_max}
                            </span>
                          </div>
                          <input
                            type="range"
                            min={k.skala_min}
                            max={k.skala_max}
                            value={val}
                            onChange={(e) =>
                              setSimRubrikValues({
                                ...simRubrikValues,
                                [k.id_kriteria]: Number(e.target.value),
                              })
                            }
                            className="w-full accent-primary h-1.5"
                          />
                        </div>
                      );
                    })}
                  </div>
                )
              ) : (
                <div className="space-y-3">
                  {examMode === "MULTI_SOAL" && (
                    <div className="flex items-center justify-between bg-muted/20 border rounded-lg p-2">
                      <span className="text-xs text-muted-foreground">Soal #{simActiveQuestionIdx + 1}</span>
                      <div className="flex gap-1">
                        {Array.from({ length: jumlahSoal }).map((_, idx) => (
                          <Button
                            key={idx}
                            type="button"
                            size="sm"
                            variant={simActiveQuestionIdx === idx ? "default" : "outline"}
                            className="h-6 w-6 p-0 text-[11px]"
                            onClick={() => setSimActiveQuestionIdx(idx)}
                          >
                            {idx + 1}
                          </Button>
                        ))}
                      </div>
                    </div>
                  )}

                  {schemaFields
                    .filter((f) => f.key && f.type !== "TEXTAREA")
                    .map((field) => {
                      const val = simQuestions[simActiveQuestionIdx]?.[field.key] ?? 0;
                      return (
                        <div key={field.key} className="flex items-center justify-between gap-2 p-2 rounded-lg border bg-muted/10">
                          <span className="text-xs font-medium">{field.label}</span>
                          <div className="flex items-center gap-1.5">
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              className="h-7 w-7"
                              onClick={() => handleSimCounterDelta(simActiveQuestionIdx, field.key, -1, field.min)}
                            >
                              <MinusIcon className="h-3 w-3" />
                            </Button>
                            <Input
                              type="number"
                              value={val}
                              onChange={(e) =>
                                handleSimQuestionValueChange(
                                  simActiveQuestionIdx,
                                  field.key,
                                  Number(e.target.value) || 0,
                                )
                              }
                              className="h-7 w-14 text-center text-xs tabular-nums"
                            />
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              className="h-7 w-7"
                              onClick={() => handleSimCounterDelta(simActiveQuestionIdx, field.key, 1, field.min)}
                            >
                              <PlusIcon className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      );
                    })}

                  {/* Dynamic variables read-out */}
                  {Object.keys(simContext).length > 0 && (
                    <div className="rounded-lg bg-muted/20 border p-2.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px]">
                      {Object.entries(simContext).map(([k, v]) => (
                        <span key={k} className="font-mono text-muted-foreground">
                          {k}=<strong className="text-foreground">{Number(v.toFixed(2))}</strong>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Simulation output */}
              <div className="rounded-lg border bg-muted/30 p-3 flex items-center justify-between">
                <div>
                  <span className="text-[11px] text-muted-foreground block">Hasil simulasi</span>
                  <span className="text-xl font-bold tabular-nums text-foreground">
                    {simulationResult.success ? simulationResult.result : "—"}
                  </span>
                  <span className="text-xs text-muted-foreground ml-1.5">
                    · {simulationResult.predikat}
                  </span>
                </div>
                {simulationResult.success && (
                  <Badge
                    variant="outline"
                    className={cn(
                      "text-xs",
                      simulationResult.isLulus
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-rose-50 text-rose-700 border-rose-300",
                    )}
                  >
                    {simulationResult.isLulus ? `Lulus (≥ ${kkm})` : `Tidak lulus (< ${kkm})`}
                  </Badge>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-12 flex justify-end gap-3 border-t pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              resetForm();
              setIsCreating(false);
            }}
            className="h-9 px-5 text-xs"
          >
            Batal
          </Button>
          <Button
            type="submit"
            disabled={isCreatingTemplate || (!locked && !simulationResult.success)}
            className="h-9 px-6 text-xs"
          >
            {isCreatingTemplate ? "Menyimpan..." : editingTemplateId ? "Simpan perubahan" : "Simpan templat"}
          </Button>
        </div>
      </form>
    </div>
  );
}
