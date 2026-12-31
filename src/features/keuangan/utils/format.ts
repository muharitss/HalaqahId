import type {
  KuitansiDigital,
  MetodePembayaranSantri,
  StatusTagihan,
} from "../types";

const BULAN_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `Rp ${safe.toLocaleString("id-ID")}`;
}

export function getCurrentPeriode(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export function formatPeriodeBulan(periode: string | null | undefined): string {
  if (!periode || !/^\d{4}-(0[1-9]|1[0-2])$/.test(periode)) {
    return periode || "-";
  }
  const [year, monthStr] = periode.split("-");
  return `${BULAN_ID[Number(monthStr) - 1]} ${year}`;
}

export function formatTanggalId(iso: string | Date | null | undefined): string {
  if (!iso) return "-";
  const d = iso instanceof Date ? iso : new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function getRecentPeriodes(count = 12): Array<{ value: string; label: string }> {
  const now = new Date();
  const list: Array<{ value: string; label: string }> = [];
  for (let i = -1; i < count - 1; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    list.push({ value, label: formatPeriodeBulan(value) });
  }
  return list;
}

export function computeCicilanPercent(terbayar: number, netto: number): number {
  if (!Number.isFinite(netto) || netto <= 0) return 0;
  if (!Number.isFinite(terbayar) || terbayar <= 0) return 0;
  return Math.min(100, Math.round((terbayar / netto) * 100));
}

export interface StatusTagihanMeta {
  label: string;
  className: string;
  dotClassName: string;
}

export function getStatusTagihanMeta(status: StatusTagihan): StatusTagihanMeta {
  switch (status) {
    case "LUNAS":
      return {
        label: "Lunas",
        className:
          "bg-[#e2f6d4] text-[#336400] border-[#cdeab9] dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
        dotClassName: "bg-[#5ea500]",
      };
    case "MENUNGGU_VERIFIKASI":
      return {
        label: "Menunggu Verifikasi",
        className:
          "bg-amber-100 text-amber-900 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800",
        dotClassName: "bg-amber-600",
      };
    case "CICILAN":
      return {
        label: "Cicilan",
        className:
          "bg-sky-100 text-sky-900 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800",
        dotClassName: "bg-sky-600",
      };
    case "BEASISWA":
      return {
        label: "Beasiswa · Rp 0",
        className:
          "bg-muted text-zinc-700 border-border dark:bg-zinc-800 dark:text-zinc-300",
        dotClassName: "bg-zinc-500",
      };
    case "BATAL":
      return {
        label: "Dibatalkan",
        className:
          "bg-muted text-muted-foreground border-border line-through",
        dotClassName: "bg-muted-foreground",
      };
    case "BELUM_BAYAR":
    default:
      return {
        label: "Belum Bayar",
        className:
          "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-900",
        dotClassName: "bg-[#e7000b]",
      };
  }
}

export function getMetodeLabel(metode: MetodePembayaranSantri): string {
  switch (metode) {
    case "TUNAI":
      return "Tunai (Kas Bendahara)";
    case "TRANSFER_MANUAL":
      return "Transfer Bank Manual";
    case "QRIS":
      return "QRIS Instan";
    case "VIRTUAL_ACCOUNT":
      return "Virtual Account";
    default:
      return metode;
  }
}

export function buildWhatsAppShareUrl(phone: string | null | undefined, message: string): string {
  const digits = String(phone || "").replace(/\D/g, "");
  let normalized = digits;
  if (normalized.startsWith("0")) {
    normalized = `62${normalized.slice(1)}`;
  }
  const encoded = encodeURIComponent(message);
  return normalized ? `https://wa.me/${normalized}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}

export function buildKuitansiWaMessage(k: KuitansiDigital): string {
  return [
    `Assalamu'alaikum warahmatullahi wabarakatuh.`,
    `Alhamdulillah, berikut kuitansi pembayaran resmi dari ${k.lembaga.nama_sekolah}:`,
    `• No. Kuitansi: ${k.nomor_kuitansi}`,
    `• Santri: ${k.santri.nama_santri} (${k.santri.nama_halaqah})`,
    `• Pembayaran: ${k.judul_tagihan}`,
    `• Nominal: ${formatRupiah(k.nominal_bayar)} (${getMetodeLabel(k.metode)})`,
    `• Status: ${k.status_verifikasi === "DIBATALKAN" ? "DIBATALKAN" : k.status_tagihan}`,
    `Jazakumullahu khairan katsiran.`,
  ].join("\n");
}

function escapeHtml(text: string): string {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function printKuitansiHtml(k: KuitansiDigital): void {
  if (typeof window === "undefined") return;
  const win = window.open("", "_blank", "width=640,height=780");
  if (!win) return;

  const badgeText =
    k.status_verifikasi === "DIBATALKAN"
      ? "DIBATALKAN"
      : k.status_tagihan === "LUNAS"
        ? "LUNAS"
        : "CICILAN";

  win.document.write(`<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Kuitansi ${escapeHtml(k.nomor_kuitansi)}</title>
  <style>
    body { font-family: system-ui, -apple-system, 'Segoe UI', sans-serif; background: #f4f4f5; padding: 32px; color: #09090b; }
    .card { max-width: 520px; margin: 0 auto; background: #fff; border: 1px solid #e4e4e7; border-radius: 12px; padding: 28px; }
    .row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; font-size: 14px; }
    .muted { color: #71717b; font-size: 12px; }
    .badge { display: inline-block; padding: 4px 12px; border-radius: 999px; font-size: 11px; font-weight: 700; background: ${badgeText === "LUNAS" ? "#e2f6d4" : badgeText === "DIBATALKAN" ? "#fef2f2" : "#e0f2fe"}; color: ${badgeText === "LUNAS" ? "#336400" : badgeText === "DIBATALKAN" ? "#b91c1c" : "#075985"}; }
    .divider { border-top: 1px solid #e4e4e7; margin: 18px 0; }
    .total { background: #fafafa; border: 1px solid #e4e4e7; border-radius: 8px; padding: 14px; margin-top: 14px; }
    .amount { font-size: 22px; font-weight: 700; color: #336400; font-variant-numeric: tabular-nums; }
    @media print { body { background: #fff; padding: 0; } .card { border: none; } }
  </style>
</head>
<body>
  <div class="card">
    <div class="row">
      <div>
        <div style="font-size:16px;font-weight:700">${escapeHtml(k.lembaga.nama_sekolah)}</div>
        <div class="muted">${escapeHtml(k.lembaga.alamat || "")}</div>
      </div>
      <span class="badge">${escapeHtml(badgeText)}</span>
    </div>
    <div class="divider"></div>
    <div class="muted" style="font-weight:600;letter-spacing:0.04em">KUITANSI PEMBAYARAN RESMI</div>
    <div style="font-size:14px;font-weight:600;margin:4px 0 18px">${escapeHtml(k.nomor_kuitansi)} · ${escapeHtml(formatTanggalId(k.diverifikasi_at || k.tanggal_bayar))}</div>
    <div class="row"><span class="muted">Nama Santri</span><strong>${escapeHtml(k.santri.nama_santri)}</strong></div>
    <div class="row"><span class="muted">NIS / Halaqah</span><span>${escapeHtml(k.santri.nomor_induk_santri || "-")} · ${escapeHtml(k.santri.nama_halaqah)}</span></div>
    <div class="row"><span class="muted">Pembayaran</span><strong>${escapeHtml(k.judul_tagihan)}</strong></div>
    <div class="row"><span class="muted">Metode Bayar</span><span>${escapeHtml(getMetodeLabel(k.metode))}</span></div>
    <div class="row total"><strong>Total Diterima</strong><span class="amount">${escapeHtml(formatRupiah(k.nominal_bayar))}</span></div>
    ${k.sisa_tagihan > 0 ? `<div class="muted" style="margin-top:8px">Sisa tagihan saat ini: ${escapeHtml(formatRupiah(k.sisa_tagihan))}</div>` : ""}
    ${k.alasan_tolak_atau_void ? `<div style="margin-top:12px;color:#b91c1c;font-size:12px">Catatan Pembatalan: ${escapeHtml(k.alasan_tolak_atau_void)}</div>` : ""}
    <div class="divider"></div>
    <div class="muted">Diterima & diverifikasi secara digital oleh:</div>
    <div style="font-size:14px;font-weight:600;margin-top:4px">${escapeHtml(k.penandatangan.nama)}</div>
    <div class="muted">${escapeHtml(k.penandatangan.jabatan)} · Sah tanpa tanda tangan basah</div>
  </div>
  <script>window.onload = function(){ window.print(); };</script>
</body>
</html>`);
  win.document.close();
}
