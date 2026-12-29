import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const mockPost = vi.fn();

vi.mock("@/lib/axiosClient", () => ({
  default: {
    post: (...args: unknown[]) => mockPost(...args),
  },
}));

import {
  buildCloudinaryUploadFormData,
  uploadToCloudinary,
  type CloudinarySignatureData,
} from "@/lib/cloudinary";

const EXCLUDED_FROM_SIGNATURE = new Set([
  "file",
  "api_key",
  "signature",
  "cloud_name",
  "resource_type",
]);

async function computeCloudinarySignatureFromFormData(
  formData: FormData,
  apiSecret: string
): Promise<{ stringToSign: string; signature: string }> {
  const entries: Array<[string, string]> = [];
  formData.forEach((value, key) => {
    if (EXCLUDED_FROM_SIGNATURE.has(key)) return;
    if (typeof value !== "string") return;
    if (value === "") return;
    entries.push([key, value]);
  });
  entries.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const stringToSign = entries.map(([k, v]) => `${k}=${v}`).join("&");
  const data = new TextEncoder().encode(stringToSign + apiSecret);
  const hashBuffer = await globalThis.crypto.subtle.digest("SHA-1", data);
  const signature = Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return { stringToSign, signature };
}

async function signParams(
  params: Record<string, string | number>,
  apiSecret: string
): Promise<string> {
  const stringToSign = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  const data = new TextEncoder().encode(stringToSign + apiSecret);
  const hashBuffer = await globalThis.crypto.subtle.digest("SHA-1", data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

describe("Cloudinary signed upload FormData contract", () => {
  const apiSecret = "test-cloudinary-secret";
  const dummyFile = new File([new Uint8Array(256)], "avatar.png", {
    type: "image/png",
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("uses signed_params exclusively (without upload_preset) and matches Cloudinary verification hash", async () => {
    const signedParams = {
      allowed_formats: "jpg,png,webp",
      folder: "halaqah/t-8/s-11/avatars",
      timestamp: 1798551973,
      transformation: "fl_strip_profile",
    };
    const signature = await signParams(signedParams, apiSecret);

    const sig: CloudinarySignatureData & Record<string, unknown> = {
      signature,
      timestamp: signedParams.timestamp,
      api_key: "384519133489311",
      cloud_name: "kqbvnmai",
      folder: signedParams.folder,
      transformation: signedParams.transformation,
      allowed_formats: signedParams.allowed_formats,
      signed_params: signedParams,
      exif_stripped: true,
      max_bytes: 2 * 1024 * 1024,
      upload_url: "https://api.cloudinary.com/v1_1/kqbvnmai/image/upload",
    };

    const formData = buildCloudinaryUploadFormData(dummyFile, sig);
    const verified = await computeCloudinarySignatureFromFormData(formData, apiSecret);

    expect(verified.stringToSign).toBe(
      "allowed_formats=jpg,png,webp&folder=halaqah/t-8/s-11/avatars&timestamp=1798551973&transformation=fl_strip_profile"
    );
    expect(verified.signature).toBe(signature);
    expect(formData.get("file")).toBe(dummyFile);
    expect(formData.get("api_key")).toBe("384519133489311");
    expect(formData.get("signature")).toBe(signature);
    expect(formData.get("cloud_name")).toBeNull();
    expect(formData.get("upload_url")).toBeNull();
    expect(formData.get("exif_stripped")).toBeNull();
  });

  it("forwards upload_preset and any extra server-signed parameters from signed_params", async () => {
    const signedParams = {
      allowed_formats: "jpg,png,webp",
      folder: "halaqah/t-8/s-11/avatars",
      tags: "profile,avatar",
      timestamp: 1798551973,
      transformation: "fl_strip_profile",
      upload_preset: "halaqah_signed_preset",
    };
    const signature = await signParams(signedParams, apiSecret);

    const formData = buildCloudinaryUploadFormData(dummyFile, {
      signature,
      timestamp: signedParams.timestamp,
      api_key: "384519133489311",
      cloud_name: "kqbvnmai",
      signed_params: signedParams,
      upload_url: "https://api.cloudinary.com/v1_1/kqbvnmai/image/upload",
    });

    const verified = await computeCloudinarySignatureFromFormData(formData, apiSecret);
    expect(verified.signature).toBe(signature);
    expect(formData.get("upload_preset")).toBe("halaqah_signed_preset");
    expect(formData.get("tags")).toBe("profile,avatar");
  });

  it("falls back cleanly when older backend omits signed_params but returns upload_preset", async () => {
    const legacyParams = {
      allowed_formats: "jpg,png,webp",
      folder: "halaqah/t-8/s-11/avatars",
      timestamp: 1798551973,
      transformation: "fl_strip_profile",
      upload_preset: "legacy_signed_preset",
    };
    const signature = await signParams(legacyParams, apiSecret);

    const formData = buildCloudinaryUploadFormData(dummyFile, {
      signature,
      timestamp: legacyParams.timestamp,
      api_key: "384519133489311",
      cloud_name: "kqbvnmai",
      folder: legacyParams.folder,
      transformation: legacyParams.transformation,
      allowed_formats: legacyParams.allowed_formats,
      upload_preset: legacyParams.upload_preset,
      upload_url: "https://api.cloudinary.com/v1_1/kqbvnmai/image/upload",
    });

    const verified = await computeCloudinarySignatureFromFormData(formData, apiSecret);
    expect(verified.signature).toBe(signature);
    expect(formData.get("upload_preset")).toBe("legacy_signed_preset");
  });

  it("omits upload_preset in fallback mode when backend does not return it", async () => {
    const legacyParams = {
      allowed_formats: "jpg,png,webp",
      folder: "halaqah/t-8/s-11/avatars",
      timestamp: 1798551973,
      transformation: "fl_strip_profile",
    };
    const signature = await signParams(legacyParams, apiSecret);

    const formData = buildCloudinaryUploadFormData(dummyFile, {
      signature,
      timestamp: legacyParams.timestamp,
      api_key: "384519133489311",
      cloud_name: "kqbvnmai",
      folder: legacyParams.folder,
      transformation: legacyParams.transformation,
      allowed_formats: legacyParams.allowed_formats,
      upload_url: "https://api.cloudinary.com/v1_1/kqbvnmai/image/upload",
    });

    const verified = await computeCloudinarySignatureFromFormData(formData, apiSecret);
    expect(verified.signature).toBe(signature);
    expect(formData.get("upload_preset")).toBeNull();
  });

  it("normalizes image/jpg to image/jpeg and rejects incomplete signature responses", async () => {
    const signedParams = {
      allowed_formats: "jpg,png,webp",
      folder: "halaqah/t-8/s-11/avatars",
      timestamp: 1798551973,
      transformation: "fl_strip_profile",
    };
    const signature = await signParams(signedParams, apiSecret);

    mockPost.mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          signature,
          timestamp: signedParams.timestamp,
          api_key: "384519133489311",
          cloud_name: "kqbvnmai",
          signed_params: signedParams,
          upload_url: "https://api.cloudinary.com/v1_1/kqbvnmai/image/upload",
        },
      },
    });

    const mockFetch = vi.fn(async (_url: string, init?: RequestInit) => {
      const body = init?.body as FormData;
      const verified = await computeCloudinarySignatureFromFormData(body, apiSecret);
      expect(verified.signature).toBe(signature);
      return {
        ok: true,
        json: async () => ({
          secure_url: "https://res.cloudinary.com/kqbvnmai/image/upload/a.jpg",
          public_id: "a",
          width: 100,
          height: 100,
          format: "jpg",
          bytes: 256,
        }),
      } as Response;
    });
    vi.stubGlobal("fetch", mockFetch);

    const jpgFile = new File([new Uint8Array(256)], "photo.jpg", {
      type: "image/jpg",
    });
    const res = await uploadToCloudinary(jpgFile, "halaqah/avatars");
    expect(mockPost).toHaveBeenCalledWith("/media/cloudinary-signature", {
      folder: "avatars",
      file_type: "image/jpeg",
      file_size: 256,
    });
    expect(res.secure_url).toContain("a.jpg");

    // Incomplete response (missing timestamp)
    mockPost.mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          signature: "sig-only",
          api_key: "key",
          upload_url: "https://api.cloudinary.com/v1_1/kqbvnmai/image/upload",
        },
      },
    });
    await expect(uploadToCloudinary(dummyFile, "avatars")).rejects.toThrow(
      /Gagal mendapatkan signature/i
    );
  });
});
