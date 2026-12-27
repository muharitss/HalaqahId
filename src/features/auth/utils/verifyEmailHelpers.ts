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
