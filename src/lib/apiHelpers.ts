import type { AxiosResponse } from "axios";
import type { GlobalResponse } from "@/types/api/response";

export type ApiResponse<T> = GlobalResponse<T> & { data: T };

export function unwrapData<T>(res: AxiosResponse<GlobalResponse<T>>): T {
  if (res.data.data === undefined) {
    throw new Error(res.data.message || "Respon server tidak memuat data");
  }
  return res.data.data;
}

export function extractApiError(error: unknown, fallback = "Terjadi kesalahan pada server"): string {
  const err = error as {
    response?: { data?: { message?: string } };
    message?: string;
  };
  return err?.response?.data?.message || err?.message || fallback;
}
