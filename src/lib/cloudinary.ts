import axiosClient from "@/lib/axiosClient";

export interface CloudinaryUploadResult {
  secure_url: string;
  public_id: string;
  width: number;
  height: number;
  format: string;
  bytes: number;
}

export interface CloudinarySignatureData {
  signature: string;
  timestamp: number;
  api_key: string;
  cloud_name: string;
  folder?: string;
  transformation?: string;
  allowed_formats?: string;
  upload_preset?: string;
  signed_params?: Record<string, string | number>;
  upload_url: string;
}

interface CloudinarySignatureResponse {
  success: boolean;
  data: CloudinarySignatureData;
}

const CLOUDINARY_EXCLUDED_FORM_PARAMS = new Set([
  "file",
  "api_key",
  "signature",
  "cloud_name",
  "resource_type",
  "upload_url",
]);

export function buildCloudinaryUploadFormData(
  file: File,
  sig: CloudinarySignatureData
): FormData {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("api_key", sig.api_key);
  formData.append("signature", sig.signature);

  const hasSignedParams =
    sig.signed_params &&
    typeof sig.signed_params === "object" &&
    Object.keys(sig.signed_params).length > 0;

  const paramsToAppend: Record<string, string | number | undefined> = hasSignedParams
    ? sig.signed_params!
    : {
        timestamp: sig.timestamp,
        folder: sig.folder,
        transformation: sig.transformation,
        allowed_formats: sig.allowed_formats,
        upload_preset: sig.upload_preset,
      };

  for (const key of Object.keys(paramsToAppend).sort()) {
    if (CLOUDINARY_EXCLUDED_FORM_PARAMS.has(key)) continue;
    const value = paramsToAppend[key];
    if (value === undefined || value === null || String(value) === "") continue;
    formData.append(key, String(value));
  }

  return formData;
}

export async function uploadToCloudinary(
  file: File,
  folder?: string
): Promise<CloudinaryUploadResult> {
  const cleanFolder = (folder || "general")
    .split("/")
    .pop()
    ?.replace(/[^a-zA-Z0-9_-]/g, "")
    .slice(0, 40) || "general";

  const normalizedFileType =
    file.type.toLowerCase() === "image/jpg" ? "image/jpeg" : file.type;

  const sigRes = await axiosClient.post<CloudinarySignatureResponse>(
    "/media/cloudinary-signature",
    {
      folder: cleanFolder,
      file_type: normalizedFileType,
      file_size: file.size,
    }
  );

  const sig = sigRes.data?.data;
  const hasTimestamp =
    sig?.signed_params?.timestamp !== undefined || sig?.timestamp !== undefined;
  if (!sig?.signature || !sig?.api_key || !sig?.upload_url || !hasTimestamp) {
    throw new Error("Gagal mendapatkan signature upload dari server.");
  }

  const formData = buildCloudinaryUploadFormData(file, sig);

  const response = await fetch(sig.upload_url, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new Error(
      errorData?.error?.message ?? `Upload gagal: ${response.statusText}`
    );
  }

  return response.json() as Promise<CloudinaryUploadResult>;
}
