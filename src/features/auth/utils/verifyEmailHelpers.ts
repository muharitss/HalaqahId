export type VerifyEmailStatus =
  | "ready"
  | "loading"
  | "success"
  | "already_verified"
  | "error";

export function isAlreadyVerifiedMessage(message: string): boolean {
  const lower = (message || "").toLowerCase();
  return lower.includes("sudah diverifikasi") || lower.includes("already verified");
}

export function isUnverifiedLoginError(message: string): boolean {
  const lower = (message || "").toLowerCase();
  return lower.includes("verifikasi") || lower.includes("verify");
}

export function isTenantMismatchError(message: string): boolean {
  const lower = (message || "").toLowerCase();
  return (
    lower.includes("tidak terdaftar pada tenant") ||
    lower.includes("wrong tenant")
  );
}

export function getLoginReasonMessage(reason: string | null): string {
  switch (reason) {
    case "session_expired":
      return "Sesi Anda telah berakhir. Silakan masuk kembali.";
    case "unauthorized":
      return "Anda tidak memiliki izin untuk mengakses halaman tersebut. Silakan masuk dengan akun yang sesuai.";
    case "invalid_role":
      return "Peran akun Anda tidak dikenali sistem. Silakan hubungi administrator.";
    default:
      return "";
  }
}

export function resolveVerifyErrorOutcome(errorMessage: string): {
  status: "already_verified" | "error";
  message: string;
} {
  if (isAlreadyVerifiedMessage(errorMessage)) {
    return {
      status: "already_verified",
      message: "Email Anda sudah terverifikasi sebelumnya. Silakan masuk untuk melanjutkan.",
    };
  }
  return {
    status: "error",
    message: errorMessage,
  };
}
