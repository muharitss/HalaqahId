import { useQuery } from "@tanstack/react-query";
import { onboardingApi } from "../api/onboarding.api";

export const ONBOARDING_READINESS_KEY = ["onboarding-readiness"] as const;

export function useSetupReadiness(enabled = true) {
  return useQuery({
    queryKey: ONBOARDING_READINESS_KEY,
    queryFn: onboardingApi.getSetupReadiness,
    enabled,
    staleTime: 30_000,
    retry: false,
  });
}
