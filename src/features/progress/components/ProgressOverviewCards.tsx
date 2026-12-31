import { format, parseISO } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import type { ProgressSummaryData } from "../types";
import { formatKhatamDuration } from "../utils/quranJuzMap";

interface ProgressOverviewCardsProps {
  summaryData: ProgressSummaryData | null;
  isLoading?: boolean;
}

function formatIsoDate(raw?: string | null): string {
  if (!raw) return "—";
  try {
    const d = parseISO(raw);
    return Number.isNaN(d.getTime())
      ? raw
      : format(d, "dd MMMM yyyy", { locale: idLocale });
  } catch {
    return raw;
  }
}

export function ProgressOverviewCards({
  summaryData,
  isLoading,
}: ProgressOverviewCardsProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 h-40 bg-[#F4F4F5] dark:bg-muted animate-pulse rounded-xl" />
        <div className="lg:col-span-5 h-40 bg-[#F4F4F5] dark:bg-muted animate-pulse rounded-xl" />
      </div>
    );
  }

  const s = summaryData?.summary;
  const juzSelesai = s?.total_juz_selesai ?? 0;
  const halamanSelesai = s?.total_halaman_selesai ?? 0;
  const suratSelesai = s?.total_surat_selesai ?? 0;
  const suratProses = s?.total_surat_proses ?? 0;
  const persentase = s?.persentase_keseluruhan ?? 0;
  const proyeksi = s?.proyeksi_khatam;

  const hasVelocity =
    proyeksi?.status === "PROYEKSI_TERSEDIA" && (proyeksi.halaman_per_pekan ?? 0) > 0;
  const paceScale = hasVelocity
    ? Math.min(1, Math.max(0.35, (proyeksi?.halaman_per_pekan ?? 0) / 8))
    : 0;

  const barSpecs = hasVelocity
    ? [
        { h: Math.round(28 * paceScale), bg: "#E2F6D4" },
        { h: Math.round(40 * paceScale), bg: "#C5E8A8" },
        { h: Math.round(52 * paceScale), bg: "#5EA500" },
        { h: Math.round(64 * paceScale), bg: "#336400" },
      ]
    : proyeksi?.status === "KHATAM"
    ? [
        { h: 48, bg: "#E2F6D4" },
        { h: 54, bg: "#C5E8A8" },
        { h: 60, bg: "#5EA500" },
        { h: 64, bg: "#336400" },
      ]
    : [
        { h: 16, bg: "#F4F4F5" },
        { h: 20, bg: "#F4F4F5" },
        { h: 18, bg: "#F4F4F5" },
        { h: 24, bg: "#E4E4E7" },
      ];

  const sumberLabel =
    proyeksi?.sumber === "SNAPSHOT" ? "Snapshot Harian" : "Setoran 30 Hari";

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Asymmetric Left (7/12): Capaian Hafalan Saat Ini */}
      <section className="lg:col-span-7 rounded-xl border border-[#E4E4E7] dark:border-border bg-white dark:bg-card p-6 flex flex-col justify-between gap-4">
        <div className="space-y-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#52525B] dark:text-muted-foreground">
            Capaian Hafalan Saat Ini
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <p className="text-3xl sm:text-4xl font-bold tracking-tight text-[#09090B] dark:text-foreground tabular-nums leading-none">
              {juzSelesai} / 30 Juz
            </p>
            <span className="inline-flex items-center rounded-full bg-[#E2F6D4] px-3 py-1 text-sm font-semibold text-[#336400] tabular-nums">
              {String(persentase).replace(".", ",")}%
            </span>
          </div>

          <div
            className="h-2.5 w-full rounded-full bg-[#F4F4F5] dark:bg-muted overflow-hidden"
            role="progressbar"
            aria-valuenow={Math.round(persentase)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`Progres hafalan ${persentase} persen`}
          >
            <div
              className="h-full rounded-full bg-[#5EA500] transition-all duration-300"
              style={{ width: `${Math.min(100, Math.max(0, persentase))}%` }}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <p className="text-xs sm:text-sm tabular-nums flex flex-wrap items-center gap-x-2 gap-y-1 text-[#52525B] dark:text-muted-foreground">
            <strong className="text-[#09090B] dark:text-foreground font-bold">
              {halamanSelesai} / 604 halaman
            </strong>
            <span aria-hidden="true">·</span>
            <span className="text-[#09090B] dark:text-foreground font-medium">
              {suratSelesai} / 114 surah selesai
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-[#92400E] dark:text-amber-300 font-medium">
              {suratProses} surah sedang proses
            </span>
          </p>

          {(s?.last_setoran || s?.last_murajaah) && (
            <p className="text-xs text-[#52525B] dark:text-muted-foreground tabular-nums">
              {s?.last_setoran
                ? `Setoran terakhir: ${formatIsoDate(s.last_setoran)}`
                : ""}
              {s?.last_setoran && s?.last_murajaah ? " · " : ""}
              {s?.last_murajaah
                ? `Murajaah terakhir: ${formatIsoDate(s.last_murajaah)}`
                : ""}
            </p>
          )}
        </div>
      </section>

      {/* Asymmetric Right (5/12): Proyeksi Khatam 30 Juz */}
      <section className="lg:col-span-5 rounded-xl border border-[#E4E4E7] dark:border-border bg-white dark:bg-card p-6 flex items-center justify-between gap-4">
        <div className="space-y-2 min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#52525B] dark:text-muted-foreground">
            Proyeksi Khatam 30 Juz
          </p>

          {proyeksi?.status === "KHATAM" ? (
            <>
              <p className="text-2xl font-bold tracking-tight text-[#336400] dark:text-[#7ccf00]">
                ✓ Khatam 30 Juz
              </p>
              <p className="text-xs text-[#52525B] dark:text-muted-foreground leading-relaxed">
                Seluruh target 30 Juz / 604 halaman telah tuntas. Fokus pada penguatan murajaah.
              </p>
            </>
          ) : proyeksi?.status === "PROYEKSI_TERSEDIA" ? (
            <>
              <p className="text-2xl font-bold tracking-tight text-[#336400] dark:text-[#7ccf00] tabular-nums">
                {formatIsoDate(proyeksi.estimasi_tanggal_khatam)}
              </p>
              <p className="text-xs text-[#52525B] dark:text-muted-foreground leading-relaxed">
                ~{formatKhatamDuration(proyeksi.estimasi_hari)} lagi berbasis kecepatan aktual ({sumberLabel})
              </p>
              <p className="text-xs tabular-nums pt-0.5 text-[#52525B] dark:text-muted-foreground">
                <strong className="text-[#09090B] dark:text-foreground font-bold">
                  {String(proyeksi.halaman_per_pekan).replace(".", ",")} hal/pekan
                </strong>
                {" · "}
                Sisa {proyeksi.sisa_halaman} hal
              </p>
            </>
          ) : (
            <>
              <p className="text-xl font-bold tracking-tight text-[#09090B] dark:text-foreground">
                Belum Cukup Data
              </p>
              <p className="text-xs text-[#52525B] dark:text-muted-foreground leading-relaxed">
                Catat setoran hafalan baru secara berkala dalam 30 hari terakhir untuk menghitung estimasi khatam.
              </p>
            </>
          )}
        </div>

        {/* 4-week velocity bar chart */}
        <div
          className="flex items-end gap-1.5 h-16 shrink-0"
          aria-hidden="true"
        >
          {barSpecs.map((bar, idx) => (
            <div
              key={idx}
              className="w-3.5 rounded-t-sm"
              style={{
                height: `${Math.max(12, bar.h)}px`,
                backgroundColor: bar.bg,
              }}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
