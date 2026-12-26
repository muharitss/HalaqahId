import { useEffect, useRef, useState } from "react";
import Fuse from "fuse.js";
import axiosClient from "@/lib/axiosClient";
import { getErrorMessage } from "@/utils/error";
import {
  type Ayah,
  type DetectedAyahState,
  type ISpeechRecognition,
  type ISpeechRecognitionEvent,
} from "../types";
import { normalizeArabic } from "../utils/normalize";
import { setoranService } from "@/features/setoran/api/services/setoranService";

const PREFERRED_AUDIO_MIME_TYPES = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/ogg;codecs=opus",
  "audio/mp4",
];

const MAX_AUDIO_BYTES = 3.8 * 1024 * 1024;
const MAX_RECORDING_DURATION_MS = 180_000;

interface CorpusResponse {
  success?: boolean;
  data?: {
    surahs?: Array<{
      number: number;
      englishName: string;
      ayahs: Array<{
        text: string;
        numberInSurah: number;
      }>;
    }>;
  };
}

let cachedQuranAyahs: Ayah[] | null = null;

const getSupportedAudioMimeType = (): string | undefined => {
  if (typeof MediaRecorder === "undefined" || !MediaRecorder.isTypeSupported) return undefined;
  return PREFERRED_AUDIO_MIME_TYPES.find((type) => MediaRecorder.isTypeSupported(type));
};

