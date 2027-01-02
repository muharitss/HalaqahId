import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, ShieldAlert } from "lucide-react";
import { formatRoleCode, validateRoleInput } from "../utils/roleUtils";

interface RoleFormProps {
  initialData?: {
    nama_role: string;
    kode_role: string;
    is_system?: boolean;
  };
  isSubmitting: boolean;
  onSubmit: (data: { nama_role: string; kode_role: string }) => void;
  onCancel: () => void;
  isEdit?: boolean;
}

export function RoleForm({
  initialData,
  isSubmitting,
  onSubmit,
  onCancel,
  isEdit = false,
}: RoleFormProps) {
  const [namaRole, setNamaRole] = useState(initialData?.nama_role || "");
  const [kodeRole, setKodeRole] = useState(initialData?.kode_role || "");
  const [isCodeManuallyEdited, setIsCodeManuallyEdited] = useState(isEdit);
  const [namaError, setNamaError] = useState<string | undefined>();
  const [kodeError, setKodeError] = useState<string | undefined>();

  const isSystemRole = initialData?.is_system ?? false;

  useEffect(() => {
    if (initialData) {
      setNamaRole(initialData.nama_role || "");
      setKodeRole(initialData.kode_role || "");
      setIsCodeManuallyEdited(true);
    } else {
      setNamaRole("");
      setKodeRole("");
      setIsCodeManuallyEdited(false);
    }
    setNamaError(undefined);
    setKodeError(undefined);
  }, [initialData]);

  const handleNamaChange = (val: string) => {
    setNamaRole(val);
    if (namaError) setNamaError(undefined);
    if (!isEdit && !isSystemRole && !isCodeManuallyEdited) {
      setKodeRole(formatRoleCode(val));
      if (kodeError) setKodeError(undefined);
    }
  };

  const handleKodeChange = (val: string) => {
    setIsCodeManuallyEdited(true);
    setKodeRole(formatRoleCode(val));
    if (kodeError) setKodeError(undefined);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = validateRoleInput(namaRole, kodeRole);
    setNamaError(result.namaError);
    setKodeError(result.kodeError);
    if (!result.valid) return;

    onSubmit({
      nama_role: namaRole.trim(),
      kode_role: kodeRole.trim(),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {isSystemRole && (
        <Alert className="py-2 bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30 text-xs">
          <ShieldAlert className="h-4 w-4 mr-1.5" aria-hidden="true" />
          <AlertDescription>
            Ini adalah <strong>Role Sistem</strong> bawaan. Kode role dilindungi dan tidak dapat diubah.
          </AlertDescription>
        </Alert>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="nama_role" className="text-sm font-medium">
          Nama Role <span className="text-destructive">*</span>
        </Label>
        <Input
          id="nama_role"
          placeholder="Contoh: Koordinator Tahfidz Putra"
          value={namaRole}
          onChange={(e) => handleNamaChange(e.target.value)}
          disabled={isSubmitting}
          aria-invalid={Boolean(namaError)}
          aria-describedby={namaError ? "nama_role_error" : "nama_role_hint"}
          maxLength={100}
          autoFocus
        />
        {namaError ? (
          <p id="nama_role_error" role="alert" className="text-xs text-destructive">
            {namaError}
          </p>
        ) : (
          <p id="nama_role_hint" className="text-xs text-muted-foreground">
            Nama deskriptif role yang mudah dipahami pengguna.
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="kode_role" className="text-sm font-medium">
          Kode Role <span className="text-destructive">*</span>
        </Label>
        <Input
          id="kode_role"
          placeholder="Contoh: KOORDINATOR_TAHFIDZ_PUTRA"
          value={kodeRole}
          onChange={(e) => handleKodeChange(e.target.value)}
          disabled={isSubmitting || isSystemRole}
          aria-invalid={Boolean(kodeError)}
          aria-describedby={kodeError ? "kode_role_error" : "kode_role_hint"}
          maxLength={50}
          className="font-mono text-sm uppercase"
        />
        {kodeError ? (
          <p id="kode_role_error" role="alert" className="text-xs text-destructive">
            {kodeError}
          </p>
        ) : (
          <p id="kode_role_hint" className="text-xs text-muted-foreground">
            Identifier unik role dalam sistem (huruf kapital, angka, dan garis bawah).
          </p>
        )}
      </div>

      <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isSubmitting}
          className="h-9"
        >
          Batal
        </Button>
        <Button type="submit" disabled={isSubmitting} className="h-9">
          {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
          {isEdit ? "Simpan Perubahan" : "Simpan"}
        </Button>
      </div>
    </form>
  );
}
