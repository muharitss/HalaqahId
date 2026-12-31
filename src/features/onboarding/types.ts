export interface CheckSlugResult {
  slug: string;
  available: boolean;
}

export interface RegisterTenantPayload {
  nama_tenant: string;
  slug: string;
  email_admin: string;
  password: string;
  nama_sekolah: string;
  name?: string;
  alamat?: string;
  jenis_lembaga?: string;
}

export interface RegisterTenantResult {
  status?: string;
  message?: string;
  verification_email_sent?: boolean;
  tenant: {
    id_tenant: number;
    nama_tenant: string;
    slug: string;
    status: string;
  };
  user: {
    id_user: number;
    name: string;
    email: string;
    role: string;
    is_verified: boolean;
  };
  sekolah: {
    id_sekolah: number;
    nama_sekolah: string;
  };
}

export interface OnboardingFormData {
  // Step 1: Info Tenant / Lembaga
  nama_tenant: string;
  slug: string;

  // Step 2: Info Admin
  admin_name: string;
  email_admin: string;
  password: string;
  confirm_password: string;

  // Step 3: Info Sekolah / Unit
  nama_sekolah: string;
  jenis_lembaga: string;
  alamat_sekolah: string;
}

export type SetupReadinessStepKey =
  | "profil_sekolah"
  | "tahun_ajaran"
  | "program_level"
  | "halaqah_muhafiz"
  | "santri_pertama"
  | "setoran_pertama";

export interface SetupReadinessStep {
  key: SetupReadinessStepKey;
  title: string;
  description: string;
  action_label: string;
  action_path: string;
  completed: boolean;
}

export interface SetupReadinessResult {
  id_sekolah: number;
  nama_sekolah: string;
  completed_steps: number;
  total_steps: number;
  progress_percent: number;
  is_ready: boolean;
  next_step_key: SetupReadinessStepKey | null;
  counts: {
    tahun_ajaran_aktif: number;
    program: number;
    level: number;
    halaqah: number;
    muhafiz: number;
    santri: number;
    setoran: number;
  };
  steps: SetupReadinessStep[];
}
