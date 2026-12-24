import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { onboardingApi } from "../api/onboarding.api";
import { useSlugChecker } from "./useSlugChecker";
import {
  buildRegisterTenantPayload,
  generateTenantSlug,
  validateAllOnboardingSteps,
  validateOnboardingStep,
} from "../utils/onboarding-validation";
import type {
  OnboardingFormData,
  RegisterTenantResult,
} from "../types";

const INITIAL_FORM: OnboardingFormData = {
  nama_tenant: "",
  slug: "",
  admin_name: "",
  email_admin: "",
  password: "",
  confirm_password: "",
  nama_sekolah: "",
  jenis_lembaga: "PESANTREN",
  alamat_sekolah: "",
};

const MAX_STEP = 4;

export function useOnboardingWizard() {
  const [step, setStep] = useState<number>(1);
  const [form, setForm] = useState<OnboardingFormData>(INITIAL_FORM);
  const [slugManuallyEdited, setSlugManuallyEdited] = useState<boolean>(false);
  const [isCheckingEmail, setIsCheckingEmail] = useState<boolean>(false);
  const [successResult, setSuccessResult] = useState<RegisterTenantResult | null>(null);

  const slugState = useSlugChecker(form.slug);

  const updateField = (field: keyof OnboardingFormData, value: string) => {
    if (field === "slug") {
      setSlugManuallyEdited(true);
    }

    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (field === "nama_tenant" && !slugManuallyEdited) {
        next.slug = generateTenantSlug(value);
      }
      return next;
    });
  };

  const validateCurrentStep = (): { valid: boolean; message?: string } =>
    validateOnboardingStep(step, form, slugState);

  const nextStep = async () => {
    const val = validateCurrentStep();
    if (!val.valid) {
      toast.error(val.message);
      return;
    }

    if (step === 2) {
      setIsCheckingEmail(true);
      try {
        const res = await onboardingApi.checkEmail(
          form.email_admin.trim().toLowerCase()
        );
        if (!res.available) {
          toast.error("Email sudah digunakan oleh akun atau sekolah lain");
          return;
        }
      } catch (err: unknown) {
        const error = err as {
          response?: { data?: { message?: string } };
          message?: string;
        };
        const msg =
          error.response?.data?.message ||
          error.message ||
          "Gagal memeriksa ketersediaan email";
        toast.error(msg);
        return;
      } finally {
        setIsCheckingEmail(false);
      }
    }

    setStep((prev) => Math.min(prev + 1, MAX_STEP));
  };

  const prevStep = () => {
    setStep((prev) => Math.max(prev - 1, 1));
  };

  const registerMutation = useMutation({
    mutationFn: () =>
      onboardingApi.registerTenant(buildRegisterTenantPayload(form)),
    onSuccess: (data) => {
      setSuccessResult(data);
      if (data.verification_email_sent === false) {
        toast.warning(
          "Lembaga berhasil didaftarkan, namun email verifikasi gagal dikirim. Silakan minta kirim ulang verifikasi di halaman login."
        );
      } else {
        toast.success(
          "Lembaga berhasil didaftarkan! Silakan periksa email Anda untuk verifikasi."
        );
      }
    },
    onError: (err: unknown) => {
      const error = err as {
        response?: { data?: { message?: string } };
        message?: string;
      };
      const msg =
        error.response?.data?.message ||
        error.message ||
        "Gagal melakukan registrasi";
      toast.error(msg);
    },
  });

  const submitRegistration = () => {
    const val = validateAllOnboardingSteps(form, slugState);
    if (!val.valid) {
      toast.error(val.message);
      return;
    }
    registerMutation.mutate();
  };

  return {
    step,
    setStep,
    form,
    updateField,
    slugState,
    isCheckingEmail,
    validateCurrentStep,
    nextStep,
    prevStep,
    submitRegistration,
    isSubmitting: registerMutation.isPending,
    successResult,
  };
}
