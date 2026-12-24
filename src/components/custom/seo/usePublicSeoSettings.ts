import { useQuery } from "@tanstack/react-query";
import { seoService } from "@/features/landing/api";

export interface PublicSeoSettings {
  seo_google_verification?: string;
  seo_analytics_id?: string;
  seo_favicons?: string;
  seo_logo?: string;
  seo_site_title?: string;
  seo_default_description?: string;
  seo_default_keywords?: string;
  seo_og_image_default?: string;
  seo_twitter_image_default?: string;
  seo_organization_schema?: string;
  seo_social_links?: string;
  seo_canonical?: string;
}

export function usePublicSeoSettings() {
  return useQuery<PublicSeoSettings | null>({
    queryKey: ["public-seo-settings"],
    queryFn: async () => {
      const response = await seoService.getSettings();
      if (response && response.success && response.data) {
        return response.data as PublicSeoSettings;
      }
      return null;
    },
    staleTime: 10 * 60 * 1000,
    retry: false,
    refetchOnWindowFocus: false,
  });
}
