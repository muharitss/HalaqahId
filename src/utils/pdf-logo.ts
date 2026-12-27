/**
 * Preload a school/tenant logo URL and convert it to a PNG data URL
 * so @react-pdf/renderer <Image> can embed WebP, SVG, and cross-origin images reliably.
 */
export async function preloadLogoDataUrl(
  logoUrl?: string | null
): Promise<string | undefined> {
  if (!logoUrl || typeof window === "undefined" || typeof Image === "undefined") {
    return undefined;
  }
  if (/^data:image\/(png|jpe?g);base64,/i.test(logoUrl)) {
    return logoUrl;
  }

  return await new Promise<string | undefined>((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    const timer = window.setTimeout(() => resolve(undefined), 3000);

    img.onload = () => {
      window.clearTimeout(timer);
      try {
        const canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth || img.width || 200;
        canvas.height = img.naturalHeight || img.height || 200;
        const ctx = canvas.getContext("2d");
        if (!ctx || canvas.width === 0 || canvas.height === 0) {
          resolve(undefined);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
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
