import { ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useNavigate } from "react-router-dom";
import {
  TerminologySettingsCard,
  useTerminologySettings,
} from "../modules/terminology";
import { useAuth } from "@/features/auth/components/auth-provider";
import { isKepalaRole, Role } from "@/types/domain/enums";

export default function TerminologySettingsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const isSuperAdmin = user?.role === Role.SUPERADMIN;
  const backPath = isSuperAdmin
    ? "/superadmin/settings"
    : user && isKepalaRole(user.role)
      ? "/kepala-muhafidz/settings"
      : "/muhafidz/settings";

  const {
    targetTenantId,
    isLoadingTerminology,
    terminologyError,
    refetchTerminology,
    entityConfigs,
    savedLabels,
    customLabels,
    hasChanges,
    savingKey,
    isSavingAll,
    handleLabelChange,
    handleDiscardChanges,
    handleResetItem,
    handleSaveAll,
  } = useTerminologySettings();

  return (
    <div className="w-full space-y-6 text-left pb-12">
      {/* ── TOP CONTEXT NAVIGATION & HEADER BAR ── */}
      <div className="flex flex-col gap-3">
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
                Pengaturan Terminologi Lembaga
              </h3>
              <p className="text-sm text-muted-foreground mt-1 mb-0">
                Atur dan kustomisasi sebutan istilah entitas sesuai kebutuhan lembaga Anda.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ── SETTINGS CARD FULL WIDTH ── */}
      <div className="w-full">
        {!targetTenantId ? (
          <Card>
            <CardContent className="py-12 text-center text-sm text-muted-foreground">
              Tenant aktif tidak ditemukan. Silakan muat ulang halaman atau login kembali.
            </CardContent>
          </Card>
        ) : isLoadingTerminology ? (
          <Card>
            <CardContent className="py-12 flex justify-center items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="w-5 h-5 animate-spin text-primary" />
              <span>Memuat konfigurasi terminologi...</span>
            </CardContent>
          </Card>
        ) : terminologyError ? (
          <Card>
            <CardContent className="py-12 flex flex-col justify-center items-center gap-3 text-destructive">
              <p className="text-sm font-medium">Gagal memuat konfigurasi terminologi</p>
              <Button variant="outline" size="sm" onClick={() => void refetchTerminology()}>
                Coba Lagi
              </Button>
            </CardContent>
          </Card>
        ) : (
          <TerminologySettingsCard
            entityConfigs={entityConfigs}
            savedLabels={savedLabels}
            customLabels={customLabels}
            hasChanges={hasChanges}
            savingKey={savingKey}
            isSavingAll={isSavingAll}
            handleLabelChange={handleLabelChange}
            handleResetItem={handleResetItem}
            handleSaveAll={handleSaveAll}
            onDiscardChanges={handleDiscardChanges}
          />
        )}
      </div>
    </div>
  );
}
