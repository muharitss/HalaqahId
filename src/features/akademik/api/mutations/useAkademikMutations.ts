import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getErrorMessage } from "@/utils/error";
import { akademikService } from "../services/akademikService";
import { akademikKeys } from "../queries/useAkademikQueries";
import type {
  CreateTahunAjaranPayload,
  UpdateTahunAjaranPayload,
  CreateSemesterPayload,
  UpdateSemesterPayload,
  CreateHariLiburPayload,
  UpdateHariLiburPayload,
  NationalHolidayItem,
} from "../../types";

export function useAkademikMutations() {
  const queryClient = useQueryClient();

  const invalidateTahunAjaran = () => {
    queryClient.invalidateQueries({ queryKey: akademikKeys.tahunAjaranList() });
  };

  const invalidateSemesters = (idTahunAjaran?: number) => {
    if (idTahunAjaran) {
      queryClient.invalidateQueries({
        queryKey: akademikKeys.semesters(idTahunAjaran),
      });
    }
    queryClient.invalidateQueries({ queryKey: akademikKeys.tahunAjaranList() });
  };

  const invalidateHariLibur = () => {
    queryClient.invalidateQueries({ queryKey: [...akademikKeys.all, "hari-libur"] });
  };

  // --- TAHUN AJARAN MUTATIONS ---
  const createTahunAjaranMutation = useMutation({
    mutationFn: (payload: CreateTahunAjaranPayload) =>
      akademikService.createTahunAjaran(payload),
    onSuccess: () => {
      invalidateTahunAjaran();
      toast.success("Tahun ajaran berhasil ditambahkan");
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err, "Gagal menambahkan tahun ajaran"));
    },
  });

  const updateTahunAjaranMutation = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: number;
      payload: UpdateTahunAjaranPayload;
    }) => akademikService.updateTahunAjaran(id, payload),
    onSuccess: () => {
      invalidateTahunAjaran();
      toast.success("Tahun ajaran berhasil diperbarui");
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err, "Gagal memperbarui tahun ajaran"));
    },
  });

  const setAktifTahunAjaranMutation = useMutation({
    mutationFn: (id: number) =>
      akademikService.updateTahunAjaran(id, { is_aktif: true }),
    onSuccess: () => {
      invalidateTahunAjaran();
      toast.success("Tahun ajaran aktif berhasil diubah");
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err, "Gagal mengubah tahun ajaran aktif"));
    },
  });

  const deleteTahunAjaranMutation = useMutation({
    mutationFn: (id: number) => akademikService.deleteTahunAjaran(id),
    onSuccess: () => {
      invalidateTahunAjaran();
      toast.success("Tahun ajaran berhasil dihapus");
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err, "Gagal menghapus tahun ajaran"));
    },
  });

  // --- SEMESTER MUTATIONS ---
  const createSemesterMutation = useMutation({
    mutationFn: ({
      idTahunAjaran,
      payload,
    }: {
      idTahunAjaran: number;
      payload: CreateSemesterPayload;
    }) => akademikService.createSemester(idTahunAjaran, payload),
    onSuccess: (_, vars) => {
      invalidateSemesters(vars.idTahunAjaran);
      toast.success("Semester berhasil ditambahkan");
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err, "Gagal menambahkan semester"));
    },
  });

  const updateSemesterMutation = useMutation({
    mutationFn: ({
      idTahunAjaran,
      idSemester,
      payload,
    }: {
      idTahunAjaran: number;
      idSemester: number;
      payload: UpdateSemesterPayload;
    }) => akademikService.updateSemester(idTahunAjaran, idSemester, payload),
    onSuccess: (_, vars) => {
      invalidateSemesters(vars.idTahunAjaran);
      toast.success("Semester berhasil diperbarui");
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err, "Gagal memperbarui semester"));
    },
  });

  const deleteSemesterMutation = useMutation({
    mutationFn: ({
      idTahunAjaran,
      idSemester,
    }: {
      idTahunAjaran: number;
      idSemester: number;
    }) => akademikService.deleteSemester(idTahunAjaran, idSemester),
    onSuccess: (_, vars) => {
      invalidateSemesters(vars.idTahunAjaran);
      toast.success("Semester berhasil dihapus");
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err, "Gagal menghapus semester"));
    },
  });

  // --- HARI LIBUR MUTATIONS ---
  const createHariLiburMutation = useMutation({
    mutationFn: (payload: CreateHariLiburPayload) =>
      akademikService.createHariLibur(payload),
    onSuccess: () => {
      invalidateHariLibur();
      toast.success("Hari libur berhasil ditambahkan");
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err, "Gagal menambahkan hari libur"));
    },
  });

  const updateHariLiburMutation = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: number;
      payload: UpdateHariLiburPayload;
    }) => akademikService.updateHariLibur(id, payload),
    onSuccess: () => {
      invalidateHariLibur();
      toast.success("Hari libur berhasil diperbarui");
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err, "Gagal memperbarui hari libur"));
    },
  });

  const deleteHariLiburMutation = useMutation({
    mutationFn: (id: number) => akademikService.deleteHariLibur(id),
    onSuccess: () => {
      invalidateHariLibur();
      toast.success("Hari libur berhasil dihapus");
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err, "Gagal menghapus hari libur"));
    },
  });

  const importHariLiburMutation = useMutation({
    mutationFn: async (items: NationalHolidayItem[]) => {
      const res = await akademikService.bulkCreateHariLibur(
        items.map((item) => ({
          tanggal: item.tanggal,
          keterangan: item.keterangan,
        }))
      );
      return res.data;
    },
    onSuccess: (result) => {
      invalidateHariLibur();
      const created = result?.created ?? 0;
      const skipped = result?.skipped ?? 0;
      if (skipped > 0) {
        toast.success(`Berhasil mengimpor ${created} hari libur (${skipped} duplikat dilewati)`);
      } else {
        toast.success(`Berhasil mengimpor ${created} hari libur nasional`);
      }
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err, "Gagal mengimpor hari libur nasional"));
    },
  });

  return {
    createTahunAjaranMutation,
    updateTahunAjaranMutation,
    setAktifTahunAjaranMutation,
    deleteTahunAjaranMutation,
    createSemesterMutation,
    updateSemesterMutation,
    deleteSemesterMutation,
    createHariLiburMutation,
    updateHariLiburMutation,
    deleteHariLiburMutation,
    importHariLiburMutation,
  };
}
