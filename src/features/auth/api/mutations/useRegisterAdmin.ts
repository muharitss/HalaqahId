import { useMutation, type UseMutationResult } from "@tanstack/react-query";
import { authService } from "../services/authService";
import { type GlobalResponse } from "@/types/api/response";
import { type RegisterTenantRequest, type RegisterTenantResponse } from "@/types/domain/auth";

export function useRegisterAdmin(): UseMutationResult<
  GlobalResponse<RegisterTenantResponse>,
  Error,
  RegisterTenantRequest
> {
  return useMutation({
    mutationFn: (data: RegisterTenantRequest) => authService.registerTenant(data),
  });
}
