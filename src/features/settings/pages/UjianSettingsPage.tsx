import { Link } from "react-router-dom";
import {
  ChevronLeft,
  Plus,
  GraduationCap,
  AlertCircle,
  Calendar as CalendarIcon,
  FileText,
  BarChart3,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  useUjianSettings,
  ExamTemplateTable,
  ExamCalendar,
  ExamTemplateForm,
  ExamReportView,
  JadwalDialogs,
  DeleteTemplateDialog,
} from "../modules";

export default function UjianSettingsPage() {
  const s = useUjianSettings();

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
    <div className="w-full space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="icon"
            onClick={() => s.navigate("/kepala-muhafidz/settings")}
            className="rounded-full h-9 w-9 shrink-0"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div>
            <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground mb-0 flex items-center gap-2">
              <GraduationCap className="h-5 w-5 text-primary" />
              Pengaturan Templat Ujian
            </h3>
            <p className="text-sm text-muted-foreground mt-1 mb-0">
              Desain kriteria Formula maupun Rubrik Ujian serta aturan KKM &amp; predikat.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm" className="text-xs h-8.5 gap-1.5">
            <Link to="/kepala-muhafidz/ujian">
              Buka Pusat Ujian <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </Button>
          <div className="flex items-center gap-1 bg-muted/40 p-1 rounded-lg border">
            <Button
              variant={s.activeTab === "templates" ? "default" : "ghost"}
              size="sm"
              onClick={() => s.setActiveTab("templates")}
              className="text-xs h-7.5"
            >
              <FileText className="h-3.5 w-3.5 mr-1" />
              Templat
            </Button>
            <Button
              variant={s.activeTab === "calendar" ? "default" : "ghost"}
              size="sm"
              onClick={() => s.setActiveTab("calendar")}
              className="text-xs h-7.5"
            >
              <CalendarIcon className="h-3.5 w-3.5 mr-1" />
              Jadwal
            </Button>
            <Button
              variant={s.activeTab === "laporan" ? "default" : "ghost"}
              size="sm"
              onClick={() => s.setActiveTab("laporan")}
              className="text-xs h-7.5"
            >
              <BarChart3 className="h-3.5 w-3.5 mr-1" />
              Laporan
            </Button>
          </div>
        </div>
      </div>

      {s.activeTab === "templates" ? (
        <>
          <div className="flex justify-between items-center">
            <h2 className="text-base font-semibold text-foreground">Daftar templat penilaian</h2>
            <Button
              size="sm"
              onClick={() => {
                s.resetForm();
                s.setIsCreating(true);
              }}
              className="font-medium text-xs h-8.5 gap-1.5"
            >
              <Plus className="h-4 w-4" />
              Tambah Templat
            </Button>
          </div>

          <Alert className="bg-muted/30 border">
            <AlertCircle className="h-4 w-4 text-primary" />
            <AlertTitle className="text-xs font-semibold text-foreground">
              Grading Engine (Formula &amp; Rubrik)
            </AlertTitle>
            <AlertDescription className="text-xs leading-relaxed mt-1">
              Templat Formula mengevaluasi rumus matematika otomatis, sementara Templat Rubrik
              menghitung nilai terbobot dari rubrik bertipe UJIAN (total bobot 100%).
            </AlertDescription>
          </Alert>

          <ExamTemplateTable
            templates={s.templates}
            isLoadingTemplates={s.isLoadingTemplates}
            errorTemplates={s.errorTemplates}
            handleOpenDelete={s.handleOpenDelete}
            handleEditTemplate={s.handleEditTemplate}
            handleDuplicateTemplate={s.handleDuplicateTemplate}
            handleToggleTemplateActive={s.handleToggleTemplateActive}
          />
        </>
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
