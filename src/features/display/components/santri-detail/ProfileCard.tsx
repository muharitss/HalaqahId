import { type TargetSekolah } from "@/types/domain/target";
import { getInitials } from "../../utils/displayRotation";

interface ProfileCardProps {
  nama: string;
  halaqah: string;
  target?: string | TargetSekolah | null;
  muhafiz?: string;
  totalHadir?: number;
  totalSetoran?: number;
  tvMode?: boolean;
}

function getTargetLabel(target?: string | TargetSekolah | null): string {
  if (!target) return "Tanpa Target";
  if (typeof target === "object" && "nama_target" in target) {
    return `${target.nama_target} (${target.nilai_target} ${target.satuan.toLowerCase()}/${target.tipe.toLowerCase()})`;
  }
  const upper = target.toString().toUpperCase();
  if (upper === "INTENSE") return "Intense";
  if (upper === "SEDANG") return "Sedang";
  if (upper === "RINGAN") return "Ringan";
  return target.toString() || "—";
}

export function ProfileCard({
  nama,
  halaqah,
  target,
  muhafiz,
  totalHadir,
  totalSetoran,
  tvMode = false,
}: ProfileCardProps) {
  const targetLabel = getTargetLabel(target);

  return (
    <section
      className={`rounded-xl border border-[#E4E4E7] dark:border-border bg-white dark:bg-card ${
        tvMode ? "p-6 md:p-8" : "p-5 md:p-6"
      }`}
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="flex items-center gap-4 min-w-0">
          <div
            aria-hidden="true"
            className={`${
              tvMode ? "h-20 w-20 text-2xl" : "h-16 w-16 text-xl"
            } rounded-xl bg-[#E2F6D4] border border-[#5EA500] text-[#336400] font-bold flex items-center justify-center shrink-0`}
          >
            {getInitials(nama)}
          </div>

          <div className="min-w-0 space-y-1.5">
            <h1
              className={`${
                tvMode ? "text-3xl md:text-4xl" : "text-2xl md:text-3xl"
              } font-bold text-[#09090B] dark:text-foreground tracking-tight truncate`}
            >
              {nama}
            </h1>
            <p className="text-sm text-[#52525B] dark:text-muted-foreground truncate">
              {halaqah}
              {muhafiz ? ` · Pembimbing: ${muhafiz}` : ""}
            </p>
            <div className="flex items-center gap-2 flex-wrap pt-0.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#E2F6D4] px-2.5 py-0.5 text-xs font-semibold text-[#336400]">
                <span aria-hidden="true">✓</span> Target: {targetLabel}
              </span>
              <span className="inline-flex items-center rounded-full bg-[#F4F4F5] dark:bg-muted border border-[#E4E4E7] dark:border-border px-2.5 py-0.5 text-xs font-medium text-[#52525B] dark:text-muted-foreground">
                {halaqah}
              </span>
            </div>
          </div>
        </div>

        {(totalHadir !== undefined || totalSetoran !== undefined) && (
          <div className="flex items-center divide-x divide-[#E4E4E7] dark:divide-border tabular-nums shrink-0 border-t md:border-t-0 border-[#E4E4E7] pt-4 md:pt-0">
            {totalHadir !== undefined && (
              <div className="pr-5 sm:pr-6 text-right">
                <p
                  className={`${
                    tvMode ? "text-4xl" : "text-3xl"
                  } font-bold leading-none text-[#336400] dark:text-[#7ccf00]`}
                >
                  {totalHadir}
                </p>
                <p className="text-xs text-[#52525B] dark:text-muted-foreground mt-1.5">
                  Hadir Bulan Ini
                </p>
              </div>
            )}
            {totalSetoran !== undefined && (
              <div className={totalHadir !== undefined ? "pl-5 sm:pl-6 text-right" : "text-right"}>
                <p
                  className={`${
                    tvMode ? "text-4xl" : "text-3xl"
                  } font-bold leading-none text-[#09090B] dark:text-foreground`}
                >
                  {totalSetoran}
                </p>
                <p className="text-xs text-[#52525B] dark:text-muted-foreground mt-1.5">
                  Total Setoran
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
