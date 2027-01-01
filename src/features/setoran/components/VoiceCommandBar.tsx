import { useState, type PointerEvent } from "react";
import {
  Keyboard,
  Layers,
  Loader2,
  Lock,
  Mic,
  Square,
  Unlock,
  WifiOff,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { VoiceOperationalMode, VoiceState } from "../types/voice.types";

export interface VoiceCommandBarProps {
  variant: "desktop" | "mobile";
  voiceState: VoiceState;
  operationalMode: VoiceOperationalMode;
  onOperationalModeChange: (mode: VoiceOperationalMode) => void;
  isRecording: boolean;
  isLocked: boolean;
  isNearLimit: boolean;
  elapsedMs: number;
  audioLevel: number;
  batchQueueCount: number;
  quickTextOpen: boolean;
  onQuickTextOpenChange: (open: boolean) => void;
  isOnline: boolean;
  onStartCapture: (locked?: boolean) => void;
  onStopCapture: () => void;
  onCancel: () => void;
  onToggleLock: () => void;
  onSubmitQuickText: (text: string) => void;
}

function formatTimer(ms: number): string {
  const sec = Math.min(20, Math.floor(ms / 1000));
  return `0:${String(sec).padStart(2, "0")}`;
}

export function VoiceCommandBar({
  variant,
  voiceState,
  operationalMode,
  onOperationalModeChange,
  isRecording,
  isLocked,
  isNearLimit,
  elapsedMs,
  audioLevel,
  batchQueueCount,
  quickTextOpen,
  onQuickTextOpenChange,
  isOnline,
  onStartCapture,
  onStopCapture,
  onCancel,
  onToggleLock,
  onSubmitQuickText,
}: VoiceCommandBarProps) {
  const [quickText, setQuickText] = useState("");
  const isProcessing = voiceState === "PROCESSING" || voiceState === "REQUESTING_MIC";
  const isMobile = variant === "mobile";

  const handlePointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (isLocked || isProcessing) return;
    if (e.button !== 0 && e.pointerType === "mouse") return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    onStartCapture(false);
  };

  const handlePointerUp = () => {
    if (isLocked || !isRecording) return;
    onStopCapture();
  };

  const handleQuickSubmit = () => {
    const trimmed = quickText.trim();
    if (!trimmed) return;
    onSubmitQuickText(trimmed);
    setQuickText("");
  };

  const bars = [0.35, 0.65, 1.0, 0.75, 0.45];

  return (
    <div
      className={cn(
        "rounded-xl border border-border bg-card transition-colors",
        isMobile
          ? "sticky bottom-14 z-20 p-2 shadow-sm lg:hidden"
          : "hidden lg:block px-3 py-2",
        isRecording && "border-primary/60 bg-primary/5",
      )}
      data-voice-variant={variant}
    >
      <div className="flex flex-wrap items-center gap-2">
        {/* Hold-to-Talk / Stop Mic Trigger */}
        {isRecording && isLocked ? (
          <Button
            type="button"
            size="sm"
            onClick={onStopCapture}
            className="h-9 gap-1.5 bg-primary text-primary-foreground font-semibold shrink-0"
            aria-label="Hentikan rekaman suara"
          >
            <Square className="h-3.5 w-3.5 fill-current" />
            <span>Selesai</span>
          </Button>
        ) : (
          <Button
            type="button"
            size="sm"
            variant={isRecording ? "default" : "outline"}
            disabled={isProcessing}
            onPointerDown={handlePointerDown}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className={cn(
              "h-9 gap-1.5 font-semibold select-none touch-none shrink-0",
              isRecording
                ? "bg-primary text-primary-foreground"
                : "border-primary/40 text-foreground hover:bg-primary/10 hover:text-primary",
              isMobile && "flex-1 justify-center h-10",
            )}
            aria-label="Tahan untuk merekam perintah suara setoran"
          >
            {isProcessing ? (
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
            ) : (
              <Mic className={cn("h-4 w-4", !isRecording && "text-primary")} />
            )}
            <span className="text-xs">
              {voiceState === "REQUESTING_MIC"
                ? "Meminta mic..."
                : voiceState === "PROCESSING"
                  ? "Memproses..."
                  : isRecording
                    ? "Merekam... lepas kirim"
                    : isMobile
                      ? "Tahan & Ucapkan Setoran"
                      : "Tahan Bicara"}
            </span>
          </Button>
        )}

        {/* Lock / Hands-free Toggle */}
        {!isProcessing ? (
          <Button
            type="button"
            variant={isLocked ? "default" : "ghost"}
            size="icon"
            className="h-9 w-9 shrink-0"
            onClick={() => {
              if (isRecording) {
                onToggleLock();
              } else {
                onStartCapture(true);
              }
            }}
            title={isLocked ? "Lepas kunci rekaman" : "Ketuk untuk rekam tanpa menahan (Tap-to-Lock)"}
            aria-label={isLocked ? "Lepas kunci rekaman" : "Kunci rekaman suara"}
          >
            {isLocked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5 text-muted-foreground" />}
          </Button>
        ) : null}

        {/* Live RMS Audio Level & Timer */}
        {isRecording ? (
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex items-end gap-0.5 h-5" aria-hidden="true">
              {bars.map((mult, idx) => (
                <span
                  key={idx}
                  className="w-1 rounded-full bg-primary transition-all duration-75"
                  style={{
                    height: `${Math.max(4, Math.round((0.15 + audioLevel * 0.85) * 18 * mult))}px`,
                  }}
                />
              ))}
            </div>
            <span
              className={cn(
                "text-xs font-mono tabular-nums font-medium",
                isNearLimit ? "text-amber-600 dark:text-amber-400 animate-pulse" : "text-foreground",
              )}
            >
              {formatTimer(elapsedMs)} / 0:20
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground hover:text-destructive"
              onClick={onCancel}
              aria-label="Batalkan rekaman"
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          </div>
        ) : isProcessing ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 text-xs text-muted-foreground gap-1"
            onClick={onCancel}
          >
            <X className="h-3.5 w-3.5" />
            Batalkan
          </Button>
        ) : (
          <span className="hidden xl:inline text-[11px] text-muted-foreground truncate">
            Contoh: &quot;Ahmad, An-Naba 1–20, lancar, 2 salah harakat&quot;
          </span>
        )}

        {/* Right Utilities */}
        <div className="flex items-center gap-1.5 ml-auto shrink-0">
          {!isOnline ? (
            <Badge
              variant="outline"
              className="text-[10px] h-6 gap-1 border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300"
            >
              <WifiOff className="h-3 w-3" />
              Offline
            </Badge>
          ) : null}

          <Button
            type="button"
            variant={operationalMode === "batch" ? "default" : "outline"}
            size="sm"
            className="h-8 text-[11px] gap-1 px-2.5"
            onClick={() =>
              onOperationalModeChange(operationalMode === "batch" ? "single" : "batch")
            }
            title="Mode Cepat Beruntun untuk menyimak banyak santri"
          >
            <Layers className="h-3.5 w-3.5" />
            <span className={cn(isMobile && "hidden sm:inline")}>Beruntun</span>
            {batchQueueCount > 0 ? (
              <Badge variant="secondary" className="h-4 px-1 text-[10px] tabular-nums ml-0.5">
                {batchQueueCount}
              </Badge>
            ) : null}
          </Button>

          <Button
            type="button"
            variant={quickTextOpen ? "secondary" : "ghost"}
            size="icon"
            className="h-8 w-8"
            onClick={() => onQuickTextOpenChange(!quickTextOpen)}
            title="Ketik Cepat 1 Baris / Dikte Keyboard OS"
            aria-label="Buka input ketik cepat 1 baris"
          >
            <Keyboard className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Expandable 1-Line Quick Text / OS Dictation Input */}
      {quickTextOpen ? (
        <div className="flex items-center gap-2 mt-2 pt-2 border-t border-border">
          <Input
            value={quickText}
            onChange={(e) => setQuickText(e.target.value)}
            placeholder="Ketik atau dikte: Ahmad, An-Naba 1-20, lancar, 2 salah harakat"
            className="h-8 text-xs flex-1"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleQuickSubmit();
              }
            }}
          />
          <Button
            type="button"
            size="sm"
            className="h-8 text-xs shrink-0"
            disabled={!quickText.trim()}
            onClick={handleQuickSubmit}
          >
            Isi Form
          </Button>
        </div>
      ) : null}
    </div>
  );
}
