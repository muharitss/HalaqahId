import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate, useLocation, useSearchParams } from "react-router-dom";
import { loginSchema, type LoginFormValues } from "../validation/auth.schema";
import { useAuth } from "../hooks/useAuth";
import { getErrorMessage } from "@/utils/error";
import { useResendVerification } from "../api/mutations/useResendVerification";
import {
  getLoginReasonMessage,
  isTenantMismatchError,
  isUnverifiedLoginError,
} from "../utils/verifyEmailHelpers";

export function useLoginForm() {
  const [showPassword, setShowPassword] = useState(false);
  const [searchParams] = useSearchParams();
  const reason = searchParams.get("reason");
  const [backendError, setBackendError] = useState<string>(
    getLoginReasonMessage(reason)
  );
  const [resendError, setResendError] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showResend, setShowResend] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [successMessage, setSuccessMessage] = useState<string>(
    location.state?.successMessage || ""
  );

  const resendMutation = useResendVerification();

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  async function onSubmit(values: LoginFormValues) {
    setBackendError("");
    setResendError("");
    setSuccessMessage("");
    setShowResend(false);
    setIsSubmitting(true);
    try {
      await login(values);
      navigate("/dashboard", { replace: true });
    } catch (error: unknown) {
      const errorMessage = getErrorMessage(error, "Terjadi kesalahan saat login");
      setBackendError(errorMessage);
      if (typeof errorMessage === "string" && isUnverifiedLoginError(errorMessage)) {
        setShowResend(true);
      }
      form.setValue("password", "");
    } finally {
      setIsSubmitting(false);
    }
  }

  const handleResend = async () => {
    setResendError("");
    try {
      const email = form.getValues("email")?.trim();
      if (!email) {
        setResendError("Masukkan alamat email terlebih dahulu untuk mengirim ulang verifikasi.");
        return;
      }
      await resendMutation.mutateAsync(email);
      setBackendError("");
      setResendError("");
      setSuccessMessage("Email verifikasi telah dikirim ulang. Silakan periksa inbox atau folder spam Anda.");
      setShowResend(false);
    } catch (error: unknown) {
      setResendError(getErrorMessage(error, "Gagal mengirim ulang email verifikasi."));
    }
  };

  const clearMessages = () => {
    if (backendError) {
      setBackendError("");
      setShowResend(false);
    }
    if (resendError) setResendError("");
    if (successMessage) setSuccessMessage("");
  };

  const isTenantMismatch = Boolean(backendError && isTenantMismatchError(backendError));

  return {
    form,
    showPassword,
    setShowPassword,
    backendError,
    setBackendError,
    resendError,
    isSubmitting,
    showResend,
    isTenantMismatch,
    isResending: resendMutation.isPending,
    successMessage,
    setSuccessMessage,
    onSubmit,
    handleResend,
    clearMessages,
  };
}
