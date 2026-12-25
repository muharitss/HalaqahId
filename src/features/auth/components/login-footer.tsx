import { useTenant } from "@/store/tenant-context";
import { DEFAULT_BRAND_NAME } from "@/utils/brand-theme";

export function LoginFooter() {
  const { brand } = useTenant();

  return (
    <div className="mt-auto py-4">
      <p className="text-xs text-text-secondary-light/60 dark:text-gray-600">
        {brand?.copyright_text ||
          `© ${new Date().getFullYear()} ${brand?.nama_aplikasi || DEFAULT_BRAND_NAME}.`}
      </p>
    </div>
  );
}
