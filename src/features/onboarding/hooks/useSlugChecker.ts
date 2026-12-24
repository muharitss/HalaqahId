import { useState, useEffect } from "react";
import { onboardingApi } from "../api/onboarding.api";
import { validateSlugFormat } from "../utils/onboarding-validation";

export function useSlugChecker(rawSlug: string) {
  const [isChecking, setIsChecking] = useState(false);
  const [isAvailable, setIsAvailable] = useState<boolean | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { cleanSlug, valid: isFormatValid, error: formatError } =
    validateSlugFormat(rawSlug);

  useEffect(() => {
    if (!cleanSlug) {
      setIsChecking(false);
      setIsAvailable(null);
      setErrorMsg(null);
      return;
    }

    if (!isFormatValid) {
      setIsChecking(false);
      setIsAvailable(null);
      setErrorMsg(formatError);
      return;
    }

    let cancelled = false;
    setErrorMsg(null);
    setIsChecking(true);
    setIsAvailable(null);

    const timer = setTimeout(async () => {
      try {
        const result = await onboardingApi.checkSlug(cleanSlug);
        if (cancelled) return;
        setIsAvailable(result.available);
        if (!result.available) {
          setErrorMsg("Slug sudah digunakan oleh lembaga lain");
        }
      } catch (err: unknown) {
        if (cancelled) return;
        const error = err as {
          response?: { data?: { message?: string } };
          message?: string;
        };
        const msg = error.response?.data?.message || "Gagal memeriksa slug";
        setErrorMsg(msg);
        setIsAvailable(false);
      } finally {
        if (!cancelled) {
          setIsChecking(false);
        }
      }
    }, 400);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [cleanSlug, isFormatValid, formatError]);

  return {
    cleanSlug,
    isFormatValid,
    isChecking,
    isAvailable,
    errorMsg,
  };
}
