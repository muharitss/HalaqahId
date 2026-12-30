import type {
  KabarWaliTemplateType,
  SetoranKesalahanAyatInput,
  WorkspaceContextResponse,
  WorkspaceSantriItem,
} from "../types";

export interface FeedbackChip {
  label: string;
  text: string;
  tone?: "positive" | "warning" | "neutral";
}

const PRESET_STORAGE_PREFIX = "halaqah_feedback_presets_v1";
const MAX_CUSTOM_PRESETS = 8;

const getPresetStorageKey = (userId?: number | null): string =>
  userId ? `${PRESET_STORAGE_PREFIX}_u${userId}` : PRESET_STORAGE_PREFIX;

export function loadCustomFeedbackPresets(userId?: number | null): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(getPresetStorageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
      .slice(0, MAX_CUSTOM_PRESETS);
  } catch {
    return [];
  }
}

export function saveCustomFeedbackPresets(
  presets: string[],
  userId?: number | null
): string[] {
  const normalized = Array.from(
    new Set(presets.map((p) => p.trim()).filter(Boolean))
  ).slice(0, MAX_CUSTOM_PRESETS);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(
        getPresetStorageKey(userId),
        JSON.stringify(normalized)
      );
    } catch {
      // Ignore storage quota errors
    }
  }
  return normalized;
}

export function getSuggestedFeedbackChips(
  taqwim: number = 0,
  mistakes: SetoranKesalahanAyatInput[] = [],
  isQuran: boolean = true
): FeedbackChip[] {
  const chips: FeedbackChip[] = [];
  const types = new Set(mistakes.map((m) => m.jenis_kesalahan));

  if (taqwim === 0 && mistakes.length === 0) {
    chips.push(
      { label: "Lancar & mutqin", text: "Bacaan lancar dan mutqin", tone: "positive" },
      { label: "Siap lanjut", text: "Siap lanjut ke materi berikutnya", tone: "positive" },
      { label: "Tempo stabil", text: "Tempo bacaan stabil dan tartil", tone: "positive" }
    );
  } else {
    if (types.has("TAJWID")) {
      chips.push({
        label: "Perbaiki mad/ghunnah",
        text: "Perhatikan hukum mad dan ghunnah",
        tone: "warning",
      });
    }
    if (types.has("MAKHRAJ")) {
      chips.push({
        label: "Latih makhraj",
        text: "Latih kembali makharijul huruf",
        tone: "warning",
      });
    }
    if (types.has("HARAKAT")) {
      chips.push({
        label: "Teliti harakat",
        text: "Perhatikan ketepatan harakat",
        tone: "warning",
      });
    }
    if (types.has("WAQAF")) {
      chips.push({
        label: "Waqaf & ibtida",
        text: "Perbaiki tanda waqaf dan ibtida",
        tone: "warning",
      });
    }
    if (types.has("LUPA") || taqwim >= 2) {
      chips.push({
        label: "Perbanyak murajaah",
        text: "Perbanyak murajaah sebelum setoran berikutnya",
        tone: "warning",
      });
    }
    if (taqwim >= 3) {
      chips.push({
        label: "Ulangi besok",
        text: "Disarankan mengulang materi yang sama besok",
        tone: "warning",
      });
    }
  }

  if (isQuran && chips.length < 4) {
    chips.push({
      label: "Jaga adab & fokus",
      text: "Pertahankan fokus dan adab saat menyimak",
      tone: "neutral",
    });
  } else if (!isQuran) {
    chips.push({
      label: "Lanjut hafalan berikutnya",
      text: "Dapat melanjutkan materi berikutnya",
      tone: "neutral",
    });
  }

  // Deduplicate by text
  const seen = new Set<string>();
  return chips.filter((c) => {
    if (seen.has(c.text)) return false;
    seen.add(c.text);
    return true;
  });
}

