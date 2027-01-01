import type { RubrikKriteria } from "@/features/rubrik/types";

/**
 * Build a complete score map for the given rubrik criteria.
 * - Drops any criterion IDs that do not belong to `kriteria`.
 * - When `preserveExisting` is true, keeps valid existing scores within [skala_min, skala_max].
 * - Fills missing / invalid criteria with `skala_min`.
 */
export function buildDefaultRubrikScores(
  kriteria: RubrikKriteria[],
  existingScores?: Record<number, number> | null,
  preserveExisting = false,
): Record<number, number> {
  const next: Record<number, number> = {};
  for (const k of kriteria) {
    const existingVal =
      preserveExisting && existingScores ? existingScores[k.id_kriteria] : undefined;
    const isValidExisting =
      typeof existingVal === "number" &&
      !Number.isNaN(existingVal) &&
      existingVal >= k.skala_min &&
      existingVal <= k.skala_max;
    next[k.id_kriteria] = isValidExisting ? existingVal : k.skala_min;
  }
  return next;
}
