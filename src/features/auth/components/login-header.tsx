import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBookOpen } from "@fortawesome/free-solid-svg-icons";
import { useTenant } from "@/store/tenant-context";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { DEFAULT_BRAND_NAME } from "@/utils/brand-theme";

interface LoginHeaderProps {
  variant?: "desktop" | "mobile" | "all";
}

export function LoginHeader({ variant = "all" }: LoginHeaderProps) {
  const { brand } = useTenant();
  const appName = brand?.nama_aplikasi || DEFAULT_BRAND_NAME;

  return (
    <>
      {(variant === "all" || variant === "desktop") && (
        <div className="absolute top-10 left-10 z-20 hidden lg:flex items-center gap-3">
          <BrandLogo
            src={brand?.logo_url}
            alt={appName}
            className="h-10 w-10 rounded-lg bg-white shadow-lg"
            fallback={
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-lg shadow-primary/20">
                <FontAwesomeIcon icon={faBookOpen} />
              </div>
            }
          />
          <span className="text-xl font-bold tracking-wide text-white drop-shadow-md">
            {appName}
          </span>
        </div>
      )}

      {(variant === "all" || variant === "mobile") && (
        <div className="flex items-center gap-3 lg:hidden">
          <BrandLogo
            src={brand?.logo_url}
            alt={appName}
            className="h-10 w-10 rounded-lg bg-white shadow-md border"
            fallback={
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-md">
                <FontAwesomeIcon icon={faBookOpen} />
              </div>
            }
          />
          <span className="text-xl font-bold text-foreground">{appName}</span>
        </div>
      )}
    </>
  );
}

