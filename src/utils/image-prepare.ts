import DOMPurify from "dompurify";

export const MAX_IMAGE_UPLOAD_BYTES = 2 * 1024 * 1024; // 2 MB (matches backend media.service.ts)
const MAX_RAW_IMAGE_BYTES = 15 * 1024 * 1024; // 15 MB safety guard before decoding
const RASTER_MIMES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);
const SVG_MIME = "image/svg+xml";

export interface PrepareImageOptions {
  maxBytes?: number;
  maxDimension?: number;
}

function loadImageFromUrl(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Gagal membaca berkas gambar"));
    img.src = url;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality?: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

function replaceExtension(fileName: string, newExt: string): string {
  const base = fileName.replace(/\.[^/.]+$/, "") || "image";
  return `${base}.${newExt}`;
}

function isSvgFile(file: File): boolean {
  const mime = file.type.toLowerCase();
  return mime === SVG_MIME || (!mime && file.name.toLowerCase().endsWith(".svg"));
}

async function convertSvgToPng(file: File, maxDimension: number): Promise<File> {
  const rawSvg = await file.text();
  const cleanSvg = DOMPurify.sanitize(rawSvg, {
    USE_PROFILES: { svg: true, svgFilters: true },
  });

  if (!cleanSvg || !/<svg[\s>]/i.test(cleanSvg)) {
    throw new Error("Berkas SVG tidak valid atau kosong");
  }

  const svgBlob = new Blob([cleanSvg], { type: "image/svg+xml;charset=utf-8" });
  const svgUrl = URL.createObjectURL(svgBlob);
  try {
    const img = await loadImageFromUrl(svgUrl);
    let targetW = img.naturalWidth || 512;
    let targetH = img.naturalHeight || 512;

    if (targetW > maxDimension || targetH > maxDimension) {
      const scale = Math.min(maxDimension / targetW, maxDimension / targetH);
      targetW = Math.max(1, Math.round(targetW * scale));
      targetH = Math.max(1, Math.round(targetH * scale));
    }

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Gagal menginisialisasi canvas untuk konversi SVG");
    }
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const pngBlob = await canvasToBlob(canvas, "image/png");
    if (!pngBlob) {
      throw new Error("Gagal mengonversi SVG ke PNG");
    }

    return new File([pngBlob], replaceExtension(file.name, "png"), {
      type: "image/png",
    });
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}

async function compressRasterImage(
  file: File,
  maxBytes: number,
  maxDimension: number
): Promise<File> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageFromUrl(objectUrl);
    let targetW = img.naturalWidth || img.width;
    let targetH = img.naturalHeight || img.height;

    if (targetW > maxDimension || targetH > maxDimension) {
      const scale = Math.min(maxDimension / targetW, maxDimension / targetH);
      targetW = Math.max(1, Math.round(targetW * scale));
      targetH = Math.max(1, Math.round(targetH * scale));
    }

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Gagal menginisialisasi canvas untuk kompresi gambar");
    }
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const outputMime =
      file.type.toLowerCase() === "image/png" ? "image/webp" : "image/jpeg";
    const outputExt = outputMime === "image/webp" ? "webp" : "jpg";
    const qualities = [0.85, 0.72, 0.58];

    for (const quality of qualities) {
      const blob = await canvasToBlob(canvas, outputMime, quality);
      if (blob && blob.size <= maxBytes) {
        return new File([blob], replaceExtension(file.name, outputExt), {
          type: outputMime,
        });
      }
    }

    throw new Error("Ukuran gambar terlalu besar (maksimal 2 MB setelah kompresi)");
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function prepareImageForUpload(
  file: File,
  options: PrepareImageOptions = {}
): Promise<File> {
  const maxBytes = options.maxBytes ?? MAX_IMAGE_UPLOAD_BYTES;
  const maxDimension = options.maxDimension ?? 1600;
  const mime = file.type.toLowerCase();

  if (file.size > MAX_RAW_IMAGE_BYTES) {
    throw new Error("Ukuran berkas gambar terlalu besar (maksimal 15 MB sebelum optimasi)");
  }

  if (isSvgFile(file)) {
    const svgDimension = options.maxDimension ?? 1024;
    const pngFile = await convertSvgToPng(file, svgDimension);
    if (pngFile.size <= maxBytes) {
      return pngFile;
    }
    return compressRasterImage(pngFile, maxBytes, svgDimension);
  }

  if (!RASTER_MIMES.has(mime)) {
    throw new Error(
      "Format gambar tidak didukung. Gunakan PNG, JPG, WebP, atau SVG."
    );
  }

  const normalizedMime = mime === "image/jpg" ? "image/jpeg" : mime;
  if (file.size <= maxBytes) {
    return normalizedMime === file.type
      ? file
      : new File([file], file.name, { type: normalizedMime });
  }

  return compressRasterImage(file, maxBytes, maxDimension);
}
