import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Role } from "@/types/domain/enums";
import { Separator } from "@/components/ui/separator";

import { useSettingsPage } from "../hooks/useSettingsPage";
import {
  SettingsHeader,
  SettingsSummaryStrip,
  AkunSection,
  KurikulumSection,
  InformasiSection,
  SesiSection,
  SettingsEmptyState,
  LogoutDialog,
} from "../components";

export default function SettingsPage() {
  const {
    navigate,
    user,
    isLoading,
    logout,
    isImpersonating,
    isKepala,
    basePath,
    handleBackToSuperadmin,
    handleCopyDisplayLink,
  } = useSettingsPage();

  const [searchQuery, setSearchQuery] = useState("");
  const [isLogoutOpen, setIsLogoutOpen] = useState(false);
  const [hasVisibleResults, setHasVisibleResults] = useState(true);
  const sectionsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!sectionsRef.current) return;
    setHasVisibleResults(sectionsRef.current.children.length > 0);
  }, [searchQuery, user?.role, isKepala, isImpersonating]);

  if (isLoading && !user) {
    return (
      <div className="w-full max-w-5xl mx-auto space-y-6 animate-pulse">
        <div className="h-14 bg-muted rounded-xl" />
        <div className="space-y-4">
          <div className="h-20 bg-muted rounded-xl" />
          <div className="h-64 bg-muted rounded-xl" />
          <div className="h-32 bg-muted rounded-xl" />
        </div>
      </div>
    );
  }

  const handleAuditLogClick = () => {
    if (user?.role === Role.SUPERADMIN) {
      navigate("/superadmin/audit-logs");
    } else if (isKepala) {
      navigate("/kepala-muhafidz/audit-logs");
    } else {
      toast.info("Fitur Audit Log hanya dapat diakses oleh Administrator.");
    }
  };

  const isSearching = searchQuery.trim() !== "";

  return (
    <div className="w-full space-y-6">
      {/* Header dengan Judul, Search, & Audit Log */}
      <SettingsHeader
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onClearSearch={() => setSearchQuery("")}
        onAuditLogClick={handleAuditLogClick}
      />

      <Separator />

      {!isSearching && user && (
        <SettingsSummaryStrip
          user={user}
          isKepala={isKepala}
          onNavigate={navigate}
        />
      )}

      {/* Seksi-seksi Pengaturan Modular */}
      <div ref={sectionsRef} className="space-y-4">
        <AkunSection
          user={user}
          isKepala={isKepala}
          searchQuery={searchQuery}
          onNavigate={navigate}
        />

        <KurikulumSection
          isKepala={isKepala}
          canManageTerminology={
            user?.role === Role.SUPERADMIN || user?.role === Role.ADMIN
          }
          searchQuery={searchQuery}
          onNavigate={navigate}
        />

        <InformasiSection
          isKepala={isKepala}
          basePath={basePath}
          searchQuery={searchQuery}
          onNavigate={navigate}
          onCopyLink={handleCopyDisplayLink}
        />

        <SesiSection
          isImpersonating={isImpersonating}
          searchQuery={searchQuery}
          onBackToSuperadmin={handleBackToSuperadmin}
          onLogoutClick={() => setIsLogoutOpen(true)}
        />
      </div>

      {/* Tampilan Kosong berdasarkan hasil render section yang benar-benar visible */}
      {isSearching && !hasVisibleResults && (
        <SettingsEmptyState onReset={() => setSearchQuery("")} />
      )}

      {/* Modal Dialog Konfirmasi Logout */}
      <LogoutDialog
        open={isLogoutOpen}
        onOpenChange={setIsLogoutOpen}
        onConfirm={() => {
          setIsLogoutOpen(false);
          logout();
        }}
      />
    </div>
  );
}
