import { type Role } from './enums';
import { type LoginFormValues } from '@/features/auth';
import { type UserSekolahItem } from './sekolah';

export interface User {
  id_user: number;
  name: string;
  email: string;
  password?: string;
  role: Role;
  status?: "ACTIVE" | "INACTIVE" | "SUSPENDED";
  created_at?: string;
  is_verified: boolean;
  id_sekolah?: number | null;
  id_tenant?: number | null;
  deleted_at?: string | null;
  has_halaqah?: boolean;
  id_halaqah?: number | null;
  nomor_telepon?: string | null;
  halaqah?: {
    id_halaqah: number;
    name_halaqah: string;
    id_muhafiz?: number;
  } | null;
}

export interface UserProfile {
  id_user: number;
  name: string;
  nama_lengkap?: string;
  email: string;
  role: Role;
  id_sekolah: number;
  id_tenant?: number | null;
  has_halaqah: boolean;
  id_halaqah: number | null;
  is_verified: boolean;
  nomor_telepon?: string | null;
  no_telepon?: string | null;
  foto?: string | null;
  foto_url?: string | null;
  bio?: string | null;
  spesialisasi?: string | null;
  no_ijazah?: string | null;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  user: UserProfile;
  token: string;
}

export interface RegisterMuhafizRequest {
  name: string;
  email: string;
  password: string;
  role?: 'MUHAFIZ' | 'KOORDINATOR_TAHFIZ';
  id_sekolah?: number;
  id_tenant?: number;
  nomor_telepon?: string;
}

export interface RegisterAdminRequest {
  name: string;
  email: string;
  password: string;
  nama_sekolah: string;
  alamat?: string;
  id_tenant?: number;
  tenant_slug?: string;
}

export interface RegisterAdminResponse {
  user: User;
  sekolah: {
    id_sekolah: number;
    nama_sekolah: string;
    alamat?: string;
  };
  verification_email_sent?: boolean;
}

export interface RegisterTenantRequest {
  nama_tenant: string;
  slug: string;
  email_admin: string;
  password: string;
  nama_sekolah: string;
  name?: string;
  alamat?: string;
}

export interface RegisterTenantResponse {
  status: string;
  message: string;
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
    role: Role;
    is_verified: boolean;
  };
  sekolah: {
    id_sekolah: number;
    nama_sekolah: string;
  };
}

export interface VerifyEmailResponse {
  id_user: number;
  name: string;
  email: string;
  is_verified: boolean;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  data: {
    user: {
      id_user: number;
      email: string;
      name: string;
      role: Role;
      id_sekolah?: number | null;
      id_tenant?: number | null;
      tenant_slug?: string | null;
      id_halaqah?: number | null;
      halaqahs?: Array<{
        id_halaqah: number;
        name_halaqah?: string;
      }>;
      has_halaqah?: boolean;
      is_verified?: boolean;
      foto_url?: string | null;
      avatarUrl?: string;
      roles?: string[];
      permissions?: string[];
      isImpersonating?: boolean;
      originalUser?: {
        id_user: number;
        role: Role;
        name: string;
        token?: string;
        id_tenant?: number | null;
      } | null;
    };
    token: string;
    refresh_token?: string;
  };
}

export interface AuthUser {
  id_user: number;
  email: string;
  role: Role;
  name: string;
  id_sekolah?: number | null;
  id_tenant?: number | null;
  is_platform_tenant?: boolean;
  tenant_slug?: string | null;
  id_halaqah?: number | null;
  has_halaqah?: boolean;
  is_verified?: boolean;
  token?: string;
  refresh_token?: string;
  avatarUrl?: string;
  foto?: string | null;
  foto_url?: string | null;
  bio?: string | null;
  spesialisasi?: string | null;
  no_ijazah?: string | null;
  isImpersonating?: boolean;
  nomor_telepon?: string | null;
  halaqah?: {
    id_halaqah: number;
    name_halaqah: string;
    id_muhafiz?: number;
  } | null;
  halaqahs?: Array<{
    id_halaqah: number;
    name_halaqah?: string;
  }>;
  roles?: string[];
  permissions?: string[];
  originalUser?: {
    id_user: number;
    role: Role;
    name: string;
    token?: string;
    id_tenant?: number | null;
  } | null;
}

export interface AuthContextType {
  user: AuthUser | null;
  permissions: string[];
  roles: string[];
  sekolahList: UserSekolahItem[];
  activeSekolah: UserSekolahItem["sekolah"] | null;
  switchSekolah: (id_sekolah: number) => Promise<void>;
  fetchUserSchools: () => Promise<void>;
  login: (values: LoginFormValues) => Promise<void>;
  logout: () => void;
  isLoading: boolean;
  isDarkMode: boolean;
  toggleDarkMode: () => void;
  refreshUser: () => Promise<void>;
  impersonate: (userData: AuthUser, originalUser: AuthUser) => Promise<void>;
  stopImpersonating: () => Promise<void>;
  isImpersonating: boolean;
  isAdmin: () => boolean;
  isKepala: () => boolean;
}
