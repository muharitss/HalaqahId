import { useEffect, useRef, useState } from "react";
import { useReactMediaRecorder } from "react-media-recorder";
import Fuse from "fuse.js";
import { toast } from "sonner";
import {
  type Ayah,
  type DetectedAyahState,
  type AlQuranCloudResponse,
  type AlQuranCloudSurah,
  type AlQuranCloudAyah,
  type ISpeechRecognition,
  type ISpeechRecognitionEvent,
} from "../types";
import axiosClient from "@/lib/axiosClient";
import { normalizeArabic } from "../utils/normalize";
import { surahNumberToName } from "@/utils/mushafUtils";
import { getErrorMessage } from "@/utils/error";

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export function useTahfidzAi() {
  const [liveTranscript, setLiveTranscript] = useState<string>("");
  const [detectedAyah, setDetectedAyah] = useState<DetectedAyahState | null | "not_found">(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isDataLoaded, setIsDataLoaded] = useState<boolean>(false);

  const recognitionRef = useRef<ISpeechRecognition | null>(null);
  const fuseRef = useRef<Fuse<Ayah> | null>(null);

  useEffect(() => {
    const initQuranData = async () => {
      const CACHE_KEY = "quran_data_v2";
      const cached = localStorage.getItem(CACHE_KEY);
      let allAyahs: Ayah[] = [];

      if (cached) {
        allAyahs = JSON.parse(cached);
      } else {
        try {
          const res = await axiosClient.get<AlQuranCloudResponse>("/quran/ayahs");
          const data = res.data;
          const surahs = (data as any)?.data?.surahs || [];
          allAyahs = surahs.flatMap((s: AlQuranCloudSurah, idx: number) => {
            const surahNum = s.number || idx + 1;
            const cleanName = surahNumberToName(surahNum);
            return s.ayahs.map((a: AlQuranCloudAyah) => ({
              text: a.text,
              surahNumber: surahNum,
              surahName: cleanName || s.englishName,
              numberInSurah: a.numberInSurah,
              normalizedText: normalizeArabic(a.text),
            }));
          });
          localStorage.setItem(CACHE_KEY, JSON.stringify(allAyahs));
        } catch (err) {
          console.error("Gagal memuat Al-Quran:", err);
          return;
        }
      }

      fuseRef.current = new Fuse(allAyahs, {
        keys: ["normalizedText"],
        threshold: 0.4,
        includeScore: true,
        ignoreLocation: true,
      });
      setIsDataLoaded(true);
    };

    initQuranData();

    const SpeechRecognitionClass =
      (window as unknown as { SpeechRecognition?: new () => ISpeechRecognition }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => ISpeechRecognition }).webkitSpeechRecognition;

    if (SpeechRecognitionClass) {
      recognitionRef.current = new SpeechRecognitionClass();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = "ar-SA";

      recognitionRef.current.onresult = (event: ISpeechRecognitionEvent) => {
        const transcript = Array.from(event.results)
          .map((result) => result[0].transcript)
          .join("");
        setLiveTranscript(transcript);
      };
    }

    return () => {
      if (recognitionRef.current) recognitionRef.current.stop();
    };
  }, []);

  // Backend AI Proxy processing (Whisper + Fuse + Llama)
  const handleFinalProcess = async (audioBlob: Blob) => {
    if (audioBlob.size < 2000) return;
    setIsProcessing(true);

    try {
      const audioBase64 = await blobToBase64(audioBlob);
      const transRes = await axiosClient.post("/setoran/ai/transcribe", {
        audio_base64: audioBase64,
        mime_type: audioBlob.type || "audio/wav",
      });

      const whisperText = transRes.data?.data?.text;
      if (!whisperText) throw new Error("Transcription empty");
      setLiveTranscript(whisperText);

      if (fuseRef.current) {
        const searchResults = fuseRef.current.search(normalizeArabic(whisperText), { limit: 7 });

        if (searchResults.length > 0) {
          const candidates = searchResults.map((r, idx) => ({
            index: idx,
            text: r.item.text,
            surah: r.item.surahName,
            ayah: r.item.numberInSurah,
          }));

          let bestIndex = 0;
          try {
            const matchRes = await axiosClient.post("/setoran/ai/match", {
              text: whisperText,
              candidates,
            });
            if (typeof matchRes.data?.data?.bestIndex === "number") {
              bestIndex = matchRes.data.data.bestIndex;
            }
          } catch {
            bestIndex = 0;
          }

          const primaryMatch = searchResults[bestIndex]?.item || searchResults[0].item;
          const otherMatches = searchResults
            .filter((_, i) => i !== bestIndex)
            .slice(0, 3)
            .map((r) => r.item);

          setDetectedAyah({ primary: primaryMatch, others: otherMatches });
        } else {
          setDetectedAyah("not_found");
        }
      }
    } catch (err) {
      console.error("Gagal proses AI:", err);
      toast.error(getErrorMessage(err, "Gagal memproses suara AI"));
    } finally {
      setIsProcessing(false);
    }
  };

  const { status, startRecording, stopRecording } = useReactMediaRecorder({
    audio: true,
    onStop: (_url, blob) => {
      handleFinalProcess(blob);
    },
  });

  const onStart = () => {
    setDetectedAyah(null);
    setLiveTranscript("");
    startRecording();
    try {
      recognitionRef.current?.start();
    } catch {}
  };

  const onStop = () => {
    stopRecording();
    try {
      recognitionRef.current?.stop();
    } catch {}
  };

  const resetSession = () => {
    setDetectedAyah(null);
    setLiveTranscript("");
  };

  return {
    liveTranscript,
    detectedAyah,
    isProcessing,
    isDataLoaded,
    status,
    onStart,
    onStop,
    resetSession,
  };
}
