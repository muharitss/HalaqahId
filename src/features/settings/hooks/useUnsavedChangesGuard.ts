import { useCallback, useEffect, useState } from "react";
import { useBlocker } from "react-router-dom";

interface UseUnsavedChangesGuardOptions {
  isDirty: boolean;
  onDiscard: () => void;
  onSave?: () => Promise<boolean>;
}

export function useUnsavedChangesGuard({
  isDirty,
  onDiscard,
  onSave,
}: UseUnsavedChangesGuardOptions) {
  const [pendingTab, setPendingTab] = useState<string | null>(null);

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
        currentLocation: { pathname: string };
        nextLocation: { pathname: string };
      }) => isDirty && currentLocation.pathname !== nextLocation.pathname,
      [isDirty]
    )
  );

  const isDialogOpen = blocker.state === "blocked" || pendingTab !== null;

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
      if (!onSave) return;
      const saved = await onSave();
      if (!saved) return;
      const targetTab = pendingTab;
      setPendingTab(null);
      if (blocker.state === "blocked") {
        blocker.proceed();
      } else if (targetTab && applyTab) {
        applyTab(targetTab);
      }
    },
    [blocker, onSave, pendingTab]
  );

  return {
    isDialogOpen,
    pendingTab,
    requestTabChange,
    cancelLeave,
    confirmDiscard,
    confirmSaveAndProceed,
  };
}
