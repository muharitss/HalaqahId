import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  SUPERADMIN_NAV_GROUPS,
  SUPERADMIN_NAV_ITEMS,
  WA_GATEWAY_PROVIDERS,
  buildDirtySettingsPayload,
  getDirtyFormTabs,
  getDirtySettingKeys,
  getDirtyTabLabels,
  getRedirectStatusMeta,
  isOpenAiConfigured,
  isSmtpConfigured,
  isWaGatewayConfigured,
  normalizeWaProviderValue,
  resolveSuperadminTab,
  validateRedirectInput,
  validateSuperadminSettings,
} from "../utils/superadmin-settings.utils";
import { IntegrasiSettingsCard } from "../components/IntegrasiSettingsCard";
import { LandingSectionsCard } from "../components/LandingSectionsCard";
import { RedirectsCard } from "../components/RedirectsCard";
import { SeoSettingsCard } from "../components/SeoSettingsCard";
import { SuperadminSettingsSkeleton } from "../components/SuperadminSettingsSkeleton";

const mockUseSuperadminSettings = vi.fn();
const mockUseOnlineStatus = vi.fn(() => true);
const mockUseUnsavedChangesGuard = vi.fn(() => ({
  isDialogOpen: false,
  pendingTab: null,
  requestTabChange: vi.fn(),
  cancelLeave: vi.fn(),
  confirmDiscard: vi.fn(),
  confirmSaveAndProceed: vi.fn(),
}));

vi.mock("../hooks/useSuperadminSettings", () => ({
  useSuperadminSettings: () => mockUseSuperadminSettings(),
}));

vi.mock("../../../hooks/useOnlineStatus", () => ({
  useOnlineStatus: () => mockUseOnlineStatus(),
}));

vi.mock("../../../hooks/useUnsavedChangesGuard", () => ({
  useUnsavedChangesGuard: () => mockUseUnsavedChangesGuard(),
}));

import SuperadminSettingsPage from "../../../pages/SuperadminSettingsPage";

function makeBaseHookState(overrides: Record<string, unknown> = {}) {
  return {
    navigate: vi.fn(),
    initialFormData: {
      app_name: "HalaqahId",
      registration_policy: "OPEN",
      maintenance_mode: "false",
      openai_api_key: "••••••••",
      openai_model: "gpt-4o-mini",
      openai_token_budget_per_school: "100000",
      wa_gateway_provider: "fonnte",
      wa_gateway_key: "••••••••",
      smtp_host: "smtp-relay.brevo.com",
      smtp_port: "587",
      smtp_user: "noreply@halaqah.id",
      smtp_password: "••••••••",
      jwt_expiry_minutes: "60",
      trash_retention_days: "30",
    },
    formData: {
      app_name: "HalaqahId",
      registration_policy: "OPEN",
      maintenance_mode: "false",
      openai_api_key: "••••••••",
      openai_model: "gpt-4o-mini",
      openai_token_budget_per_school: "100000",
      wa_gateway_provider: "fonnte",
      wa_gateway_key: "••••••••",
      smtp_host: "smtp-relay.brevo.com",
      smtp_port: "587",
      smtp_user: "noreply@halaqah.id",
      smtp_password: "••••••••",
      jwt_expiry_minutes: "60",
      trash_retention_days: "30",
    },
    formErrors: {},
    dirtyKeys: [],
    dirtyTabs: [],
    isDirty: false,
    loading: false,
    saving: false,
    showOpenaiKey: false,
    setShowOpenaiKey: vi.fn(),
    showWaKey: false,
    setShowWaKey: vi.fn(),
    showSmtpPassword: false,
    setShowSmtpPassword: vi.fn(),
    redirects: [
      {
        id_redirect: 1,
        from_path: "/blog-lama",
        to_path: "/blog",
        status_code: 301,
      },
      {
        id_redirect: 2,
        from_path: "/daftar",
        to_path: "/register-tenant",
        status_code: 302,
      },
    ],
    fromPath: "",
    setFromPath: vi.fn(),
    toPath: "",
    setToPath: vi.fn(),
    statusCode: "301",
    setStatusCode: vi.fn(),
    editingRedirectId: null,
    setEditingRedirectId: vi.fn(),
    savingRedirect: false,
    landingSections: [
      {
        id_section: 1,
        section_key: "hero",
        title: "Kelola Tahfidz Lebih Tenang",
        subtitle: "Platform manajemen tahfidz modern",
        order: 1,
        is_active: true,
      },
    ],
    editingSectionKey: null,
    setEditingSectionKey: vi.fn(),
    savingSection: false,
    togglingSectionKey: null,
    sectTitle: "",
    setSectTitle: vi.fn(),
    sectSubtitle: "",
    setSectSubtitle: vi.fn(),
    sectOrder: "0",
    setSectOrder: vi.fn(),
    sectActive: true,
    setSectActive: vi.fn(),
    handleInputChange: vi.fn(),
    handleDiscardChanges: vi.fn(),
    saveSettings: vi.fn().mockResolvedValue(true),
    handleSubmit: vi.fn(),
    handleSaveRedirect: vi.fn(),
    handleDeleteRedirect: vi.fn(),
    handleEditRedirectClick: vi.fn(),
    handleSaveSection: vi.fn(),
    handleEditSection: vi.fn(),
    handleToggleSectionActive: vi.fn(),
    ...overrides,
  };
}

