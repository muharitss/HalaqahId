import { Eye, EyeOff } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import type { SuperadminFormErrors } from "../types/superadmin.types";
import {
  WA_GATEWAY_PROVIDERS,
  isOpenAiConfigured,
  isSmtpConfigured,
  isWaGatewayConfigured,
  normalizeWaProviderValue,
} from "../utils/superadmin-settings.utils";

interface IntegrasiSettingsCardProps {
  formData: Record<string, string>;
  saving: boolean;
  isOnline?: boolean;
  errors?: SuperadminFormErrors;
  showOpenaiKey: boolean;
  setShowOpenaiKey: (show: boolean) => void;
  showWaKey: boolean;
  setShowWaKey: (show: boolean) => void;
  showSmtpPassword: boolean;
  setShowSmtpPassword: (show: boolean) => void;
  handleInputChange: (key: string, value: string) => void;
  handleSubmit: (e: React.FormEvent) => void;
}

function ConnectionStatusBadge({ connected }: { connected: boolean }) {
  if (connected) {
    return (
      <Badge
        variant="outline"
        className="border-transparent bg-sidebar-accent text-sidebar-accent-foreground text-xs font-medium"
      >
        Terhubung
      </Badge>
    );
  }
  return (
    <Badge variant="secondary" className="text-xs font-medium text-muted-foreground">
      Belum terkonfigurasi
    </Badge>
  );
}

