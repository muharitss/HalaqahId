import type { WaConnectionStatus, WaDispatchStatus, WaGatewayProvider, WaRuleItem } from "../types";

export const SAMPLE_PREVIEW_VARS: Record<string, string> = {
  nama_santri: "Ahmad Rayyan",
  nama_wali: "Siti Aminah",
  halaqah: "Halaqah Umar bin Khattab",
  surah_ayat: "QS. An-Naba ayat 1–40",
  predikat: "Lancar",
  catatan_muhafiz: "Makhraj huruf sudah rapi, pertahankan jadwal bakda Maghrib",
};

export const PROVIDER_LABELS: Record<WaGatewayProvider, string> = {
  FONNTE: "Fonnte",
  WABLAS: "Wablas",
  META_CLOUD: "Meta Cloud API",
  CONSOLE_DEV: "Console Dev",
};

export const GATEWAY_STATUS_META: Record<
  WaConnectionStatus,
  { label: string; className: string; dotClassName: string }
> = {
  CONNECTED: {
    label: "Terhubung",
    className: "bg-[#e2f6d4] text-[#336400] border-[#cceab8]",
    dotClassName: "bg-[#5ea500]",
  },
  DEGRADED: {
    label: "Terganggu",
    className: "bg-[#fef3c7] text-[#92400e] border-[#fde68a]",
    dotClassName: "bg-[#d97706]",
  },
  DISCONNECTED: {
    label: "Terputus",
    className: "bg-[#fef2f2] text-[#b91c1c] border-[#fecaca]",
    dotClassName: "bg-[#e7000b]",
  },
};

export const DISPATCH_STATUS_META: Record<
  WaDispatchStatus,
  { label: string; className: string }
> = {
  SENT: { label: "Terkirim", className: "bg-[#e2f6d4] text-[#336400] border-[#cceab8]" },
  QUEUED: { label: "Antre", className: "bg-muted text-foreground border-border" },
  DEFERRED_QUIET_HOURS: {
    label: "Tertunda Jam Tenang",
    className: "bg-[#fef3c7] text-[#92400e] border-[#fde68a]",
  },
  FAILED: { label: "Gagal", className: "bg-[#fef2f2] text-[#b91c1c] border-[#fecaca]" },
  SKIPPED_NO_OPT_IN: {
    label: "Dilewati Opt-In",
    className: "bg-muted text-muted-foreground border-border",
  },
  PAUSED: { label: "Dijeda Aman", className: "bg-[#fef3c7] text-[#92400e] border-[#fde68a]" },
  CANCELLED: { label: "Dibatalkan", className: "bg-muted text-muted-foreground border-border" },
};

export function renderWaPreview(
  template: string,
  vars: Record<string, string> = SAMPLE_PREVIEW_VARS
): string {
  return template.replace(/\{([a-z_]+)\}/g, (match, key) =>
    Object.prototype.hasOwnProperty.call(vars, key) ? vars[key] : match
  );
}

export function formatRuleScheduleBadge(rule: WaRuleItem, tzLabel: string): string {
  if (rule.rule_key === "ALPA") {
    return `Tunda ${rule.delay_minutes || 15} menit`;
  }
  if (rule.rule_key === "REKAP_PEKANAN") {
    const dayMap: Record<string, string> = {
      FRI: "Jumat",
      SAT: "Sabtu",
      SUN: "Ahad",
      MON: "Senin",
    };
    const day = rule.schedule_day ? dayMap[rule.schedule_day] || rule.schedule_day : "Jumat";
    return `${day} ${rule.schedule_time || "16:00"} ${tzLabel}`;
  }
  if (rule.rule_key === "SETORAN_HARIAN") {
    return rule.dispatch_mode === "IMMEDIATE"
      ? "Segera setelah setoran"
      : `Rekap sore ${rule.schedule_time || "16:30"} ${tzLabel}`;
  }
  return "Saat rapor dipublikasikan";
}

export function formatRelativeTime(iso: string | null): string {
  if (!iso) return "Belum pernah dicek";
  const diffMs = Date.now() - new Date(iso).getTime();
  if (Number.isNaN(diffMs) || diffMs < 60_000) return "Baru saja";
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 60) return `${mins} menit lalu`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} jam lalu`;
  const days = Math.floor(hrs / 24);
  return `${days} hari lalu`;
}

export function parseWaInlineFormatting(text: string): Array<{ text: string; style: "normal" | "bold" | "italic" }> {
  const parts: Array<{ text: string; style: "normal" | "bold" | "italic" }> = [];
  const regex = /(\*[^*\n]+\*|_[^_\n]+_)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ text: text.slice(lastIndex, match.index), style: "normal" });
    }
    const token = match[0];
    if (token.startsWith("*") && token.endsWith("*")) {
      parts.push({ text: token.slice(1, -1), style: "bold" });
    } else {
      parts.push({ text: token.slice(1, -1), style: "italic" });
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push({ text: text.slice(lastIndex), style: "normal" });
  }
  return parts;
}
