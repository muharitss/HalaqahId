import { useCallback, useEffect, useState } from "react";
import { useBlocker } from "react-router-dom";

export interface UseUnsavedChangesGuardOptions {
  isDirty: boolean;
  onDiscard: () => void;
  onSave?: () => Promise<boolean>;
  blockSearchParams?: boolean;
}

export function useUnsavedChangesGuard({
  isDirty,
  onDiscard,
  onSave,
  blockSearchParams = false,
}: UseUnsavedChangesGuardOptions) {
  const [pendingTab, setPendingTab] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Layer 1: Browser close / refresh guard
  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  // Layer 2: React Router navigation guard
  const blocker = useBlocker(
    useCallback(
      ({
        currentLocation,
        nextLocation,
      }: {
        currentLocation: { pathname: string; search?: string };
        nextLocation: { pathname: string; search?: string };
      }) => {
        if (!isDirty) return false;
        if (currentLocation.pathname !== nextLocation.pathname) return true;
        return (
          blockSearchParams &&
          (currentLocation.search ?? "") !== (nextLocation.search ?? "")
        );
      },
      [isDirty, blockSearchParams]
    )
  );

  const isDialogOpen = blocker.state === "blocked" || pendingTab !== null;
  const blockedReason: "route" | "tab" | null =
    blocker.state === "blocked" ? "route" : pendingTab !== null ? "tab" : null;

  // Layer 3: Internal tab switch guard
  const requestTabChange = useCallback(
    (nextTab: string, applyTab: (tab: string) => void) => {
      if (isDirty) {
        setPendingTab(nextTab);
      } else {
        applyTab(nextTab);
      }
    },
    [isDirty]
  );

  const cancelLeave = useCallback(() => {
    setPendingTab(null);
    if (blocker.state === "blocked") {
      blocker.reset();
    }
  }, [blocker]);

  const confirmDiscard = useCallback(
    (applyTab?: (tab: string) => void) => {
      const targetTab = pendingTab;
      onDiscard();
      setPendingTab(null);
      if (blocker.state === "blocked") {
        blocker.proceed();
      } else if (targetTab && applyTab) {
        applyTab(targetTab);
      }
    },
    [blocker, onDiscard, pendingTab]
  );

  const confirmSaveAndProceed = useCallback(
    async (applyTab?: (tab: string) => void) => {
      if (!onSave || isSaving) return;
      setIsSaving(true);
      let saved = false;
      try {
        saved = await onSave();
      } finally {
        setIsSaving(false);
      }
      if (!saved) return;
      const targetTab = pendingTab;
      setPendingTab(null);
      if (blocker.state === "blocked") {
        blocker.proceed();
      } else if (targetTab && applyTab) {
        applyTab(targetTab);
      }
    },
    [blocker, isSaving, onSave, pendingTab]
  );

  return {
    isDialogOpen,
    pendingTab,
    isSaving,
    blockedReason,
    requestTabChange,
    cancelLeave,
    confirmDiscard,
    confirmSaveAndProceed,
  };
}
