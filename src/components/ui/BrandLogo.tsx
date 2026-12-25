import { useState, type ReactNode } from "react";
import { getSafeBrandUrl } from "@/utils/brand-theme";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  src?: string | null;
  alt?: string;
  fallback: ReactNode;
  className?: string;
  imgClassName?: string;
}

export function BrandLogo({
  src,
  alt = "Logo",
  fallback,
  className,
  imgClassName,
}: BrandLogoProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const safeSrc = getSafeBrandUrl(src);
  const showImage = Boolean(safeSrc) && failedUrl !== safeSrc;

  if (!showImage) {
    return <>{fallback}</>;
  }

  return (
    <div className={cn("flex items-center justify-center overflow-hidden", className)}>
      <img
        src={safeSrc!}
        alt={alt}
        className={cn("max-h-full max-w-full object-contain", imgClassName)}
        onError={() => setFailedUrl(safeSrc)}
      />
    </div>
  );
}