export function appendFeedbackChip(currentText: string, chipText: string): string {
  const cleanChip = chipText.trim();
  if (!cleanChip) return currentText;
  const cleanCurrent = (currentText ?? "").trim();
  if (!cleanCurrent) return cleanChip;
  if (cleanCurrent.toLowerCase().includes(cleanChip.toLowerCase())) {
    return cleanCurrent;
  }
  const separator = cleanCurrent.endsWith("•") || cleanCurrent.endsWith(".") ? " " : " • ";
  return `${cleanCurrent}${separator}${cleanChip}`;
}

export function sortWorkspaceQueueItems(
  items: WorkspaceSantriItem[],
  sortBy: "priority" | "name"
): WorkspaceSantriItem[] {
  const copy = [...items];
  if (sortBy === "name") {
    return copy.sort((a, b) => a.nama_santri.localeCompare(b.nama_santri));
  }

  const rankOf = (item: WorkspaceSantriItem): number => {
    const isAbsent =
      item.absensi_status === "IZIN" ||
      item.absensi_status === "SAKIT" ||
      item.absensi_status === "ALFA";
    const isPresent =
      item.absensi_status === "HADIR" || item.absensi_status === "TERLAMBAT";

    if (isPresent && !item.sudah_setor) {
      return item.needs_attention ? 0 : 1;
    }
    if (!item.absensi_status && !item.sudah_setor) {
      return item.needs_attention ? 2 : 3;
    }
    if (item.sudah_setor) {
      return item.needs_attention ? 4 : 5;
    }
    if (isAbsent) {
      return 6;
    }
    return 7;
  };

  return copy.sort((a, b) => {
    const ra = rankOf(a);
    const rb = rankOf(b);
    if (ra !== rb) return ra - rb;
    return a.nama_santri.localeCompare(b.nama_santri);
  });
}

export interface BuildKabarWaliMessageParams {
  templateType: KabarWaliTemplateType;
  namaWali?: string | null;
  namaSantri: string;
  namaHalaqah?: string | null;
  materiSummary?: string | null;
  taqwim?: number | null;
  keterangan?: string | null;
  absensiStatus?: string | null;
  targetText?: string | null;
  daysSinceLast?: number | null;
}

export function buildKabarWaliMessage(params: BuildKabarWaliMessageParams): string {
  const sapaanWali = params.namaWali?.trim()
    ? `Bapak/Ibu ${params.namaWali.trim()}`
    : `Bapak/Ibu Wali Ananda ${params.namaSantri}`;
  const halaqahSuffix = params.namaHalaqah ? ` (${params.namaHalaqah})` : "";
  const materiText = params.materiSummary?.trim() || "materi halaqah hari ini";
  const catatanText = params.keterangan?.trim()
    ? `\nCatatan ustadz: ${params.keterangan.trim()}.`
    : "";

  switch (params.templateType) {
    case "APRESIASI":
      return (
        `Assalamu'alaikum warahmatullahi wabarakatuh, ${sapaanWali}.\n\n` +
        `Alhamdulillah, ananda *${params.namaSantri}*${halaqahSuffix} telah menyetorkan *${materiText}* dengan bacaan yang lancar` +
        `${params.taqwim === 0 ? " (0 kesalahan)" : ""}.${catatanText}\n\n` +
        `Mohon doanya agar Allah menjaga istiqamah dan keberkahan hafalan ananda. Barakallahu fiikum.`
      );
    case "EVALUASI":
      return (
        `Assalamu'alaikum warahmatullahi wabarakatuh, ${sapaanWali}.\n\n` +
        `Kami mengabarkan hasil setoran ananda *${params.namaSantri}*${halaqahSuffix} pada *${materiText}*` +
        `${typeof params.taqwim === "number" && params.taqwim > 0 ? ` dengan ${params.taqwim} catatan koreksi` : ""}.${catatanText}\n\n` +
        `Mohon bantuan pendampingan murajaah di rumah agar bacaan ananda semakin lancar pada sesi berikutnya. Jazakumullahu khairan.`
      );
    case "KEHADIRAN": {
      const statusText = params.absensiStatus
        ? `tercatat *${params.absensiStatus}*`
        : "belum hadir pada sesi halaqah";
      const gapText =
        typeof params.daysSinceLast === "number" && params.daysSinceLast >= 3
          ? ` serta sudah ${params.daysSinceLast} hari belum ada setoran baru`
          : "";
      return (
        `Assalamu'alaikum warahmatullahi wabarakatuh, ${sapaanWali}.\n\n` +
        `Kami ingin mengonfirmasi kondisi ananda *${params.namaSantri}*${halaqahSuffix} yang ${statusText}${gapText}.${catatanText}\n\n` +
        `Semoga ananda selalu dalam keadaan sehat dan dimudahkan mengikuti halaqah kembali. Mohon kabarnya bila ada hal yang perlu kami perhatikan.`
      );
    }
    case "PEKANAN": {
      const targetPart = params.targetText ? `\nTarget berjalan: ${params.targetText}.` : "";
      const lastPart = params.materiSummary ? `\nCapaian terakhir: ${params.materiSummary}.` : "";
      return (
        `Assalamu'alaikum warahmatullahi wabarakatuh, ${sapaanWali}.\n\n` +
        `Berikut ringkasan perkembangan ananda *${params.namaSantri}*${halaqahSuffix}:${lastPart}${targetPart}${catatanText}\n\n` +
        `Terima kasih atas dukungan dan doa Bapak/Ibu dalam membersamai perjalanan hafalan ananda.`
      );
    }
    default:
      return (
        `Assalamu'alaikum warahmatullahi wabarakatuh, ${sapaanWali}.\n\n` +
        `Kami ingin menyampaikan kabar terkait ananda *${params.namaSantri}*${halaqahSuffix}.${catatanText}\n\n` +
        `Jazakumullahu khairan.`
      );
  }
}

