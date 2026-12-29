import { useRef } from "react";
import { Loader2, Mic, Pause, Play, RotateCcw, Square, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { MAX_RECORDING_SECONDS } from "../hooks/useAudioRecorder";

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export interface AudioControlBarProps {
  status: "idle" | "recording";
  isProcessing: boolean;
  processingStage?: string;
  isDataLoaded: boolean;
  isDegradedMode?: boolean;
  isOffline?: boolean;
  elapsedSec: number;
  waveformLevels: number[];
  audioDevices: MediaDeviceInfo[];
  selectedDeviceId: string;
  onSelectDevice: (deviceId: string) => void;
  audioUrl: string | null;
  audioDurationSec: number;
  isPlaying: boolean;
  playbackTime: number;
  onStart: () => void;
  onStop: () => void;
  onUploadFile: (file: File) => void;
  onTogglePlayback: () => void;
  onSeekPlayback: (ratio: number) => void;
  onReset: () => void;
}

export function AudioControlBar({
  status,
  isProcessing,
  processingStage,
  isDataLoaded,
  isDegradedMode = false,
  isOffline = false,
  elapsedSec,
  waveformLevels,
  audioDevices,
  selectedDeviceId,
  onSelectDevice,
  audioUrl,
  audioDurationSec,
  isPlaying,
  playbackTime,
  onStart,
  onStop,
  onUploadFile,
  onTogglePlayback,
  onSeekPlayback,
  onReset,
}: AudioControlBarProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isRecording = status === "recording";
  const hasRecording = Boolean(audioUrl) && !isRecording && !isProcessing;
  const audioDisabled = !isDataLoaded || isProcessing || isDegradedMode;

  const progressRatio =
    audioDurationSec > 0 ? Math.min(1, playbackTime / audioDurationSec) : 0;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadFile(file);
    }
    e.target.value = "";
  };

  const handleScrubClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = (e.clientX - rect.left) / rect.width;
    onSeekPlayback(ratio);
  };

  return (
    <div
      data-tour="tahfidzai-record-btn"
      className={cn(
        "flex h-14 w-full items-center gap-2.5 sm:gap-3.5 rounded-[10px] border bg-card px-2.5 sm:px-3.5 shadow-xs transition-colors",
        isRecording
          ? "border-red-200 dark:border-red-900/70"
          : "border-border"
      )}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*,.webm,.mp3,.m4a,.wav,.ogg,.flac"
        className="hidden"
        onChange={handleFileChange}
      />

      {/* Left primary compact action (height 36px — never a giant circle) */}
      {isRecording ? (
        <Button
          type="button"
          size="sm"
          variant="destructive"
          className="h-9 shrink-0 gap-1.5 rounded-md px-3.5 font-semibold"
          onClick={onStop}
        >
          <Square className="h-3 w-3 fill-current" />
          <span>Hentikan</span>
        </Button>
      ) : isProcessing ? (
        <Button
          type="button"
          size="sm"
          variant="secondary"
          disabled
          className="h-9 shrink-0 gap-1.5 rounded-md px-3.5"
        >
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          <span className="hidden sm:inline">Memproses...</span>
        </Button>
      ) : hasRecording ? (
        <Button
          type="button"
          size="sm"
          variant="secondary"
          disabled={audioDisabled}
          className="h-9 shrink-0 gap-1.5 rounded-md px-3 font-medium"
          onClick={onStart}
        >
          <span className="h-2 w-2 rounded-full bg-primary" />
          <span className="hidden sm:inline">Rekam Lagi</span>
          <span className="sm:hidden">Rekam</span>
        </Button>
      ) : (
        <Button
          type="button"
          size="sm"
          disabled={audioDisabled}
          className="h-9 shrink-0 gap-1.5 rounded-md px-3.5 font-semibold"
          onClick={onStart}
          title={
            isDegradedMode
              ? "Verifikasi suara AI belum aktif untuk lembaga ini"
              : isOffline
                ? "Offline — rekaman tetap tersimpan untuk diproses nanti"
                : "Mulai merekam bacaan Al-Qur'an"
          }
        >
          <Mic className="h-3.5 w-3.5" />
          <span>Mulai Dengarkan</span>
        </Button>
      )}

      {/* Middle area: Waveform / Inline Player / Processing Stage */}
      {isProcessing ? (
        <div className="flex min-w-0 flex-1 items-center gap-2 text-xs text-muted-foreground">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
            <div className="h-full w-2/3 animate-pulse rounded-full bg-primary" />
          </div>
          <span className="truncate font-medium">
            {processingStage || "Mencocokkan ayat..."}
          </span>
        </div>
      ) : hasRecording ? (
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-8 w-8 shrink-0 rounded-full"
            onClick={onTogglePlayback}
            aria-label={isPlaying ? "Jeda rekaman" : "Putar rekaman"}
          >
            {isPlaying ? (
              <Pause className="h-3.5 w-3.5" />
            ) : (
              <Play className="h-3.5 w-3.5 translate-x-[1px]" />
            )}
          </Button>
          <div
            role="slider"
            tabIndex={0}
            aria-label="Posisi pemutaran audio"
            aria-valuemin={0}
            aria-valuemax={audioDurationSec}
            aria-valuenow={Math.round(playbackTime)}
            onClick={handleScrubClick}
            className="flex h-6 flex-1 cursor-pointer items-center"
          >
            <div className="h-1 w-full overflow-hidden rounded-full bg-border">
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-150"
                style={{ width: `${Math.round(progressRatio * 100)}%` }}
              />
            </div>
          </div>
          <span className="shrink-0 text-[11px] font-medium tabular-nums text-muted-foreground">
            {formatClock(playbackTime)} / {formatClock(audioDurationSec)}
          </span>
        </div>
      ) : (
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div
            className="hidden sm:flex h-7 flex-1 items-center justify-center gap-1"
            aria-hidden="true"
          >
            {waveformLevels.map((level, idx) => (
              <span
                key={idx}
                className={cn(
                  "w-[3px] rounded-full transition-all duration-100",
                  isRecording
                    ? level > 0.35
                      ? "bg-primary"
                      : "bg-zinc-400 dark:bg-zinc-500"
                    : "bg-zinc-300 dark:bg-zinc-700"
                )}
                style={{ height: `${Math.max(4, Math.round(level * 26))}px` }}
              />
            ))}
          </div>
          <div className="flex shrink-0 items-center gap-1.5 text-xs tabular-nums">
            {isRecording && (
              <span className="h-2 w-2 animate-pulse rounded-full bg-destructive" />
            )}
            <span
              className={cn(
                "font-medium",
                isRecording
                  ? "text-red-700 dark:text-red-400 font-semibold"
                  : "text-muted-foreground"
              )}
            >
              {formatClock(elapsedSec)} / {formatClock(MAX_RECORDING_SECONDS)}
            </span>
          </div>
        </div>
      )}

      {/* Right compact controls */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        {!isRecording && !hasRecording && audioDevices.length > 0 && (
          <div className="hidden md:block">
            <Select
              value={selectedDeviceId}
              onValueChange={onSelectDevice}
              disabled={audioDisabled}
            >
              <SelectTrigger className="h-8 max-w-[156px] border-0 bg-muted text-xs font-medium shadow-none">
                <SelectValue placeholder="Mikrofon" />
              </SelectTrigger>
              <SelectContent>
                {audioDevices.map((d, i) => (
                  <SelectItem key={d.deviceId || `mic-${i}`} value={d.deviceId || `mic-${i}`}>
                    {d.label || `Mikrofon ${i + 1}`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {!isRecording && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={audioDisabled}
            className="h-8 gap-1.5 px-2.5 text-xs font-medium"
            onClick={() => fileInputRef.current?.click()}
            title="Unggah rekaman audio (maks. 3,8 MB)"
          >
            <Upload className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Unggah</span>
          </Button>
        )}

        {hasRecording && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground"
            onClick={onReset}
            title="Reset sesi"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </Button>
        )}
      </div>
    </div>
  );
}
