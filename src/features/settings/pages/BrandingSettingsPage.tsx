import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/features/auth/components/auth-provider";
import { useTenant } from "@/store/tenant-context";
import { TenantBrandForm } from "@/features/tenant/components/TenantBrandForm";
import { isKepalaRole, Role } from "@/types/domain/enums";

export default function BrandingSettingsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { tenant } = useTenant();

  const isSuperAdmin = user?.role === Role.SUPERADMIN;
  const backPath = isSuperAdmin
    ? "/superadmin/settings"
    : user && isKepalaRole(user.role)
      ? "/kepala-muhafidz/settings"
      : "/muhafidz/settings";

  const tenantId = user?.id_tenant || tenant?.id_tenant || 0;

  return (
    <div className="w-full space-y-6 text-left pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="icon"
            onClick={() => navigate(backPath)}
            className="rounded-xl h-9 w-9 shrink-0 bg-card hover:bg-muted shadow-xs"
            title="Kembali ke Pengaturan Sistem"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground mb-0">
              Branding & Tema Lembaga
            </h3>
            <p className="text-sm text-muted-foreground mt-1 mb-0">
              Kustomisasi logo, warna tema, nama aplikasi, dan tampilan portal lembaga Anda.
            </p>
          </div>
        </div>
      </div>

      {tenantId > 0 ? (
        <TenantBrandForm tenantId={tenantId} />
      ) : (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            Konteks tenant tidak ditemukan. Silakan muat ulang halaman atau hubungi administrator.
          </CardContent>
        </Card>
      )}
    </div>
  );
}
