import { describe, expect, it, vi } from "vitest";
import { AiRequestError } from "@/features/setoran/api/services/setoranService";
import {
  disambiguatePassages,
  fetchCuratedMutasyabihat,
  transcribeWithFallback,
} from "../utils/aiPipeline";
import type { Ayah, MatchedPassage } from "../types";

const dummyBlob = new Blob(["audio-data"], { type: "audio/webm" });

describe("aiPipeline", () => {
  it("returns whisper transcript when verifyAi succeeds", async () => {
    const verifyAi = vi.fn().mockResolvedValue({ data: { text: "تبارك الذي" } });
    const aiTranscribe = vi.fn();
    const res = await transcribeWithFallback(dummyBlob, {
      verifyAi,
      aiTranscribe,
      blobToDataUri: async () => "data:audio/webm;base64,AAAA",
    });
    expect(res).toEqual({ text: "تبارك الذي", engine: "whisper" });
    expect(aiTranscribe).not.toHaveBeenCalled();
  });

  it("does NOT fall back to Gemini on 403 and flags degraded mode", async () => {
    const verifyAi = vi.fn().mockRejectedValue(new AiRequestError("Forbidden", 403));
    const aiTranscribe = vi.fn();
    await expect(
      transcribeWithFallback(dummyBlob, {
        verifyAi,
        aiTranscribe,
        blobToDataUri: async () => "data:audio/webm;base64,AAAA",
      })
    ).rejects.toMatchObject({ status: 403, isDegradedMode: true });
    expect(aiTranscribe).not.toHaveBeenCalled();
  });

  it("does NOT fall back to Gemini on 429 rate limit", async () => {
    const verifyAi = vi.fn().mockRejectedValue(new AiRequestError("Too Many Requests", 429));
    const aiTranscribe = vi.fn();
    await expect(
      transcribeWithFallback(dummyBlob, {
        verifyAi,
        aiTranscribe,
        blobToDataUri: async () => "data:audio/webm;base64,AAAA",
      })
    ).rejects.toMatchObject({ status: 429, canRetryAudio: true });
    expect(aiTranscribe).not.toHaveBeenCalled();
  });

  it("falls back to Gemini when verifyAi returns 503", async () => {
    const verifyAi = vi.fn().mockRejectedValue(new AiRequestError("Unavailable", 503));
    const aiTranscribe = vi.fn().mockResolvedValue({ data: { text: "الحمد لله" } });
    const res = await transcribeWithFallback(dummyBlob, {
      verifyAi,
      aiTranscribe,
      blobToDataUri: async () => "data:audio/webm;base64,AAAA",
    });
    expect(res).toEqual({ text: "الحمد لله", engine: "gemini" });
    expect(aiTranscribe).toHaveBeenCalledOnce();
  });

  it("falls back to Gemini when verifyAi returns empty transcript", async () => {
    const verifyAi = vi.fn().mockResolvedValue({ data: { text: "   " } });
    const aiTranscribe = vi.fn().mockResolvedValue({ data: { text: "قل هو الله أحد" } });
    const res = await transcribeWithFallback(dummyBlob, {
      verifyAi,
      aiTranscribe,
      blobToDataUri: async () => "data:audio/webm;base64,AAAA",
    });
    expect(res).toEqual({ text: "قل هو الله أحد", engine: "gemini" });
  });

  it("truncates aiMatch payload to 2000 chars and degrades safely on error", async () => {
    const ayah: Ayah = {
      globalIndex: 0,
      surahNumber: 2,
      surahName: "Al-Baqarah",
      numberInSurah: 5,
      text: "أ".repeat(2500),
      normalizedText: "ا".repeat(2500),
    };
    const mkPassage = (id: string, surahNumber: number): MatchedPassage => ({
      id,
      startSurahNumber: surahNumber,
      startSurahName: surahNumber === 2 ? "Al-Baqarah" : "Luqman",
      startAyah: 5,
      endSurahNumber: surahNumber,
      endSurahName: surahNumber === 2 ? "Al-Baqarah" : "Luqman",
      endAyah: 5,
      ayahs: [ayah],
      score: 0.9,
      confidence: 90,
    });

    const aiMatch = vi.fn().mockResolvedValue({ data: { bestIndex: 1 } });
    const picked = await disambiguatePassages("ت".repeat(2500), [mkPassage("a", 2), mkPassage("b", 31)], aiMatch);
    expect(picked).toBe(1);
    const [calledText, calledCandidates] = aiMatch.mock.calls[0];
    expect(calledText.length).toBeLessThanOrEqual(2000);
    expect(calledCandidates[0].text.length).toBeLessThanOrEqual(2000);

    const failingMatch = vi.fn().mockRejectedValue(new Error("timeout"));
    expect(await disambiguatePassages("test", [mkPassage("a", 2), mkPassage("b", 31)], failingMatch)).toBe(0);
  });

  it("queries curated mutasyabihat per ayah using <= 450 chars canonical Arabic and deduplicates", async () => {
    const ayahs: Ayah[] = [
      {
        globalIndex: 0,
        surahNumber: 2,
        surahName: "Al-Baqarah",
        numberInSurah: 5,
        text: "أُو۟لَٰٓئِكَ عَلَىٰ هُدًى مِّن رَّبِّهِمْ",
        normalizedText: "اولئك علي هدي من ربهم",
      },
      {
        globalIndex: 1,
        surahNumber: 2,
        surahName: "Al-Baqarah",
        numberInSurah: 6,
        text: "س".repeat(700),
        normalizedText: "س".repeat(700),
      },
    ];
    const searchFn = vi.fn().mockResolvedValue([
      {
        surah: "Luqman",
        surahId: 31,
        ayat: 5,
        text: "أُو۟لَٰٓئِكَ عَلَىٰ هُدًى",
        similarity: 0.92,
        source: "CURATED_OR_EXACT_MATCH",
      },
    ]);
    const results = await fetchCuratedMutasyabihat(ayahs, searchFn);
    expect(results).toHaveLength(1);
    expect(searchFn).toHaveBeenCalledTimes(2);
    expect(searchFn.mock.calls[0][0]).not.toContain("Al-Baqarah");
    expect(searchFn.mock.calls[1][0].length).toBeLessThanOrEqual(450);
  });
});
