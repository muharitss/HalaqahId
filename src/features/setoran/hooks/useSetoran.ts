import { useState, useCallback, useMemo } from "react";
import { useParams } from "react-router-dom";
import { useSantriSesi } from "../api/queries/useSantriSesi";
import { useSetoranHistory } from "../api/queries/useSetoranHistory";
import { useCreateSetoran } from "../api/mutations/useCreateSetoran";
import { useUpdateSetoran } from "../api/mutations/useUpdateSetoran";
import { useDeleteSetoran } from "../api/mutations/useDeleteSetoran";

export function useSetoran() {
  const { halaqahId: paramHalaqahId } = useParams<{ halaqahId?: string }>();
  const halaqahId = paramHalaqahId ? Number(paramHalaqahId) : undefined;
  const [selectedSantriId, setSelectedSantriId] = useState<number | null>(null);

  // Queries
  const {
    data: santriSesiData,
    isLoading: loadingSantri,
    refetch: fetchSantri,
  } = useSantriSesi(halaqahId);

  const { data: history = [] } =
    useSetoranHistory(selectedSantriId, { enabled: !!selectedSantriId });

  // Mutations
  const { createSetoran: addSetoran, isPending: creating } =
    useCreateSetoran();
  const { updateSetoran, isPending: updating } = useUpdateSetoran();
  const { deleteSetoran, isPending: deleting } = useDeleteSetoran();

  // Actions
  const fetchSetoranBySantri = useCallback((santriId: number) => {
    setSelectedSantriId(santriId);
  }, []);

  // Loading state
  const loading = useMemo(
    () => loadingSantri || creating || updating || deleting,
    [loadingSantri, creating, updating, deleting]
  );

  return {
    // Data
    santriList: santriSesiData?.santriList || [],
    sesiList: santriSesiData?.sesiList || [],
    history,
    allSetoran: [],
    // Actions
    addSetoran,
    updateSetoran,
    deleteSetoran,
    fetchSantri,
    fetchAllSetoran: async () => {},
    fetchSetoranBySantri,
    // State
    loading,
    halaqahId,
  };
}