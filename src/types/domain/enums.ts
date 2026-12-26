export const Role = {
  SUPERADMIN: 'SUPERADMIN',
  ADMIN: 'ADMIN',
  KOORDINATOR_TAHFIZ: 'KOORDINATOR_TAHFIZ',
  MUHAFIZ: 'MUHAFIZ',
} as const;
export type Role = (typeof Role)[keyof typeof Role];

/** Cek apakah Role termasuk "kepala" (bukan MUHAFIZ) â€” untuk navigasi dashboard */
export function isKepalaRole(role: Role): boolean {
  return role === Role.SUPERADMIN || role === Role.ADMIN || role === Role.KOORDINATOR_TAHFIZ;
}

export const JenisHalaqah = {
  TAHFIDZ: 'TAHFIDZ',
  BACAAN: 'BACAAN',
  INTENSIF: 'INTENSIF',
} as const;
export type JenisHalaqah = (typeof JenisHalaqah)[keyof typeof JenisHalaqah];

export const PeranMuhafiz = {
  UTAMA: 'UTAMA',
  PENDAMPING: 'PENDAMPING',
  PENGGANTI: 'PENGGANTI',
} as const;
export type PeranMuhafiz = (typeof PeranMuhafiz)[keyof typeof PeranMuhafiz];

export const KategoriTarget = {
  RINGAN: 'RINGAN',
  SEDANG: 'SEDANG',
  INTENSE: 'INTENSE',
  BACAAN: 'BACAAN',
} as const;
export type KategoriTarget = (typeof KategoriTarget)[keyof typeof KategoriTarget];

export const StatusKehadiran = {
  HADIR: 'HADIR',
  IZIN: 'IZIN',
  SAKIT: 'SAKIT',
  ALFA: 'ALFA',
  TERLAMBAT: 'TERLAMBAT',
} as const;
export type StatusKehadiran = (typeof StatusKehadiran)[keyof typeof StatusKehadiran];

export const KategoriSetoran = {
  MURAJAAH: 'MURAJAAH',
  ZIYADAH: 'ZIYADAH',
  INTENS: 'INTENS',
  BACAAN: 'BACAAN',
  HAFALAN: 'HAFALAN',
} as const;
export type KategoriSetoran = (typeof KategoriSetoran)[keyof typeof KategoriSetoran];

export const HubunganWali = {
  AYAH: 'AYAH',
  IBU: 'IBU',
  KAKEK: 'KAKEK',
  NENEK: 'NENEK',
  PAMAN: 'PAMAN',
  WALI: 'WALI',
  LAINNYA: 'LAINNYA',
} as const;
export type HubunganWali = (typeof HubunganWali)[keyof typeof HubunganWali];

export const HUBUNGAN_WALI_LABELS: Record<HubunganWali, string> = {
  [HubunganWali.AYAH]: 'Ayah',
  [HubunganWali.IBU]: 'Ibu',
  [HubunganWali.KAKEK]: 'Kakek',
  [HubunganWali.NENEK]: 'Nenek',
  [HubunganWali.PAMAN]: 'Paman',
  [HubunganWali.WALI]: 'Wali',
  [HubunganWali.LAINNYA]: 'Lainnya',
};

export const StatusSantri = {
  AKTIF: 'AKTIF',
  LULUS: 'LULUS',
  KELUAR: 'KELUAR',
  CUTI: 'CUTI',
} as const;
export type StatusSantri = (typeof StatusSantri)[keyof typeof StatusSantri];

export const STATUS_SANTRI_LABELS: Record<StatusSantri, string> = {
  [StatusSantri.AKTIF]: 'Aktif',
  [StatusSantri.LULUS]: 'Lulus',
  [StatusSantri.KELUAR]: 'Keluar',
  [StatusSantri.CUTI]: 'Cuti',
};

export {
  JenisIzin,
  JENIS_IZIN_LABELS,
  StatusIzin,
  STATUS_IZIN_LABELS,
} from './izin';
