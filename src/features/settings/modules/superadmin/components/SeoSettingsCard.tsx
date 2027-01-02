import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import type { SuperadminFormErrors } from "../types/superadmin.types";

interface SeoSettingsCardProps {
  formData: Record<string, string>;
  saving: boolean;
  isOnline?: boolean;
  errors?: SuperadminFormErrors;
  handleInputChange: (key: string, value: string) => void;
  handleSubmit: (e: React.FormEvent) => void;
}

export function SeoSettingsCard({
  formData,
  saving,
  isOnline = true,
  errors = {},
  handleInputChange,
  handleSubmit,
}: SeoSettingsCardProps) {
  const isDisabled = saving || !isOnline;
  const descriptionValue = formData.seo_default_description || "";

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Card className="rounded-xl border border-border bg-card shadow-sm">
        <CardHeader className="border-b border-border pb-4">
          <CardTitle className="text-lg font-semibold text-foreground">
            SEO &amp; Meta Tags Default
          </CardTitle>
          <CardDescription className="text-sm text-muted-foreground max-w-[65ch]">
            Metadata pencarian default, analitik trafik publik, dan instruksi crawler situs.
          </CardDescription>
        </CardHeader>

        <CardContent className="pt-6 space-y-6">
          {/* Metadata dasar */}
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label
                  htmlFor="seo_site_title"
                  className="text-sm font-medium text-foreground"
                >
                  Meta Title Default
                </Label>
                <Input
                  id="seo_site_title"
                  value={formData.seo_site_title || ""}
                  onChange={(e) =>
                    handleInputChange("seo_site_title", e.target.value)
                  }
                  disabled={isDisabled}
                />
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="seo_default_keywords"
                  className="text-sm font-medium text-foreground"
                >
                  Meta Keywords (dipisah koma)
                </Label>
                <Input
                  id="seo_default_keywords"
                  value={formData.seo_default_keywords || ""}
                  onChange={(e) =>
                    handleInputChange("seo_default_keywords", e.target.value)
                  }
                  disabled={isDisabled}
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label
                  htmlFor="seo_default_description"
                  className="text-sm font-medium text-foreground"
                >
                  Meta Description Default
                </Label>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {descriptionValue.length} karakter
                </span>
              </div>
              <Textarea
                id="seo_default_description"
                value={descriptionValue}
                onChange={(e) =>
                  handleInputChange("seo_default_description", e.target.value)
                }
                rows={3}
                disabled={isDisabled}
                className="text-sm"
              />
            </div>
          </div>

          <Separator />

          {/* Analitik & Verifikasi */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label
                htmlFor="seo_analytics_id"
                className="text-sm font-medium text-foreground"
              >
                Google Analytics ID
              </Label>
              <Input
                id="seo_analytics_id"
                value={formData.seo_analytics_id || ""}
                onChange={(e) =>
                  handleInputChange("seo_analytics_id", e.target.value)
                }
                placeholder="G-XXXXXXXXXX"
                disabled={isDisabled}
                aria-invalid={Boolean(errors.seo_analytics_id)}
                aria-describedby={
                  errors.seo_analytics_id ? "seo_analytics_id-error" : undefined
                }
              />
              {errors.seo_analytics_id && (
                <p id="seo_analytics_id-error" className="text-xs text-destructive">
                  {errors.seo_analytics_id}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="seo_google_verification"
                className="text-sm font-medium text-foreground"
              >
                Google Search Console Verification
              </Label>
              <Input
                id="seo_google_verification"
                value={formData.seo_google_verification || ""}
                onChange={(e) =>
                  handleInputChange("seo_google_verification", e.target.value)
                }
                placeholder="Kode verifikasi google-site-verification"
                disabled={isDisabled}
                aria-invalid={Boolean(errors.seo_google_verification)}
                aria-describedby={
                  errors.seo_google_verification
                    ? "seo_google_verification-error"
                    : undefined
                }
              />
              {errors.seo_google_verification && (
                <p
                  id="seo_google_verification-error"
                  className="text-xs text-destructive"
                >
                  {errors.seo_google_verification}
                </p>
              )}
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label
                htmlFor="seo_canonical"
                className="text-sm font-medium text-foreground"
              >
                Canonical URL Default
              </Label>
              <Input
                id="seo_canonical"
                value={formData.seo_canonical || ""}
                onChange={(e) =>
                  handleInputChange("seo_canonical", e.target.value)
                }
                placeholder="https://halaqah-id.vercel.app"
                disabled={isDisabled}
                aria-invalid={Boolean(errors.seo_canonical)}
                aria-describedby={
                  errors.seo_canonical ? "seo_canonical-error" : undefined
                }
              />
              {errors.seo_canonical && (
                <p id="seo_canonical-error" className="text-xs text-destructive">
                  {errors.seo_canonical}
                </p>
              )}
            </div>
          </div>

          <Separator />

          {/* Aset Media & Open Graph */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label
                htmlFor="seo_favicons"
                className="text-sm font-medium text-foreground"
              >
                Favicon URL
              </Label>
              <Input
                id="seo_favicons"
                value={formData.seo_favicons || ""}
                onChange={(e) =>
                  handleInputChange("seo_favicons", e.target.value)
                }
                disabled={isDisabled}
                aria-invalid={Boolean(errors.seo_favicons)}
                aria-describedby={
                  errors.seo_favicons ? "seo_favicons-error" : undefined
                }
              />
              {errors.seo_favicons && (
                <p id="seo_favicons-error" className="text-xs text-destructive">
                  {errors.seo_favicons}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="seo_logo"
                className="text-sm font-medium text-foreground"
              >
                Logo URL
              </Label>
              <Input
                id="seo_logo"
                value={formData.seo_logo || ""}
                onChange={(e) => handleInputChange("seo_logo", e.target.value)}
                disabled={isDisabled}
                aria-invalid={Boolean(errors.seo_logo)}
                aria-describedby={errors.seo_logo ? "seo_logo-error" : undefined}
              />
              {errors.seo_logo && (
                <p id="seo_logo-error" className="text-xs text-destructive">
                  {errors.seo_logo}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="seo_og_image_default"
                className="text-sm font-medium text-foreground"
              >
                Default OG Image URL
              </Label>
              <Input
                id="seo_og_image_default"
                value={formData.seo_og_image_default || ""}
                onChange={(e) =>
                  handleInputChange("seo_og_image_default", e.target.value)
                }
                disabled={isDisabled}
                aria-invalid={Boolean(errors.seo_og_image_default)}
                aria-describedby={
                  errors.seo_og_image_default
                    ? "seo_og_image_default-error"
                    : undefined
                }
              />
              {errors.seo_og_image_default && (
                <p
                  id="seo_og_image_default-error"
                  className="text-xs text-destructive"
                >
                  {errors.seo_og_image_default}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="seo_twitter_image_default"
                className="text-sm font-medium text-foreground"
              >
                Default Twitter Image URL
              </Label>
              <Input
                id="seo_twitter_image_default"
                value={formData.seo_twitter_image_default || ""}
                onChange={(e) =>
                  handleInputChange("seo_twitter_image_default", e.target.value)
                }
                disabled={isDisabled}
                aria-invalid={Boolean(errors.seo_twitter_image_default)}
                aria-describedby={
                  errors.seo_twitter_image_default
                    ? "seo_twitter_image_default-error"
                    : undefined
                }
              />
              {errors.seo_twitter_image_default && (
                <p
                  id="seo_twitter_image_default-error"
                  className="text-xs text-destructive"
                >
                  {errors.seo_twitter_image_default}
                </p>
              )}
            </div>
          </div>

          <Separator />

          {/* Crawler & Skema Terstruktur */}
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label
                  htmlFor="seo_robots"
                  className="text-sm font-medium text-foreground"
                >
                  Robots.txt Content
                </Label>
                <span className="text-xs text-muted-foreground">
                  Disajikan otomatis di /robots.txt
                </span>
              </div>
              <Textarea
                id="seo_robots"
                value={formData.seo_robots || ""}
                onChange={(e) => handleInputChange("seo_robots", e.target.value)}
                rows={4}
                disabled={isDisabled}
                className="text-sm bg-muted/30"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label
                  htmlFor="seo_organization_schema"
                  className="text-sm font-medium text-foreground"
                >
                  Organization Schema (JSON-LD)
                </Label>
                <Textarea
                  id="seo_organization_schema"
                  value={formData.seo_organization_schema || ""}
                  onChange={(e) =>
                    handleInputChange("seo_organization_schema", e.target.value)
                  }
                  rows={4}
                  disabled={isDisabled}
                  aria-invalid={Boolean(errors.seo_organization_schema)}
                  aria-describedby={
                    errors.seo_organization_schema
                      ? "seo_organization_schema-error"
                      : undefined
                  }
                  className="text-sm bg-muted/30"
                />
                {errors.seo_organization_schema && (
                  <p
                    id="seo_organization_schema-error"
                    className="text-xs text-destructive"
                  >
                    {errors.seo_organization_schema}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="seo_social_links"
                  className="text-sm font-medium text-foreground"
                >
                  Social Links (JSON Array)
                </Label>
                <Textarea
                  id="seo_social_links"
                  value={formData.seo_social_links || ""}
                  onChange={(e) =>
                    handleInputChange("seo_social_links", e.target.value)
                  }
                  rows={4}
                  disabled={isDisabled}
                  aria-invalid={Boolean(errors.seo_social_links)}
                  aria-describedby={
                    errors.seo_social_links ? "seo_social_links-error" : undefined
                  }
                  className="text-sm bg-muted/30"
                />
                {errors.seo_social_links && (
                  <p
                    id="seo_social_links-error"
                    className="text-xs text-destructive"
                  >
                    {errors.seo_social_links}
                  </p>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}
