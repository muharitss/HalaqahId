import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { type DriveStep } from "driver.js";
import { HelpCircle, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useSantriSesi } from "@/features/setoran/api/queries/useSantriSesi";
import { useTour } from "@/hooks/useTour";
import { isKepalaRole } from "@/types/domain/enums";
import { cn } from "@/lib/utils";
import { useTahfidzAi } from "../hooks/useTahfidzAi";
import { AudioControlBar } from "./AudioControlBar";
import { TargetContextBar } from "./TargetContextBar";
import { MushafEvaluationCanvas } from "./MushafEvaluationCanvas";
import { AnalysisSidePanel } from "./AnalysisSidePanel";

export const TahfidzAi = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const basePath = user && isKepalaRole(user.role) ? "/kepala-muhafidz" : "/muhafidz";
  const { data: santriSesiData } = useSantriSesi();
  const santriList = santriSesiData?.santriList ?? [];

  const [forceTranscriptOpen, setForceTranscriptOpen] = useState(false);
  const uploadProxyRef = useRef<HTMLInputElement>(null);

  const ai = useTahfidzAi();

  const selectedSantriObj = santriList.find((s) => s.id_santri === ai.selectedSantriId);

  const steps: DriveStep[] = [
    {
      element: '[data-tour="tahfidzai-header"]',
      popover: {
        title: "Tahfidz AI",
        description:
          "Cari ayat langsung dari suara (Deteksi Suara) atau simak setoran terarah (Verifikasi Target) lengkap dengan evaluasi kata-per-kata.",
        side: "bottom",
        align: "center",
      },
    },
    {
      element: '[data-tour="tahfidzai-mushaf-result"]',
      popover: {
        title: "Kanvas Mushaf & Evaluasi",
        description:
          "Teks Al-Qur'an resmi dari korpus akan tampil di sini. Klik kata mana pun untuk memberi tag manual seperti Tajwid atau Makhraj.",
        side: "bottom",
        align: "center",
      },
    },
    {
      element: '[data-tour="tahfidzai-record-btn"]',
      popover: {
        title: "Bilah Kontrol Audio",
        description:
          "Tekan Mulai Dengarkan untuk merekam suara, pantau gelombang audio, atau unggah rekaman (maks. 3,8 MB) dan putar ulang langsung.",
        side: "top",
        align: "center",
      },
    },
  ];

  const { restartTour } = useTour({
    tourKey: "tour_tahfidz_ai",
    steps,
    userId: user?.id_user,
    autoStart: true,
    ready: ai.isDataLoaded,
  });

  const handleOpenManualEdit = () => {
    setForceTranscriptOpen(true);
    setTimeout(() => setForceTranscriptOpen(false), 100);
  };

  const handleSendToSetoran = () => {
    navigate(ai.buildSetoranHandoffUrl(basePath));
  };

  const handleOpenFullMushaf = (page: number) => {
    navigate(`${basePath}/setoran/mushaf?page=${page}`);
  };

  const handleProxyUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      ai.audio.loadUploadedAudio(file);
    }
    e.target.value = "";
  };

  const audioBar = (
    <AudioControlBar
      status={ai.audio.recorderStatus}
      isProcessing={ai.isProcessing}
      processingStage={ai.processingStage}
      isDataLoaded={ai.isDataLoaded}
      isDegradedMode={ai.isDegradedMode}
      isOffline={ai.isOffline}
      elapsedSec={ai.audio.elapsedSec}
      waveformLevels={ai.audio.waveformLevels}
      audioDevices={ai.audio.audioDevices}
      selectedDeviceId={ai.audio.selectedDeviceId}
      onSelectDevice={ai.audio.setSelectedDeviceId}
      audioUrl={ai.audio.audioUrl}
      audioDurationSec={ai.audio.audioDurationSec}
      isPlaying={ai.audio.isPlaying}
      playbackTime={ai.audio.playbackTime}
      onStart={() => void ai.audio.startRecording()}
      onStop={ai.audio.stopRecording}
      onUploadFile={(file) => {
        ai.audio.loadUploadedAudio(file);
      }}
      onTogglePlayback={ai.audio.togglePlayback}
      onSeekPlayback={ai.audio.seekPlayback}
      onReset={ai.resetSession}
    />
  );

  return (
    <div className="mx-auto w-full max-w-[1200px] space-y-4 pb-28 lg:pb-8">
      {/* Hidden upload proxy triggered from empty-state card */}
      <input
        ref={uploadProxyRef}
        type="file"
        accept="audio/*,.webm,.mp3,.m4a,.wav,.ogg,.flac"
        className="hidden"
        onChange={handleProxyUpload}
      />

      {/* Page Header */}
      <header
        data-tour="tahfidzai-header"
        className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              Tahfidz AI
            </h1>
            <Button
              type="button"
              onClick={restartTour}
              variant="ghost"
              size="icon"
              className="h-7 w-7 rounded-full text-muted-foreground hover:text-primary"
              title="Mulai Panduan Tahfidz AI"
            >
              <HelpCircle className="h-4 w-4" />
            </Button>
            {ai.isDataLoaded && (
              <span className="hidden md:inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                Korpus siap
              </span>
            )}
          </div>
          <p className="text-[13px] text-muted-foreground">
            {ai.mode === "detect"
              ? "Deteksi ayat dari suara dan evaluasi bacaan secara langsung"
              : "Verifikasi terarah terhadap rentang ayat target pilihan muhafiz"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {ai.mode === "detect" && santriList.length > 0 && (
            <Select
              value={ai.selectedSantriId ? String(ai.selectedSantriId) : "none"}
              onValueChange={(val) =>
                ai.setSelectedSantriId(val === "none" ? null : Number(val))
              }
            >
              <SelectTrigger className="h-9 w-[164px] bg-card text-xs font-medium">
                <SelectValue placeholder="Santri: Opsional" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Santri: Opsional</SelectItem>
                {santriList.map((s) => (
                  <SelectItem key={s.id_santri} value={String(s.id_santri)}>
                    {s.nama_santri}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          {/* Mode Segmented Control */}
          <div className="inline-flex h-9 items-center rounded-md bg-muted p-[3px] text-xs">
            <button
              type="button"
              onClick={() => ai.setMode("detect")}
              className={cn(
                "h-[30px] rounded-[5px] px-3 transition-colors",
                ai.mode === "detect"
                  ? "border border-border bg-card font-semibold text-foreground shadow-2xs"
                  : "font-medium text-muted-foreground hover:text-foreground"
              )}
            >
              Deteksi Suara
            </button>
            <button
              type="button"
              onClick={() => ai.setMode("target")}
              className={cn(
                "h-[30px] rounded-[5px] px-3 transition-colors",
                ai.mode === "target"
                  ? "border border-border bg-card font-semibold text-foreground shadow-2xs"
                  : "font-medium text-muted-foreground hover:text-foreground"
              )}
            >
              Verifikasi Target
            </button>
          </div>
        </div>
      </header>

      {/* Offline banner */}
      {ai.isOffline && (
        <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
          <WifiOff className="h-3.5 w-3.5 shrink-0" />
          <span>
            Sedang offline — transkripsi suara memerlukan internet, tetapi pencarian teks Arab manual tetap berfungsi.
          </span>
        </div>
      )}

      {/* Optional Target Context Bar */}
      {ai.mode === "target" && (
        <TargetContextBar
          santriList={santriList}
          surahOptions={ai.surahOptions}
          config={ai.targetConfig}
          onUpdateConfig={ai.updateTargetConfig}
          onApplyLastSetoran={(id, strategy) => void ai.applyLastSetoran(id, strategy)}
          isLoadingLastSetoran={ai.isLoadingLastSetoran}
          lastSetoranNote={ai.lastSetoranNote}
        />
      )}

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_388px]">
        <div className="min-w-0 space-y-3.5">
          <MushafEvaluationCanvas
            mode={ai.mode}
            status={ai.audio.recorderStatus}
            isProcessing={ai.isProcessing}
            isDataLoaded={ai.isDataLoaded}
            notFound={ai.notFound}
            hideText={ai.mode === "target" && ai.targetConfig.hideText}
            viewStyle={ai.viewStyle}
            onChangeViewStyle={ai.setViewStyle}
            activePassage={ai.activePassage}
            evaluation={ai.evaluation}
            manualTags={ai.manualTags}
            onToggleWordTag={ai.toggleWordTag}
            contextAyahs={ai.contextAyahs}
            transcript={ai.transcript}
            liveTranscript={ai.audio.liveTranscript}
            engineUsed={ai.engineUsed}
            onRematchTranscript={(text) => void ai.rematchFromTranscript(text)}
            onTriggerUpload={() => uploadProxyRef.current?.click()}
            onOpenFullMushaf={handleOpenFullMushaf}
            forceTranscriptOpen={forceTranscriptOpen}
          />

          {/* Desktop Audio Control Bar */}
          <div className="hidden lg:block">{audioBar}</div>
        </div>

        <AnalysisSidePanel
          activePassage={ai.activePassage}
          alternatives={ai.alternatives}
          evaluation={ai.evaluation}
          mutasyabihat={ai.mutasyabihat}
          isMutasyabihatLoading={ai.isMutasyabihatLoading}
          sessionHistory={ai.sessionHistory}
          error={ai.error}
          selectedSantriName={selectedSantriObj?.nama_santri}
          hasRetryAudio={Boolean(ai.audio.lastAudioBlob)}
          onSendToSetoran={handleSendToSetoran}
          onSelectCandidate={ai.selectCandidate}
          onRetryAudio={ai.retryLastAudio}
          onOpenManualEdit={handleOpenManualEdit}
          onLoadHistoryItem={ai.loadHistoryItem}
        />
      </div>

      {/* Mobile Sticky Compact Audio Control Bar (docked neatly above Mobile Dock) */}
      <div className="fixed inset-x-0 bottom-[60px] z-30 border-t border-border bg-background/95 px-3 py-2 backdrop-blur lg:hidden">
        {audioBar}
      </div>
    </div>
  );
};

export default TahfidzAi;
