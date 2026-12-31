export function isPresetAlreadyApplied(
  presetProgramName: string,
  existingProgramNames: string[]
): boolean {
  const target = presetProgramName.trim().toLowerCase();
  return existingProgramNames.some(
    (name) => name.trim().toLowerCase() === target
  );
}

export function formatPresetJuzRange(
  levels: Array<{ target_juz_min: number | null; target_juz_max: number | null }>
): string {
  const juzNumbers: number[] = [];
  for (const lvl of levels) {
    if (lvl.target_juz_min !== null) juzNumbers.push(lvl.target_juz_min);
    if (lvl.target_juz_max !== null) juzNumbers.push(lvl.target_juz_max);
  }
  if (juzNumbers.length === 0) return "Tahsin / Dasar";
  const min = Math.min(...juzNumbers);
  const max = Math.max(...juzNumbers);
  return min === max ? `Juz ${min}` : `Juz ${min}–${max}`;
}
