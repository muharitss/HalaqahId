import { createElement, type ReactElement } from "react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { Role } from "@/types/domain/enums";
import type { AuthUser } from "@/types/domain/auth";
import type { Sekolah } from "@/types/domain/sekolah";

const h = createElement;

const mockSekolahQuery = vi.fn<
  () => { data: Partial<Sekolah> | null; isLoading: boolean }
>(() => ({ data: null, isLoading: false }));

const mockUseOnlineStatus = vi.fn<() => boolean>(() => true);

vi.mock("@/hooks/useTerminology", () => ({
  useTerminology: (code: string) => {
    const map: Record<string, string> = {
      SEKOLAH: "Pesantren",
      SANTRI: "Santri",
      HALAQAH: "Halaqah",
      MUHAFIZ: "Muhafiz",
    };
    return map[code] ?? code;
  },
}));

vi.mock("@/lib/hooks/useFeature", () => ({
  useFeature: () => true,
}));

vi.mock("@/features/sekolah/api/queries/useProfilSekolahQuery", () => ({
  useProfilSekolahQuery: () => mockSekolahQuery(),
}));

vi.mock("../hooks/useOnlineStatus", () => ({
  useOnlineStatus: () => mockUseOnlineStatus(),
}));

vi.mock("@/lib/offline/syncEngine", () => ({
  OFFLINE_QUEUE_EVENT: "offline-queue-updated",
  getOfflineStats: vi.fn(async () => ({ pendingCount: 0, conflictItems: [] })),
}));

import {
  AkunSection,
  KurikulumSection,
  LayananSection,
  PreferensiSection,
  SesiSection,
  SettingsConflictBanner,
  SettingsDetailLayout,
  SettingsDetailSkeleton,
  SettingsEmptyState,
  SettingsHeader,
  SettingsHubSkeleton,
  SettingsImpersonationBanner,
  SettingsOfflineBanner,
  SettingsSummaryStrip,
  SuperadminHubSections,
  ThemeSegmentedControl,
  UnsavedChangesBar,
} from "../components";

function makeUser(overrides: Partial<AuthUser> = {}): AuthUser {
  return {
    id_user: 1,
    name: "Ust. Ahmad Fauzi",
    email: "ahmad@darqu.sch.id",
    role: Role.ADMIN,
    id_sekolah: 1,
    is_verified: true,
    ...overrides,
  };
}

function renderWithRouter(node: ReactElement): string {
  return renderToStaticMarkup(h(MemoryRouter, null, node));
}

