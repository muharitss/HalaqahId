import { useMutation, useQueryClient, type UseMutationResult } from "@tanstack/react-query";
import { authService } from "../services/authService";
import { authKeys } from "../queries/queryKeys";
import { type GlobalResponse } from "@/types/api/response";
import { type GlobalUser } from "../../types";

export interface UpdateUserStatusVariables {
  id: number;
  status: "ACTIVE" | "INACTIVE" | "SUSPENDED";
}

export function useUpdateUserStatus(): UseMutationResult<
  GlobalResponse<GlobalUser>,
  Error,
  UpdateUserStatusVariables
> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: UpdateUserStatusVariables) =>
      authService.updateUserStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: authKeys.users() });
    },
  });
}
