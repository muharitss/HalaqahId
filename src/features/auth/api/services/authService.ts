import axiosClient from "@/lib/axiosClient";
import { type LoginFormValues, type RegisterFormValues } from "@/features/auth/validation/auth.schema";
import { 
  type AuthResponse, 
  type AuthUser,
  type RegisterAdminResponse, 
  type VerifyEmailResponse, 
} from "@/types/domain/auth";
import { type GlobalResponse, type GlobalResponseWithPagination } from "@/types/api/response";
import { 
  type AuditLog, 
  type GlobalUser, 
  type AllUsersParams, 
  type AuditLogsParams 
} from "../../types";

export const authService = {
  login: async (credentials: LoginFormValues): Promise<AuthResponse> => {
    const response = await axiosClient.post<AuthResponse>("/halaqah/auth/login", credentials);
    return response.data;
  },

  getCurrentUser: async (): Promise<AuthResponse> => {
    const response = await axiosClient.get<AuthResponse>("/halaqah/auth/me");
    return response.data;
  },

  registerAdmin: async (
    data: Omit<RegisterFormValues, "confirmPassword"> & { id_tenant?: number; tenant_slug?: string }
  ): Promise<GlobalResponse<RegisterAdminResponse>> => {
    const response = await axiosClient.post<GlobalResponse<RegisterAdminResponse>>(
      "/halaqah/auth/register-admin",
      data
    );
    return response.data;
  },

  logout: (): void => {
    const userStr = localStorage.getItem("user");
    let token = localStorage.getItem("token");
    let refreshToken = localStorage.getItem("refresh_token");
    if (userStr) {
      try {
        const u = JSON.parse(userStr);
        if (u.token) token = u.token;
        if (u.refresh_token) refreshToken = u.refresh_token;
      } catch {}
    }
    axiosClient
      .post(
        "/halaqah/auth/logout",
        refreshToken ? { refresh_token: refreshToken } : {},
        token ? { headers: { Authorization: `Bearer ${token}` } } : undefined
      )
      .catch(() => {});
    localStorage.removeItem("user");
    localStorage.removeItem("superadmin_session");
    localStorage.removeItem("token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("user_sekolah_list");
    sessionStorage.clear();
  },

  verifyEmail: async (token: string): Promise<GlobalResponse<VerifyEmailResponse>> => {
    const response = await axiosClient.get<GlobalResponse<VerifyEmailResponse>>(
      `/halaqah/auth/verify-email?token=${token}`
    );
    return response.data;
  },

  resendVerification: async (email: string): Promise<GlobalResponse<null>> => {
    const response = await axiosClient.post<GlobalResponse<null>>(
      "/halaqah/auth/resend-verification",
      { email }
    );
    return response.data;
  },

  forgotPassword: async (data: { email: string }): Promise<GlobalResponse<null>> => {
    const response = await axiosClient.post<GlobalResponse<null>>(
      "/halaqah/auth/forgot-password",
      data
    );
    return response.data;
  },

  resetPasswordPublic: async (data: {
    token: string;
    password_baru: string;
  }): Promise<GlobalResponse<null>> => {
    const response = await axiosClient.post<GlobalResponse<null>>(
      "/halaqah/auth/reset-password",
      data
    );
    return response.data;
  },

  refreshToken: async (
    refresh_token: string
  ): Promise<GlobalResponse<{ token: string; refresh_token: string }>> => {
    const response = await axiosClient.post<
      GlobalResponse<{ token: string; refresh_token: string }>
    >("/halaqah/auth/refresh", { refresh_token });
    return response.data;
  },

  // ── Superadmin User Management APIs ──
  
  getAllUsers: async (
    params?: AllUsersParams
  ): Promise<GlobalResponseWithPagination<GlobalUser[]>> => {
    const response = await axiosClient.get<GlobalResponseWithPagination<GlobalUser[]>>(
      "/halaqah/auth/users",
      { params }
    );
    return response.data;
  },

  verifyUser: async (id: number): Promise<GlobalResponse<null>> => {
    const response = await axiosClient.patch<GlobalResponse<null>>(
      `/halaqah/auth/users/${id}/verify`
    );
    return response.data;
  },

  resetPassword: async (
    id: number,
    data: { password: string }
  ): Promise<GlobalResponse<null>> => {
    const response = await axiosClient.patch<GlobalResponse<null>>(
      `/halaqah/auth/users/${id}/password`,
      data
    );
    return response.data;
  },

  deleteUser: async (id: number): Promise<GlobalResponse<null>> => {
    const response = await axiosClient.delete<GlobalResponse<null>>(
      `/halaqah/auth/users/${id}`
    );
    return response.data;
  },

  impersonateUser: async (id: number): Promise<AuthResponse> => {
    const response = await axiosClient.post<AuthResponse>(`/halaqah/auth/impersonate/${id}`);
    return response.data;
  },

  getAuditLogs: async (
    params?: AuditLogsParams
  ): Promise<GlobalResponseWithPagination<AuditLog[]>> => {
    const response = await axiosClient.get<GlobalResponseWithPagination<AuditLog[]>>(
      "/audit-logs",
      { params }
    );
    return response.data;
  },

  stopImpersonateUser: async (
    data: { targetUserId?: number } = {}
  ): Promise<GlobalResponse<{ user: AuthUser; token: string } | null>> => {
    const response = await axiosClient.post<
      GlobalResponse<{ user: AuthUser; token: string } | null>
    >("/halaqah/auth/impersonate-stop", data);
    return response.data;
  }
};
