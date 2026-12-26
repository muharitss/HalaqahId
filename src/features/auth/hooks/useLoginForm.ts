import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate, useLocation, useSearchParams } from "react-router-dom";
import { loginSchema, type LoginFormValues } from "../validation/auth.schema";
import { useAuth } from "../components/auth-provider";
import { getErrorMessage } from "@/utils/error";
import { useResendVerification } from "../api/mutations/useResendVerification";

export function useLoginForm() {
  const [showPassword, setShowPassword] = useState(false);
  const [searchParams] = useSearchParams();
  const reason = searchParams.get("reason");
  const [backendError, setBackendError] = useState<string>(
    reason === "session_expired"
      ? "Sesi Anda telah berakhir. Silakan masuk kembali."
      : ""
  );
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
    setSuccessMessage("");
    setShowResend(false);
    setIsSubmitting(true);
    try {
      await login(values);
      navigate("/dashboard", { replace: true });
    } catch (error: unknown) {
      const errorMessage = getErrorMessage(error, "Terjadi kesalahan saat login");
      setBackendError(errorMessage);
      const lower = typeof errorMessage === "string" ? errorMessage.toLowerCase() : "";
      if (
        lower.includes("verifikasi") || 
        lower.includes("verify")
      ) {
        setShowResend(true);
      }
      form.setValue("password", "");
    } finally {
      setIsSubmitting(false);
    }
  }

  const handleResend = async () => {
    try {
      const email = form.getValues("email")?.trim();
      if (!email) {
        setBackendError("Masukkan alamat email terlebih dahulu untuk mengirim ulang verifikasi.");
        return;
      }
      await resendMutation.mutateAsync(email);
      setBackendError("");
      setSuccessMessage("Email verifikasi telah dikirim ulang. Silakan periksa inbox atau folder spam Anda.");
      setShowResend(false);
    } catch (error: unknown) {
      setBackendError(getErrorMessage(error, "Gagal mengirim ulang email verifikasi."));
    }
  };

  const clearMessages = () => {
    if (backendError) {
      setBackendError("");
      setShowResend(false);
    }
    if (successMessage) setSuccessMessage("");
  };

  const isTenantMismatch = Boolean(
    typeof backendError === "string" &&
    backendError &&
    (backendError.toLowerCase().includes("tenant") ||
     backendError.toLowerCase().includes("tidak terdaftar pada tenant") ||
     backendError.toLowerCase().includes("institusi"))
  );

  return {
    form,
    showPassword,
    setShowPassword,
    backendError,
    setBackendError,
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
