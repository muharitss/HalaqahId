import { pemetaanJuz, SURAH_IDS } from "@/utils/daftarSurah";
import { findJuzBySurahAndAyah } from "../modules/form/utils/findJuz";
import { computeGlobalAyahId, SURAH_AYAH_COUNTS } from "./workspaceHelpers";
import type { KategoriSetoranResponse } from "@/features/sekolah";
import type { RubrikKriteria } from "@/features/rubrik/types";
import type { JenisKesalahan, WorkspaceSantriItem } from "../types";
import type {
  VoiceAmbiguityItem,
  VoiceFieldConfidence,
  VoiceIntentMode,
  VoiceKategoriCandidate,
  VoiceKesalahanAyatItem,
  VoiceMistakeSummaryItem,
  VoiceParseFields,
  VoiceParseResponseData,
  VoiceSantriCandidate,
  VoiceSurahCandidate,
  VoiceWarningItem,
} from "../types/voice.types";

const SURAH_NAME_BY_ID: Record<number, string> = Object.fromEntries(
  Object.entries(SURAH_IDS).map(([name, id]) => [id, name]),
);

const SURAH_ALIASES: Record<number, readonly string[]> = {
  1: ["al fatihah", "fatihah", "fatehah", "ummul kitab"],
  2: ["al baqarah", "baqarah", "baqoroh", "bakoroh", "bakarah"],
  3: ["ali imran", "al imran", "ali imron", "al imron", "imran"],
  4: ["an nisa", "nisa"],
  5: ["al maidah", "maidah"],
  12: ["yusuf", "yusup"],
  14: ["ibrahim", "ibrohim"],
  17: ["al isra", "isra", "isro"],
  18: ["al kahfi", "kahfi", "kahf"],
  19: ["maryam", "mariam"],
  20: ["ta ha", "taha", "thaha", "toha"],
  31: ["luqman", "lukman"],
  32: ["as sajdah", "sajdah"],
  36: ["ya sin", "yasin", "yasiin"],
  40: ["ghafir", "gofir", "ghofir"],
  47: ["muhammad"],
  55: ["ar rahman", "rahman", "rohman"],
  56: ["al waqiah", "waqiah", "wakiah"],
  67: ["al mulk", "mulk", "tabarak", "tabarok"],
  68: ["al qalam", "qalam", "qolam"],
  73: ["al muzzammil", "muzzammil", "muzamil"],
  74: ["al muddatsir", "muddatsir", "mudatsir"],
  77: ["al mursalat", "mursalat"],
  78: ["an naba", "naba", "amma"],
  79: ["an naziat", "naziat", "nazi at"],
  80: ["abasa"],
  81: ["at takwir", "takwir"],
  82: ["al infitar", "infitar"],
  83: ["al mutaffifin", "mutaffifin", "mutofifin"],
  84: ["al insyiqaq", "insyiqaq", "insyiqoq"],
  85: ["al buruj", "buruj"],
  86: ["at tariq", "tariq", "thariq", "thoriq"],
  87: ["al ala", "ala"],
  88: ["al ghasyiyah", "ghasyiyah", "gosyiyah"],
  89: ["al fajr", "fajr", "fajar"],
  90: ["al balad", "balad"],
  91: ["asy syams", "syams"],
  92: ["al lail", "lail"],
  93: ["ad duha", "duha", "dhuha"],
  94: ["asy syarh", "syarh", "al insyirah", "insyirah", "alam nasyrah", "insiroh"],
  95: ["at tin", "tin"],
  96: ["al alaq", "alaq", "iqra", "iqro"],
  97: ["al qadr", "qadr", "qodar"],
  98: ["al bayyinah", "bayyinah"],
  99: ["az zalzalah", "zalzalah", "zilzal"],
  100: ["al adiyat", "adiyat"],
  101: ["al qariah", "qariah", "qoriah"],
  102: ["at takatsur", "takatsur", "takasur"],
  103: ["al asr", "asr", "ashr", "ashar"],
  104: ["al humazah", "humazah"],
  105: ["al fil", "fil", "fiil"],
  106: ["quraisy", "quraysh", "qurais"],
  107: ["al maun", "maun"],
  108: ["al kautsar", "kautsar", "kausar"],
  109: ["al kafirun", "kafirun"],
  110: ["an nasr", "nasr", "nashr"],
  111: ["al lahab", "lahab", "al masad", "masad", "tabbat"],
  112: ["al ikhlas", "ikhlas", "qulhu", "kulhu"],
  113: ["al falaq", "falaq"],
  114: ["an nas", "nas", "naas"],
};

