# Tahfidz AI Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement the approved Tahfidz AI redesign end-to-end in `HalaqahId` matching the design spec and FigCraft UI/UX ("The Quiet Classroom", 56px Compact Audio Control Bar replacing the giant circular mic button).

**Architecture:** Modular React feature inside `src/features/tahfidz-ai/` combining a pure Arabic normalization/indexing/alignment engine (`normalize.ts`, `passageMatcher.ts`, `wordAligner.ts`), a testable hybrid AI pipeline (`aiPipeline.ts`: Groq Whisper → Gemini fallback on `502`/`503`/`504`/empty, Gemini disambiguation, curated Mutasyabihat lookup), a clean audio/playback hook (`useAudioRecorder.ts`), an orchestrator hook (`useTahfidzAi.ts`), and 4 focused UI components (`AudioControlBar`, `TargetContextBar`, `MushafEvaluationCanvas`, `AnalysisSidePanel`) composed inside `TahfidzAi.tsx`. Full-range handoff extends `useDraftManager.ts` and `SetoranForm.tsx` without modifying `halaqahid-be`.

**Tech Stack:** React 19, TypeScript 5.9, Tailwind CSS v4, Radix UI (`Popover`, `Select`), TanStack Query, Axios, Vitest, Lucide Icons, Driver.js, Web Audio API (`AnalyserNode`), Web Speech API (`ar-SA`).

**Spec:** `docs/superpowers/specs/2026-12-29-tahfidz-ai-redesign-design.md`

## Global Constraints
- Do NOT modify `halaqahid-be`.
- Do NOT use a giant circular microphone button, `shadow-xl`/`shadow-2xl`, `rounded-3xl`, or dashed empty boxes; keep Tahfidz Green ≤10% of screen area (`HalaqahId/DESIGN.md`).
- Never fall back to `/setoran/ai/transcribe` on HTTP `403` (feature disabled) or `429` (rate limit).
- All Quranic text shown must come from `/quran/corpus` and curated `/murajaah/mutasyabihat`.
- `MAX_AUDIO_BYTES = 3.8 * 1024 * 1024`, `MAX_RECORDING_DURATION_MS = 180_000`.
- `aiMatch` payload caps: `text` and each `candidate.text` ≤ 2000 chars, max 20 candidates.
- Mutasyabihat queries: canonical Arabic text per ayah, ≤ 500 chars (never Latin surah name).
- Keep all new files free of `any` ESLint warnings and pass `tsc -b`, `eslint .`, `vitest run`, `vite build`, and `test:hygiene`.

## Review Focus
1. Reciting basmalah before a non-Al-Fatihah surah (e.g., Al-Mulk) must NOT cause false match to Al-Fatihah:1 or drag accuracy down; reciting *only* basmalah must still match Al-Fatihah:1.
2. HTTP `403` from `/setoran/verify-ai` must enter degraded manual-text mode without firing `/setoran/ai/transcribe`.
3. HTTP `429` from `/setoran/verify-ai` must preserve the recorded blob for retry without firing `/setoran/ai/transcribe`.
4. Navigating to `/setoran?surahId=67&ayatMulai=1&ayatSelesai=5&santriId=12&catatan=...` when stale `sessionStorage` draft or `mushaf_selection_pending` exists AND `smartMode` detects an existing setoran today must keep the AI range/notes until the muhafiz explicitly chooses to load the existing record.
5. `parseAiHandoffParams` must reject out-of-range surah IDs (`0`, `115`), non-integer/negative ayahs, safely clamp inverted single-surah ranges, and cap `catatan` at 300 chars while remaining backwards compatible with legacy `?surahId=X&ayat=Y`.

---

### Task 1: Setoran Service AI Contracts & Full-Range Handoff
**Files:**
- Modify: `src/features/setoran/api/services/setoranService.ts`
- Modify: `src/features/setoran/modules/form/hooks/useDraftManager.ts`
- Modify: `src/features/setoran/modules/form/components/SetoranForm.tsx`
- Create: `src/features/setoran/__tests__/ai-handoff.test.ts`

- [ ] Step 1: Write failing tests for `parseAiHandoffParams` (full range, cross-surah, legacy `ayat=`, invalid inputs, `catatan` 300-char cap, `santriId`, inverted range).
- [ ] Step 2: Run `npx vitest run src/features/setoran/__tests__/ai-handoff.test.ts` to verify FAIL.
- [ ] Step 3: Add `AiRequestError`, `aiTranscribe`, `aiMatch`, and `getLatestSetoranBySantri` to `setoranService.ts`; preserve HTTP status in `verifyAi`.
- [ ] Step 4: Add `parseAiHandoffParams` and AI-first precedence to `useDraftManager.ts`, and preserve AI handoff against `smartMode` auto-overwrite with inline notice banner in `SetoranForm.tsx`.
- [ ] Step 5: Verify `npx vitest run src/features/setoran/__tests__/ai-handoff.test.ts` passes.

