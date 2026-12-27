import { useState, useEffect, useRef } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useVerifyEmail, useResendVerification } from "../api";
import { getErrorMessage } from "@/utils/error";
import {
  resolveVerifyErrorOutcome,
  type VerifyEmailStatus,
} from "../utils/verifyEmailHelpers";

export function useVerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [token] = useState<string>(() => searchParams.get("token")?.trim() || "");

  const [status, setStatus] = useState<VerifyEmailStatus>(
    !token ? "error" : "ready"
  );
  const [message, setMessage] = useState<string>(
    !token
      ? "Token verifikasi tidak ditemukan di URL."
      : "Klik tombol di bawah ini untuk mengonfirmasi dan mengaktifkan alamat email akun Anda."
  );

  const [email, setEmail] = useState<string>("");
  const [resendSuccess, setResendSuccess] = useState<boolean>(false);
  const [resendError, setResendError] = useState<string>("");

  const verifyEmailMutation = useVerifyEmail();
  const resendMutation = useResendVerification();
  const isResending = resendMutation.isPending;
  const isVerifying = verifyEmailMutation.isPending;
  const submittedRef = useRef<boolean>(false);

  // Strip token from browser address bar immediately after capturing it in state
  useEffect(() => {
    if (typeof window !== "undefined" && token && window.location.search.includes("token=")) {
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, [token]);

  const handleVerify = async () => {
    if (!token || submittedRef.current || isVerifying) return;
    submittedRef.current = true;
    setStatus("loading");
    setMessage("Sedang memverifikasi email Anda...");
    try {
      await verifyEmailMutation.mutateAsync(token);
      setStatus("success");
      setMessage("Email Anda berhasil diverifikasi. Silakan masuk untuk melanjutkan.");
    } catch (error: unknown) {
      const errorMessage = getErrorMessage(
        error,
        "Gagal memverifikasi email. Link mungkin sudah kadaluarsa atau tidak valid."
      );
      const outcome = resolveVerifyErrorOutcome(errorMessage);
      setStatus(outcome.status);
      setMessage(outcome.message);
      if (outcome.status === "error") {
        submittedRef.current = false;
      }
    }
  };

  const handleResend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      setResendError("Alamat email wajib diisi.");
      return;
    }
    setResendError("");
    setResendSuccess(false);
    try {
      await resendMutation.mutateAsync(email);
      setResendSuccess(true);
      toast.success("Email verifikasi baru berhasil dikirim!");
    } catch (error: unknown) {
      const errMessage = getErrorMessage(error, "Gagal mengirim ulang email verifikasi.");
      setResendError(errMessage);
      toast.error(errMessage);
    }
  };

  return {
    status,
    message,
    email,
    setEmail,
    resendSuccess,
    resendError,
    isResending,
    isVerifying,
    handleVerify,
    handleResend,
    navigate,
  };
}
