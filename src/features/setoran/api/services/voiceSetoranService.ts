import axiosClient from "@/lib/axiosClient";
import type { ApiResponse } from "@/features/halaqah/api/halaqahService";
import type {
  VoiceParseRequestParams,
  VoiceParseResponseData,
  VoiceTelemetryPayload,
} from "../../types/voice.types";

const VOICE_REQUEST_TIMEOUT_MS = 6_000;

function pickFileExtension(mimeType: string): string {
  const clean = mimeType.split(";")[0].trim().toLowerCase();
  if (clean.includes("mp4") || clean.includes("m4a")) return "m4a";
  if (clean.includes("ogg")) return "ogg";
  if (clean.includes("wav")) return "wav";
  if (clean.includes("mpeg") || clean.includes("mp3")) return "mp3";
  return "webm";
}

export const voiceSetoranService = {
  /**
   * POST /api/setoran/voice-parse (multipart/form-data)
   * Explicitly overrides Content-Type to undefined so Axios lets the browser
   * generate the multipart/form-data boundary header.
   */
  parseVoiceAudio: async (
    params: VoiceParseRequestParams,
    signal?: AbortSignal,
  ): Promise<ApiResponse<VoiceParseResponseData>> => {
    const formData = new FormData();
    const mimeType = (params.audioBlob.type || "audio/webm").split(";")[0].trim().toLowerCase();
    const ext = pickFileExtension(mimeType);
    formData.append("audio", params.audioBlob, `voice-command.${ext}`);

    if (params.id_halaqah) formData.append("id_halaqah", String(params.id_halaqah));
    if (params.id_sesi) formData.append("id_sesi", String(params.id_sesi));
    if (params.id_kategori) formData.append("id_kategori", String(params.id_kategori));
    if (params.tanggal_setoran) formData.append("tanggal_setoran", params.tanggal_setoran);
    if (params.current_santri_id) {
      formData.append("current_santri_id", String(params.current_santri_id));
    }
    if (params.mode) formData.append("mode", params.mode);
    if (params.client_duration_ms !== undefined) {
      formData.append("client_duration_ms", String(Math.round(params.client_duration_ms)));
    }

    const response = await axiosClient.post<ApiResponse<VoiceParseResponseData>>(
      "/setoran/voice-parse",
      formData,
      {
        headers: { "Content-Type": undefined },
        signal,
        timeout: VOICE_REQUEST_TIMEOUT_MS,
      },
    );
    return response.data;
  },

  /**
   * POST /api/setoran/voice-telemetry (fire-and-forget, non-PII)
   */
  sendVoiceTelemetry: (payload: VoiceTelemetryPayload): void => {
    void axiosClient
      .post("/setoran/voice-telemetry", payload, { timeout: 4_000 })
      .catch(() => {
        // Non-blocking telemetry: swallow failures silently
      });
  },
};
