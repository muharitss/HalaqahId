import { useEffect, useRef, useCallback } from "react";
import { driver, type Driver, type DriveStep } from "driver.js";
import "driver.js/dist/driver.css";

interface UseTourProps {
  tourKey: string;
  steps: DriveStep[];
  userId?: number | string | null;
  autoStart?: boolean;
  ready?: boolean;
}

function getAvailableSteps(rawSteps: DriveStep[]): DriveStep[] {
  if (typeof document === "undefined") return [];
  return rawSteps.filter((step) => {
    if (!step.element) return true;
    if (typeof step.element === "string") {
      return Boolean(document.querySelector(step.element));
    }
    return true;
  });
}

function safeStorageGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeStorageSet(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage errors (private mode / quota exceeded)
  }
}

function safeStorageRemove(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage errors
  }
}

export function useTour({ tourKey, steps, userId, autoStart = true, ready = true }: UseTourProps) {
  const driverRef = useRef<Driver | null>(null);
  const stepsRef = useRef<DriveStep[]>(steps);
  const isCleaningUpRef = useRef(false);

  stepsRef.current = steps;

  const createDriverInstance = useCallback(
    (activeSteps: DriveStep[], storageKey: string) => {
      return driver({
        animate: true,
        showProgress: true,
        progressText: "{{current}} dari {{total}}",
        nextBtnText: "Lanjut",
        prevBtnText: "Kembali",
        doneBtnText: "Selesai",
        allowClose: true,
        popoverClass: "halaqah-tour-popover",
        steps: activeSteps,
        onDestroyed: () => {
          // Hanya simpan status selesai jika ditutup oleh user, bukan karena cleanup React
          if (!isCleaningUpRef.current) {
            safeStorageSet(storageKey, "completed");
          }
        },
      });
    },
    []
  );

  useEffect(() => {
    if (!userId || !ready) return;

    const storageKey = `${tourKey}_completed_${userId}`;
    isCleaningUpRef.current = false;

    const hasCompleted = safeStorageGet(storageKey);
    let timer: ReturnType<typeof setTimeout> | null = null;
    if (autoStart && !hasCompleted) {
      timer = setTimeout(() => {
        const available = getAvailableSteps(stepsRef.current);
        if (available.length === 0) return;
        driverRef.current = createDriverInstance(available, storageKey);
        driverRef.current.drive();
      }, 500); // Berikan delay sedikit agar DOM render selesai sepenuhnya
    }

    return () => {
      isCleaningUpRef.current = true;
      if (timer) {
        clearTimeout(timer);
      }
      if (driverRef.current) {
        driverRef.current.destroy();
        driverRef.current = null;
      }
    };
  }, [tourKey, userId, autoStart, ready, createDriverInstance]);

  const restartTour = useCallback(() => {
    if (!userId) return;
    const storageKey = `${tourKey}_completed_${userId}`;
    safeStorageRemove(storageKey);
    const available = getAvailableSteps(stepsRef.current);
    if (available.length === 0) return;
    isCleaningUpRef.current = true;
    driverRef.current?.destroy();
    isCleaningUpRef.current = false;
    driverRef.current = createDriverInstance(available, storageKey);
    driverRef.current.drive();
  }, [tourKey, userId, createDriverInstance]);

  return { restartTour };
}