describe("Settings Shell (Fase 1)", () => {
  beforeEach(() => {
    mockSekolahQuery.mockReturnValue({ data: null, isLoading: false });
    mockUseOnlineStatus.mockReturnValue(true);
  });

  it("renders SettingsDetailLayout with left sub-nav, groups, badges, quick switcher, and error dot", () => {
    const html = renderWithRouter(
      h(
        SettingsDetailLayout,
        {
          title: "Profil Saya",
          description: "Kelola identitas pribadi dan keamanan akun Anda.",
          backPath: "/kepala-muhafidz/settings",
          activeSection: "profil",
          showQuickSwitcher: true,
          scopeBadge: h("span", null, "Khusus Admin"),
          actions: h("button", { type: "button" }, "Aksi Ekstra"),
          navItems: [
            { id: "umum", label: "Informasi Pribadi", group: "Akun" },
            {
              id: "kredensial",
              label: "Kredensial",
              group: "Akun",
              hasError: true,
              badge: h("span", null, "Baru"),
            },
          ],
          activeTab: "umum",
          onTabChange: () => {},
          relatedLinks: [
            {
              label: "Branding & Tema",
              description: "White-label tenant",
              to: "/kepala-muhafidz/settings/brand",
            },
          ],
          children: h("div", null, "Konten Utama"),
        }
      )
    );

    expect(html).toContain('aria-label="Kembali ke Pengaturan"');
    expect(html).toContain("Profil Saya");
    expect(html).toContain("Khusus Admin");
    expect(html).toContain("Aksi Ekstra");
    expect(html).toContain("max-w-[65ch]");
    expect(html).toContain("Profil Pesantren");
    expect(html).toContain('aria-label="Ada kesalahan validasi"');
    expect(html).toContain("Tautan Terkait");
    expect(html).toContain("Branding &amp; Tema");
    expect(html).toContain("Konten Utama");
    expect(html).not.toContain("uppercase tracking-widest");
    expect(html).not.toContain("bg-gradient-to-");
  });

  it("renders SettingsDetailLayout cleanly in single-column mode without navItems", () => {
    const html = renderWithRouter(
      h(
        SettingsDetailLayout,
        {
          title: "Branding & Tema",
          description: "Kustomisasi identitas white-label tenant Anda.",
          backPath: "/kepala-muhafidz/settings",
          contentMaxWidth: "4xl",
          children: h("div", null, "Form Single Column"),
        }
      )
    );

    expect(html).toContain('aria-label="Kembali ke Pengaturan"');
    expect(html).toContain("Form Single Column");
    expect(html).toContain("max-w-4xl");
    expect(html).not.toContain('role="tablist"');
    expect(html).not.toContain('aria-label="Navigasi seksi"');
  });

  it("renders UnsavedChangesBar states accurately without backdrop blur", () => {
    const hidden = renderToStaticMarkup(
      h(UnsavedChangesBar, {
        visible: false,
        onDiscard: () => {},
        onSave: () => {},
      })
    );
    expect(hidden).toBe("");

    const dirtyOnline = renderToStaticMarkup(
      h(UnsavedChangesBar, {
        visible: true,
        dirtyCount: 2,
        isOnline: true,
        onDiscard: () => {},
        onSave: () => {},
      })
    );
    expect(dirtyOnline).toContain("Perubahan belum disimpan (2 kolom diubah)");
    expect(dirtyOnline).toContain("Simpan Perubahan");
    expect(dirtyOnline).not.toContain("backdrop-blur");

    const errorOffline = renderToStaticMarkup(
      h(UnsavedChangesBar, {
        visible: true,
        errorCount: 3,
        isOnline: false,
        onDiscard: () => {},
        onSave: () => {},
      })
    );
    expect(errorOffline).toContain("3 kesalahan validasi perlu diperbaiki");
    expect(errorOffline).toContain("Offline");
    expect(errorOffline).toContain("disabled");
    expect(errorOffline).toContain(
      'aria-describedby="unsaved-changes-bar-offline-hint"'
    );
  });
});

