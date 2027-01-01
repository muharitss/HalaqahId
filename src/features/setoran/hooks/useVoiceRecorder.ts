import { useCallback, useEffect, useRef, useState } from "react";

export const MIN_RECORDING_MS = 700;
export const MAX_RECORDING_MS = 20_000;
export const WARNING_RECORDING_MS = 17_000;
const SILENCE_PEAK_DBFS = -45;

const MIME_CANDIDATES: readonly string[] = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/ogg;codecs=opus",
  "audio/mp4;codecs=mp4a.40.2",
  "audio/mp4",
];

function selectSupportedMimeType(): string | undefined {
  if (typeof MediaRecorder === "undefined" || typeof MediaRecorder.isTypeSupported !== "function") {
    return undefined;
  }
  return MIME_CANDIDATES.find((mime) => MediaRecorder.isTypeSupported(mime));
}

function createMediaRecorderSafe(stream: MediaStream, mimeType?: string): MediaRecorder {
  if (mimeType) {
    try {
      return new MediaRecorder(stream, {
        mimeType,
        audioBitsPerSecond: 24_000,
      });
    } catch {
      // Safari iOS fallback: omit audioBitsPerSecond when hardware encoder rejects bitrate hint
      return new MediaRecorder(stream, { mimeType });
    }
  }
  return new MediaRecorder(stream);
}

export interface RecordedAudioResult {
  blob: Blob;
  durationMs: number;
  peakDbfs: number;
  mimeType: string;
  tooShort: boolean;
  tooQuiet: boolean;
}

export interface UseVoiceRecorderOptions {
  onComplete: (result: RecordedAudioResult) => void;
  onPermissionDenied?: () => void;
  onCancelled?: () => void;
}

export function useVoiceRecorder({
  onComplete,
  onPermissionDenied,
  onCancelled,
}: UseVoiceRecorderOptions) {
  const [isRecording, setIsRecording] = useState(false);
  const [isRequestingMic, setIsRequestingMic] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [audioLevel, setAudioLevel] = useState(0);

  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startedAtRef = useRef<number>(0);
  const peakDbfsRef = useRef<number>(-100);
  const cancelledRef = useRef<boolean>(false);
  const stoppingRef = useRef<boolean>(false);

  const onCompleteRef = useRef(onComplete);
  const onDeniedRef = useRef(onPermissionDenied);
  const onCancelledRef = useRef(onCancelled);
  onCompleteRef.current = onComplete;
  onDeniedRef.current = onPermissionDenied;
  onCancelledRef.current = onCancelled;

  const cleanupResources = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (timerRef.current !== null) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    analyserRef.current = null;
    recorderRef.current = null;
    setIsRecording(false);
    setIsRequestingMic(false);
    setIsLocked(false);
    setAudioLevel(0);
  }, []);

  const stopRecording = useCallback(() => {
    const recorder = recorderRef.current;
    if (!recorder || stoppingRef.current) return;
    stoppingRef.current = true;
    try {
      navigator.vibrate?.(25);
    } catch {
      // Ignore unsupported vibrate
    }
    if (recorder.state !== "inactive") {
      recorder.stop();
    } else {
      cleanupResources();
    }
  }, [cleanupResources]);

  const cancelRecording = useCallback(() => {
    cancelledRef.current = true;
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    } else {
      cleanupResources();
      onCancelledRef.current?.();
    }
  }, [cleanupResources]);

  const startRecording = useCallback(
    async (locked = false): Promise<boolean> => {
      if (isRecording || isRequestingMic) return false;
      if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
        onDeniedRef.current?.();
        return false;
      }

      cancelledRef.current = false;
      stoppingRef.current = false;
      chunksRef.current = [];
      peakDbfsRef.current = -100;
      setElapsedMs(0);
      setIsRequestingMic(true);

      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            channelCount: 1,
            sampleRate: 16_000,
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
      } catch {
        setIsRequestingMic(false);
        onDeniedRef.current?.();
        return false;
      }

      streamRef.current = stream;

      // Real-time RMS silence gate via Web Audio API (0 KB extra bundle)
      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          const source = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 512;
          source.connect(analyser);
          audioCtxRef.current = ctx;
          analyserRef.current = analyser;
          const sampleBuf = new Float32Array(analyser.fftSize);

          const tickMeter = () => {
            if (!analyserRef.current) return;
            analyserRef.current.getFloatTimeDomainData(sampleBuf);
            let sumSq = 0;
            for (let i = 0; i < sampleBuf.length; i++) {
              sumSq += sampleBuf[i] * sampleBuf[i];
            }
            const rms = Math.sqrt(sumSq / sampleBuf.length);
            const dbfs = rms > 0.000001 ? 20 * Math.log10(rms) : -100;
            if (dbfs > peakDbfsRef.current) {
              peakDbfsRef.current = dbfs;
            }
            const normalizedLevel = Math.max(0, Math.min(1, (dbfs + 60) / 50));
            setAudioLevel(normalizedLevel);
            rafRef.current = requestAnimationFrame(tickMeter);
          };
          rafRef.current = requestAnimationFrame(tickMeter);
        }
      } catch {
        // Non-fatal: continue recording even if AudioContext fails
        peakDbfsRef.current = -20;
      }

      const preferredMime = selectSupportedMimeType();
      let recorder: MediaRecorder;
      try {
        recorder = createMediaRecorderSafe(stream, preferredMime);
      } catch {
        cleanupResources();
        onDeniedRef.current?.();
        return false;
      }

      recorderRef.current = recorder;
      startedAtRef.current = Date.now();
      const chosenMime = recorder.mimeType || preferredMime || "audio/webm";

      recorder.ondataavailable = (ev: BlobEvent) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const durationMs = Date.now() - startedAtRef.current;
        const wasCancelled = cancelledRef.current;
        const peakDbfs = peakDbfsRef.current;
        const hadAnalyser = analyserRef.current !== null;
        const mimeType = chosenMime.split(";")[0].trim().toLowerCase() || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: mimeType });
        chunksRef.current = [];
        cleanupResources();

        if (wasCancelled) {
          onCancelledRef.current?.();
          return;
        }

        const tooShort = durationMs < MIN_RECORDING_MS;
        const tooQuiet = hadAnalyser && peakDbfs < SILENCE_PEAK_DBFS;

        onCompleteRef.current({
          blob,
          durationMs,
          peakDbfs,
          mimeType,
          tooShort,
          tooQuiet,
        });
      };

      recorder.start(250);
      setIsRequestingMic(false);
      setIsRecording(true);
      setIsLocked(locked);

      try {
        navigator.vibrate?.(25);
      } catch {
        // Ignore
      }

      timerRef.current = setInterval(() => {
        const elapsed = Date.now() - startedAtRef.current;
        setElapsedMs(elapsed);
        if (elapsed >= MAX_RECORDING_MS) {
          stopRecording();
        }
      }, 100);

      return true;
    },
    [isRecording, isRequestingMic, cleanupResources, stopRecording],
  );

  const toggleLock = useCallback(() => {
    setIsLocked((prev) => !prev);
  }, []);

  useEffect(() => {
    return () => {
      cleanupResources();
    };
  }, [cleanupResources]);

  return {
    isRecording,
    isRequestingMic,
    isLocked,
    elapsedMs,
    audioLevel,
    isNearLimit: elapsedMs >= WARNING_RECORDING_MS,
    startRecording,
    stopRecording,
    cancelRecording,
    toggleLock,
  };
}
