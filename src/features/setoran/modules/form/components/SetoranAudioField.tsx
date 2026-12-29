import { useEffect, useRef, useState } from "react";
import {
  Mic,
  Square,
  Upload,
  Play,
  Trash2,
  Loader2,
  Volume2,
  WifiOff,
  HardDrive,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAudioRecorder } from "@/features/tahfidz-ai/hooks/useAudioRecorder";
import { setoranService } from "../../../api/services/setoranService";
import type { SetoranAudioRecord } from "../../../types";

export const MAX_PENDING_AUDIO = 3;
export const MAX_UPLOAD_AUDIO_BYTES = 20 * 1024 * 1024; // 20 MB

export interface PendingAudioClip {
  id: string;
  blob: Blob;
  fileName: string;
  durationSec: number;
  source: "record" | "upload" | "ai";
  previewUrl: string;
}

interface SetoranAudioFieldProps {
  setoranId?: number | null;
  existingAudio: SetoranAudioRecord[];
  removedAudioIds: number[];
  onToggleRemoveExisting: (idAudio: number) => void;
  pendingClips: PendingAudioClip[];
  onAddPendingClip: (clip: PendingAudioClip) => void;
  onRemovePendingClip: (id: string) => void;
  audioStorageConfigured?: boolean;
  isOffline?: boolean;
}

