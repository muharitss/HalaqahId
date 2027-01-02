import { AlertTriangle } from "lucide-react";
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
import type { SuperadminFormErrors } from "../types/superadmin.types";

interface PlatformSettingsCardProps {
  formData: Record<string, string>;
  saving: boolean;
  isOnline?: boolean;
  errors?: SuperadminFormErrors;
  handleInputChange: (key: string, value: string) => void;
  handleSubmit: (e: React.FormEvent) => void;
}

export function PlatformSettingsCard({
  formData,
  saving,
  isOnline = true,
  errors = {},
  handleInputChange,
  handleSubmit,
}: PlatformSettingsCardProps) {
  const isDisabled = saving || !isOnline;
  const isMaintenance = formData.maintenance_mode === "true";

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Card className="rounded-xl border border-border bg-card shadow-sm">
        <CardHeader className="border-b border-border pb-4">
          <CardTitle className="text-lg font-semibold text-foreground">
            Umum &amp; Kebijakan Registrasi
          </CardTitle>
          <CardDescription className="text-sm text-muted-foreground max-w-[65ch]">
            Identitas dasar platform, status pendaftaran lembaga baru, dan kontrol pemeliharaan.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="space-y-2">
              <Label htmlFor="app_name" className="text-sm font-medium text-foreground">
                Nama Platform
              </Label>
              <Input
                id="app_name"
                value={formData.app_name || ""}
                onChange={(e) => handleInputChange("app_name", e.target.value)}
                disabled={isDisabled}
                aria-invalid={Boolean(errors.app_name)}
                aria-describedby={errors.app_name ? "app_name-error" : undefined}
                placeholder="HalaqahId"
              />
              {errors.app_name && (
                <p id="app_name-error" className="text-xs text-destructive">
                  {errors.app_name}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="registration_policy"
                className="text-sm font-medium text-foreground"
              >
                Kebijakan Registrasi
              </Label>
              <Select
                value={formData.registration_policy || "OPEN"}
                onValueChange={(val) => handleInputChange("registration_policy", val)}
                disabled={isDisabled}
              >
                <SelectTrigger id="registration_policy" className="w-full">
                  <SelectValue placeholder="Pilih kebijakan" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="OPEN">Terbuka</SelectItem>
                  <SelectItem value="APPROVAL">Persetujuan</SelectItem>
                  <SelectItem value="CLOSED">Tertutup</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="maintenance_mode"
                className="text-sm font-medium text-foreground"
              >
                Mode Pemeliharaan
              </Label>
              <Select
                value={formData.maintenance_mode || "false"}
                onValueChange={(val) => handleInputChange("maintenance_mode", val)}
                disabled={isDisabled}
              >
                <SelectTrigger id="maintenance_mode" className="w-full">
                  <SelectValue placeholder="Pilih status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="false">Nonaktif</SelectItem>
                  <SelectItem value="true">Aktif</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {isMaintenance && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200"
            >
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <p className="max-w-[65ch] leading-relaxed">
                Mode pemeliharaan akan aktif setelah perubahan disimpan. Pengguna non-Platform Superadmin sementara tidak dapat mengakses ruang kerja.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </form>
  );
}