describe("Settings Hub 5 Role Variants (Fase 2)", () => {
  beforeEach(() => {
    mockSekolahQuery.mockReturnValue({
      data: {
        nama_sekolah: "Pesantren Darul Quran",
        nama_singkat: "Darqu",
        logo_url: "https://example.com/logo.png",
        email: "info@darqu.sch.id",
        no_telepon: "08123456789",
        alamat: "Jl. Merdeka No. 1",
        kota: "Bandung",
        provinsi: "Jawa Barat",
        kepala_sekolah: "Ust. Ahmad",
        jabatan_kepala: "Mudir",
        visi: "Mencetak generasi Qurani",
        slug: "darqu",
        timezone: "Asia/Jakarta",
        default_mushaf_id: null,
      },
      isLoading: false,
    });
    mockUseOnlineStatus.mockReturnValue(true);
  });

  it("renders ADMIN hub with completeness %, 5 Akun items, 5 Kurikulum items, and inline Salin Link", () => {
    const html = renderToStaticMarkup(
      h(
        "div",
        null,
        h(SettingsSummaryStrip, {
          user: makeUser({
            role: Role.ADMIN,
            foto_url: "https://example.com/avatar.jpg",
          }),
          variant: "ADMIN",
          activeSekolahName: "Pesantren Darul Quran",
          onNavigate: () => {},
        }),
        h(AkunSection, {
          user: makeUser({ role: Role.ADMIN }),
          variant: "ADMIN",
          searchQuery: "",
          onNavigate: () => {},
        }),
        h(KurikulumSection, {
          isKepala: true,
          searchQuery: "",
          onNavigate: () => {},
        }),
        h(LayananSection, {
          variant: "ADMIN",
          searchQuery: "",
          onNavigate: () => {},
          onCopyLink: async () => true,
        })
      )
    );

    expect(html).toContain("Pesantren Darul Quran");
    expect(html).toContain("83% Lengkap");
    expect(html).toContain("Akun &amp; Identitas Lembaga");
    expect(html).toContain("Branding &amp; Tema");
    expect(html).toContain("Terminologi Lembaga");
    expect(html).toContain("Kelola Role &amp; Perizinan");
    expect(html).toContain("Kurikulum &amp; Standar Penilaian");
    expect(html).toContain("Layanan, Integrasi &amp; Kepatuhan");
    expect(html).toContain("Salin Link");
    expect(html).toContain("UU PDP");
    expect(html).not.toContain("1. Akun");
  });

  it("renders KOORDINATOR_TAHFIZ hub with operational scope and hides Admin-only items", () => {
    const html = renderToStaticMarkup(
      h(
        "div",
        null,
        h(SettingsSummaryStrip, {
          user: makeUser({ role: Role.KOORDINATOR_TAHFIZ }),
          variant: "KOORDINATOR_TAHFIZ",
          activeSekolahName: "Pesantren Darul Quran",
          onNavigate: () => {},
        }),
        h(AkunSection, {
          user: makeUser({ role: Role.KOORDINATOR_TAHFIZ }),
          variant: "KOORDINATOR_TAHFIZ",
          searchQuery: "",
          onNavigate: () => {},
        }),
        h(LayananSection, {
          variant: "KOORDINATOR_TAHFIZ",
          searchQuery: "",
          onNavigate: () => {},
          onCopyLink: async () => true,
        }),
        h(PreferensiSection, {
          mode: "KOORD_PREF",
          basePath: "/kepala-muhafidz/settings",
          searchQuery: "",
          onNavigate: () => {},
        })
      )
    );

    expect(html).toContain("Akses Operasional");
    expect(html).toContain("dibatasi untuk Admin");
    expect(html).toContain("Operasional");
    expect(html).toContain("Lihat Saja");
    expect(html).toContain("Sinkronisasi Offline");
    expect(html).not.toContain("Branding &amp; Tema");
    expect(html).not.toContain("Terminologi Lembaga");
    expect(html).not.toContain("Kelola Role &amp; Perizinan");
  });

  it("renders MUHAFIZ hub with halaqah status, Hanya Baca SOP, UU PDP, and impersonation action", () => {
    const activeHtml = renderToStaticMarkup(
      h(
        "div",
        null,
        h(SettingsSummaryStrip, {
          user: makeUser({
            role: Role.MUHAFIZ,
            has_halaqah: true,
            halaqah: { id_halaqah: 1, name_halaqah: "Halaqah Abu Bakar" },
          }),
          variant: "MUHAFIZ",
          activeSekolahName: "Pesantren Darul Quran",
          onNavigate: () => {},
        }),
        h(PreferensiSection, {
          mode: "MUHAFIZ_PREF",
          basePath: "/muhafidz/settings",
          searchQuery: "",
          onNavigate: () => {},
        }),
        h(PreferensiSection, {
          mode: "MUHAFIZ_PANDUAN",
          basePath: "/muhafidz/settings",
          searchQuery: "",
          onNavigate: () => {},
        }),
        h(SesiSection, {
          isImpersonating: true,
          backLabel: "Kembali ke Admin",
          searchQuery: "",
          onBackToSuperadmin: () => {},
          onLogoutClick: () => {},
        })
      )
    );

    expect(activeHtml).toContain("Halaqah Aktif");
    expect(activeHtml).toContain("Halaqah Abu Bakar");
    expect(activeHtml).toContain("Panduan &amp; Kepatuhan");
    expect(activeHtml).toContain("Hanya Baca");
    expect(activeHtml).toContain("UU PDP");
    expect(activeHtml).toContain("Kembali ke Admin");

    const unassignedHtml = renderToStaticMarkup(
      h(SettingsSummaryStrip, {
        user: makeUser({
          role: Role.MUHAFIZ,
          has_halaqah: false,
          halaqahs: [],
        }),
        variant: "MUHAFIZ",
        onNavigate: () => {},
      })
    );
    expect(unassignedHtml).toContain("Menunggu Penugasan");
  });

  it("renders PLATFORM_SUPERADMIN hub with health strip and global configuration sections", () => {
    const html = renderToStaticMarkup(
      h(
        "div",
        null,
        h(SettingsSummaryStrip, {
          user: makeUser({
            role: Role.SUPERADMIN,
            is_platform_tenant: true,
            id_sekolah: null,
          }),
          variant: "PLATFORM_SUPERADMIN",
          platformHealth: {
            isMaintenance: false,
            connectedIntegrationsCount: 3,
          },
          redirectsCount: 12,
          onNavigate: () => {},
        }),
        h(SuperadminHubSections, {
          user: makeUser({ role: Role.SUPERADMIN, is_platform_tenant: true }),
          variant: "PLATFORM_SUPERADMIN",
          searchQuery: "",
          platformHealth: {
            isMaintenance: false,
            connectedIntegrationsCount: 3,
          },
          redirectsCount: 12,
          onNavigate: () => {},
        })
      )
    );

    expect(html).toContain("Status Platform: Operasional");
    expect(html).toContain("3 integrasi terhubung");
    expect(html).toContain("12 aturan redirect");
    expect(html).toContain("Buka Config Platform");
    expect(html).toContain("Konfigurasi Platform Global");
    expect(html).toContain("Khusus Platform");
    expect(html).toContain("Normal");
    expect(html).toContain("3 Terhubung");
    expect(html).toContain("12 aturan");
    expect(html).toContain("Tata Kelola &amp; Identitas");
  });

  it("renders TENANT_SUPERADMIN hub with school count, info callout, and Profil Saya row", () => {
    const html = renderToStaticMarkup(
      h(
        "div",
        null,
        h(SettingsSummaryStrip, {
          user: makeUser({
            role: Role.SUPERADMIN,
            is_platform_tenant: false,
            id_sekolah: 2,
          }),
          variant: "TENANT_SUPERADMIN",
          schoolsCount: 4,
          onNavigate: () => {},
        }),
        h(SuperadminHubSections, {
          user: makeUser({
            role: Role.SUPERADMIN,
            is_platform_tenant: false,
            id_sekolah: 2,
          }),
          variant: "TENANT_SUPERADMIN",
          searchQuery: "",
          onNavigate: () => {},
        })
      )
    );

    expect(html).toContain("4 Pesantren Terkelola");
    expect(html).toContain(
      "Pengaturan sistem global hanya tersedia untuk Platform Superadmin"
    );
    expect(html).toContain("Tata Kelola &amp; Identitas Tenant");
    expect(html).toContain("Profil Saya");
    expect(html).not.toContain("Konfigurasi Platform Global");
  });
});