export function buildWhatsAppShareUrl(
  phone: string | null | undefined,
  message: string
): string | null {
  if (!phone) return null;
  let cleaned = phone.replace(/\D/g, "");
  if (!cleaned) return null;
  if (cleaned.startsWith("0")) {
    cleaned = `62${cleaned.slice(1)}`;
  }
  return `https://wa.me/${cleaned}?text=${encodeURIComponent(message)}`;
}

export interface BuildSessionWrapUpParams {
  tanggal: string;
  sesiName?: string;
  halaqahLabel?: string;
  summary: WorkspaceContextResponse["summary"];
  items: WorkspaceSantriItem[];
  catatanHandover?: string;
}

export function buildSessionWrapUpSummaryText(
  params: BuildSessionWrapUpParams
): string {
  const { tanggal, sesiName, halaqahLabel, summary, items, catatanHandover } = params;
  const belumSetorNames = items
    .filter((i) => !i.sudah_setor && i.absensi_status !== "IZIN" && i.absensi_status !== "SAKIT")
    .map((i) => i.nama_santri);
  const perhatianList = items
    .filter((i) => i.needs_attention)
    .map((i) => `- ${i.nama_santri}: ${(i.attention_reasons ?? []).join(", ")}`);

  const lines: string[] = [
    `*Rekap Sesi Halaqah*`,
    `Tanggal: ${tanggal}`,
    ...(sesiName ? [`Sesi: ${sesiName}`] : []),
    ...(halaqahLabel ? [`Halaqah: ${halaqahLabel}`] : []),
    ``,
    `Kehadiran: Hadir ${summary.hadir} | Telat ${summary.terlambat} | Izin ${summary.izin} | Sakit ${summary.sakit} | Alfa ${summary.alfa}`,
    `Setoran: ${summary.sudah_setor}/${summary.total_santri} santri (${summary.belum_setor} belum setor)`,
    `Lancar (0 kesalahan): ${summary.setoran_lancar ?? 0} santri | Rata-rata taqwim: ${summary.rata_rata_taqwim ?? 0}`,
  ];

  if (belumSetorNames.length > 0) {
    lines.push(``, `Belum Setor (${belumSetorNames.length}): ${belumSetorNames.join(", ")}`);
  }
  if (perhatianList.length > 0) {
    lines.push(``, `Perlu Perhatian (${perhatianList.length}):`, ...perhatianList.slice(0, 8));
  }
  if (catatanHandover?.trim()) {
    lines.push(``, `Catatan Serah Terima:`, catatanHandover.trim());
  }

  return lines.join("\n");
}
