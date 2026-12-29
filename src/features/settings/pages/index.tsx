import { useEffect, useRef, useState } from "react";
import { Role } from "@/types/domain/enums";
import { Separator } from "@/components/ui/separator";

import { useSettingsPage } from "../hooks/useSettingsPage";
import {
  SettingsHeader,
  SettingsSummaryStrip,
  AkunSection,
  KurikulumSection,
  LayananSection,
  SuperadminHubSections,
  PreferensiSection,
  SesiSection,
  SettingsEmptyState,
  LogoutDialog,
} from "../components";
import { getSettingsHeaderConfig } from "../utils/settings-hub.utils";

export default function SettingsPage() {
  const {
    navigate,
    user,
    variant,
    isLoading,
    logout,
    isImpersonating,
    isKepala,
    activeSekolah,
    sekolahList,
    platformHealth,
    redirectsCount,
    basePath,
    handleBackToSuperadmin,
    handleCopyDisplayLink,
  } = useSettingsPage();

  const [searchQuery, setSearchQuery] = useState("");
  const [isLogoutOpen, setIsLogoutOpen] = useState(false);
  const [hasVisibleResults, setHasVisibleResults] = useState(true);
  const topSectionsRef = useRef<HTMLDivElement>(null);
  const bottomGridRef = useRef<HTMLDivElement>(null);

  const headerConfig = getSettingsHeaderConfig(variant);
  const isSearching = headerConfig.showSearch && searchQuery.trim() !== "";
  const isSuperadmin =
    variant === "PLATFORM_SUPERADMIN" || variant === "TENANT_SUPERADMIN";
  const backLabel =
    user?.originalUser?.role === Role.SUPERADMIN
      ? "Kembali ke Superadmin"
      : "Kembali ke Admin";

  useEffect(() => {
    const topCount = topSectionsRef.current?.children.length ?? 0;
    const bottomCount = bottomGridRef.current?.children.length ?? 0;
    setHasVisibleResults(topCount > 0 || bottomCount > 0);
  }, [searchQuery, user?.role, variant, isKepala, isImpersonating]);

  if (isLoading && !user) {
    return (
      <div className="w-full max-w-5xl mx-auto space-y-5 animate-pulse">
        <div className="h-14 bg-muted rounded-xl" />
        <div className="h-28 bg-muted rounded-xl" />
        <div className="h-64 bg-muted rounded-xl" />
        <div className="h-32 bg-muted rounded-xl" />
      </div>
    );
  }

  const handleAuditLogClick = headerConfig.auditLogPath
    ? () => navigate(headerConfig.auditLogPath!)
    : undefined;

  const preferensiMode =
    variant === "MUHAFIZ"
      ? "MUHAFIZ_PANDUAN"
      : variant === "KOORDINATOR_TAHFIZ"
        ? "KOORD_PREF"
        : "PREF_PEMULIHAN";

  return (
    <div className="w-full max-w-5xl mx-auto space-y-5 pb-6">
      <SettingsHeader
        title={headerConfig.title}
        subtitle={headerConfig.subtitle}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onClearSearch={() => setSearchQuery("")}
        showSearch={headerConfig.showSearch}
        showAuditLog={headerConfig.showAuditLog}
        onAuditLogClick={handleAuditLogClick}
      />

      <Separator />

      {!isSearching && user && (
        <SettingsSummaryStrip
          user={user}
          variant={variant}
          activeSekolahName={activeSekolah?.nama_sekolah ?? null}
          schoolsCount={sekolahList?.length ?? 0}
          platformHealth={platformHealth}
          redirectsCount={redirectsCount}
          onNavigate={navigate}
        />
      )}

      {/* Main Role-Specific Settings Sections */}
      <div ref={topSectionsRef} className="space-y-5 empty:hidden">
        <SuperadminHubSections
          user={user}
          variant={variant}
          searchQuery={searchQuery}
          platformHealth={platformHealth}
          redirectsCount={redirectsCount}
          onNavigate={navigate}
        />

        <AkunSection
          user={user}
          variant={variant}
          searchQuery={searchQuery}
          onNavigate={navigate}
        />

        {variant === "MUHAFIZ" && (
          <PreferensiSection
            mode="MUHAFIZ_PREF"
            basePath={basePath}
            searchQuery={searchQuery}
            onNavigate={navigate}
          />
        )}

        {(variant === "ADMIN" || variant === "KOORDINATOR_TAHFIZ") && (
          <>
            <KurikulumSection
              isKepala={isKepala}
              searchQuery={searchQuery}
              onNavigate={navigate}
            />
            <LayananSection
              variant={variant}
              searchQuery={searchQuery}
              onNavigate={navigate}
              onCopyLink={handleCopyDisplayLink}
            />
          </>
        )}
      </div>

      {/* Bottom 2-Column Row: Preferences/Recovery & Session */}
      <div
        ref={bottomGridRef}
        className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-5 items-start empty:hidden"
      >
        <PreferensiSection
          mode={preferensiMode}
          basePath={basePath}
          isSuperadmin={isSuperadmin}
          isPlatformSuperadmin={variant === "PLATFORM_SUPERADMIN"}
          searchQuery={searchQuery}
          onNavigate={navigate}
        />

        <SesiSection
          isImpersonating={isImpersonating}
          backLabel={backLabel}
          searchQuery={searchQuery}
          onBackToSuperadmin={handleBackToSuperadmin}
          onLogoutClick={() => setIsLogoutOpen(true)}
        />
      </div>

      {isSearching && !hasVisibleResults && (
        <SettingsEmptyState onReset={() => setSearchQuery("")} />
      )}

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
