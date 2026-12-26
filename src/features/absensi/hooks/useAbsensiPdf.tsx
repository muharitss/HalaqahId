import { useState, useCallback } from "react";
import { pdf } from "@react-pdf/renderer";
import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import { useProfilSekolah } from "@/features/sekolah";
import { AbsensiPdfTemplate, type AbsensiPdfRow, type AbsensiPdfStats } from "../components/AbsensiPdfTemplate";
import type { MonthlyAbsensiData } from "../types";
import type { Santri } from "@/features/santri";
import type { SesiHalaqah } from "@/types/domain/sesi-halaqah";

interface UseAbsensiPdfOptions {
  santriList: Santri[];
  monthlyData: MonthlyAbsensiData[];
  filteredSesiList: SesiHalaqah[];
  viewDate: Date;
  halaqahId?: number;
}

export function sanitizePdfFilenameSegment(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function buildAbsensiPdfData({
  santriList,
  monthlyData,
  filteredSesiList,
}: Pick<UseAbsensiPdfOptions, "santriList" | "monthlyData" | "filteredSesiList">): {
  rows: AbsensiPdfRow[];
  stats: AbsensiPdfStats;
} {
  const rows: AbsensiPdfRow[] = [];
  const stats: AbsensiPdfStats = {
    totalSantri: santriList.length,
    rataRataKehadiran: 0,
    totalHadir: 0,
    totalIzin: 0,
    totalSakit: 0,
    totalTerlambat: 0,
    totalAlfa: 0,
  };

  let sumPercentage = 0;
  let countedSantri = 0;

  // Pre-aggregate status totals once in O(records)
  const totalsBySantriSesi = new Map<string, { HADIR: number; IZIN: number; SAKIT: number; TERLAMBAT: number; ALFA: number }>();
  const addStatus = (key: string, status: string) => {
    let t = totalsBySantriSesi.get(key);
    if (!t) {
      t = { HADIR: 0, IZIN: 0, SAKIT: 0, TERLAMBAT: 0, ALFA: 0 };
      totalsBySantriSesi.set(key, t);
    }
    if (status in t) t[status as keyof typeof t]++;
  };

  for (const day of monthlyData) {
    for (const item of day.data) {
      addStatus(`${Number(item.id_santri)}-${Number(item.id_sesi)}`, item.status);
      addStatus(`${Number(item.id_santri)}-0`, item.status);
    }
  }

  santriList.forEach((santri, idx) => {
    const availableSesi = filteredSesiList.filter(
      (s) =>
        !s.halaqahs ||
        s.halaqahs.length === 0 ||
        s.halaqahs.some((h) => h.id_halaqah === santri.id_halaqah)
    );
    const renderSesi = availableSesi.length > 0 ? availableSesi : [{ id_sesi: 0, nama_sesi: "-" }];

    const studentTotals = { HADIR: 0, IZIN: 0, SAKIT: 0, TERLAMBAT: 0, ALFA: 0 };
    renderSesi.forEach((sesi) => {
      const t = totalsBySantriSesi.get(`${santri.id_santri}-${sesi.id_sesi}`);
      if (!t) return;
      studentTotals.HADIR += t.HADIR;
      studentTotals.IZIN += t.IZIN;
      studentTotals.SAKIT += t.SAKIT;
      studentTotals.TERLAMBAT += t.TERLAMBAT;
      studentTotals.ALFA += t.ALFA;
    });

    const totalSessions =
      studentTotals.HADIR +
      studentTotals.IZIN +
      studentTotals.SAKIT +
      studentTotals.TERLAMBAT +
      studentTotals.ALFA;
    const totalPresent = studentTotals.HADIR + studentTotals.TERLAMBAT;
    const persentase = totalSessions > 0 ? (totalPresent / totalSessions) * 100 : null;

    if (persentase !== null) {
      sumPercentage += persentase;
      countedSantri += 1;
    }

    stats.totalHadir += studentTotals.HADIR;
    stats.totalIzin += studentTotals.IZIN;
    stats.totalSakit += studentTotals.SAKIT;
    stats.totalTerlambat += studentTotals.TERLAMBAT;
    stats.totalAlfa += studentTotals.ALFA;

    rows.push({
      no: idx + 1,
      nama_santri: santri.nama_santri,
      nama_halaqah: santri.halaqah?.name_halaqah || "Umum",
      hadir: studentTotals.HADIR,
      izin: studentTotals.IZIN,
      sakit: studentTotals.SAKIT,
      terlambat: studentTotals.TERLAMBAT,
      alfa: studentTotals.ALFA,
      persentase,
    });
  });

  stats.rataRataKehadiran = countedSantri > 0 ? sumPercentage / countedSantri : 0;

  return { rows, stats };
}

async function preloadLogoDataUrl(logoUrl?: string | null): Promise<string | undefined> {
  if (!logoUrl || typeof window === "undefined" || typeof Image === "undefined") {
    return undefined;
  }
  if (/^data:image\/(png|jpe?g);base64,/i.test(logoUrl)) {
    return logoUrl;
  }
  if (/\.svg(\?|$)/i.test(logoUrl) || /\.webp(\?|$)/i.test(logoUrl)) {
    return undefined;
  }
  return await new Promise<string | undefined>((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    const timer = window.setTimeout(() => resolve(undefined), 3000);
    img.onload = () => {
      window.clearTimeout(timer);
      try {
        const canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth || img.width;
        canvas.height = img.naturalHeight || img.height;
        const ctx = canvas.getContext("2d");
        if (!ctx || canvas.width === 0 || canvas.height === 0) {
          resolve(undefined);
          return;
        }
        ctx.drawImage(img, 0, 0);
        resolve(canvas.toDataURL("image/png"));
      } catch {
        resolve(undefined);
      }
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(undefined);
    };
    img.src = logoUrl;
  });
}

export function useAbsensiPdf() {
  const [isGenerating, setIsGenerating] = useState(false);
  const { sekolah } = useProfilSekolah();

  const getPdfDocument = useCallback(async ({
    santriList,
    monthlyData,
    filteredSesiList,
    viewDate,
    halaqahId,
  }: UseAbsensiPdfOptions) => {
    const { rows, stats } = buildAbsensiPdfData({ santriList, monthlyData, filteredSesiList });

    // Period text
    const periodLabel = format(viewDate, "MMMM yyyy", { locale: idLocale });
    const activeHalaqahObj = halaqahId
      ? santriList.find((s) => s.id_halaqah === halaqahId)?.halaqah
      : undefined;
    const namaHalaqah = activeHalaqahObj?.name_halaqah || "Semua Halaqah";
    const generatedAt = format(new Date(), "dd MMMM yyyy, HH:mm", {
      locale: idLocale,
    });
    const logoSrc = await preloadLogoDataUrl(sekolah?.logo_url);

    const doc = (
      <AbsensiPdfTemplate
        rows={rows}
        stats={stats}
        periodLabel={periodLabel}
        sekolah={sekolah}
        logoSrc={logoSrc}
        namaSekolah="Halaqah ID"
        namaHalaqah={namaHalaqah}
        generatedAt={generatedAt}
      />
    );

    const safePeriod = sanitizePdfFilenameSegment(periodLabel) || "periode";
    const safeHalaqah = halaqahId ? sanitizePdfFilenameSegment(namaHalaqah) : "";
    const filename = safeHalaqah
      ? `laporan-absensi-${safeHalaqah}-${safePeriod}.pdf`
      : `laporan-absensi-${safePeriod}.pdf`;

    return { doc, filename, title: `Laporan Absensi - ${namaHalaqah}` };
  }, [sekolah]);

  const generatePdf = useCallback(async (options: UseAbsensiPdfOptions) => {
    setIsGenerating(true);
    try {
      const { doc, filename } = await getPdfDocument(options);
      const blob = await pdf(doc).toBlob();
      const url = URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (error) {
      console.error("PDF generation failed:", error);
      throw error;
    } finally {
      setIsGenerating(false);
    }
  }, [getPdfDocument]);

  return { getPdfDocument, generatePdf, isGenerating };
}
