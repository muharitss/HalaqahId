import axiosClient from "@/lib/axiosClient";

export interface CloudinaryUploadResult {
  secure_url: string;
  public_id: string;
  width: number;
  height: number;
  format: string;
  bytes: number;
}

interface CloudinarySignatureResponse {
  success: boolean;
  data: {
    signature: string;
    timestamp: number;
    api_key: string;
    cloud_name: string;
    folder: string;
    transformation?: string;
    allowed_formats?: string;
    upload_url: string;
  };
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

  const sigRes = await axiosClient.post<CloudinarySignatureResponse>(
    "/media/cloudinary-signature",
    {
      folder: cleanFolder,
      file_type: file.type,
      file_size: file.size,
    }
  );

  const sig = sigRes.data?.data;
  if (!sig?.signature || !sig?.api_key || !sig?.upload_url) {
    throw new Error("Gagal mendapatkan signature upload dari server.");
  }

  const formData = new FormData();
  formData.append("file", file);
  formData.append("api_key", sig.api_key);
  formData.append("timestamp", String(sig.timestamp));
  formData.append("signature", sig.signature);
  if (sig.folder) {
    formData.append("folder", sig.folder);
  }
  if (sig.transformation) {
    formData.append("transformation", sig.transformation);
  }
  if (sig.allowed_formats) {
    formData.append("allowed_formats", sig.allowed_formats);
  }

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
