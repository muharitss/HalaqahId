import { useState, useCallback } from "react";
import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import { type SetoranRecord } from "@/features/setoran/types";
import { type ProgresSantri } from "@/features/santri/types";
import { useProfilSekolah } from "@/features/sekolah/hooks/useProfilSekolah";
import { downloadBlob, sanitizeFilenameSegment } from "@/utils/download";
import { preloadLogoDataUrl } from "@/utils/pdf-logo";

interface UseSantriHistoryPdfOptions {
  santri: ProgresSantri;
  history: SetoranRecord[];
  periodLabel: string;
  namaSekolah?: string;
}

export function useSantriHistoryPdf() {
  const [isGenerating, setIsGenerating] = useState(false);
  const { sekolah } = useProfilSekolah();

  const generateSantriHistoryPdf = useCallback(async ({
    santri,
    history,
    periodLabel,
  }: UseSantriHistoryPdfOptions) => {
    setIsGenerating(true);
    try {
      const [{ pdf }, { SantriHistoryPdfTemplate }, logoSrc] = await Promise.all([
        import("@react-pdf/renderer"),
        import("../components/SantriHistoryPdfTemplate"),
        preloadLogoDataUrl(sekolah?.logo_url),
      ]);

      const generatedAt = format(new Date(), "dd MMMM yyyy, HH:mm", {
        locale: idLocale,
      });

      const doc = (
        <SantriHistoryPdfTemplate
          santri={santri}
          history={history}
          periodLabel={periodLabel}
          sekolah={sekolah}
          logoSrc={logoSrc}
          generatedAt={generatedAt}
        />
      );

      const blob = await pdf(doc).toBlob();
      const safeName = sanitizeFilenameSegment(santri.nama_santri) || "santri";
      const safePeriod = sanitizeFilenameSegment(periodLabel) || "periode";
      downloadBlob(blob, `riwayat-${safeName}-${safePeriod}.pdf`);
    } finally {
      setIsGenerating(false);
    }
  }, [sekolah]);

  return { generateSantriHistoryPdf, isGenerating };
}
