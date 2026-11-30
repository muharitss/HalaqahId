export interface UserProfileDetail {
  nama_lengkap: string;
  foto_url?: string | null;
  no_telepon?: string | null;
  bio?: string | null;
  spesialisasi?: string | null;
  no_ijazah?: string | null;
}

export interface ProfilDetailResponse {
  id_user: number;
  email: string;
  role: string;
  is_verified: boolean;
  id_sekolah?: number | null;
  id_tenant?: number | null;
  profile: UserProfileDetail;
}

export interface ProfilFormValues {
  name: string;
  nomor_telepon: string;
  bio?: string;
  spesialisasi?: string;
  no_ijazah?: string;
}

export interface GantiPasswordFormValues {
  password_lama: string;
  password_baru: string;
  konfirmasi_password: string;
}
