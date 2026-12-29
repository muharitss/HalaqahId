import { useCallback, useEffect, useRef, useState } from "react";
import type { ISpeechRecognition, ISpeechRecognitionEvent } from "../types";

export const MAX_AUDIO_BYTES = 3.8 * 1024 * 1024;
export const MIN_AUDIO_BYTES = 2000;
export const MAX_RECORDING_SECONDS = 180;
export const WAVEFORM_BAR_COUNT = 16;

const PREFERRED_AUDIO_MIME_TYPES = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/ogg;codecs=opus",
  "audio/mp4",
];

const ALLOWED_EXTENSIONS = /\.(webm|mp3|m4a|wav|ogg|flac)$/i;

const IDLE_WAVEFORM = [
  0.22, 0.32, 0.20, 0.42, 0.24, 0.34, 0.18, 0.38,
  0.22, 0.40, 0.26, 0.32, 0.20, 0.30, 0.22, 0.24,
];

function getSupportedAudioMimeType(): string | undefined {
  if (typeof MediaRecorder === "undefined" || !MediaRecorder.isTypeSupported) {
    return undefined;
  }
  return PREFERRED_AUDIO_MIME_TYPES.find((type) => MediaRecorder.isTypeSupported(type));
}

function getSpeechRecognitionCtor(): (new () => ISpeechRecognition) | undefined {
  const win = window as unknown as {
    SpeechRecognition?: new () => ISpeechRecognition;
    webkitSpeechRecognition?: new () => ISpeechRecognition;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition;
}

export interface UseAudioRecorderOptions {
  onRecordingComplete: (blob: Blob, durationSec: number) => void;
  onError: (message: string) => void;
}

export function useAudioRecorder({
  onRecordingComplete,
  onError,
}: UseAudioRecorderOptions) {
  const [recorderStatus, setRecorderStatus] = useState<"idle" | "recording">("idle");
  const [elapsedSec, setElapsedSec] = useState(0);
  const [waveformLevels, setWaveformLevels] = useState<number[]>(IDLE_WAVEFORM);
  const [audioDevices, setAudioDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>("");
  const [liveTranscript, setLiveTranscript] = useState<string>("");
  const [lastAudioBlob, setLastAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioDurationSec, setAudioDurationSec] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackTime, setPlaybackTime] = useState(0);

  const isMountedRef = useRef(true);
  const isStartingRef = useRef(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recognitionRef = useRef<ISpeechRecognition | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number>(0);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const playerRef = useRef<HTMLAudioElement | null>(null);
  const currentAudioUrlRef = useRef<string | null>(null);

  const onCompleteRef = useRef(onRecordingComplete);
  const onErrorRef = useRef(onError);
  useEffect(() => {
    onCompleteRef.current = onRecordingComplete;
    onErrorRef.current = onError;
  }, [onRecordingComplete, onError]);

  const stopWaveformLoop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (isMountedRef.current) {
      setWaveformLevels(IDLE_WAVEFORM);
    }
  }, []);

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const stopRecognition = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore if not started
      }
    }
  }, []);

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  const stopPlayback = useCallback(() => {
    if (playerRef.current) {
      playerRef.current.pause();
      playerRef.current.src = "";
      playerRef.current = null;
    }
    if (isMountedRef.current) {
      setIsPlaying(false);
      setPlaybackTime(0);
    }
  }, []);

  const attachAudioUrl = useCallback(
    (blob: Blob, durationHintSec: number) => {
      stopPlayback();
      const nextUrl = URL.createObjectURL(blob);
      // Note: previous URL revocation is handled by caller/history or clearAudio
      currentAudioUrlRef.current = nextUrl;
      setLastAudioBlob(blob);
      setAudioUrl(nextUrl);
      setAudioDurationSec(durationHintSec);

      const probe = new Audio(nextUrl);
      probe.onloadedmetadata = () => {
        if (
          isMountedRef.current &&
          Number.isFinite(probe.duration) &&
          probe.duration > 0
        ) {
          setAudioDurationSec(Math.round(probe.duration));
        }
      };
      return nextUrl;
    },
    [stopPlayback]
  );

  const refreshDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      if (!isMountedRef.current) return;
      const inputs = devices.filter((d) => d.kind === "audioinput");
      setAudioDevices(inputs);
      if (inputs.length > 0 && !selectedDeviceId) {
        setSelectedDeviceId(inputs[0].deviceId);
      }
    } catch {
      // Ignore device enumeration errors
    }
  }, [selectedDeviceId]);

  useEffect(() => {
    isMountedRef.current = true;
    void refreshDevices();

    const SpeechCtor = getSpeechRecognitionCtor();
    if (SpeechCtor) {
      const rec = new SpeechCtor();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = "ar-SA";
      rec.onresult = (event: ISpeechRecognitionEvent) => {
        if (!isMountedRef.current) return;
        const transcript = Array.from(event.results)
          .map((r) => r[0].transcript)
          .join("");
        setLiveTranscript(transcript);
      };
      recognitionRef.current = rec;
    }

    return () => {
      isMountedRef.current = false;
      stopTimer();
      stopWaveformLoop();
      stopRecognition();
      stopPlayback();
      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        recorderRef.current.onstop = null;
        try {
          recorderRef.current.stop();
        } catch {
          // Ignore unmount stop error
        }
      }
      stopStream();
      if (currentAudioUrlRef.current) {
        URL.revokeObjectURL(currentAudioUrlRef.current);
        currentAudioUrlRef.current = null;
      }
    };
  }, [refreshDevices, stopPlayback, stopRecognition, stopStream, stopTimer, stopWaveformLoop]);

  const stopRecording = useCallback(() => {
    stopTimer();
    stopWaveformLoop();
    stopRecognition();
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    } else if (isMountedRef.current) {
      setRecorderStatus("idle");
    }
  }, [stopRecognition, stopTimer, stopWaveformLoop]);

  const startWaveformMonitor = useCallback((stream: MediaStream) => {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.72;
      source.connect(analyser);
      audioCtxRef.current = ctx;

      const data = new Uint8Array(analyser.frequencyBinCount);
      let lastUpdate = 0;
      const tick = (now: number) => {
        if (!isMountedRef.current) return;
        if (now - lastUpdate > 65) {
          analyser.getByteFrequencyData(data);
          const step = Math.max(1, Math.floor(data.length / WAVEFORM_BAR_COUNT));
          const bars: number[] = [];
          for (let i = 0; i < WAVEFORM_BAR_COUNT; i++) {
            const val = data[Math.min(i * step, data.length - 1)] ?? 0;
            bars.push(Math.max(0.18, Math.min(1, val / 185)));
          }
          setWaveformLevels(bars);
          lastUpdate = now;
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      // Ignore AudioContext init failure
    }
  }, []);

  const startRecording = useCallback(async () => {
    if (isStartingRef.current || recorderStatus === "recording") return;
    isStartingRef.current = true;
    stopPlayback();
    setLiveTranscript("");
    setElapsedSec(0);

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      isStartingRef.current = false;
      onErrorRef.current(
        "Browser tidak mendukung perekaman audio. Silakan gunakan tombol Unggah Audio."
      );
      return;
    }

    try {
      const audioConstraints: MediaTrackConstraints | boolean = selectedDeviceId
        ? { deviceId: { exact: selectedDeviceId } }
        : true;
      const stream = await navigator.mediaDevices.getUserMedia({ audio: audioConstraints });
      if (!isMountedRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      streamRef.current = stream;
      void refreshDevices();

      const mimeType = getSupportedAudioMimeType();
      const recorder = new MediaRecorder(stream, {
        ...(mimeType ? { mimeType } : {}),
        audioBitsPerSecond: 32000,
      });

      chunksRef.current = [];
      startTimeRef.current = Date.now();

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };

      recorder.onstop = () => {
        stopTimer();
        stopWaveformLoop();
        stopRecognition();
        const durationSec = Math.max(
          1,
          Math.round((Date.now() - startTimeRef.current) / 1000)
        );
        const recordedMimeType = recorder.mimeType || mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: recordedMimeType });
        chunksRef.current = [];
        stopStream();
        if (!isMountedRef.current) return;
        setRecorderStatus("idle");

        if (blob.size < MIN_AUDIO_BYTES) {
          onErrorRef.current(
            "Rekaman suara terlalu singkat atau hening. Coba baca minimal 1 ayat dengan jelas."
          );
          return;
        }
        if (blob.size > MAX_AUDIO_BYTES) {
          onErrorRef.current(
            "Ukuran rekaman melebihi batas 3,8 MB. Silakan rekam lebih singkat."
          );
          return;
        }

        attachAudioUrl(blob, durationSec);
        onCompleteRef.current(blob, durationSec);
      };

      recorderRef.current = recorder;
      recorder.start();
      setRecorderStatus("recording");
      startWaveformMonitor(stream);

      timerRef.current = setInterval(() => {
        const secs = Math.floor((Date.now() - startTimeRef.current) / 1000);
        if (secs >= MAX_RECORDING_SECONDS) {
          setElapsedSec(MAX_RECORDING_SECONDS);
          stopRecording();
        } else {
          setElapsedSec(secs);
        }
      }, 250);

      try {
        recognitionRef.current?.start();
      } catch {
        // Live speech preview is optional; continue recording smoothly
      }
    } catch (err) {
      if (!isMountedRef.current) return;
      stopStream();
      setRecorderStatus("idle");
      const name = err instanceof Error ? err.name : "";
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        onErrorRef.current(
          "Izin mikrofon ditolak browser. Aktifkan izin mikrofon di bilah alamat atau gunakan Unggah Audio."
        );
      } else {
        onErrorRef.current(
          "Gagal mengakses mikrofon. Pastikan perangkat terhubung dan izin mikrofon aktif."
        );
      }
    } finally {
      isStartingRef.current = false;
    }
  }, [
    attachAudioUrl,
    recorderStatus,
    refreshDevices,
    selectedDeviceId,
    startWaveformMonitor,
    stopPlayback,
    stopRecognition,
    stopRecording,
    stopStream,
    stopTimer,
    stopWaveformLoop,
  ]);

  const loadUploadedAudio = useCallback(
    (file: File): Blob | null => {
      const isValidType =
        file.type.startsWith("audio/") ||
        file.type === "video/webm" ||
        ALLOWED_EXTENSIONS.test(file.name);
      if (!isValidType) {
        onErrorRef.current(
          "Format file tidak didukung. Gunakan WebM, MP3, M4A, WAV, atau OGG."
        );
        return null;
      }
      if (file.size < MIN_AUDIO_BYTES) {
        onErrorRef.current("File audio terlalu kecil atau kosong.");
        return null;
      }
      if (file.size > MAX_AUDIO_BYTES) {
        onErrorRef.current("Ukuran file audio melebihi batas maksimal 3,8 MB.");
        return null;
      }
      setLiveTranscript("");
      setElapsedSec(0);
      attachAudioUrl(file, 0);
      onCompleteRef.current(file, 0);
      return file;
    },
    [attachAudioUrl]
  );

  const togglePlayback = useCallback(() => {
    if (!audioUrl) return;
    if (isPlaying && playerRef.current) {
      playerRef.current.pause();
      setIsPlaying(false);
      return;
    }
    if (!playerRef.current || playerRef.current.src !== audioUrl) {
      const audio = new Audio(audioUrl);
      audio.ontimeupdate = () => {
        if (isMountedRef.current) {
          setPlaybackTime(audio.currentTime);
        }
      };
      audio.onloadedmetadata = () => {
        if (
          isMountedRef.current &&
          Number.isFinite(audio.duration) &&
          audio.duration > 0
        ) {
          setAudioDurationSec(Math.round(audio.duration));
        }
      };
      audio.onended = () => {
        if (isMountedRef.current) {
          setIsPlaying(false);
          setPlaybackTime(0);
        }
      };
      playerRef.current = audio;
    }
    void playerRef.current
      .play()
      .then(() => {
        if (isMountedRef.current) setIsPlaying(true);
      })
      .catch(() => {
        if (isMountedRef.current) setIsPlaying(false);
      });
  }, [audioUrl, isPlaying]);

  const seekPlayback = useCallback(
    (ratio: number) => {
      const clamped = Math.max(0, Math.min(1, ratio));
      const target = clamped * (audioDurationSec || 0);
      setPlaybackTime(target);
      if (playerRef.current) {
        playerRef.current.currentTime = target;
      }
    },
    [audioDurationSec]
  );

  const setExternalAudioUrl = useCallback(
    (url: string | null, durationSec = 0) => {
      stopPlayback();
      setAudioUrl(url);
      setAudioDurationSec(durationSec);
      setLastAudioBlob(null);
    },
    [stopPlayback]
  );

  const clearAudio = useCallback(() => {
    stopPlayback();
    setLiveTranscript("");
    setElapsedSec(0);
    setLastAudioBlob(null);
    setAudioUrl(null);
    setAudioDurationSec(0);
  }, [stopPlayback]);

  return {
    recorderStatus,
    elapsedSec,
    waveformLevels,
    audioDevices,
    selectedDeviceId,
    setSelectedDeviceId,
    liveTranscript,
    lastAudioBlob,
    audioUrl,
    audioDurationSec,
    isPlaying,
    playbackTime,
    startRecording,
    stopRecording,
    loadUploadedAudio,
    togglePlayback,
    seekPlayback,
    setExternalAudioUrl,
    clearAudio,
  };
}
