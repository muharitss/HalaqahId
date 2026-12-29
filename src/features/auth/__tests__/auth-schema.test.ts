import { describe, it, expect } from "vitest";
import {
  loginSchema,
  forgotPasswordSchema,
  resetPasswordPublicSchema,
} from "../validation/auth.schema.ts";

describe("authSchema validation", () => {
  describe("loginSchema", () => {
    it("should reject empty email and short password", () => {
      expect(loginSchema.safeParse({ email: "", password: "password123" }).success).toBe(false);
      expect(loginSchema.safeParse({ email: "user@example.com", password: "short" }).success).toBe(false);
      expect(loginSchema.safeParse({ email: "invalid-email", password: "password123" }).success).toBe(false);
    });

    it("should trim email whitespace and accept valid credentials", () => {
      const res = loginSchema.safeParse({
        email: "  user@example.com  ",
        password: "password123",
      });
      expect(res.success).toBe(true);
      if (res.success) {
        expect(res.data.email).toBe("user@example.com");
      }
    });
  });

  describe("forgotPasswordSchema", () => {
    it("should reject empty email", () => {
      const emptyRes = forgotPasswordSchema.safeParse({ email: "" });
      expect(emptyRes.success).toBe(false);
    });

    it("should reject invalid email format", () => {
      const invalidRes = forgotPasswordSchema.safeParse({ email: "invalid-email" });
      expect(invalidRes.success).toBe(false);
    });

    it("should trim whitespace and accept valid email", () => {
      const validEmailRes = forgotPasswordSchema.safeParse({ email: "  user@example.com " });
      expect(validEmailRes.success).toBe(true);
      if (validEmailRes.success) {
        expect(validEmailRes.data.email).toBe("user@example.com");
      }
    });
  });

  describe("resetPasswordPublicSchema", () => {
    it("should reject short password (<8 chars)", () => {
      const shortPassRes = resetPasswordPublicSchema.safeParse({
        password_baru: "12345",
        confirmPassword: "12345",
      });
      expect(shortPassRes.success).toBe(false);
    });

    it("should reject password exceeding 72 UTF-8 bytes", () => {
      const longAscii = "a".repeat(73);
      expect(
        resetPasswordPublicSchema.safeParse({
          password_baru: longAscii,
          confirmPassword: longAscii,
        }).success
      ).toBe(false);

      const multiByte = "é".repeat(37); // 74 bytes
      expect(
        resetPasswordPublicSchema.safeParse({
          password_baru: multiByte,
          confirmPassword: multiByte,
        }).success
      ).toBe(false);
    });

    it("should reject mismatched passwords", () => {
      const mismatchRes = resetPasswordPublicSchema.safeParse({
        password_baru: "password123",
        confirmPassword: "different123",
      });
      expect(mismatchRes.success).toBe(false);
    });

    it("should accept valid matching passwords", () => {
      const validPassRes = resetPasswordPublicSchema.safeParse({
        password_baru: "supersecret123",
        confirmPassword: "supersecret123",
      });
      expect(validPassRes.success).toBe(true);
    });
  });
});
