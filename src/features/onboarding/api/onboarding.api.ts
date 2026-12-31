import axiosClient from "@/lib/axiosClient";
import type {
  CheckSlugResult,
  RegisterTenantPayload,
  RegisterTenantResult,
  SetupReadinessResult,
} from "../types";

export const onboardingApi = {
  checkSlug: async (slug: string): Promise<CheckSlugResult> => {
    const res = await axiosClient.get(`/onboarding/check-slug/${encodeURIComponent(slug)}`);
    return res.data?.data ?? res.data;
  },

  registerTenant: async (
    payload: RegisterTenantPayload
  ): Promise<RegisterTenantResult> => {
    const res = await axiosClient.post("/onboarding/register", payload);
    return res.data?.data ?? res.data;
  },

  getSetupReadiness: async (): Promise<SetupReadinessResult> => {
    const res = await axiosClient.get("/onboarding/readiness");
    return res.data?.data ?? res.data;
  },
};
