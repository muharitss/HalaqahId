import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { format, parseISO } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { BookOpen } from "lucide-react";
import { type SetoranRecord } from "../../types";
import { cn } from "@/lib/utils";

interface RiwayatSetoranProps {
  data: SetoranRecord[];
  tvMode?: boolean;
}

const KATEGORI_CONFIG: Record<string, { symbol: string; className: string }> = {
  HAFALAN: {
    symbol: "✓",
    className: "bg-[#E2F6D4] text-[#336400] border-[#5EA500]/40",
  },
  ZIYADAH: {
    symbol: "✓",
    className: "bg-[#E2F6D4] text-[#336400] border-[#5EA500]/40",
  },
  MURAJAAH: {
    symbol: "◐",
    className: "bg-[#F4F4F5] text-[#52525B] border-[#E4E4E7]",
  },
  INTENS: {
    symbol: "✓",
    className: "bg-[#FEF3C7] text-[#92400E] border-[#D97706]/50",
  },
  BACAAN: {
    symbol: "✓",
    className: "bg-[#E0F2FE] text-[#0369A1] border-[#0284C7]/30",
  },
};

export function RiwayatSetoran({ data, tvMode = false }: RiwayatSetoranProps) {
  const hasKeterangan = data.some((s) => Boolean(s.keterangan && s.keterangan.trim()));

  return (
    <section className="rounded-xl border border-[#E4E4E7] dark:border-border bg-white dark:bg-card overflow-hidden lg:col-span-7 flex flex-col">
      <div className="px-5 py-4 flex items-center justify-between gap-2 border-b border-[#E4E4E7] dark:border-border">
        <h2 className="text-base font-bold text-[#09090B] dark:text-foreground">
          Riwayat Setoran Terbaru
        </h2>
        <span className="inline-flex items-center rounded-full bg-[#F4F4F5] dark:bg-muted border border-[#E4E4E7] dark:border-border px-2.5 py-0.5 text-xs font-semibold text-[#52525B] dark:text-muted-foreground tabular-nums">
          {data.length} Setoran
        </span>
      </div>

      <div className="overflow-x-auto flex-1">
        <Table>
          <TableHeader>
            <TableRow className="bg-[#FAFAFA] dark:bg-muted/40 hover:bg-[#FAFAFA] border-b border-[#E4E4E7] dark:border-border">
              <TableHead className="text-xs font-semibold text-[#52525B] h-10">
                Tanggal
              </TableHead>
              <TableHead className="text-xs font-semibold text-[#52525B] h-10">
                Surah &amp; Ayat
              </TableHead>
              <TableHead className="text-xs font-semibold text-[#52525B] h-10">
                Jenis
              </TableHead>
              <TableHead className="text-xs font-semibold text-[#52525B] h-10 text-right">
                Juz
              </TableHead>
              {hasKeterangan && (
                <TableHead className="text-xs font-semibold text-[#52525B] h-10">
                  Keterangan
                </TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.length > 0 ? (
              data.map((s) => {
                const kategoriNama =
                  typeof s.kategori === "string"
                    ? s.kategori
                    : (s.kategori as { nama_kategori?: string })?.nama_kategori || "";
                const kategoriKey = kategoriNama.toUpperCase();
                const cfg = KATEGORI_CONFIG[kategoriKey] || {
                  symbol: "○",
                  className: "bg-[#F4F4F5] text-[#52525B] border-[#E4E4E7]",
                };

                return (
                  <TableRow
                    key={s.id_setoran}
                    className="hover:bg-[#FAFAFA] dark:hover:bg-muted/30 transition-colors border-b border-[#E4E4E7] dark:border-border last:border-b-0"
                  >
                    <TableCell className="text-xs text-[#52525B] dark:text-muted-foreground whitespace-nowrap tabular-nums py-3.5">
                      {s.tanggal
                        ? format(parseISO(s.tanggal), "dd MMM yyyy", {
                            locale: localeId,
                          })
                        : "—"}
                    </TableCell>
                    <TableCell className="py-3.5">
                      <span
                        className={`${
                          tvMode ? "text-base" : "text-sm"
                        } font-bold text-[#09090B] dark:text-foreground`}
                      >
                        {s.surat}
                      </span>
                      <span
                        className={`${
                          tvMode ? "text-sm" : "text-xs"
                        } text-[#52525B] dark:text-muted-foreground tabular-nums ml-1.5`}
                      >
                        : {s.ayat}
                      </span>
                    </TableCell>
                    <TableCell className="py-3.5">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
                          cfg.className
                        )}
                      >
                        <span aria-hidden="true">{cfg.symbol}</span>
                        <span>{kategoriNama || "—"}</span>
                      </span>
                    </TableCell>
                    <TableCell className="py-3.5 text-right tabular-nums text-xs font-semibold text-[#09090B] dark:text-foreground whitespace-nowrap">
                      {s.juz != null ? `Juz ${s.juz}` : "—"}
                    </TableCell>
                    {hasKeterangan && (
                      <TableCell className="text-xs text-[#52525B] dark:text-muted-foreground max-w-[200px] truncate py-3.5">
                        {s.keterangan || "—"}
                      </TableCell>
                    )}
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell
                  colSpan={hasKeterangan ? 5 : 4}
                  className="h-44 text-center"
                >
                  <div className="flex flex-col items-center justify-center gap-2 text-[#52525B]">
                    <div className="h-12 w-12 rounded-xl bg-[#F4F4F5] flex items-center justify-center">
                      <BookOpen className="h-6 w-6 opacity-50" aria-hidden="true" />
                    </div>
                    <p className="text-sm font-semibold text-[#09090B] dark:text-foreground">
                      Belum ada riwayat setoran
                    </p>
                    <p className="text-xs text-[#52525B] dark:text-muted-foreground">
                      Data setoran akan muncul setelah dicatat oleh muhafidz.
                    </p>
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </section>
  );
}
