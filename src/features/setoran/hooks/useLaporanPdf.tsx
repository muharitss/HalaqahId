import { useCallback } from "react";
import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import type { LaporanPdfStats, LaporanPdfRow } from "../modules/laporan/components/LaporanPdfTemplate";
import type { GroupedData, GroupedSantriItem, SetoranItem } from "../types";
import { useProfilSekolah } from "@/features/sekolah/hooks/useProfilSekolah";
import { sanitizeFilenameSegment } from "@/utils/download";
import { preloadLogoDataUrl } from "@/utils/pdf-logo";

interface UseLaporanPdfOptions {
  groupedData: GroupedData;
  stats: LaporanPdfStats;
  activeHalaqah: string;
  selectedSantri?: string;
  periodLabel: string;
  namaSekolah?: string;
}

export function useLaporanPdf() {
  const { sekolah } = useProfilSekolah();

  const getPdfDocument = useCallback(async ({
    groupedData,
    stats,
    activeHalaqah,
    selectedSantri = "",
    periodLabel,
    namaSekolah = "Halaqah ID",
  }: UseLaporanPdfOptions) => {
    const [{ LaporanPdfTemplate }, logoSrc] = await Promise.all([
      import("../modules/laporan/components/LaporanPdfTemplate"),
      preloadLogoDataUrl(sekolah?.logo_url),
    ]);

    const rows: LaporanPdfRow[] = [];
    let counter = 1;

    Object.entries(groupedData).forEach(([halaqahName, group]) => {
      if (activeHalaqah !== "all" && activeHalaqah !== "" && halaqahName !== activeHalaqah) return;
      Object.values(group.santriGroup).forEach((santri: GroupedSantriItem) => {
        const sorted = [...santri.setoran].sort(
          (a: SetoranItem, b: SetoranItem) =>
            new Date(b.tanggal_setoran).getTime() - new Date(a.tanggal_setoran).getTime()
        );
        sorted.forEach((s: SetoranItem) => {
          const kategoriName = s.kategori?.nama_kategori || (typeof s.kategori === "string" ? s.kategori : "Setoran");
          rows.push({
            no: counter++,
            tanggal: s.tanggal_setoran,
            nama_santri: santri.nama,
            nama_halaqah: halaqahName,
            juz: s.juz,
            surat: s.surat,
            ayat: s.ayat,
            kategori: kategoriName,
            taqwim: s.taqwim !== undefined ? s.taqwim : null,
            keterangan: s.keterangan ?? undefined,
            custom_values: s.custom_values || null,
          });
        });
      });
    });

    const namaHalaqah =
      activeHalaqah === "all" || activeHalaqah === ""
        ? "Semua Halaqah"
        : `Halaqah ${activeHalaqah}`;

    let docTitle: string;
    if (selectedSantri && selectedSantri !== "") {
      docTitle = `Laporan ${selectedSantri}`;
    } else if (activeHalaqah && activeHalaqah !== "all" && activeHalaqah !== "") {
      docTitle = `Laporan Halaqah ${activeHalaqah}`;
    } else {
      docTitle = "Laporan Rekapitulasi Setoran Hafalan";
    }

    const generatedAt = format(new Date(), "dd MMMM yyyy, HH:mm", {
      locale: idLocale,
    });

    const doc = (
      <LaporanPdfTemplate
        rows={rows}
        stats={stats}
        periodLabel={periodLabel}
        sekolah={sekolah}
        logoSrc={logoSrc}
        namaSekolah={namaSekolah}
        namaHalaqah={namaHalaqah}
        docTitle={docTitle}
        generatedAt={generatedAt}
      />
    );

    const safePeriod = sanitizeFilenameSegment(periodLabel) || "periode";
    const filename = `laporan-setoran-${safePeriod}.pdf`;

    return { doc, filename, title: docTitle };
  }, [sekolah]);

  return { getPdfDocument };
}
