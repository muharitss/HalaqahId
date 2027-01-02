import type { ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  Bot,
  Globe,
  LayoutTemplate,
  MessageSquare,
  Settings,
  Shield,
  Shuffle,
  Trash2,
  WifiOff,
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { UnsavedChangesBar } from "../components";
import { useOnlineStatus } from "../hooks/useOnlineStatus";
import { useUnsavedChangesGuard } from "../hooks/useUnsavedChangesGuard";
import {
  IntegrasiSettingsCard,
  KeamananSettingsCard,
  LandingSectionsCard,
  PlatformSettingsCard,
  RedirectsCard,
  SUPERADMIN_NAV_GROUPS,
  SUPERADMIN_NAV_ITEMS,
  SeoSettingsCard,
  SuperadminSettingsSkeleton,
  TestimonialsCard,
  getDirtyTabLabels,
  isFormSuperadminTab,
  resolveSuperadminTab,
  useSuperadminSettings,
} from "../modules";
import type { SuperadminTabId } from "../modules/superadmin/types/superadmin.types";

const TAB_ICONS: Record<SuperadminTabId, ReactNode> = {
  platform: <Settings className="h-4 w-4 shrink-0" aria-hidden="true" />,
  integrasi: <Bot className="h-4 w-4 shrink-0" aria-hidden="true" />,
  keamanan: <Shield className="h-4 w-4 shrink-0" aria-hidden="true" />,
  seo: <Globe className="h-4 w-4 shrink-0" aria-hidden="true" />,
  redirects: <Shuffle className="h-4 w-4 shrink-0" aria-hidden="true" />,
  landing: <LayoutTemplate className="h-4 w-4 shrink-0" aria-hidden="true" />,
  testimoni: <MessageSquare className="h-4 w-4 shrink-0" aria-hidden="true" />,
};

export default function SuperadminSettingsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const isOnline = useOnlineStatus();

  const activeTab = resolveSuperadminTab(searchParams.get("tab"));
  const isFormTab = isFormSuperadminTab(activeTab);

  const applyTabChange = (nextTab: string) => {
    const resolved = resolveSuperadminTab(nextTab);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set("tab", resolved);
    setSearchParams(nextParams, { replace: true });
  };

  const {
    navigate,
    initialFormData,
    formData,
    formErrors,
    dirtyKeys,
    dirtyTabs,
    isDirty,
    loading,
    saving,
    showOpenaiKey,
    setShowOpenaiKey,
    showWaKey,
    setShowWaKey,
    showSmtpPassword,
    setShowSmtpPassword,
    fromPath,
    setFromPath,
    toPath,
    setToPath,
    statusCode,
    setStatusCode,
    editingRedirectId,
    setEditingRedirectId,
    savingRedirect,
    redirects,
    landingSections,
    editingSectionKey,
    setEditingSectionKey,
    savingSection,
    togglingSectionKey,
    sectTitle,
    setSectTitle,
    sectSubtitle,
    setSectSubtitle,
    sectOrder,
    setSectOrder,
    sectActive,
    setSectActive,
    handleInputChange,
    handleDiscardChanges,
    saveSettings,
    handleSubmit,
    handleSaveRedirect,
    handleDeleteRedirect,
    handleEditRedirectClick,
    handleSaveSection,
    handleEditSection,
    handleToggleSectionActive,
  } = useSuperadminSettings();

  const {
    isDialogOpen,
    requestTabChange,
    cancelLeave,
    confirmDiscard,
    confirmSaveAndProceed,
  } = useUnsavedChangesGuard({
    isDirty,
    onDiscard: handleDiscardChanges,
    onSave: saveSettings,
  });

  const handleSelectTab = (nextTab: SuperadminTabId) => {
    if (nextTab === activeTab) return;
    requestTabChange(nextTab, applyTabChange);
  };

  if (loading) {
    return <SuperadminSettingsSkeleton />;
  }

  const isMaintenanceSaved = initialFormData.maintenance_mode === "true";
  const dirtyTabSet = new Set<string>(dirtyTabs);
  const dirtyTabLabels = getDirtyTabLabels(dirtyTabs);
  const errorCount = Object.keys(formErrors).length;
  const contentWidthClass = isFormTab ? "max-w-3xl" : "max-w-5xl";

  return (
    <>
      <div className="w-full space-y-6 text-left pb-24 md:pb-12">
        {/* Header Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
          <div className="flex items-center gap-3 min-w-0">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => navigate("/superadmin/settings")}
              aria-label="Kembali ke Pengaturan"
              title="Kembali ke Pengaturan"
              className="rounded-xl h-9 w-9 shrink-0 bg-card hover:bg-muted shadow-xs"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Button>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground mb-0 truncate">
                  Konfigurasi Platform Global
                </h1>
                <Badge
                  variant="outline"
                  className="bg-muted text-foreground/80 border-border text-xs font-medium"
                >
                  Khusus Platform
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground mt-1 mb-0 max-w-[65ch]">
                Kelola sistem global, integrasi pihak ketiga, keamanan, SEO, dan konten pemasaran publik.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 self-start sm:self-center">
            {isMaintenanceSaved ? (
              <Badge
                variant="outline"
                className="gap-1.5 border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-300 text-xs font-medium"
              >
                <span
                  className="h-1.5 w-1.5 rounded-full bg-amber-600 dark:bg-amber-400 shrink-0"
                  aria-hidden="true"
                />
                <span>Mode Maintenance</span>
              </Badge>
            ) : (
              <Badge
                variant="outline"
                className="gap-1.5 border-transparent bg-sidebar-accent text-sidebar-accent-foreground text-xs font-medium"
              >
                <span
                  className="h-1.5 w-1.5 rounded-full bg-primary shrink-0"
                  aria-hidden="true"
                />
                <span>Sistem Normal</span>
              </Badge>
            )}

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => navigate("/superadmin/settings/trash")}
              className="gap-1.5 text-destructive hover:text-destructive hover:bg-destructive/10 border-border shadow-xs"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>Tempat Sampah</span>
            </Button>
          </div>
        </div>

        {/* Offline Banner */}
        {!isOnline && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200"
          >
            <WifiOff className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="max-w-[65ch] leading-relaxed">
              Koneksi internet terputus. Mode baca aktif — perubahan baru dapat disimpan saat koneksi kembali tersambung.
            </p>
          </div>
        )}

        {/* Mobile Horizontal Scrollable Tabs (< md) */}
        <div
          role="tablist"
          aria-label="Navigasi konfigurasi platform"
          className="flex md:hidden items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1"
        >
          {SUPERADMIN_NAV_ITEMS.map((item) => {
            const isActive = item.id === activeTab;
            const hasDirtyDot = dirtyTabSet.has(item.id);
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleSelectTab(item.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors shrink-0 border cursor-pointer",
                  isActive
                    ? "bg-sidebar-accent text-sidebar-accent-foreground border-transparent font-semibold"
                    : "bg-card text-muted-foreground border-border hover:text-foreground"
                )}
              >
                {TAB_ICONS[item.id]}
                <span>{item.label}</span>
                {item.id === "redirects" && redirects.length > 0 && (
                  <span className="inline-flex items-center justify-center rounded-full bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground tabular-nums">
                    {redirects.length}
                  </span>
                )}
                {hasDirtyDot && (
                  <span
                    className="h-2 w-2 rounded-full bg-primary shrink-0"
                    aria-label="Perubahan belum disimpan"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Desktop 2-Column Workspace (>= md) */}
        <div className="flex flex-col md:flex-row gap-6 items-start">
          <aside className="hidden md:flex w-[220px] shrink-0 flex-col gap-5 sticky top-20">
            <nav
              aria-label="Navigasi konfigurasi platform"
              className="flex flex-col gap-5"
            >
              {SUPERADMIN_NAV_GROUPS.map((group) => (
                <div key={group.id} className="space-y-1.5">
                  <p className="px-3 text-xs font-medium text-muted-foreground">
                    {group.label}
                  </p>
                  <div className="flex flex-col gap-1">
                    {group.items.map((item) => {
                      const isActive = item.id === activeTab;
                      const hasDirtyDot = dirtyTabSet.has(item.id);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleSelectTab(item.id)}
                          aria-current={isActive ? "page" : undefined}
                          className={cn(
                            "w-full flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm text-left transition-colors cursor-pointer",
                            isActive
                              ? "bg-sidebar-accent text-sidebar-accent-foreground font-semibold"
                              : "text-muted-foreground font-medium hover:bg-muted/70 hover:text-foreground"
                          )}
                        >
                          <span className="flex items-center gap-2 min-w-0 truncate">
                            {TAB_ICONS[item.id]}
                            <span className="truncate">{item.label}</span>
                          </span>
                          <span className="flex items-center gap-1.5 shrink-0">
                            {item.id === "redirects" && redirects.length > 0 && (
                              <Badge
                                variant="secondary"
                                className="px-1.5 py-0 text-[11px] font-medium tabular-nums"
                              >
                                {redirects.length}
                              </Badge>
                            )}
                            {hasDirtyDot && (
                              <span
                                className="h-2 w-2 rounded-full bg-primary shrink-0"
                                aria-label="Perubahan belum disimpan"
                              />
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>
          </aside>

          <div className={cn("flex-1 min-w-0 w-full", contentWidthClass)}>
            {activeTab === "platform" && (
              <PlatformSettingsCard
                formData={formData}
                saving={saving}
                isOnline={isOnline}
                errors={formErrors}
                handleInputChange={handleInputChange}
                handleSubmit={handleSubmit}
              />
            )}

            {activeTab === "integrasi" && (
              <IntegrasiSettingsCard
                formData={formData}
                saving={saving}
                isOnline={isOnline}
                errors={formErrors}
                showOpenaiKey={showOpenaiKey}
                setShowOpenaiKey={setShowOpenaiKey}
                showWaKey={showWaKey}
                setShowWaKey={setShowWaKey}
                showSmtpPassword={showSmtpPassword}
                setShowSmtpPassword={setShowSmtpPassword}
                handleInputChange={handleInputChange}
                handleSubmit={handleSubmit}
              />
            )}

            {activeTab === "keamanan" && (
              <KeamananSettingsCard
                formData={formData}
                saving={saving}
                isOnline={isOnline}
                errors={formErrors}
                handleInputChange={handleInputChange}
                handleSubmit={handleSubmit}
              />
            )}

            {activeTab === "seo" && (
              <SeoSettingsCard
                formData={formData}
                saving={saving}
                isOnline={isOnline}
                errors={formErrors}
                handleInputChange={handleInputChange}
                handleSubmit={handleSubmit}
              />
            )}

            {activeTab === "redirects" && (
              <RedirectsCard
                redirects={redirects}
                fromPath={fromPath}
                setFromPath={setFromPath}
                toPath={toPath}
                setToPath={setToPath}
                statusCode={statusCode}
                setStatusCode={setStatusCode}
                editingRedirectId={editingRedirectId}
                setEditingRedirectId={setEditingRedirectId}
                savingRedirect={savingRedirect}
                isOnline={isOnline}
                handleSaveRedirect={handleSaveRedirect}
                handleEditRedirectClick={handleEditRedirectClick}
                handleDeleteRedirect={handleDeleteRedirect}
              />
            )}

            {activeTab === "landing" && (
              <LandingSectionsCard
                landingSections={landingSections}
                editingSectionKey={editingSectionKey}
                setEditingSectionKey={setEditingSectionKey}
                savingSection={savingSection}
                togglingSectionKey={togglingSectionKey}
                isOnline={isOnline}
                sectTitle={sectTitle}
                setSectTitle={setSectTitle}
                sectSubtitle={sectSubtitle}
                setSectSubtitle={setSectSubtitle}
                sectOrder={sectOrder}
                setSectOrder={setSectOrder}
                sectActive={sectActive}
                setSectActive={setSectActive}
                handleSaveSection={handleSaveSection}
                handleEditSection={handleEditSection}
                handleToggleSectionActive={handleToggleSectionActive}
              />
            )}

            {activeTab === "testimoni" && (
              <TestimonialsCard isOnline={isOnline} />
            )}

            <UnsavedChangesBar
              visible={isFormTab && isDirty}
              isSaving={saving}
              isOnline={isOnline}
              errorCount={errorCount}
              message={
                dirtyKeys.length > 0
                  ? `Perubahan belum disimpan · ${dirtyKeys.length} kolom diubah`
                  : "Perubahan belum disimpan"
              }
              onDiscard={handleDiscardChanges}
              onSave={() => void saveSettings()}
            />
          </div>
        </div>
      </div>

      {/* 3-Layer Unsaved Changes Guard Dialog */}
      <AlertDialog open={isDialogOpen} onOpenChange={(open) => !open && cancelLeave()}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <div className="flex flex-wrap items-center gap-2">
              <AlertDialogTitle>Perubahan Belum Disimpan</AlertDialogTitle>
              <Badge variant="secondary" className="text-xs font-medium">
                3-Layer Guard
              </Badge>
            </div>
            <AlertDialogDescription>
              Anda memiliki perubahan yang belum disimpan pada konfigurasi platform. Pilih tindakan sebelum berpindah.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {dirtyKeys.length > 0 && (
            <div className="rounded-lg border border-border bg-muted/50 px-3.5 py-2.5 text-xs text-foreground">
              Draft aktif: {dirtyTabLabels.join(", ")} ({dirtyKeys.length} kolom diubah)
            </div>
          )}
          <AlertDialogFooter className="gap-2 sm:gap-2">
            <AlertDialogCancel onClick={cancelLeave}>Tetap di Sini</AlertDialogCancel>
            <Button
              type="button"
              variant="outline"
              onClick={() => confirmDiscard(applyTabChange)}
              disabled={saving}
            >
              Abaikan
            </Button>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                void confirmSaveAndProceed(applyTabChange);
              }}
              disabled={saving || !isOnline}
            >
              {saving ? "Menyimpan..." : "Simpan & Lanjutkan"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
