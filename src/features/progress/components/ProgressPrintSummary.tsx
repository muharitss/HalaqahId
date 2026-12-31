import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import type { JuzProgressItem, ProgressSummaryData } from "../types";
import { formatKhatamDuration } from "../utils/quranJuzMap";

interface ProgressPrintSummaryProps {
  summaryData: ProgressSummaryData;
  juzBreakdown: JuzProgressItem[];
  sekolahName?: string | null;
}

export function ProgressPrintSummary({
  summaryData,
  juzBreakdown,
  sekolahName,
}: ProgressPrintSummaryProps) {
  const { santri, summary } = summaryData;
  const p = summary.proyeksi_khatam;

  return (
    <section className="hidden print:block p-6 text-zinc-900 bg-white space-y-5">
      <header className="border-b-2 border-zinc-900 pb-3 flex items-end justify-between">
        <div>
          <p className="text-xs uppercase tracking-wider text-zinc-600">
            {sekolahName || "HalaqahId"}
          </p>
          <h1 className="text-xl font-bold">Ringkasan Peta Progres Hafalan 30 Juz</h1>
        </div>
        <p className="text-xs text-zinc-600">
          Dicetak {format(new Date(), "dd MMMM yyyy", { locale: idLocale })}
        </p>
      </header>

      <div className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <span className="text-zinc-600">Nama Santri:</span>{" "}
          <strong>{santri.nama_santri}</strong>
        </div>
        <div>
          <span className="text-zinc-600">Halaqah:</span>{" "}
          <strong>{santri.halaqah || "—"}</strong>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-3 border border-zinc-300 rounded-md p-3 text-center">
        <div>
          <p className="text-[11px] text-zinc-600">Juz Tuntas</p>
          <p className="text-lg font-bold">{summary.total_juz_selesai} / 30</p>
        </div>
        <div>
          <p className="text-[11px] text-zinc-600">Surat Tuntas</p>
          <p className="text-lg font-bold">{summary.total_surat_selesai} / 114</p>
        </div>
        <div>
          <p className="text-[11px] text-zinc-600">Halaman</p>
          <p className="text-lg font-bold">{summary.total_halaman_selesai} / 604</p>
        </div>
        <div>
          <p className="text-[11px] text-zinc-600">Total Progres</p>
          <p className="text-lg font-bold">{summary.persentase_keseluruhan}%</p>
        </div>
      </div>

      {p && (
        <div className="border border-zinc-300 rounded-md p-3 text-xs">
          <strong>Proyeksi Khatam 30 Juz: </strong>
          {p.status === "KHATAM"
            ? "Target 30 Juz telah tuntas."
            : p.status === "PROYEKSI_TERSEDIA"
            ? `~${formatKhatamDuration(p.estimasi_hari)} (kecepatan ${p.halaman_per_pekan} hal/pekan, sisa ${p.sisa_halaman} hal, estimasi ${p.estimasi_tanggal_khatam})`
            : "Belum cukup data setoran 30 hari terakhir."}
        </div>
      )}

      <div>
        <h2 className="text-sm font-semibold mb-2">Status Ketuntasan per Juz (1–30)</h2>
        <div className="grid grid-cols-6 gap-1.5 text-center text-xs">
          {juzBreakdown.map((j) => (
            <div
              key={j.juz}
              className={`border rounded p-1.5 tabular-nums ${
                j.status === "SELESAI"
                  ? "border-[#336400] bg-[#E2F6D4] text-[#336400] font-bold"
                  : j.status === "PROSES"
                  ? "border-[#D97706] bg-[#FEF3C7] text-[#92400E]"
                  : "border-[#E4E4E7] text-[#52525B]"
              }`}
            >
              <div>Juz {j.juz}</div>
              <div className="text-[10px]">
                {j.status === "SELESAI" ? "✓ 100%" : j.status === "PROSES" ? `◐ ${j.persentase}%` : "○ 0%"}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
