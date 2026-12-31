import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getErrorMessage } from "@/utils/error";
import { programService } from "../services/programService";
import { programKeys } from "../queries/useProgramQueries";
import type {
  CreateProgramPayload,
  UpdateProgramPayload,
  CreateLevelPayload,
  UpdateLevelPayload,
} from "../../types";

export function useProgramMutations() {
  const queryClient = useQueryClient();

  const invalidatePrograms = (idProgram?: number) => {
    queryClient.invalidateQueries({ queryKey: programKeys.lists() });
    queryClient.invalidateQueries({ queryKey: ["onboarding-readiness"] });
    if (idProgram) {
      queryClient.invalidateQueries({ queryKey: programKeys.detail(idProgram) });
      queryClient.invalidateQueries({ queryKey: programKeys.levels(idProgram) });
    }
  };

  // --- PROGRAM MUTATIONS ---
  const createProgramMutation = useMutation({
    mutationFn: (payload: CreateProgramPayload) =>
      programService.createProgram(payload),
    onSuccess: (res) => {
      invalidatePrograms(res.data?.id_program);
      toast.success("Program tahfidz berhasil ditambahkan");
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err, "Gagal menambahkan program tahfidz"));
    },
  });

  const updateProgramMutation = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: number;
      payload: UpdateProgramPayload;
    }) => programService.updateProgram(id, payload),
    onSuccess: (_, vars) => {
      invalidatePrograms(vars.id);
      toast.success("Program tahfidz berhasil diperbarui");
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err, "Gagal memperbarui program tahfidz"));
    },
  });

  const deleteProgramMutation = useMutation({
    mutationFn: (id: number) => programService.deleteProgram(id),
    onSuccess: (_, id) => {
      invalidatePrograms(id);
      toast.success("Program tahfidz berhasil dihapus");
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err, "Gagal menghapus program tahfidz"));
    },
  });

  // --- LEVEL MUTATIONS ---
  const createLevelMutation = useMutation({
    mutationFn: ({
      idProgram,
      payload,
    }: {
      idProgram: number;
      payload: CreateLevelPayload;
    }) => programService.createLevel(idProgram, payload),
    onSuccess: (_, vars) => {
      invalidatePrograms(vars.idProgram);
      toast.success("Level hafalan berhasil ditambahkan");
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err, "Gagal menambahkan level hafalan"));
    },
  });

  const updateLevelMutation = useMutation({
    mutationFn: ({
      idProgram,
      idLevel,
      payload,
    }: {
      idProgram: number;
      idLevel: number;
      payload: UpdateLevelPayload;
    }) => programService.updateLevel(idProgram, idLevel, payload),
    onSuccess: (_, vars) => {
      invalidatePrograms(vars.idProgram);
      toast.success("Level hafalan berhasil diperbarui");
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err, "Gagal memperbarui level hafalan"));
    },
  });

  const deleteLevelMutation = useMutation({
    mutationFn: ({
      idProgram,
      idLevel,
    }: {
      idProgram: number;
      idLevel: number;
    }) => programService.deleteLevel(idProgram, idLevel),
    onSuccess: (_, vars) => {
      invalidatePrograms(vars.idProgram);
      toast.success("Level hafalan berhasil dihapus");
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err, "Gagal menghapus level hafalan"));
    },
  });

  const reorderLevelsMutation = useMutation({
    mutationFn: async ({
      idProgram,
      orderedIds,
    }: {
      idProgram: number;
      orderedIds: number[];
    }) => programService.reorderLevels(idProgram, orderedIds),
    onSuccess: (_, vars) => {
      invalidatePrograms(vars.idProgram);
      toast.success("Urutan level berhasil diperbarui");
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err, "Gagal memperbarui urutan level"));
    },
  });

  const applyPresetMutation = useMutation({
    mutationFn: (payload: { preset_code: string; include_target?: boolean }) =>
      programService.applyPreset(payload),
    onSuccess: (res) => {
      invalidatePrograms(res.data?.program?.id_program);
      queryClient.invalidateQueries({ queryKey: ["targets"] });
      toast.success(
        res.message ||
          `Preset kurikulum "${res.data?.program?.nama_program ?? ""}" berhasil diterapkan`
      );
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err, "Gagal menerapkan preset kurikulum"));
    },
  });

  return {
    createProgramMutation,
    updateProgramMutation,
    deleteProgramMutation,
    createLevelMutation,
    updateLevelMutation,
    deleteLevelMutation,
    reorderLevelsMutation,
    applyPresetMutation,
  };
}