export function IntegrasiSettingsCard({
  formData,
  saving,
  isOnline = true,
  errors = {},
  showOpenaiKey,
  setShowOpenaiKey,
  showWaKey,
  setShowWaKey,
  showSmtpPassword,
  setShowSmtpPassword,
  handleInputChange,
  handleSubmit,
}: IntegrasiSettingsCardProps) {
  const isDisabled = saving || !isOnline;
  const openAiConnected = isOpenAiConfigured(formData);
  const waConnected = isWaGatewayConfigured(formData);
  const smtpConnected = isSmtpConfigured(formData);
  const waProviderValue = normalizeWaProviderValue(formData.wa_gateway_provider);
  const selectedWaProvider = WA_GATEWAY_PROVIDERS.find(
    (p) => p.value === waProviderValue
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Card className="rounded-xl border border-border bg-card shadow-sm">
        <CardHeader className="border-b border-border pb-4">
          <CardTitle className="text-lg font-semibold text-foreground">
            Integrasi &amp; API Eksternal
          </CardTitle>
          <CardDescription className="text-sm text-muted-foreground max-w-[65ch]">
            Konfigurasi layanan AI tahfidz, gateway notifikasi WhatsApp, dan email transaksional SMTP. Nilai rahasia yang masih disamarkan tidak akan berubah kecuali ditimpa.
          </CardDescription>
        </CardHeader>

        <CardContent className="pt-6 space-y-6">
          {/* OpenAI API */}
          <section className="space-y-4" aria-labelledby="section-openai-title">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <h3
                  id="section-openai-title"
                  className="text-base font-semibold text-foreground"
                >
                  OpenAI API (Tahfidz AI)
                </h3>
                <ConnectionStatusBadge connected={openAiConnected} />
              </div>
              <p className="text-xs text-muted-foreground">
                Analisis evaluasi setoran dan ringkasan laporan tahfidz.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2 md:col-span-3">
                <Label
                  htmlFor="openai_api_key"
                  className="text-sm font-medium text-foreground"
                >
                  API Key OpenAI
                </Label>
                <div className="relative">
                  <Input
                    id="openai_api_key"
                    type={showOpenaiKey ? "text" : "password"}
                    value={formData.openai_api_key || ""}
                    onChange={(e) => handleInputChange("openai_api_key", e.target.value)}
                    disabled={isDisabled}
                    autoComplete="new-password"
                    className="pr-11"
                    placeholder="sk-..."
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0 h-full w-10 text-muted-foreground hover:text-foreground hover:bg-transparent"
                    onClick={() => setShowOpenaiKey(!showOpenaiKey)}
                    aria-label={
                      showOpenaiKey
                        ? "Sembunyikan API Key OpenAI"
                        : "Tampilkan API Key OpenAI"
                    }
                    aria-pressed={showOpenaiKey}
                    disabled={isDisabled}
                  >
                    {showOpenaiKey ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </Button>
                </div>
              </div>

              <div className="space-y-2 md:col-span-2">
                <Label
                  htmlFor="openai_model"
                  className="text-sm font-medium text-foreground"
                >
                  Model AI
                </Label>
                <Input
                  id="openai_model"
                  value={formData.openai_model || ""}
                  onChange={(e) => handleInputChange("openai_model", e.target.value)}
                  disabled={isDisabled}
                  placeholder="gpt-4o-mini"
                />
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="openai_token_budget_per_school"
                  className="text-sm font-medium text-foreground"
                >
                  Budget Token / Sekolah
                </Label>
                <Input
                  id="openai_token_budget_per_school"
                  type="number"
                  min={0}
                  max={100000000}
                  value={formData.openai_token_budget_per_school || ""}
                  onChange={(e) =>
                    handleInputChange("openai_token_budget_per_school", e.target.value)
                  }
                  disabled={isDisabled}
                  aria-invalid={Boolean(errors.openai_token_budget_per_school)}
                  aria-describedby={
                    errors.openai_token_budget_per_school
                      ? "openai_token_budget_per_school-error"
                      : undefined
                  }
                  placeholder="100000"
                />
                {errors.openai_token_budget_per_school && (
                  <p
                    id="openai_token_budget_per_school-error"
                    className="text-xs text-destructive"
                  >
                    {errors.openai_token_budget_per_school}
                  </p>
                )}
              </div>
            </div>
          </section>

          <Separator />

          {/* WhatsApp Gateway */}
          <section className="space-y-4" aria-labelledby="section-wa-title">
            <div className="flex flex-wrap items-center gap-2">
              <h3
                id="section-wa-title"
                className="text-base font-semibold text-foreground"
              >
                WhatsApp Gateway
              </h3>
              <ConnectionStatusBadge connected={waConnected} />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label
                  htmlFor="wa_gateway_provider"
                  className="text-sm font-medium text-foreground"
                >
                  Provider WhatsApp
                </Label>
                <Select
                  value={waProviderValue || undefined}
                  onValueChange={(val) =>
                    handleInputChange("wa_gateway_provider", val)
                  }
                  disabled={isDisabled}
                >
                  <SelectTrigger
                    id="wa_gateway_provider"
                    className="w-full"
                    aria-invalid={Boolean(errors.wa_gateway_provider)}
                    aria-describedby={
                      errors.wa_gateway_provider
                        ? "wa_gateway_provider-error"
                        : undefined
                    }
                  >
                    <SelectValue placeholder="Pilih provider WhatsApp">
                      {selectedWaProvider?.label}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {WA_GATEWAY_PROVIDERS.map((provider) => (
                      <SelectItem key={provider.value} value={provider.value}>
                        {provider.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.wa_gateway_provider && (
                  <p id="wa_gateway_provider-error" className="text-xs text-destructive">
                    {errors.wa_gateway_provider}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="wa_gateway_key"
                  className="text-sm font-medium text-foreground"
                >
                  WhatsApp API Key
                </Label>
                <div className="relative">
                  <Input
                    id="wa_gateway_key"
                    type={showWaKey ? "text" : "password"}
                    value={formData.wa_gateway_key || ""}
                    onChange={(e) => handleInputChange("wa_gateway_key", e.target.value)}
                    disabled={isDisabled}
                    autoComplete="new-password"
                    className="pr-11"
                    placeholder={
                      waProviderValue === "console-dev"
                        ? "Opsional pada mode Console Dev"
                        : "Masukkan API key gateway"
                    }
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0 h-full w-10 text-muted-foreground hover:text-foreground hover:bg-transparent"
                    onClick={() => setShowWaKey(!showWaKey)}
                    aria-label={
                      showWaKey
                        ? "Sembunyikan WhatsApp API Key"
                        : "Tampilkan WhatsApp API Key"
                    }
                    aria-pressed={showWaKey}
                    disabled={isDisabled}
                  >
                    {showWaKey ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </section>

          <Separator />

          {/* SMTP */}
          <section className="space-y-4" aria-labelledby="section-smtp-title">
            <div className="flex flex-wrap items-center gap-2">
              <h3
                id="section-smtp-title"
                className="text-base font-semibold text-foreground"
              >
                Email Transaksional (SMTP)
              </h3>
              <ConnectionStatusBadge connected={smtpConnected} />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label
                  htmlFor="smtp_host"
                  className="text-sm font-medium text-foreground"
                >
                  SMTP Host
                </Label>
                <Input
                  id="smtp_host"
                  value={formData.smtp_host || ""}
                  onChange={(e) => handleInputChange("smtp_host", e.target.value)}
                  disabled={isDisabled}
                  placeholder="smtp-relay.brevo.com"
                />
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="smtp_port"
                  className="text-sm font-medium text-foreground"
                >
                  SMTP Port
                </Label>
                <Input
                  id="smtp_port"
                  type="number"
                  min={1}
                  max={65535}
                  value={formData.smtp_port || ""}
                  onChange={(e) => handleInputChange("smtp_port", e.target.value)}
                  disabled={isDisabled}
                  aria-invalid={Boolean(errors.smtp_port)}
                  aria-describedby={errors.smtp_port ? "smtp_port-error" : undefined}
                  placeholder="587"
                />
                {errors.smtp_port && (
                  <p id="smtp_port-error" className="text-xs text-destructive">
                    {errors.smtp_port}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="smtp_user"
                  className="text-sm font-medium text-foreground"
                >
                  SMTP Username
                </Label>
                <Input
                  id="smtp_user"
                  value={formData.smtp_user || ""}
                  onChange={(e) => handleInputChange("smtp_user", e.target.value)}
                  disabled={isDisabled}
                  autoComplete="off"
                />
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="smtp_password"
                  className="text-sm font-medium text-foreground"
                >
                  SMTP Password
                </Label>
                <div className="relative">
                  <Input
                    id="smtp_password"
                    type={showSmtpPassword ? "text" : "password"}
                    value={formData.smtp_password || ""}
                    onChange={(e) => handleInputChange("smtp_password", e.target.value)}
                    disabled={isDisabled}
                    autoComplete="new-password"
                    className="pr-11"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0 h-full w-10 text-muted-foreground hover:text-foreground hover:bg-transparent"
                    onClick={() => setShowSmtpPassword(!showSmtpPassword)}
                    aria-label={
                      showSmtpPassword
                        ? "Sembunyikan SMTP Password"
                        : "Tampilkan SMTP Password"
                    }
                    aria-pressed={showSmtpPassword}
                    disabled={isDisabled}
                  >
                    {showSmtpPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </section>
        </CardContent>
      </Card>
    </form>
  );
}