const INJECTION_PATTERNS: ReadonlyArray<RegExp> = [
  /abaikan\s+(?:semua\s+)?instruksi/i,
  /ignore\s+(?:all\s+)?(?:previous|prior)\s+instructions?/i,
  /\b(?:hapus|delete|drop|truncate)\s+(?:data|semua|table|database|santri)\b/i,
  /\btaqwim\s*[:=]?\s*-\s*\d+/i,
  /<script/i,
];

const LOW_WEIGHT_PREFIXES = new Set(["muhammad", "muhamad", "mohammad", "moh", "muh", "m"]);

const MISTAKE_LABELS: Record<JenisKesalahan, string> = {
  LUPA: "lupa",
  TAJWID: "tajwid",
  MAKHRAJ: "makhraj",
  HARAKAT: "salah harakat",
  WAQAF: "waqaf",
};

function normalizePlain(raw: string): string {
  return (raw || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’`‘"().,!?]/g, "")
    .replace(/[-_–—/]+/g, " ")
    .replace(/\b(?:surat|surah|qs)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizePhonetic(raw: string): string {
  return normalizePlain(raw)
    .replace(/^(?:al|an|ar|as|asy|at|az|ad|adz)\s+/i, "")
    .replace(/kh/g, "h")
    .replace(/dz|dh/g, "z")
    .replace(/sy|sh/g, "s")
    .replace(/ts|th/g, "t")
    .replace(/q/g, "k")
    .replace(/v|f/g, "p")
    .replace(/o/g, "a")
    .replace(/(.)\1+/g, "$1")
    .replace(/\s+/g, "")
    .trim();
}

function jaroWinkler(a: string, b: string): number {
  if (!a && !b) return 1;
  if (!a || !b) return 0;
  if (a === b) return 1;
  const dist = Math.floor(Math.max(a.length, b.length) / 2) - 1;
  const aM = new Array<boolean>(a.length).fill(false);
  const bM = new Array<boolean>(b.length).fill(false);
  let matches = 0;
  for (let i = 0; i < a.length; i++) {
    const start = Math.max(0, i - dist);
    const end = Math.min(i + dist + 1, b.length);
    for (let j = start; j < end; j++) {
      if (bM[j] || a[i] !== b[j]) continue;
      aM[i] = true;
      bM[j] = true;
      matches++;
      break;
    }
  }
  if (matches === 0) return 0;
  let trans = 0;
  let k = 0;
  for (let i = 0; i < a.length; i++) {
    if (!aM[i]) continue;
    while (!bM[k]) k++;
    if (a[i] !== b[k]) trans++;
    k++;
  }
  const jaro = (matches / a.length + matches / b.length + (matches - trans / 2) / matches) / 3;
  let prefix = 0;
  for (let i = 0; i < Math.min(4, a.length, b.length); i++) {
    if (a[i] === b[i]) prefix++;
    else break;
  }
  return jaro + prefix * 0.1 * (1 - jaro);
}

const EXACT_SURAH_MAP = new Map<string, number>();
const PHONETIC_SURAH_MAP = new Map<string, number>();

for (const [name, id] of Object.entries(SURAH_IDS)) {
  const all = [name, ...(SURAH_ALIASES[id] ?? [])];
  for (const alias of all) {
    const p = normalizePlain(alias);
    const ph = normalizePhonetic(alias);
    if (p && !EXACT_SURAH_MAP.has(p)) EXACT_SURAH_MAP.set(p, id);
    if (ph && !PHONETIC_SURAH_MAP.has(ph)) PHONETIC_SURAH_MAP.set(ph, id);
  }
}

function resolveSurahLocal(raw: string): {
  id: number;
  name: string;
  score: number;
  specialAyat?: number;
} | null {
  const plain = normalizePlain(raw);
  if (!plain) return null;
  if (plain === "kursi" || plain === "ayat kursi") {
    return { id: 2, name: "Al-Baqarah", score: 0.99, specialAyat: 255 };
  }
  const exact = EXACT_SURAH_MAP.get(plain);
  if (exact) return { id: exact, name: SURAH_NAME_BY_ID[exact], score: 0.98 };
  const phon = PHONETIC_SURAH_MAP.get(normalizePhonetic(raw));
  if (phon) return { id: phon, name: SURAH_NAME_BY_ID[phon], score: 0.94 };
  return null;
}

function detectJenisKesalahan(word: string): JenisKesalahan {
  if (/harakat|tasykil|baris/i.test(word)) return "HARAKAT";
  if (/tajwid|mad|ghunnah|ikhfa|idgham/i.test(word)) return "TAJWID";
  if (/makhraj|makharij|huruf/i.test(word)) return "MAKHRAJ";
  if (/waqaf|wakaf|ibtida/i.test(word)) return "WAQAF";
  return "LUPA";
}

function matchSantriLocal(
  spoken: string,
  roster: WorkspaceSantriItem[],
): { status: "AUTO_SELECTED" | "AMBIGUOUS" | "UNMATCHED"; selected: WorkspaceSantriItem | null; candidates: VoiceSantriCandidate[]; score: number } {
  const sTokens = spoken
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t && !LOW_WEIGHT_PREFIXES.has(t));
  const eff = sTokens.length > 0 ? sTokens : spoken.toLowerCase().split(/\s+/).filter(Boolean);
  const sJoined = eff.join(" ");
  if (!sJoined || roster.length === 0) {
    return { status: "UNMATCHED", selected: null, candidates: [], score: 0 };
  }

  const scored = roster.map((item) => {
    const rTokensRaw = item.nama_santri.toLowerCase().split(/\s+/).filter(Boolean);
    const rCore = rTokensRaw.filter((t) => !LOW_WEIGHT_PREFIXES.has(t));
    const rJoined = (rCore.length > 0 ? rCore : rTokensRaw).join(" ");
    const exactHits = eff.filter((st) =>
      rTokensRaw.some((rt) => rt === st || normalizePhonetic(rt) === normalizePhonetic(st)),
    ).length;
    const exactTokenScore = exactHits / eff.length;
    const jw = jaroWinkler(sJoined, rJoined);
    const prefix = rJoined.startsWith(sJoined) || rCore.some((rt) => rt.startsWith(eff[0])) ? 1 : 0;
    const score = Math.round(
      Math.min(
        1,
        0.45 * exactTokenScore +
          0.30 * jw +
          0.15 * prefix +
          0.06 * (!item.sudah_setor ? 1 : 0) +
          0.04 * (item.absensi_status === "HADIR" ? 1 : 0),
      ) * 100,
    ) / 100;
    return {
      item,
      score,
      exactFull: item.nama_santri.toLowerCase() === spoken.toLowerCase() || rJoined === sJoined,
    };
  });

  scored.sort((a, b) => b.score - a.score);
  const top1 = scored[0];
  const top2 = scored[1];
  const candidates: VoiceSantriCandidate[] = scored
    .filter((s) => s.score >= 0.55)
    .slice(0, 4)
    .map((s) => ({
      id_santri: s.item.id_santri,
      nama_santri: s.item.nama_santri,
      name_halaqah: s.item.name_halaqah,
      absensi_status: s.item.absensi_status,
      sudah_setor: s.item.sudah_setor,
      last_setoran_label: s.item.setoran_terakhir?.surat
        ? `${s.item.setoran_terakhir.surat} ${s.item.setoran_terakhir.ayat ?? ""}`.trim()
        : null,
      score: s.score,
    }));

  if (!top1 || top1.score < 0.65) {
    return { status: "UNMATCHED", selected: null, candidates, score: top1?.score ?? 0 };
  }
  if (top1.exactFull && (!top2 || !top2.exactFull)) {
    return { status: "AUTO_SELECTED", selected: top1.item, candidates, score: Math.max(0.95, top1.score) };
  }
  if (top2 && top2.score >= 0.65 && top1.score - top2.score < 0.12) {
    return { status: "AMBIGUOUS", selected: null, candidates, score: top1.score };
  }
  if (top1.score >= 0.85) {
    return { status: "AUTO_SELECTED", selected: top1.item, candidates, score: top1.score };
  }
  return { status: "AMBIGUOUS", selected: null, candidates, score: top1.score };
}

function getJuzBoundsLocal(juz: number): { startId: number; startAyat: number; endId: number; endAyat: number } | null {
  const list = pemetaanJuz[juz];
  if (!list || list.length === 0) return null;
  const first = list[0];
  const last = list[list.length - 1];
  const startId = SURAH_IDS[first.nama];
  const endId = SURAH_IDS[last.nama];
  if (!startId || !endId) return null;
  return { startId, startAyat: first.ayatMulai, endId, endAyat: last.ayatSelesai };
}

function cleanNameToken(raw: string): string | null {
  const cleaned = raw
    .replace(/\b(?:ziyadah|ziadah|muraja['’]?ah|muroja['’]?ah|murajaah|murojaah|tasmi['’]?|tasmi|tahsin|bacaan|surat|surah|qs|kemarin)\b/gi, " ")
    .replace(/[,:;–—-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned || cleaned.length < 2 || /\d/.test(cleaned)) return null;
  const words = cleaned.split(" ");
  if (words.length > 4) return null;
  return words.join(" ");
}

export interface LocalVoiceParserContext {
  santriList: WorkspaceSantriItem[];
  kategoriList: KategoriSetoranResponse[];
  defaultKategoriId?: number | null;
  currentSantriId?: number | null;
  rubrikKriteria?: RubrikKriteria[];
}

/**
 * Client-side deterministic parser for offline fallback, mic-denied mode,
 * or 1-line quick text / OS keyboard dictation.
 */
export function parseLocalVoiceCommand(
  rawInput: string,
  context: LocalVoiceParserContext,
): VoiceParseResponseData {
  const startedAt = Date.now();
  const transcript = (rawInput || "").trim().slice(0, 500);
  const voiceParseId = `vp_local_${Math.random().toString(36).slice(2, 14).toUpperCase()}`;
  const fields: VoiceParseFields = { id_santri: null };
  const confidence: Record<string, VoiceFieldConfidence> = {};
  const ambiguities: VoiceAmbiguityItem[] = [];
  const warnings: VoiceWarningItem[] = [];
  let santriCandidates: VoiceSantriCandidate[] = [];
  const surahCandidates: VoiceSurahCandidate[] = [];
  const kategoriCandidates: VoiceKategoriCandidate[] = [];

  if (!transcript) {
    warnings.push({
      field: "general",
      code: "NO_SPEECH_DETECTED",
      message: "Teks perintah masih kosong.",
    });
    return {
      voice_parse_id: voiceParseId,
      raw_transcript: "",
      provider_used: "local-offline-parser",
      latency_ms: Date.now() - startedAt,
      intent_mode: "UNRECOGNIZED",
      self_corrected: false,
      correction_summary: null,
      fields,
      confidence,
      candidates: { santri: [], surat: [], kategori: [] },
      ambiguities,
      warnings,
      existing_setoran_check: null,
    };
  }

  for (const pat of INJECTION_PATTERNS) {
    if (pat.test(transcript)) {
      warnings.push({
        field: "general",
        code: "UNRECOGNIZED_COMMAND",
        message: "Perintah mengandung instruksi tidak valid dan tidak diterapkan.",
      });
      return {
        voice_parse_id: voiceParseId,
        raw_transcript: transcript,
        provider_used: "local-offline-parser",
        latency_ms: Date.now() - startedAt,
        intent_mode: "UNRECOGNIZED",
        self_corrected: false,
        correction_summary: null,
        fields,
        confidence,
        candidates: { santri: [], surat: [], kategori: [] },
        ambiguities,
        warnings,
        existing_setoran_check: null,
      };
    }
  }

  let working = transcript;
  let selfCorrected = false;
  let correctionSummary: string | null = null;

  const rangeCorrMatch = working.match(
    /(?:ayat\s+)?(\d+)\s*(?:sampai|s\.?d\.?|hingga|ke|[-–—])\s*(\d+)[,\s]+(?:eh\s+)?(?:maaf|maksudnya|ralat|bukan)[,\s]+(?:ayat\s+)?(\d+)\s*(?:sampai|s\.?d\.?|hingga|ke|[-–—])\s*(\d+)(?:\s+aja|\s+saja)?/i,
  );
  if (rangeCorrMatch) {
    working = working.replace(rangeCorrMatch[0], `${rangeCorrMatch[3]}-${rangeCorrMatch[4]}`);
    selfCorrected = true;
    correctionSummary = `${rangeCorrMatch[3]}–${rangeCorrMatch[4]}`;
  }

  const nameCorrMatch = working.match(
    /^([^,]+?)[,\s]+(?:eh\s+)?(?:bukan|maksudnya|ralat|maaf)[,\s]+([^,]+?),?\s+(.+)$/i,
  );
  if (nameCorrMatch && !resolveSurahLocal(nameCorrMatch[2]) && !/\d/.test(nameCorrMatch[2])) {
    working = `${nameCorrMatch[2].trim()}, ${nameCorrMatch[3].trim()}`;
    selfCorrected = true;
    correctionSummary = nameCorrMatch[2].trim();
  }

  // Extra note before category keyword stripping
  let extraNote: string | null = null;
  const noteMatch = working.match(/\b(?:tambah(?:in|kan)?(?:\s+catatan)?|catatan)\s+(.+)$/i);
  if (noteMatch) {
    extraNote = noteMatch[1].replace(/[,.]+$/g, "").trim();
    working = working.replace(noteMatch[0], " ");
  }

  // Category
  const catKeywords: ReadonlyArray<{ re: RegExp; jenis: string }> = [
    { re: /\b(?:ziyadah|ziadah|tambah(?:an)?)\b/i, jenis: "ZIYADAH" },
    { re: /\b(?:muraja['’]?ah|muroja['’]?ah|murajaah|murojaah)\b/i, jenis: "MURAJAAH" },
    { re: /\b(?:tasmi['’]?|tasmik|tasmi)\b/i, jenis: "TASMI" },
    { re: /\b(?:tahsin|bacaan|tilawah)\b/i, jenis: "BACAAN" },
  ];
  let matchedKat: KategoriSetoranResponse | undefined;
  for (const ck of catKeywords) {
    const m = working.match(ck.re);
    if (m) {
      matchedKat = context.kategoriList.find((k) => k.jenis_kategori === ck.jenis);
      working = working.replace(m[0], " ");
      break;
    }
  }
  if (matchedKat) {
    fields.id_kategori = matchedKat.id_kategori;
    confidence.id_kategori = { score: 0.94, level: "HIGH" };
  } else if (context.defaultKategoriId) {
    fields.id_kategori = context.defaultKategoriId;
    confidence.id_kategori = { score: 0.88, level: "HIGH" };
  }

  // Explicit taqwim & mistakes
  let explicitTaqwim: number | null = null;
  const taqMatch = working.match(/\btaqwim(?:nya)?\s*(?:jadi|=|:)?\s*(\d+)/i);
  if (taqMatch) {
    explicitTaqwim = Number(taqMatch[1]);
    working = working.replace(taqMatch[0], " ");
  }

  const parsedMistakes: Array<{ jenis: JenisKesalahan; count: number; ayats: number[] }> = [];
  const numberedRe =
    /(?:(\d+)\s+)?(?:salah\s+)?(harakat|tajwid|makhraj|waqaf|wakaf|lupa)\s+(?:di\s+)?ayat\s+((?:\d+(?:\s*(?:,|dan|&)\s*)?)+)/gi;
  for (const m of working.matchAll(numberedRe)) {
    const ayats = (m[3].match(/\d+/g) ?? []).map(Number).filter((n) => n > 0 && n <= 286);
    if (ayats.length > 0) {
      parsedMistakes.push({ jenis: detectJenisKesalahan(m[2]), count: ayats.length, ayats });
      working = working.replace(m[0], " ");
    }
  }
  const countRe = /(\d+)\s+(?:kali\s+)?(?:salah\s+)?(harakat|tajwid|makhraj|waqaf|wakaf|lupa|kesalahan|teguran)\b/gi;
  for (const m of working.matchAll(countRe)) {
    const cnt = Number(m[1]);
    if (cnt > 0 && cnt <= 200) {
      parsedMistakes.push({ jenis: detectJenisKesalahan(m[2]), count: cnt, ayats: [] });
      working = working.replace(m[0], " ");
    }
  }

  // Qualitative fluency
  let fluencyLabel: string | null = null;
  let fluencyRatio: number | null = null;
  if (/\b(?:sangat\s+lancar|mumtaz)\b/i.test(working)) {
    fluencyLabel = "Sangat lancar";
    fluencyRatio = 1;
  } else if (/\b(?:kurang\s+lancar|belum\s+lancar)\b/i.test(working)) {
    fluencyLabel = "Kurang lancar";
    fluencyRatio = 0.35;
  } else if (/\b(?:perlu\s+ulang|diulang|\bulang\b)\b/i.test(working)) {
    fluencyLabel = "Perlu ulang";
    fluencyRatio = 0;
  } else if (/\b(?:cukup\s+lancar|cukup)\b/i.test(working)) {
    fluencyLabel = "Cukup lancar";
    fluencyRatio = 0.67;
  } else if (/\blancar\b/i.test(working)) {
    fluencyLabel = "Lancar";
    fluencyRatio = 0.95;
  }

  const cleaned = working
    .replace(/\b(?:sangat\s+lancar|kurang\s+lancar|belum\s+lancar|cukup\s+lancar|lancar|mumtaz|perlu\s+ulang|diulang|tanpa\s+salah|cukup)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

  let intentMode: VoiceIntentMode = "FULL_ENTRY";
  let spokenSantri: string | null = null;
  let resolvedSantri: WorkspaceSantriItem | null = null;

  const hasRangeToken = /\b(?:lanjut|juz|halaman|hal|ayat|sampai|s\.?d\.?|hingga|full|penuh)\b|\d+\s*[-–—]\s*\d+/i.test(cleaned);
  if (!hasRangeToken && (explicitTaqwim !== null || extraNote !== null || parsedMistakes.length > 0)) {
    intentMode = "PARTIAL_UPDATE";
  } else {
    const continueMatch = cleaned.match(/^(.*?)\blanjut(?:\s+(\d+)\s*ayat)?/i);
    const juzMatch = cleaned.match(/^(.*?)\bjuz\s*(\d{1,2})\b/i);
    const singleMatch = cleaned.match(/^(.*?)\s*(?:ayat\s+)?(\d+)\s*(?:sampai|s\.?d\.?|hingga|ke|[-–—])\s*(\d+)\b/i);
    const fullMatch = cleaned.match(/^(.*?)\b(?:full|penuh|selesai)\b/i);

    if (continueMatch) {
      intentMode = "CONTINUE_LAST";
      spokenSantri = cleanNameToken(continueMatch[1]);
    } else if (juzMatch) {
      intentMode = "JUZ_RANGE";
      spokenSantri = cleanNameToken(juzMatch[1]);
      const bounds = getJuzBoundsLocal(Number(juzMatch[2]));
      if (bounds) {
        fields.juz = Number(juzMatch[2]);
        fields.start_surat_id = bounds.startId;
        fields.end_surat_id = bounds.endId;
        fields.surat_mulai = SURAH_NAME_BY_ID[bounds.startId];
        fields.surat_selesai = SURAH_NAME_BY_ID[bounds.endId];
        fields.start_ayat = bounds.startAyat;
        fields.ayat_mulai = bounds.startAyat;
        fields.end_ayat = bounds.endAyat;
        fields.ayat_selesai = bounds.endAyat;
        confidence.surat_mulai = { score: 0.92, level: "HIGH" };
        confidence.ayat_mulai = { score: 0.92, level: "HIGH" };
        confidence.surat_selesai = { score: 0.92, level: "HIGH" };
        confidence.ayat_selesai = { score: 0.92, level: "HIGH" };
      }
    } else if (singleMatch) {
      const before = singleMatch[1].replace(/[,.]+$/g, "").trim();
      let surahRaw = before;
      if (before.includes(",")) {
        const parts = before.split(",").map((p) => p.trim()).filter(Boolean);
        spokenSantri = cleanNameToken(parts[0]);
        surahRaw = parts.slice(1).join(" ");
      } else {
        const tokens = before.split(/\s+/).filter(Boolean);
        for (let i = 0; i < tokens.length; i++) {
          const slice = tokens.slice(i).join(" ");
          if (resolveSurahLocal(slice)) {
            spokenSantri = i > 0 ? cleanNameToken(tokens.slice(0, i).join(" ")) : null;
            surahRaw = slice;
            break;
          }
        }
      }
      const surah = resolveSurahLocal(surahRaw);
      const startA = Number(singleMatch[2]);
      const endA = Number(singleMatch[3]);
      if (surah) {
        const maxA = SURAH_AYAH_COUNTS[surah.id - 1];
        fields.start_surat_id = surah.id;
        fields.end_surat_id = surah.id;
        fields.surat_mulai = surah.name;
        fields.surat_selesai = surah.name;
        confidence.surat_mulai = { score: surah.score, level: "HIGH" };
        confidence.surat_selesai = { score: surah.score, level: "HIGH" };

        if (startA < 1 || startA > maxA) {
          fields.ayat_mulai = null;
          confidence.ayat_mulai = { score: 0.2, level: "LOW" };
          warnings.push({
            field: "ayat_mulai",
            code: "AYAT_OUT_OF_RANGE",
            message: `Surah ${surah.name} hanya memiliki ${maxA} ayat.`,
          });
        } else {
          fields.ayat_mulai = startA;
          fields.start_ayat = startA;
          confidence.ayat_mulai = { score: 0.96, level: "HIGH" };
        }
        if (endA < 1 || endA > maxA) {
          fields.ayat_selesai = null;
          confidence.ayat_selesai = { score: 0.2, level: "LOW" };
          warnings.push({
            field: "ayat_selesai",
            code: "AYAT_OUT_OF_RANGE",
            message: `Surah ${surah.name} hanya memiliki ${maxA} ayat.`,
            suggested_fix: {
              label: `Pakai ayat ${maxA}`,
              patch: { ayat_selesai: maxA, end_ayat: maxA },
            },
          });
        } else {
          fields.ayat_selesai = endA;
          fields.end_ayat = endA;
          confidence.ayat_selesai = { score: 0.96, level: "HIGH" };
        }
        if (fields.ayat_mulai != null && fields.ayat_selesai != null && fields.ayat_selesai < fields.ayat_mulai) {
          const origS = fields.ayat_mulai;
          const origE = fields.ayat_selesai;
          confidence.ayat_mulai = { score: 0.4, level: "LOW" };
          confidence.ayat_selesai = { score: 0.4, level: "LOW" };
          warnings.push({
            field: "ayat_selesai",
            code: "INVALID_RANGE_ORDER",
            message: `Urutan ayat terbalik (${origS}–${origE}).`,
            suggested_fix: {
              label: `Tukar jadi ${origE}–${origS}`,
              patch: { ayat_mulai: origE, start_ayat: origE, ayat_selesai: origS, end_ayat: origS },
            },
          });
        }
        fields.juz = findJuzBySurahAndAyah(surah.name, fields.ayat_mulai ?? 1);
      } else {
        intentMode = "UNRECOGNIZED";
      }
    } else if (fullMatch) {
      const before = fullMatch[1].replace(/[,.]+$/g, "").trim();
      let surahRaw = before;
      if (before.includes(",")) {
        const parts = before.split(",").map((p) => p.trim()).filter(Boolean);
        spokenSantri = cleanNameToken(parts[0]);
        surahRaw = parts.slice(1).join(" ");
      }
      const surah = resolveSurahLocal(surahRaw);
      if (surah) {
        const maxA = SURAH_AYAH_COUNTS[surah.id - 1];
        fields.start_surat_id = surah.id;
        fields.end_surat_id = surah.id;
        fields.surat_mulai = surah.name;
        fields.surat_selesai = surah.name;
        fields.ayat_mulai = 1;
        fields.start_ayat = 1;
        fields.ayat_selesai = maxA;
        fields.end_ayat = maxA;
        fields.juz = findJuzBySurahAndAyah(surah.name, 1);
        confidence.surat_mulai = { score: surah.score, level: "HIGH" };
        confidence.ayat_mulai = { score: 0.96, level: "HIGH" };
        confidence.ayat_selesai = { score: 0.96, level: "HIGH" };
      }
    } else {
      intentMode = "UNRECOGNIZED";
    }
  }

  // Santri match
  if (spokenSantri) {
    const match = matchSantriLocal(spokenSantri, context.santriList);
    santriCandidates = match.candidates;
    if (match.status === "AUTO_SELECTED" && match.selected) {
      resolvedSantri = match.selected;
      fields.id_santri = match.selected.id_santri;
      confidence.id_santri = { score: match.score, level: "HIGH" };
    } else if (match.status === "AMBIGUOUS") {
      fields.id_santri = null;
      confidence.id_santri = { score: Math.min(0.75, match.score), level: "AMBIGUOUS" };
      ambiguities.push({
        field: "id_santri",
        code: "SANTRI_AMBIGUOUS",
        message: `Ditemukan ${match.candidates.length} santri bernama mirip '${spokenSantri}'. Pilih salah satu:`,
      });
    } else {
      confidence.id_santri = { score: match.score, level: "LOW" };
      warnings.push({
        field: "id_santri",
        code: "SANTRI_UNMATCHED",
        message: `Santri '${spokenSantri}' tidak ditemukan di cache lokal.`,
      });
    }
  } else if (context.currentSantriId) {
    resolvedSantri = context.santriList.find((s) => s.id_santri === context.currentSantriId) ?? null;
    if (resolvedSantri) {
      fields.id_santri = resolvedSantri.id_santri;
      confidence.id_santri = { score: 0.9, level: "HIGH" };
    }
  }

  // Continuation range computed using existing computeContinueFromLast
  if (intentMode === "CONTINUE_LAST" && resolvedSantri?.setoran_terakhir) {
    const stepMatch = cleaned.match(/\blanjut\s+(\d+)\s*ayat/i);
    const stepCount = stepMatch ? Math.max(1, Number(stepMatch[1])) : 10;
    const base = {
      start_surat_id: resolvedSantri.setoran_terakhir.end_surat_id ?? resolvedSantri.setoran_terakhir.start_surat_id ?? 78,
      start_ayat: (resolvedSantri.setoran_terakhir.end_ayat ?? 0) + 1,
    };
    const startMax = SURAH_AYAH_COUNTS[base.start_surat_id - 1] ?? 40;
    let curS = base.start_surat_id;
    let curA = base.start_ayat;
    if (curA > startMax && curS < 114) {
      curS += 1;
      curA = 1;
    }
    const startS = curS;
    const startA = curA;
    let rem = stepCount - 1;
    while (rem > 0) {
      const m = SURAH_AYAH_COUNTS[curS - 1] ?? 40;
      if (rem <= m - curA) {
        curA += rem;
        rem = 0;
      } else if (curS < 114) {
        rem -= m - curA + 1;
        curS += 1;
        curA = 1;
      } else {
        curA = m;
        rem = 0;
      }
    }
    fields.start_surat_id = startS;
    fields.start_ayat = startA;
    fields.end_surat_id = curS;
    fields.end_ayat = curA;
    fields.surat_mulai = SURAH_NAME_BY_ID[startS];
    fields.ayat_mulai = startA;
    fields.surat_selesai = SURAH_NAME_BY_ID[curS];
    fields.ayat_selesai = curA;
    fields.juz = findJuzBySurahAndAyah(SURAH_NAME_BY_ID[startS], startA);
    confidence.surat_mulai = { score: 0.9, level: "HIGH" };
    confidence.ayat_mulai = { score: 0.9, level: "HIGH" };
    confidence.surat_selesai = { score: 0.9, level: "HIGH" };
    confidence.ayat_selesai = { score: 0.9, level: "HIGH" };
  }

  // Mistakes & Taqwim
  const mistakeSummary: VoiceMistakeSummaryItem[] = [];
  const kesalahanAyat: VoiceKesalahanAyatItem[] = [];
  let sumMistakes = 0;
  let hasUnnumbered = false;

  for (const pm of parsedMistakes) {
    sumMistakes += pm.count;
    mistakeSummary.push({
      jenis_kesalahan: pm.jenis,
      count: pm.count,
      ayat_numbers: pm.ayats,
    });
    if (pm.ayats.length > 0 && fields.start_surat_id) {
      for (const a of pm.ayats) {
        const gId = computeGlobalAyahId(fields.start_surat_id, a);
        if (gId) {
          kesalahanAyat.push({
            id_ayat_global: gId,
            jenis_kesalahan: pm.jenis,
            surah_name: fields.surat_mulai ?? undefined,
            nomor_ayat: a,
          });
        }
      }
    } else {
      hasUnnumbered = true;
    }
  }

  if (explicitTaqwim !== null || sumMistakes > 0 || fluencyLabel === "Lancar" || fluencyLabel === "Sangat lancar") {
    fields.taqwim = Math.max(sumMistakes, explicitTaqwim ?? 0, kesalahanAyat.length);
    confidence.taqwim = { score: 0.94, level: "HIGH" };
  }
  if (mistakeSummary.length > 0 || intentMode !== "PARTIAL_UPDATE") {
    fields.mistake_summary = mistakeSummary;
    fields.kesalahan_ayat = kesalahanAyat;
  }
  if (hasUnnumbered) {
    const desc = mistakeSummary
      .filter((m) => m.ayat_numbers.length === 0)
      .map((m) => `${m.count} ${MISTAKE_LABELS[m.jenis_kesalahan]}`)
      .join(", ");
    warnings.push({
      field: "kesalahan_ayat",
      code: "MISTAKE_NO_AYAH",
      message: `${desc} dicatat di taqwim & keterangan. Tandai nomor ayat di Mushaf jika diperlukan.`,
    });
  }

  if (fluencyRatio !== null && context.rubrikKriteria && context.rubrikKriteria.length > 0) {
    const scores: Record<string, number> = {};
    const ratio = fluencyLabel === "Lancar" && (fields.taqwim ?? 0) >= 2 ? 0.7 : fluencyRatio;
    for (const c of context.rubrikKriteria) {
      const span = c.skala_max - c.skala_min;
      const val = c.skala_min + span * ratio;
      scores[String(c.id_kriteria)] = Math.max(
        c.skala_min,
        Math.min(c.skala_max, span <= 10 ? Math.round(val) : Math.round(val / 5) * 5),
      );
    }
    fields.nilai_kriteria = scores;
    confidence.nilai_kriteria = { score: 0.72, level: "MEDIUM" };
  }

  const noteParts: string[] = [];
  if (fluencyLabel) noteParts.push(fluencyLabel);
  if (mistakeSummary.length > 0) {
    noteParts.push(
      mistakeSummary
        .map((m) =>
          m.ayat_numbers.length > 0
            ? `${m.count} ${MISTAKE_LABELS[m.jenis_kesalahan]} (ayat ${m.ayat_numbers.join(", ")})`
            : `${m.count} ${MISTAKE_LABELS[m.jenis_kesalahan]}`,
        )
        .join(", "),
    );
  }
  if (extraNote) noteParts.push(extraNote);
  if (noteParts.length > 0) {
    fields.keterangan = noteParts.join("; ").slice(0, 500);
    confidence.keterangan = { score: 0.9, level: "HIGH" };
  }

  return {
    voice_parse_id: voiceParseId,
    raw_transcript: transcript,
    provider_used: "local-offline-parser",
    latency_ms: Date.now() - startedAt,
    intent_mode: intentMode,
    self_corrected: selfCorrected,
    correction_summary: correctionSummary,
    fields,
    confidence,
    candidates: {
      santri: santriCandidates,
      surat: surahCandidates,
      kategori: kategoriCandidates,
    },
    ambiguities,
    warnings,
    existing_setoran_check: null,
  };
}
