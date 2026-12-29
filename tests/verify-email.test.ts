import { describe, it, expect, vi, beforeEach } from "vitest";

const { postMock, getMock } = vi.hoisted(() => ({
  postMock: vi.fn(),
  getMock: vi.fn(),
}));

vi.mock("@/lib/axiosClient", () => ({
  default: {
    post: postMock,
    get: getMock,
    patch: vi.fn(),
    delete: vi.fn(),
    put: vi.fn(),
  },
}));

import { authService } from "@/features/auth/api/services/authService";
import {
  getLoginReasonMessage,
  isAlreadyVerifiedMessage,
  isTenantMismatchError,
  isUnverifiedLoginError,
  resolveVerifyErrorOutcome,
} from "@/features/auth/utils/verifyEmailHelpers";

describe("Email verification frontend contract & helpers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("authService verification requests", () => {
    it("sends verifyEmail token via POST JSON body (never GET query string)", async () => {
      postMock.mockResolvedValueOnce({
        data: {
          success: true,
          message: "Email berhasil diverifikasi. Silakan login.",
          data: { id_user: 1, name: "Ahmad", email: "ahmad@test.com", is_verified: true },
        },
      });

      const res = await authService.verifyEmail("opaque_token_abc123");

      expect(getMock).not.toHaveBeenCalled();
      expect(postMock).toHaveBeenCalledWith("/halaqah/auth/verify-email", {
        token: "opaque_token_abc123",
      });
      expect(res.success).toBe(true);
    });

    it("sends resendVerification email via POST JSON body", async () => {
      postMock.mockResolvedValueOnce({
        data: {
          success: true,
          message: "Email verifikasi telah dikirim. Silakan periksa email Anda.",
          data: null,
        },
      });

      const res = await authService.resendVerification("ahmad@test.com");

      expect(postMock).toHaveBeenCalledWith("/halaqah/auth/resend-verification", {
        email: "ahmad@test.com",
      });
      expect(res.success).toBe(true);
    });
  });

  describe("verifyEmailHelpers", () => {
    it("detects already-verified messages in Indonesian and English", () => {
      expect(isAlreadyVerifiedMessage("Email sudah diverifikasi sebelumnya.")).toBe(true);
      expect(isAlreadyVerifiedMessage("Email already verified")).toBe(true);
      expect(isAlreadyVerifiedMessage("Token verifikasi tidak valid atau telah kedaluwarsa.")).toBe(false);
    });

    it("maps already-verified error to already_verified status (hides resend form)", () => {
      const outcome = resolveVerifyErrorOutcome("Email sudah diverifikasi sebelumnya.");
      expect(outcome.status).toBe("already_verified");
      expect(outcome.message).toContain("sudah terverifikasi");
    });

    it("maps invalid or expired token error to error status", () => {
      const outcome = resolveVerifyErrorOutcome("Token verifikasi tidak valid atau telah kedaluwarsa.");
      expect(outcome.status).toBe("error");
      expect(outcome.message).toBe("Token verifikasi tidak valid atau telah kedaluwarsa.");
    });

    it("detects unverified login errors to show resend verification CTA", () => {
      expect(isUnverifiedLoginError("Silakan verifikasi email Anda terlebih dahulu.")).toBe(true);
      expect(isUnverifiedLoginError("Please verify your email")).toBe(true);
      expect(isUnverifiedLoginError("Email atau password salah")).toBe(false);
    });

    it("distinguishes tenant mismatch errors from suspended/inactive tenant errors", () => {
      expect(isTenantMismatchError("Akun Anda tidak terdaftar pada tenant ini")).toBe(true);
      expect(isTenantMismatchError("Tenant akun Anda sedang disuspensi / dinonaktifkan")).toBe(false);
      expect(isTenantMismatchError("Tenant akun Anda tidak aktif")).toBe(false);
      expect(isTenantMismatchError("Email atau password salah")).toBe(false);
    });

    it("maps login redirect reasons to user-facing messages", () => {
      expect(getLoginReasonMessage("session_expired")).toContain("Sesi Anda telah berakhir");
      expect(getLoginReasonMessage("unauthorized")).toContain("tidak memiliki izin");
      expect(getLoginReasonMessage("invalid_role")).toContain("tidak dikenali");
      expect(getLoginReasonMessage(null)).toBe("");
      expect(getLoginReasonMessage("unknown")).toBe("");
    });
  });
});
