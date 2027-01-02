import type { RoleItem } from "../types";

export type RoleFilterType = "all" | "system" | "custom";

export const ROLE_CODE_REGEX = /^[A-Z][A-Z0-9_]*$/;

export function computeDirtyCount(saved: string[], current: string[]): number {
  const savedSet = new Set(saved);
  const currentSet = new Set(current);
  let diff = 0;
  for (const code of currentSet) {
    if (!savedSet.has(code)) diff += 1;
  }
  for (const code of savedSet) {
    if (!currentSet.has(code)) diff += 1;
  }
  return diff;
}

export function formatRoleCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/\s+/g, "_")
    .replace(/[^A-Z0-9_]/g, "")
    .replace(/_+/g, "_")
    .slice(0, 50);
}

export function validateRoleInput(
  namaRole: string,
  kodeRole: string
): { namaError?: string; kodeError?: string; valid: boolean } {
  const cleanName = namaRole.trim();
  const cleanCode = kodeRole.trim();

  let namaError: string | undefined;
  let kodeError: string | undefined;

  if (!cleanName) {
    namaError = "Nama role wajib diisi.";
  } else if (cleanName.length < 2) {
    namaError = "Nama role minimal 2 karakter.";
  } else if (cleanName.length > 100) {
    namaError = "Nama role maksimal 100 karakter.";
  }

  if (!cleanCode) {
    kodeError = "Kode role wajib diisi.";
  } else if (cleanCode.length < 2) {
    kodeError = "Kode role minimal 2 karakter.";
  } else if (cleanCode.length > 50) {
    kodeError = "Kode role maksimal 50 karakter.";
  } else if (!ROLE_CODE_REGEX.test(cleanCode)) {
    kodeError =
      "Kode role harus diawali huruf kapital dan hanya berisi huruf kapital, angka, atau garis bawah.";
  }

  return {
    namaError,
    kodeError,
    valid: !namaError && !kodeError,
  };
}

export function filterRoles(
  roles: RoleItem[],
  filter: RoleFilterType,
  query: string
): RoleItem[] {
  const q = query.toLowerCase().trim();
  return roles.filter((r) => {
    if (filter === "system" && !r.is_system) return false;
    if (filter === "custom" && r.is_system) return false;
    if (!q) return true;
    return (
      r.nama_role.toLowerCase().includes(q) ||
      r.kode_role.toLowerCase().includes(q)
    );
  });
}
