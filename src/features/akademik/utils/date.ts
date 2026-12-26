/**
 * Local-timezone and UTC-safe date-only (YYYY-MM-DD) helpers for Akademik calendar & holidays.
 * Prevents UTC off-by-one shifts between 00:00 and 06:59 WIB.
 */
export function getLocalDateStr(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function extractDateOnly(isoOrDate: string): string {
  if (!isoOrDate) return "";
  return isoOrDate.slice(0, 10);
}

export function formatDateOnlyId(
  isoOrDate: string,
  options: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month: "short",
    year: "numeric",
  }
): string {
  const datePart = extractDateOnly(isoOrDate);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(datePart)) return isoOrDate;
  const parsed = new Date(`${datePart}T00:00:00.000Z`);
  if (isNaN(parsed.getTime())) return isoOrDate;
  return parsed.toLocaleDateString("id-ID", {
    ...options,
    timeZone: "UTC",
  });
}