### Task 2: Types, Enhanced Arabic Normalization, Multi-Ayah Matcher & Word Aligner
**Files:**
- Modify: `src/features/tahfidz-ai/types/index.ts`
- Modify: `src/features/tahfidz-ai/utils/normalize.ts`
- Create: `src/features/tahfidz-ai/utils/passageMatcher.ts`
- Create: `src/features/tahfidz-ai/utils/wordAligner.ts`
- Modify: `src/features/tahfidz-ai/__tests__/normalize.test.ts`
- Create: `src/features/tahfidz-ai/__tests__/passageMatcher.test.ts`
- Create: `src/features/tahfidz-ai/__tests__/wordAligner.test.ts`

- [ ] Step 1: Write failing unit tests for `normalizeArabic`/`tokenizeArabic`/`stripOpeningFormula`, `createPassageIndex`/`searchPassages`, and `alignRecitationWords`/`buildSetoranNote` (including basmalah handling).
- [ ] Step 2: Run `npx vitest run src/features/tahfidz-ai/__tests__/` to verify FAIL.
- [ ] Step 3: Implement types, normalization helpers, IDF sliding-window passage matcher (up to 10 consecutive ayahs, cross-surah), and Needleman-Wunsch deterministic word aligner.
- [ ] Step 4: Verify all unit tests pass.

### Task 3: Hybrid AI Pipeline, Audio Recorder Hook & Orchestrator Hook
**Files:**
- Create: `src/features/tahfidz-ai/utils/aiPipeline.ts`
- Create: `src/features/tahfidz-ai/hooks/useAudioRecorder.ts`
- Modify: `src/features/tahfidz-ai/hooks/useTahfidzAi.ts`
- Create: `src/features/tahfidz-ai/__tests__/pipeline.test.ts`

- [ ] Step 1: Write failing tests for `transcribeWithFallback` (`403` no-fallback, `429` no-fallback, `503` Gemini fallback, empty Whisper Gemini fallback), `disambiguatePassages`, and `fetchCuratedMutasyabihat` (≤500 chars per ayah, dedup, no Latin surah).
- [ ] Step 2: Run `npx vitest run src/features/tahfidz-ai/__tests__/pipeline.test.ts` to verify FAIL.
- [ ] Step 3: Implement `aiPipeline.ts`, `useAudioRecorder.ts` (Web Audio waveform, device selection, live speech preview, upload validation, inline audio playback, full unmount cleanup), and `useTahfidzAi.ts`.
- [ ] Step 4: Verify `pipeline.test.ts` passes.

### Task 4: Professional Tahfidz AI UI Components
**Files:**
- Create: `src/features/tahfidz-ai/components/AudioControlBar.tsx`
- Create: `src/features/tahfidz-ai/components/TargetContextBar.tsx`
- Create: `src/features/tahfidz-ai/components/MushafEvaluationCanvas.tsx`
- Create: `src/features/tahfidz-ai/components/AnalysisSidePanel.tsx`
- Modify: `src/features/tahfidz-ai/components/TahfidzAi.tsx`
- Modify: `src/features/tahfidz-ai/index.ts`

- [ ] Step 1: Implement all 4 subcomponents matching `HalaqahId-TahfidzAI-Redesign.figcraft` (56px Compact Audio Control Bar, flat cards, 1px borders, RTL Scheherazade New, click-to-tag popover, collapsible transcript edit/rematch, mobile sub-tabs & sticky audio bar).
- [ ] Step 2: Wire everything cleanly in `TahfidzAi.tsx` (dual mode segmented control, optional santri chip, corpus status pill, Driver.js tour) and export public symbols in `index.ts`.

### Task 5: Full Verification & Commit
- [ ] Step 1: Run `npm test`, `npm run typecheck`, `npm run lint`, `npm run test:hygiene`, and `npm run build` in `HalaqahId`.
- [ ] Step 2: Fix any issues found (zero TS errors, zero ESLint errors, zero warnings in touched files).
- [ ] Step 3: Verify `git status` shows zero unintended edits (`halaqahid-be` untouched) and commit cleanly inside `HalaqahId`.
