import { describe, it, expect, vi, beforeEach } from "vitest";
import { PROFILE_QUERY_KEYS } from "../api/query-keys";
import { profileFormSchema } from "../validation/profile.schema";
import { gantiPasswordSchema } from "../validation/password.schema";
import { buildUpdateProfilePayload } from "../hooks/useProfilMuhafiz";
import { profileService } from "../api/services/profile.service";
import axiosClient from "@/lib/axiosClient";

vi.mock("@/lib/axiosClient", () => ({
  default: {
    get: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
  },
}));

describe("Profil Audit Regression Tests", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("scopes PROFILE_QUERY_KEYS.current by userId", () => {
    expect(PROFILE_QUERY_KEYS.current(1)).toEqual(["user-profile", "current", 1]);
    expect(PROFILE_QUERY_KEYS.current(2)).toEqual(["user-profile", "current", 2]);
    expect(PROFILE_QUERY_KEYS.current(null)).toEqual(["user-profile", "current", null]);
    expect(PROFILE_QUERY_KEYS.current(1)).not.toEqual(PROFILE_QUERY_KEYS.current(2));
  });

  it("profileFormSchema enforces name max 120, bio max 500, and phone format", () => {
    expect(
      profileFormSchema.safeParse({
        name: "A".repeat(121),
        nomor_telepon: "08123456789",
      }).success
    ).toBe(false);

    expect(
      profileFormSchema.safeParse({
        name: "Ustadz Ahmad",
        nomor_telepon: "not-a-phone",
      }).success
    ).toBe(false);

    expect(
      profileFormSchema.safeParse({
        name: "Ustadz Ahmad",
        bio: "b".repeat(501),
      }).success
    ).toBe(false);

    expect(
      profileFormSchema.safeParse({
        name: "Ustadz Ahmad",
        nomor_telepon: "+62 (812) 3456-7890",
        bio: "Pengajar tahfidz",
      }).success
    ).toBe(true);
  });

  it("profileFormSchema validates no_ijazah allowed characters", () => {
    expect(
      profileFormSchema.safeParse({
        name: "Ustadz Ahmad",
        no_ijazah: "SANAD-2024/01.A",
      }).success
    ).toBe(true);

    expect(
      profileFormSchema.safeParse({
        name: "Ustadz Ahmad",
        no_ijazah: "<script>",
      }).success
    ).toBe(false);
  });

  it("gantiPasswordSchema rejects password >72 bytes and identical new password", () => {
    expect(
      gantiPasswordSchema.safeParse({
        password_lama: "oldpass123",
        password_baru: "a".repeat(73),
        konfirmasi_password: "a".repeat(73),
      }).success
    ).toBe(false);

    expect(
      gantiPasswordSchema.safeParse({
        password_lama: "SamePass123!",
        password_baru: "SamePass123!",
        konfirmasi_password: "SamePass123!",
      }).success
    ).toBe(false);

    expect(
      gantiPasswordSchema.safeParse({
        password_lama: "OldPass123!",
        password_baru: "NewPass456!",
        konfirmasi_password: "NewPass456!",
      }).success
    ).toBe(true);
  });

  it("buildUpdateProfilePayload omits spesialisasi and no_ijazah when undefined (Admin edit)", () => {
    const adminPayload = buildUpdateProfilePayload({
      name: "Admin Sekolah",
      nama_lengkap: "Admin Sekolah",
      nomor_telepon: "08123456789",
      bio: "Kepala",
      spesialisasi: undefined,
      no_ijazah: undefined,
    });
    expect("spesialisasi" in adminPayload).toBe(false);
    expect("no_ijazah" in adminPayload).toBe(false);

    const muhafizPayload = buildUpdateProfilePayload({
      name: "Ustadz Zaid",
      nama_lengkap: "Ustadz Zaid",
      nomor_telepon: "",
      bio: "",
      spesialisasi: "",
      no_ijazah: "IJZ-01",
    });
    expect(muhafizPayload.spesialisasi).toBeNull();
    expect(muhafizPayload.no_ijazah).toBe("IJZ-01");
  });

  it("profileService.updateProfile preserves partial fields without fabricating empty email", async () => {
    vi.mocked(axiosClient.put).mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          id_user: 10,
          nama_lengkap: "Nama Baru",
          bio: "Bio baru",
        },
      },
    });

    const result = await profileService.updateProfile({
      nama_lengkap: "Nama Baru",
      bio: "Bio baru",
    });
    expect(result.nama_lengkap).toBe("Nama Baru");
    expect(result.bio).toBe("Bio baru");
    expect("email" in result).toBe(false);
    expect("role" in result).toBe(false);
    expect("is_verified" in result).toBe(false);
  });
});
