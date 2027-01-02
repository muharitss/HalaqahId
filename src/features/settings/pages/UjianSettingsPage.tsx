import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowUpRight,
  Info,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  useUjianSettings,
  ExamTemplateTable,
  ExamFormulaPreviewCard,
  ExamCalendar,
  ExamTemplateForm,
  ExamReportView,
  JadwalDialogs,
  DeleteTemplateDialog,
  type UjianSettingsTab,
} from "../modules";

const UJIAN_TABS: Array<{ id: UjianSettingsTab; label: string }> = [
  { id: "templates", label: "Templat" },
  { id: "calendar", label: "Jadwal" },
  { id: "laporan", label: "Laporan" },
];

export default function UjianSettingsPage() {
  const s = useUjianSettings();
  const [previewTemplateId, setPreviewTemplateId] = useState<number | null>(null);

  const previewTemplate = useMemo(() => {
    const formulaTemplates = s.templates.filter(
      (t) => t.metode_penilaian !== "RUBRIK" && Boolean(t.formula_expression)
    );
    if (formulaTemplates.length === 0) return null;
    if (previewTemplateId !== null) {
      const matched = formulaTemplates.find(
        (t) => t.id_template === previewTemplateId
      );
      if (matched) return matched;
    }
    return formulaTemplates.find((t) => t.is_aktif) ?? formulaTemplates[0];
  }, [s.templates, previewTemplateId]);

  if (s.isCreating) {
    return (
      <ExamTemplateForm
        editingTemplateId={s.editingTemplateId}
        isEditingLockedTemplate={s.isEditingLockedTemplate}
        resetForm={s.resetForm}
        setIsCreating={s.setIsCreating}
        applyPresetPekanan={s.applyPresetPekanan}
        applyPresetBulanan={s.applyPresetBulanan}
        applyPresetTasmiRubrik={s.applyPresetTasmiRubrik}
        namaUjian={s.namaUjian}
        setNamaUjian={s.setNamaUjian}
        deskripsi={s.deskripsi}
        setDeskripsi={s.setDeskripsi}
        tipeUjian={s.tipeUjian}
        setTipeUjian={s.setTipeUjian}
        metodePenilaian={s.metodePenilaian}
        setMetodePenilaian={s.setMetodePenilaian}
        selectedRubrikId={s.selectedRubrikId}
        setSelectedRubrikId={s.setSelectedRubrikId}
        selectedRubrik={s.selectedRubrik}
        rubrikList={s.rubrikList}
        kkm={s.kkm}
        setKkm={s.setKkm}
        predikatRules={s.predikatRules}
        setPredikatRules={s.setPredikatRules}
        soalAcakTanpaDetail={s.soalAcakTanpaDetail}
        setSoalAcakTanpaDetail={s.setSoalAcakTanpaDetail}
        filterJenisKategori={s.filterJenisKategori}
        setFilterJenisKategori={s.setFilterJenisKategori}
        examMode={s.examMode}
        handleExamModeChange={s.handleExamModeChange}
        jumlahSoal={s.jumlahSoal}
        setJumlahSoal={s.setJumlahSoal}
        handleAddSchemaField={s.handleAddSchemaField}
        schemaFields={s.schemaFields}
        handleLabelChange={s.handleLabelChange}
        handleToggleKeyLock={s.handleToggleKeyLock}
        handleKeyManualChange={s.handleKeyManualChange}
        handleFieldChange={s.handleFieldChange}
        handleRemoveSchemaField={s.handleRemoveSchemaField}
        formulaExpression={s.formulaExpression}
        setFormulaExpression={s.setFormulaExpression}
        handleInsertToken={s.handleInsertToken}
        simQuestions={s.simQuestions}
        simActiveQuestionIdx={s.simActiveQuestionIdx}
        setSimActiveQuestionIdx={s.setSimActiveQuestionIdx}
        simRubrikValues={s.simRubrikValues}
        setSimRubrikValues={s.setSimRubrikValues}
        simContext={s.simContext}
        simulationResult={s.simulationResult}
        handleSimCounterDelta={s.handleSimCounterDelta}
        handleSimQuestionValueChange={s.handleSimQuestionValueChange}
        handleCreateTemplate={s.handleCreateTemplate}
        isCreatingTemplate={s.isCreatingTemplate}
      />
    );
  }

  return (
    <div className="w-full space-y-6 text-left pb-20 md:pb-12">
      {/* Unified Settings Shell Header (Artboard 17) */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pt-1">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => s.navigate("/kepala-muhafidz/settings")}
            className="rounded-xl h-9 w-9 shrink-0 bg-card hover:bg-muted shadow-xs"
            title="Kembali ke Pengaturan"
            aria-label="Kembali ke Pengaturan"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Button>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground mb-0">
              Pengaturan Templat Ujian
            </h1>
            <p className="text-sm text-muted-foreground mt-1 mb-0 max-w-[65ch]">
              Kelola templat penilaian, jadwal ujian, dan konfigurasi laporan capaian santri.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button asChild variant="outline" size="sm" className="h-9 text-xs gap-1.5">
            <Link to="/kepala-muhafidz/ujian">
              <span>Buka Pusat Ujian</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Button>

          <div
            role="tablist"
            aria-label="Navigasi pengaturan ujian"
            className="inline-flex items-center gap-1 bg-muted/60 border border-border p-1 rounded-lg"
          >
            {UJIAN_TABS.map((tab) => {
              const isActive = s.activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => s.setActiveTab(tab.id)}
                  className={cn(
                    "h-7 px-3 rounded-md text-xs transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    isActive
                      ? "bg-sidebar-accent text-sidebar-accent-foreground font-semibold"
                      : "text-muted-foreground hover:text-foreground font-medium"
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {s.activeTab === "templates" && (
            <Button
              type="button"
              size="sm"
              onClick={() => {
                s.resetForm();
                s.setIsCreating(true);
              }}
              className="font-semibold text-xs h-9 gap-1.5"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Tambah Templat
            </Button>
          )}
        </div>
      </div>

      {s.activeTab === "templates" ? (
        <div className="space-y-6">
          {/* Info Banner Grading Engine */}
          <div className="rounded-xl border border-border bg-muted/40 p-4 flex items-start gap-3">
            <div className="h-7 w-7 rounded-full bg-sidebar-accent text-sidebar-accent-foreground flex items-center justify-center shrink-0 mt-0.5">
              <Info className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="text-xs space-y-0.5 min-w-0">
              <p className="font-semibold text-foreground">
                Grading Engine (Formula &amp; Rubrik)
              </p>
              <p className="text-muted-foreground leading-relaxed max-w-[65ch]">
                Templat Formula mengevaluasi rumus otomatis; Templat Rubrik
                menghitung nilai terbobot 100% dari rubrik bertipe UJIAN.
              </p>
            </div>
          </div>

          <ExamTemplateTable
            templates={s.templates}
            isLoadingTemplates={s.isLoadingTemplates}
            errorTemplates={s.errorTemplates}
            handleOpenDelete={s.handleOpenDelete}
            handleEditTemplate={s.handleEditTemplate}
            handleDuplicateTemplate={s.handleDuplicateTemplate}
            handleToggleTemplateActive={s.handleToggleTemplateActive}
            selectedPreviewId={previewTemplate?.id_template ?? null}
            onSelectPreview={(temp) => setPreviewTemplateId(temp.id_template)}
          />

          <ExamFormulaPreviewCard template={previewTemplate} />
        </div>
      ) : s.activeTab === "calendar" ? (
        <ExamCalendar
          currentMonth={s.currentMonth}
          setCurrentMonth={s.setCurrentMonth}
          isLoadingSchedules={s.isLoadingSchedules}
          schedules={s.schedules}
          calendarDays={s.calendarDays}
          handleDayClick={s.handleDayClick}
          handleScheduleClick={s.handleScheduleClick}
        />
      ) : (
        <ExamReportView schedules={s.schedules} />
      )}

      <JadwalDialogs
        isJadwalModalOpen={s.isJadwalModalOpen}
        setIsJadwalModalOpen={s.setIsJadwalModalOpen}
        isEditJadwalOpen={s.isEditJadwalOpen}
        setIsEditJadwalOpen={s.setIsEditJadwalOpen}
        selectedSchedule={s.selectedSchedule}
        jadwalTitle={s.jadwalTitle}
        setJadwalTitle={s.setJadwalTitle}
        jadwalTemplateId={s.jadwalTemplateId}
        setJadwalTemplateId={s.setJadwalTemplateId}
        jadwalDate={s.jadwalDate}
        setJadwalDate={s.setJadwalDate}
        periodeStart={s.periodeStart}
        setPeriodeStart={s.setPeriodeStart}
        periodeEnd={s.periodeEnd}
        setPeriodeEnd={s.setPeriodeEnd}
        jadwalStatus={s.jadwalStatus}
        setJadwalStatus={s.setJadwalStatus}
        jadwalNotes={s.jadwalNotes}
        setJadwalNotes={s.setJadwalNotes}
        targetHalaqahIds={s.targetHalaqahIds}
        setTargetHalaqahIds={s.setTargetHalaqahIds}
        halaqahList={s.halaqahList}
        templates={s.templates}
        isCreatingSchedule={s.isCreatingSchedule}
        isUpdatingSchedule={s.isUpdatingSchedule}
        isDeletingSchedule={s.isDeletingSchedule}
        isLockingSnapshot={s.isLockingSnapshot}
        handleCreateJadwal={s.handleCreateJadwal}
        handleUpdateJadwal={s.handleUpdateJadwal}
        handleDeleteJadwal={s.handleDeleteJadwal}
        handleLockSnapshot={s.handleLockSnapshot}
        getTemplateDisplayName={s.getTemplateDisplayName}
        clearJadwalForm={s.clearJadwalForm}
      />

      <DeleteTemplateDialog
        isDeleteOpen={s.isDeleteOpen}
        setIsDeleteOpen={s.setIsDeleteOpen}
        selectedTemplate={s.selectedTemplate}
        handleDeleteTemplate={s.handleDeleteTemplate}
        isDeletingTemplate={s.isDeletingTemplate}
      />
    </div>
  );
}