function formatDuration(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, "0")}`;
}

export function SetoranAudioField({
  setoranId,
  existingAudio,
  removedAudioIds,
  onToggleRemoveExisting,
  pendingClips,
  onAddPendingClip,
  onRemovePendingClip,
  audioStorageConfigured = true,
  isOffline = false,
}: SetoranAudioFieldProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [loadingAudioId, setLoadingAudioId] = useState<number | null>(null);
  const [playbackUrls, setPlaybackUrls] = useState<Record<number, string>>({});

  const activeExisting = existingAudio.filter(
    (a) => !removedAudioIds.includes(a.id_audio)
  );
  const totalCount = activeExisting.length + pendingClips.length;
  const canAddMore = totalCount < MAX_PENDING_AUDIO && !isOffline && audioStorageConfigured;

  const recorder = useAudioRecorder({
    onRecordingComplete: (blob, durationSec) => {
      if (blob.size > MAX_UPLOAD_AUDIO_BYTES) {
        toast.error("Ukuran rekaman melebihi batas maksimal 20 MB");
        return;
      }
      const previewUrl = URL.createObjectURL(blob);
      const ext = blob.type.includes("mp4") ? "m4a" : blob.type.includes("ogg") ? "ogg" : "webm";
      onAddPendingClip({
        id: `rec-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        blob,
        fileName: `setoran-${Date.now()}.${ext}`,
        durationSec: Math.round(durationSec),
        source: "record",
        previewUrl,
      });
    },
    onError: (msg) => {
      toast.error(msg);
    },
  });

  // Clean up preview URLs on unmount only for removed ones is handled by parent or unmount
  useEffect(() => {
    return () => {
      recorder.clearAudio();
    };
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > MAX_UPLOAD_AUDIO_BYTES) {
      toast.error("Ukuran file audio maksimal 20 MB");
      return;
    }
    if (!file.type.startsWith("audio/") && !/\.(webm|mp3|m4a|wav|ogg|flac)$/i.test(file.name)) {
      toast.error("Format file tidak didukung. Gunakan webm, mp3, m4a, wav, ogg, atau flac.");
      return;
    }
    const previewUrl = URL.createObjectURL(file);
    onAddPendingClip({
      id: `upl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      blob: file,
      fileName: file.name,
      durationSec: 0,
      source: "upload",
      previewUrl,
    });
  };

  const handlePlayExisting = async (audio: SetoranAudioRecord) => {
    if (!setoranId) return;
    if (playbackUrls[audio.id_audio]) return;
    setLoadingAudioId(audio.id_audio);
    try {
      const res = await setoranService.getAudioPlaybackUrl(setoranId, audio.id_audio);
      const playbackUrl = res.data?.url;
      if (playbackUrl) {
        setPlaybackUrls((prev) => ({ ...prev, [audio.id_audio]: playbackUrl }));
      }
    } catch (err: any) {
      toast.error(err?.message || "Gagal memuat rekaman audio");
    } finally {
      setLoadingAudioId(null);
    }
  };

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <Volume2 className="h-3.5 w-3.5 text-primary" />
            <span className="text-xs font-semibold text-foreground">
              Rekaman Audio Setoran
            </span>
            <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4 tabular-nums">
              {totalCount}/{MAX_PENDING_AUDIO}
            </Badge>
            <span className="text-[11px] text-muted-foreground">(Opsional)</span>
          </div>
          <p className="text-[11px] text-muted-foreground">
            Rekam langsung, unggah file (maks. 20 MB), atau lampirkan otomatis dari Tahfidz AI.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {recorder.recorderStatus === "recording" ? (
            <Button
              type="button"
              variant="destructive"
              size="sm"
              className="h-8 text-xs gap-1.5"
              onClick={recorder.stopRecording}
            >
              <Square className="h-3 w-3 fill-current" />
              Stop ({formatDuration(recorder.elapsedSec)})
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 text-xs gap-1.5"
              disabled={!canAddMore}
              onClick={() => void recorder.startRecording()}
            >
              <Mic className="h-3.5 w-3.5" />
              Rekam
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 text-xs gap-1.5"
            disabled={!canAddMore || recorder.recorderStatus === "recording"}
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="h-3.5 w-3.5" />
            Unggah
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*,.webm,.mp3,.m4a,.wav,.ogg,.flac"
            className="hidden"
            onChange={handleFileChange}
          />
        </div>
      </div>

      {isOffline && (
        <div className="flex items-center gap-2 rounded-lg border border-amber-500/20 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-800 dark:text-amber-300">
          <WifiOff className="h-3.5 w-3.5 shrink-0" />
          <span>Mode offline: lampiran audio hanya dapat direkam/diunggah saat koneksi aktif.</span>
        </div>
      )}

      {!isOffline && !audioStorageConfigured && (
        <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2 text-[11px] text-muted-foreground">
          <HardDrive className="h-3.5 w-3.5 shrink-0" />
          <span>Penyimpanan objek audio (S3/R2) belum dikonfigurasi pada environment server.</span>
        </div>
      )}

      {/* Existing saved audio */}
      {existingAudio.length > 0 && (
        <div className="space-y-2">
          {existingAudio.map((audio) => {
            const isMarkedRemoved = removedAudioIds.includes(audio.id_audio);
            const url = playbackUrls[audio.id_audio];
            return (
              <div
                key={audio.id_audio}
                className={`flex flex-col gap-2 rounded-lg border p-2.5 text-xs ${
                  isMarkedRemoved
                    ? "border-destructive/30 bg-destructive/5 opacity-60 line-through"
                    : "border-border bg-muted/20"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Badge variant="secondary" className="text-[10px] shrink-0">
                      Tersimpan
                    </Badge>
                    <span className="truncate font-medium">
                      {audio.mime_type} · {formatDuration(audio.duration_sec)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {!isMarkedRemoved && !url && setoranId ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-xs gap-1"
                        disabled={loadingAudioId === audio.id_audio}
                        onClick={() => void handlePlayExisting(audio)}
                      >
                        {loadingAudioId === audio.id_audio ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Play className="h-3 w-3" />
                        )}
                        Putar
                      </Button>
                    ) : null}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-muted-foreground hover:text-destructive"
                      onClick={() => onToggleRemoveExisting(audio.id_audio)}
                      aria-label={isMarkedRemoved ? "Batalkan hapus audio" : "Hapus audio"}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
                {url && !isMarkedRemoved ? (
                  <audio controls src={url} className="w-full h-8" preload="none" />
                ) : null}
              </div>
            );
          })}
        </div>
      )}

      {/* Pending new clips */}
      {pendingClips.length > 0 && (
        <div className="space-y-2">
          {pendingClips.map((clip) => (
            <div
              key={clip.id}
              className="flex flex-col gap-2 rounded-lg border border-primary/20 bg-primary/5 p-2.5 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Badge className="text-[10px] shrink-0 bg-primary/15 text-primary hover:bg-primary/20">
                    {clip.source === "ai"
                      ? "Dari Tahfidz AI"
                      : clip.source === "record"
                        ? "Rekaman Baru"
                        : "File Baru"}
                  </Badge>
                  <span className="truncate font-medium text-foreground">
                    {clip.fileName}
                    {clip.durationSec > 0 ? ` · ${formatDuration(clip.durationSec)}` : ""}
                  </span>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-muted-foreground hover:text-destructive shrink-0"
                  onClick={() => onRemovePendingClip(clip.id)}
                  aria-label="Hapus lampiran baru"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
              <audio controls src={clip.previewUrl} className="w-full h-8" preload="metadata" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