describe("Shared Modals, Banners & Skeletons (Fase 6)", () => {
  it("renders operational banners cleanly and hides them when visible=false", () => {
    expect(
      renderToStaticMarkup(h(SettingsOfflineBanner, { visible: false }))
    ).toBe("");
    const offline = renderToStaticMarkup(h(SettingsOfflineBanner));
    expect(offline).toContain("Koneksi Internet Terputus");

    const impersonation = renderToStaticMarkup(
      h(SettingsImpersonationBanner, {
        userName: "Ust. Ahmad Fauzi",
        roleLabel: "Admin",
        onExit: () => {},
      })
    );
    expect(impersonation).toContain("Ust. Ahmad Fauzi (Admin)");
    expect(impersonation).toContain("Keluar Impersonasi");

    const conflict = renderToStaticMarkup(
      h(SettingsConflictBanner, { onReload: () => {} })
    );
    expect(conflict).toContain("Data telah diubah admin lain");
    expect(conflict).toContain("Muat Data Terbaru");
  });

  it("renders skeleton loaders strictly with Skeleton blocks (no Loader2 spinner)", () => {
    const hub = renderToStaticMarkup(h(SettingsHubSkeleton));
    expect(hub).toContain('data-slot="skeleton"');
    expect(hub).not.toContain("animate-spin");

    const detail = renderToStaticMarkup(
      h(SettingsDetailSkeleton, { showSubNav: true, fieldCount: 3 })
    );
    expect(detail).toContain('data-slot="skeleton"');
    expect(detail).not.toContain("animate-spin");
  });

  it("renders SettingsHeader, SettingsEmptyState, and ThemeSegmentedControl with a11y attributes", () => {
    const header = renderToStaticMarkup(
      h(SettingsHeader, {
        title: "Pengaturan",
        subtitle: "Kelola konfigurasi lembaga Anda.",
        searchQuery: "",
        onSearchChange: () => {},
        onClearSearch: () => {},
        showSearch: true,
        showAuditLog: true,
        onAuditLogClick: () => {},
      })
    );
    expect(header).toContain("max-w-[65ch]");
    expect(header).toContain("Audit Log");

    const empty = renderToStaticMarkup(
      h(SettingsEmptyState, { onReset: () => {} })
    );
    expect(empty).toContain("Pengaturan Tidak Ditemukan");
    expect(empty).toContain("shadow-sm");

    const segmented = renderToStaticMarkup(h(ThemeSegmentedControl));
    expect(segmented).toContain('role="radiogroup"');
    expect(segmented).toContain('role="radio"');
    expect(segmented).toContain('tabindex="0"');
  });
});
