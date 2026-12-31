import type { SetupReadinessStepKey } from "../types";

export const POST_SIGNUP_GUIDE_STEPS: Array<{
  key: SetupReadinessStepKey;
  title: string;
  description: string;
  action_path: string;
}> = [
  {
    key: "profil_sekolah",
    title: "Lengkapi Profil Lembaga",
    description: "Alamat, kontak, dan identitas pesantren untuk laporan & portal.",
    action_path: "/kepala-muhafidz/settings",
  },
  {
    key: "tahun_ajaran",
    title: "Aktifkan Tahun Ajaran",
    description: "Buat tahun ajaran aktif beserta semester Ganjil & Genap.",
    action_path: "/kepala-muhafidz/akademik",
  },
  {
    key: "program_level",
    title: "Susun Program & Level Kurikulum",
    description: "Pilih preset kurikulum 1-klik atau susun jenjang hafalan sendiri.",
    action_path: "/kepala-muhafidz/program",
  },
  {
    key: "halaqah_muhafiz",
    title: "Buat Halaqah & Tambah Muhafiz",
    description: "Bentuk kelompok halaqah dan tugaskan ustadz pembimbing.",
    action_path: "/kepala-muhafidz/halaqah",
  },
  {
    key: "santri_pertama",
    title: "Daftarkan Santri Pertama",
    description: "Masukkan data santri dan hubungkan ke halaqah & levelnya.",
    action_path: "/kepala-muhafidz/santri",
  },
  {
    key: "setoran_pertama",
    title: "Catat Setoran Pertama",
    description: "Mulai pencatatan hafalan harian untuk melihat progres real-time.",
    action_path: "/kepala-muhafidz/setoran",
  },
];

export function getReadinessStepStatus(
  completed: boolean,
  isReady: boolean,
  nextStepKey: SetupReadinessStepKey | null,
  stepKey: SetupReadinessStepKey
): { state: "done" | "next" | "pending"; label: string } {
  if (completed) {
    return { state: "done", label: "Selesai" };
  }
  if (!isReady && nextStepKey === stepKey) {
    return { state: "next", label: "Berikutnya" };
  }
  return { state: "pending", label: "Belum" };
}
