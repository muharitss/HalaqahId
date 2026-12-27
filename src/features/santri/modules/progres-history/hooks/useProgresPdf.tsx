import { useCallback } from "react";
import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import type { ProgresPdfRow } from "../components/ProgresPdfTemplate";
import type { ProgresSantri } from "@/features/santri/types";
import { SATUAN_TARGET_LABELS, TIPE_TARGET_LABELS } from "@/types/domain/target";
import { useProfilSekolah } from "@/features/sekolah/hooks/useProfilSekolah";
import { sanitizeFilenameSegment } from "@/utils/download";
import { preloadLogoDataUrl } from "@/utils/pdf-logo";

interface UseProgresPdfOptions {
  progresData: ProgresSantri[];
  stats: {
    total: number;
    tercapai: number;
    dalamProses: number;
    belumMulai: number;
    bebas: number;
  };
  activeHalaqah: string;
  periodLabel: string;
  namaSekolah?: string;
}

export function useProgresPdf() {
  const { sekolah } = useProfilSekolah();

  const getPdfDocument = useCallback(async ({
    progresData,
    stats,
    activeHalaqah,
    periodLabel,
    namaSekolah = "Halaqah ID",
  }: UseProgresPdfOptions) => {
    const [{ ProgresPdfTemplate }, logoSrc] = await Promise.all([
      import("../components/ProgresPdfTemplate"),
      preloadLogoDataUrl(sekolah?.logo_url),
    ]);

    const rows: ProgresPdfRow[] = progresData.map((item, index) => {
      const targetLabel = item.target
        ? `${item.target.nilai_target} ${SATUAN_TARGET_LABELS[item.target.satuan as keyof typeof SATUAN_TARGET_LABELS] ?? item.target.satuan} / ${TIPE_TARGET_LABELS[item.target.tipe as keyof typeof TIPE_TARGET_LABELS]?.toLowerCase() ?? item.target.tipe.toLowerCase()}`
        : "Tanpa Target";

      const capaianLabel = `${item.progres.capaian} ${SATUAN_TARGET_LABELS[item.progres.satuan as keyof typeof SATUAN_TARGET_LABELS] ?? item.progres.satuan}`;

      return {
        no: index + 1,
        nama_santri: item.nama_santri,
        nama_halaqah: item.nama_halaqah,
        target: targetLabel,
        capaian: item.target ? capaianLabel : `${item.progres.jumlah_setoran} setoran`,
        persentase: item.progres.persentase,
        status: item.progres.status,
      };
    });

    const namaHalaqah =
      activeHalaqah === "all" || activeHalaqah === ""
        ? "Semua Halaqah"
        : `Halaqah ${activeHalaqah}`;

    const generatedAt = format(new Date(), "dd MMMM yyyy, HH:mm", {
      locale: idLocale,
    });

    const doc = (
      <ProgresPdfTemplate
        rows={rows}
        stats={stats}
        periodLabel={periodLabel}
        sekolah={sekolah}
        logoSrc={logoSrc}
        namaSekolah={namaSekolah}
        namaHalaqah={namaHalaqah}
        generatedAt={generatedAt}
      />
    );

    const safeHalaqah = sanitizeFilenameSegment(namaHalaqah) || "semua-halaqah";
    const safePeriod = sanitizeFilenameSegment(periodLabel) || "periode";
    const filename = `laporan-progres-${safeHalaqah}-${safePeriod}.pdf`;

    return { doc, filename, title: `Laporan Progres - ${namaHalaqah}` };
  }, [sekolah]);

  return { getPdfDocument };
}
