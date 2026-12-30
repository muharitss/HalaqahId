import { useMutation, useQueryClient } from "@tanstack/react-query";
import { santriService } from "../services/santriService";
import { type CreateSantriData } from "../../types";

export function useCreateSantri(onSuccess?: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateSantriData) => santriService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["santri"] });
      queryClient.invalidateQueries({ queryKey: ["halaqah"] });
      queryClient.invalidateQueries({ queryKey: ["halaqah-management"] });
      onSuccess?.();
    },
  });
}
