import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { authService } from "../services/authService";
import { authKeys } from "./queryKeys";
import { type AuditLogsParams, type AuditLog, type AuditLogSummary } from "../../types";
import { type GlobalResponse, type GlobalResponseWithPagination } from "@/types/api/response";

export function useAuditLogs(
  params?: AuditLogsParams,
  options?: { enabled?: boolean }
): UseQueryResult<GlobalResponseWithPagination<AuditLog[]>, Error> {
  return useQuery({
    queryKey: authKeys.auditLogs(params),
    queryFn: () => authService.getAuditLogs(params),
    placeholderData: (previousData) => previousData,
    ...options,
  });
}

export function useAuditLogSummary(
  params?: Omit<AuditLogsParams, "page" | "limit">,
  options?: { enabled?: boolean }
): UseQueryResult<GlobalResponse<AuditLogSummary>, Error> {
  return useQuery({
    queryKey: authKeys.auditLogSummary(params),
    queryFn: () => authService.getAuditLogSummary(params),
    placeholderData: (previousData) => previousData,
    ...options,
  });
}