export function useTahfidzAi() {
  const [liveTranscript, setLiveTranscript] = useState<string>("");
  const [detectedAyah, setDetectedAyah] = useState<DetectedAyahState | null | "not_found">(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isDataLoaded, setIsDataLoaded] = useState<boolean>(false);
  const [status, setStatus] = useState<"idle" | "recording">("idle");

  const isMountedRef = useRef(true);
  const isStartingRef = useRef(false);
  const maxDurationTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const recognitionRef = useRef<ISpeechRecognition | null>(null);
  const fuseRef = useRef<Fuse<Ayah> | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    isMountedRef.current = true;
    const abortController = new AbortController();

    const initQuranData = async () => {
      let allAyahs: Ayah[] = cachedQuranAyahs ?? [];

      if (allAyahs.length === 0) {
        try {
          const res = await axiosClient.get<CorpusResponse>("/quran/corpus", {
            signal: abortController.signal,
          });
          const surahs = res.data?.data?.surahs ?? [];
          allAyahs = surahs.flatMap((s) =>
            s.ayahs.map((a) => ({
              text: a.text,
              surahNumber: s.number,
              surahName: s.englishName,
              numberInSurah: a.numberInSurah,
              normalizedText: normalizeArabic(a.text),
            }))
          );
          if (allAyahs.length > 0) {
            cachedQuranAyahs = allAyahs;
          }
        } catch (err) {
          if (abortController.signal.aborted || !isMountedRef.current) return;
          console.error("Gagal memuat Al-Quran:", err);
          setErrorMessage("Gagal memuat data mushaf Al-Quran. Periksa koneksi internet.");
          return;
        }
      }

      if (!isMountedRef.current) return;
      fuseRef.current = new Fuse(allAyahs, {
        keys: ["normalizedText"],
        threshold: 0.4,
        includeScore: true,
        ignoreLocation: true,
      });
      setIsDataLoaded(true);
    };

    void initQuranData();

    // Browser Speech API Setup
    const SpeechRecognitionClass =
      (window as unknown as {
        SpeechRecognition?: new () => ISpeechRecognition;
        webkitSpeechRecognition?: new () => ISpeechRecognition;
      }).SpeechRecognition ||
      (window as unknown as {
        webkitSpeechRecognition?: new () => ISpeechRecognition;
      }).webkitSpeechRecognition;

    if (SpeechRecognitionClass) {
      recognitionRef.current = new SpeechRecognitionClass();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = "ar-SA";

      recognitionRef.current.onresult = (event: ISpeechRecognitionEvent) => {
        if (!isMountedRef.current) return;
        const transcript = Array.from(event.results)
          .map((result) => result[0].transcript)
          .join("");
        setLiveTranscript(transcript);
      };
    }

    return () => {
      isMountedRef.current = false;
      abortController.abort();
      if (maxDurationTimerRef.current) {
        clearTimeout(maxDurationTimerRef.current);
        maxDurationTimerRef.current = null;
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // Ignore if recognition was never started
        }
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        // Detach onstop so navigating away does not upload aborted audio
        mediaRecorderRef.current.onstop = null;
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // Ignore stop errors during unmount
        }
      }
      mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    };
  }, []);

  // Logika Pemrosesan AI (Whisper via Backend + Fuse)
  const handleFinalProcess = async (audioBlob: Blob) => {
    if (!isMountedRef.current) return;
    if (audioBlob.size < 2000) {
      setErrorMessage("Rekaman suara terlalu singkat atau kosong. Coba baca lebih lama.");
      return;
    }
    if (audioBlob.size > MAX_AUDIO_BYTES) {
      setErrorMessage("Ukuran rekaman melebihi batas 3,8 MB. Silakan rekam lebih singkat.");
      return;
    }

    setErrorMessage(null);
    setIsProcessing(true);

    try {
      const res = await setoranService.verifyAi(audioBlob);
      if (!isMountedRef.current) return;
      const whisperText = res.data?.text?.trim();

      if (!whisperText) {
        setErrorMessage("Transkrip suara kosong. Pastikan mikrofon aktif dan baca dengan jelas.");
        return;
      }

      setLiveTranscript(whisperText);

      if (fuseRef.current) {
        const searchResults = fuseRef.current.search(normalizeArabic(whisperText), { limit: 7 });

        if (searchResults.length > 0) {
          const primaryMatch = searchResults[0].item;
          const otherMatches = searchResults.slice(1, 4).map((r) => r.item);

          setDetectedAyah({ primary: primaryMatch, others: otherMatches });
        } else {
          setDetectedAyah("not_found");
        }
      }
    } catch (err) {
      if (!isMountedRef.current) return;
      console.error("Processing Error:", err);
      setErrorMessage(getErrorMessage(err, "Gagal memverifikasi audio AI"));
    } finally {
      if (isMountedRef.current) {
        setIsProcessing(false);
      }
    }
  };

  const onStop = () => {
    if (maxDurationTimerRef.current) {
      clearTimeout(maxDurationTimerRef.current);
      maxDurationTimerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    } else if (isMountedRef.current) {
      setStatus("idle");
    }
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore if recognition was not active
    }
  };

  const onStart = async () => {
    if (isStartingRef.current || status === "recording") return;
    isStartingRef.current = true;

    setLiveTranscript("");
    setDetectedAyah(null);
    setErrorMessage(null);

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      isStartingRef.current = false;
      setErrorMessage("Browser tidak mendukung perekaman audio.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!isMountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      mediaStreamRef.current = stream;

      const mimeType = getSupportedAudioMimeType();
      const recorder = new MediaRecorder(stream, {
        ...(mimeType ? { mimeType } : {}),
        audioBitsPerSecond: 32000,
      });

      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        if (maxDurationTimerRef.current) {
          clearTimeout(maxDurationTimerRef.current);
          maxDurationTimerRef.current = null;
        }
        const recordedMimeType = recorder.mimeType || mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: recordedMimeType });
        chunksRef.current = [];
        stream.getTracks().forEach((track) => track.stop());
        mediaStreamRef.current = null;
        if (!isMountedRef.current) return;
        setStatus("idle");
        void handleFinalProcess(blob);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setStatus("recording");

      maxDurationTimerRef.current = setTimeout(() => {
        onStop();
      }, MAX_RECORDING_DURATION_MS);

      try {
        recognitionRef.current?.start();
      } catch (e) {
        console.warn("Recognition start failed", e);
      }
    } catch (err) {
      if (!isMountedRef.current) return;
      console.error("Mic error:", err);
      setStatus("idle");
      setErrorMessage("Gagal mengakses mikrofon. Pastikan izin mikrofon diberikan.");
    } finally {
      isStartingRef.current = false;
    }
  };

  const resetSession = () => {
    setLiveTranscript("");
    setDetectedAyah(null);
    setErrorMessage(null);
  };

  return {
    liveTranscript,
    detectedAyah,
    errorMessage,
    isProcessing,
    isDataLoaded,
    status,
    onStart,
    onStop,
    resetSession,
  };
}
