export { TahfidzAi } from "./components/TahfidzAi";
export { useTahfidzAi } from "./hooks/useTahfidzAi";
export { useAudioRecorder } from "./hooks/useAudioRecorder";
export { normalizeArabic, tokenizeArabic, stripOpeningFormula } from "./utils/normalize";
export { createPassageIndex, searchPassages } from "./utils/passageMatcher";
export { alignRecitationWords, buildSetoranNote } from "./utils/wordAligner";
export * from "./types";