describe("Superadmin Settings (Fase 5A)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseOnlineStatus.mockReturnValue(true);
    mockUseSuperadminSettings.mockReturnValue(makeBaseHookState());
  });

  describe("Grouped sub-nav & ?tab=... resolution", () => {
    it("defines exactly 2 grouped sub-nav sections matching FigCraft 18–19", () => {
      expect(SUPERADMIN_NAV_GROUPS).toHaveLength(2);
      expect(SUPERADMIN_NAV_GROUPS[0].label).toBe("Sistem Global");
      expect(SUPERADMIN_NAV_GROUPS[0].items.map((i) => [i.id, i.label])).toEqual([
        ["platform", "Umum & Registrasi"],
        ["integrasi", "Integrasi API"],
        ["keamanan", "Keamanan Global"],
      ]);

      expect(SUPERADMIN_NAV_GROUPS[1].label).toBe("Pemasaran & SEO");
      expect(SUPERADMIN_NAV_GROUPS[1].items.map((i) => [i.id, i.label])).toEqual([
        ["seo", "SEO & Meta Tags"],
        ["redirects", "Redirect URL"],
        ["landing", "Landing Page CMS"],
        ["testimoni", "Testimoni Lembaga"],
      ]);
      expect(SUPERADMIN_NAV_ITEMS).toHaveLength(7);
    });

    it("resolves all 7 existing deep-link tab slugs and safely falls back to platform", () => {
      for (const tab of [
        "platform",
        "integrasi",
        "keamanan",
        "seo",
        "redirects",
        "landing",
        "testimoni",
      ]) {
        expect(resolveSuperadminTab(tab)).toBe(tab);
      }

      expect(resolveSuperadminTab(null)).toBe("platform");
      expect(resolveSuperadminTab("")).toBe("platform");
      expect(resolveSuperadminTab("unknown-tab")).toBe("platform");
    });
  });

  describe("Dirty-state tracking, partial payload hygiene, and validation", () => {
    it("tracks dirty keys per tab and omits untouched secret keys from payload", () => {
      const initial = {
        app_name: "HalaqahId",
        openai_api_key: "••••••••",
        wa_gateway_key: "••••••••",
        smtp_password: "••••••••",
        jwt_expiry_minutes: "60",
      };
      const edited = {
        ...initial,
        app_name: "HalaqahId Pro",
        jwt_expiry_minutes: "120",
      };

      const dirtyKeys = getDirtySettingKeys(edited, initial);
      expect(dirtyKeys.sort()).toEqual(["app_name", "jwt_expiry_minutes"]);

      const dirtyTabs = getDirtyFormTabs(dirtyKeys);
      expect(dirtyTabs).toEqual(["platform", "keamanan"]);
      expect(getDirtyTabLabels(dirtyTabs)).toEqual([
        "Umum & Registrasi",
        "Keamanan Global",
      ]);

      const payload = buildDirtySettingsPayload(edited, dirtyKeys);
      expect(payload).toEqual({
        app_name: "HalaqahId Pro",
        jwt_expiry_minutes: "120",
      });
      expect(payload.openai_api_key).toBeUndefined();
      expect(payload.wa_gateway_key).toBeUndefined();
      expect(payload.smtp_password).toBeUndefined();
    });

    it("validates settings aligned with backend constraints", () => {
      const errors = validateSuperadminSettings(
        {
          app_name: "   ",
          wa_gateway_provider: "unknown-gw",
          jwt_expiry_minutes: "2",
          trash_retention_days: "0",
          smtp_port: "99999",
          openai_token_budget_per_school: "-1",
          seo_analytics_id: "INVALID",
          seo_canonical: "javascript:alert(1)",
          seo_logo: "//evil.com/logo.png",
          seo_organization_schema: "[]",
          seo_social_links: '["ftp://bad.example"]',
        },
        [
          "app_name",
          "wa_gateway_provider",
          "jwt_expiry_minutes",
          "trash_retention_days",
          "smtp_port",
          "openai_token_budget_per_school",
          "seo_analytics_id",
          "seo_canonical",
          "seo_logo",
          "seo_organization_schema",
          "seo_social_links",
        ]
      );

      expect(Object.keys(errors).sort()).toEqual(
        [
          "app_name",
          "jwt_expiry_minutes",
          "openai_token_budget_per_school",
          "seo_analytics_id",
          "seo_canonical",
          "seo_logo",
          "seo_organization_schema",
          "seo_social_links",
          "smtp_port",
          "trash_retention_days",
          "wa_gateway_provider",
        ].sort()
      );
    });

    it("validates redirect paths against open redirects and loops", () => {
      expect(validateRedirectInput("/blog-lama", "/blog")).toBeNull();
      expect(validateRedirectInput("blog-lama", "/blog")).toBeTruthy();
      expect(validateRedirectInput("/old", "//evil.com")).toBeTruthy();
      expect(validateRedirectInput("/old", "javascript:alert(1)")).toBeTruthy();
      expect(validateRedirectInput("/same/", "/same")).toBeTruthy();
      expect(getRedirectStatusMeta(301)).toEqual({
        label: "301 Permanen",
        isPermanent: true,
      });
      expect(getRedirectStatusMeta(302)).toEqual({
        label: "302 Sementara",
        isPermanent: false,
      });
    });
  });

  describe("WA Gateway providers & connected status detection", () => {
    it("exposes exact 4 WA providers and normalizes legacy meta value", () => {
      expect(WA_GATEWAY_PROVIDERS.map((p) => p.label)).toEqual([
        "Fonnte",
        "Wablas",
        "Meta Cloud API",
        "Console Dev",
      ]);

      expect(normalizeWaProviderValue("fonnte")).toBe("fonnte");
      expect(normalizeWaProviderValue(" Wablas ")).toBe("wablas");
      expect(normalizeWaProviderValue("meta-cloud")).toBe("meta-cloud");
      expect(normalizeWaProviderValue("meta")).toBe("meta-cloud");
      expect(normalizeWaProviderValue("console-dev")).toBe("console-dev");
      expect(normalizeWaProviderValue("random-provider")).toBe("");
    });

    it("detects configured integrations including console-dev without API key", () => {
      expect(isOpenAiConfigured({ openai_api_key: "••••••••" })).toBe(true);
      expect(isOpenAiConfigured({ openai_api_key: "  " })).toBe(false);

      expect(
        isWaGatewayConfigured({
          wa_gateway_provider: "fonnte",
          wa_gateway_key: "••••••••",
        })
      ).toBe(true);
      expect(
        isWaGatewayConfigured({
          wa_gateway_provider: "fonnte",
          wa_gateway_key: "",
        })
      ).toBe(false);
      expect(
        isWaGatewayConfigured({
          wa_gateway_provider: "console-dev",
          wa_gateway_key: "",
        })
      ).toBe(true);

      expect(
        isSmtpConfigured({
          smtp_host: "smtp-relay.brevo.com",
          smtp_user: "noreply@halaqah.id",
        })
      ).toBe(true);
      expect(isSmtpConfigured({ smtp_host: "smtp-relay.brevo.com" })).toBe(false);
    });
  });

  describe("Component SSR rendering & accessibility assertions", () => {
    it("renders IntegrasiSettingsCard with WA Select, Terhubung badges, password defaults, and keyboard-accessible toggles", () => {
      const configuredHtml = renderToStaticMarkup(
        React.createElement(IntegrasiSettingsCard, {
          formData: {
            openai_api_key: "••••••••",
            openai_model: "gpt-4o-mini",
            openai_token_budget_per_school: "100000",
            wa_gateway_provider: "fonnte",
            wa_gateway_key: "••••••••",
            smtp_host: "smtp-relay.brevo.com",
            smtp_port: "587",
            smtp_user: "user@example.com",
            smtp_password: "••••••••",
          },
          saving: false,
          showOpenaiKey: false,
          setShowOpenaiKey: vi.fn(),
          showWaKey: false,
          setShowWaKey: vi.fn(),
          showSmtpPassword: false,
          setShowSmtpPassword: vi.fn(),
          handleInputChange: vi.fn(),
          handleSubmit: vi.fn(),
        })
      );

      // Select trigger (button combobox) instead of free-text input
      expect(configuredHtml).toContain('role="combobox"');
      expect(configuredHtml).toContain('id="wa_gateway_provider"');
      expect(configuredHtml).not.toMatch(/<input[^>]*id="wa_gateway_provider"/);
      expect(configuredHtml).toContain("Fonnte");

      // Terhubung badges rendered for all 3 configured integrations
      const terhubungCount = (configuredHtml.match(/Terhubung/g) || []).length;
      expect(terhubungCount).toBe(3);

      // Secret toggle buttons have clear aria-label and NO tabindex="-1"
      expect(configuredHtml).toContain('aria-label="Tampilkan API Key OpenAI"');
      expect(configuredHtml).toContain('aria-label="Tampilkan WhatsApp API Key"');
      expect(configuredHtml).toContain('aria-label="Tampilkan SMTP Password"');
      expect(configuredHtml).not.toMatch(/<button[^>]*tabindex="-1"/i);

      // Secret inputs default to password type
      expect(configuredHtml).toMatch(/id="openai_api_key"[^>]*type="password"|type="password"[^>]*id="openai_api_key"/);
      expect(configuredHtml).toMatch(/id="wa_gateway_key"[^>]*type="password"|type="password"[^>]*id="wa_gateway_key"/);
      expect(configuredHtml).toMatch(/id="smtp_password"[^>]*type="password"|type="password"[^>]*id="smtp_password"/);

      const unconfiguredHtml = renderToStaticMarkup(
        React.createElement(IntegrasiSettingsCard, {
          formData: {},
          saving: false,
          showOpenaiKey: false,
          setShowOpenaiKey: vi.fn(),
          showWaKey: false,
          setShowWaKey: vi.fn(),
          showSmtpPassword: false,
          setShowSmtpPassword: vi.fn(),
          handleInputChange: vi.fn(),
          handleSubmit: vi.fn(),
        })
      );
      expect(unconfiguredHtml).not.toContain(">Terhubung<");
      expect(unconfiguredHtml).toContain("Belum terkonfigurasi");
    });

    it("renders SeoSettingsCard with shadcn Textarea and no hardcoded bg-white dark:bg-slate-900", () => {
      const html = renderToStaticMarkup(
        React.createElement(SeoSettingsCard, {
          formData: {
            seo_site_title: "HalaqahId",
            seo_default_description: "Deskripsi SEO",
            seo_robots: "User-agent: *",
            seo_organization_schema: "{}",
            seo_social_links: "[]",
          },
          saving: false,
          handleInputChange: vi.fn(),
          handleSubmit: vi.fn(),
        })
      );

      const textareaMatches = html.match(/data-slot="textarea"/g) || [];
      expect(textareaMatches).toHaveLength(4);
      expect(html).not.toContain("bg-white dark:bg-slate-900");
    });

    it("renders RedirectsCard and LandingSectionsCard using shadcn Table and Badge without 9px uppercase tables", () => {
      const redirectsHtml = renderToStaticMarkup(
        React.createElement(RedirectsCard, {
          redirects: [
            {
              id_redirect: 1,
              from_path: "/blog-lama",
              to_path: "/blog",
              status_code: 301,
            },
          ],
          fromPath: "",
          setFromPath: vi.fn(),
          toPath: "",
          setToPath: vi.fn(),
          statusCode: "301",
          setStatusCode: vi.fn(),
          editingRedirectId: null,
          setEditingRedirectId: vi.fn(),
          savingRedirect: false,
          handleSaveRedirect: vi.fn(),
          handleEditRedirectClick: vi.fn(),
          handleDeleteRedirect: vi.fn(),
        })
      );

      expect(redirectsHtml).toContain('data-slot="table"');
      expect(redirectsHtml).toContain('data-slot="badge"');
      expect(redirectsHtml).toContain("301 Permanen");
      expect(redirectsHtml).not.toContain("text-[9px]");
      expect(redirectsHtml).not.toContain("font-black");

      const landingHtml = renderToStaticMarkup(
        React.createElement(LandingSectionsCard, {
          landingSections: [
            {
              id_section: 1,
              section_key: "hero",
              title: "Hero Banner",
              order: 1,
              is_active: true,
            },
          ],
          editingSectionKey: null,
          setEditingSectionKey: vi.fn(),
          savingSection: false,
          sectTitle: "",
          setSectTitle: vi.fn(),
          sectSubtitle: "",
          setSectSubtitle: vi.fn(),
          sectOrder: "0",
          setSectOrder: vi.fn(),
          sectActive: true,
          setSectActive: vi.fn(),
          handleSaveSection: vi.fn(),
          handleEditSection: vi.fn(),
          handleToggleSectionActive: vi.fn(),
        })
      );

      expect(landingHtml).toContain('data-slot="table"');
      expect(landingHtml).toContain('data-slot="badge"');
      expect(landingHtml).toContain('role="switch"');
      expect(landingHtml).not.toContain("text-[9px]");
      expect(landingHtml).not.toContain("font-black");
    });

    it("renders SuperadminSettingsSkeleton without spinners", () => {
      const html = renderToStaticMarkup(
        React.createElement(SuperadminSettingsSkeleton)
      );
      expect(html).toContain("animate-pulse");
      expect(html).not.toContain("animate-spin");
    });

    it("renders SuperadminSettingsPage with grouped sub-nav, ?tab=integrasi active state, skeleton loading, and dirty bar", () => {
      const integrasiPageHtml = renderToStaticMarkup(
        React.createElement(
          MemoryRouter,
          { initialEntries: ["/superadmin/settings/platform?tab=integrasi"] },
          React.createElement(SuperadminSettingsPage)
        )
      );

      expect(integrasiPageHtml).toContain("Sistem Global");
      expect(integrasiPageHtml).toContain("Pemasaran &amp; SEO");
      expect(integrasiPageHtml).toContain("Umum &amp; Registrasi");
      expect(integrasiPageHtml).toContain("Integrasi API");
      expect(integrasiPageHtml).toContain("Keamanan Global");
      expect(integrasiPageHtml).toContain("SEO &amp; Meta Tags");
      expect(integrasiPageHtml).toContain("Redirect URL");
      expect(integrasiPageHtml).toContain("Landing Page CMS");
      expect(integrasiPageHtml).toContain("Testimoni Lembaga");
      expect(integrasiPageHtml).toContain('aria-current="page"');
      expect(integrasiPageHtml).toContain("Integrasi &amp; API Eksternal");
      expect(integrasiPageHtml).not.toContain("animate-spin");

      // Dirty state shows UnsavedChangesBar
      mockUseSuperadminSettings.mockReturnValue(
        makeBaseHookState({
          isDirty: true,
          dirtyKeys: ["app_name"],
          dirtyTabs: ["platform"],
        })
      );
      const dirtyHtml = renderToStaticMarkup(
        React.createElement(
          MemoryRouter,
          { initialEntries: ["/superadmin/settings/platform?tab=platform"] },
          React.createElement(SuperadminSettingsPage)
        )
      );
      expect(dirtyHtml).toContain("Perubahan belum disimpan");
      expect(dirtyHtml).toContain("Simpan Perubahan");

      // Loading state shows skeleton instead of Loader2 spinner
      mockUseSuperadminSettings.mockReturnValue(makeBaseHookState({ loading: true }));
      const loadingHtml = renderToStaticMarkup(
        React.createElement(
          MemoryRouter,
          { initialEntries: ["/superadmin/settings/platform"] },
          React.createElement(SuperadminSettingsPage)
        )
      );
      expect(loadingHtml).toContain("animate-pulse");
      expect(loadingHtml).not.toContain("animate-spin");
    });
  });
});
