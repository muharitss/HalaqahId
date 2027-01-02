import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { SuperadminFormErrors } from "../types/superadmin.types";

interface KeamananSettingsCardProps {
  formData: Record<string, string>;
  saving: boolean;
  isOnline?: boolean;
  errors?: SuperadminFormErrors;
  handleInputChange: (key: string, value: string) => void;
  handleSubmit: (e: React.FormEvent) => void;
}

export function KeamananSettingsCard({
  formData,
  saving,
  isOnline = true,
  errors = {},
  handleInputChange,
  handleSubmit,
}: KeamananSettingsCardProps) {
  const isDisabled = saving || !isOnline;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Card className="rounded-xl border border-border bg-card shadow-sm">
        <CardHeader className="border-b border-border pb-4">
          <CardTitle className="text-lg font-semibold text-foreground">
            Keamanan Sistem Global
          </CardTitle>
          <CardDescription className="text-sm text-muted-foreground max-w-[65ch]">
            Kebijakan durasi sesi autentikasi dan masa retensi data sebelum dihapus permanen.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-2">
              <Label
                htmlFor="jwt_expiry_minutes"
                className="text-sm font-medium text-foreground"
              >
                JWT Sesi Expiry (Menit)
              </Label>
              <Input
                id="jwt_expiry_minutes"
                type="number"
                min={5}
                max={10080}
                value={formData.jwt_expiry_minutes || ""}
                onChange={(e) =>
                  handleInputChange("jwt_expiry_minutes", e.target.value)
                }
                disabled={isDisabled}
                aria-invalid={Boolean(errors.jwt_expiry_minutes)}
                aria-describedby={
                  errors.jwt_expiry_minutes
                    ? "jwt_expiry_minutes-error"
                    : "jwt_expiry_minutes-hint"
                }
              />
              {errors.jwt_expiry_minutes ? (
                <p id="jwt_expiry_minutes-error" className="text-xs text-destructive">
                  {errors.jwt_expiry_minutes}
                </p>
              ) : (
                <p id="jwt_expiry_minutes-hint" className="text-xs text-muted-foreground">
                  Rentang yang diizinkan: 5–10.080 menit.
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="trash_retention_days"
                className="text-sm font-medium text-foreground"
              >
                Retensi Tempat Sampah (Hari)
              </Label>
              <Input
                id="trash_retention_days"
                type="number"
                min={1}
                max={3650}
                value={formData.trash_retention_days || ""}
                onChange={(e) =>
                  handleInputChange("trash_retention_days", e.target.value)
                }
                disabled={isDisabled}
                aria-invalid={Boolean(errors.trash_retention_days)}
                aria-describedby={
                  errors.trash_retention_days
                    ? "trash_retention_days-error"
                    : "trash_retention_days-hint"
                }
              />
              {errors.trash_retention_days ? (
                <p id="trash_retention_days-error" className="text-xs text-destructive">
                  {errors.trash_retention_days}
                </p>
              ) : (
                <p id="trash_retention_days-hint" className="text-xs text-muted-foreground">
                  Rentang yang diizinkan: 1–3.650 hari.
                </p>
              )}
            </div>
          </div>

          <p className="text-xs text-muted-foreground max-w-[65ch] leading-relaxed">
            Pengaturan sesi diterapkan otomatis pada login berikutnya untuk seluruh lembaga di platform.
          </p>
        </CardContent>
      </Card>
    </form>
  );
}
