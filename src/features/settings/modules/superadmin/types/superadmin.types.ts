export interface LandingSection {
  id_section: number;
  section_key: string;
  title?: string;
  subtitle?: string;
  content?: unknown;
  order: number;
  is_active: boolean;
}

export interface RedirectRule {
  id_redirect: number;
  from_path: string;
  to_path: string;
  status_code: number;
}

export type SuperadminTabId =
  | "platform"
  | "integrasi"
  | "keamanan"
  | "seo"
  | "redirects"
  | "landing"
  | "testimoni";

export type SuperadminFormTabId =
  | "platform"
  | "integrasi"
  | "keamanan"
  | "seo";

export type SuperadminNavGroupId = "sistem-global" | "pemasaran-seo";

export interface SuperadminNavItem {
  id: SuperadminTabId;
  label: string;
  group: SuperadminNavGroupId;
}

export interface SuperadminNavGroup {
  id: SuperadminNavGroupId;
  label: string;
  items: SuperadminNavItem[];
}

export type WaGatewayProviderValue =
  | "fonnte"
  | "wablas"
  | "meta-cloud"
  | "console-dev";

export interface WaGatewayProviderOption {
  value: WaGatewayProviderValue;
  label: string;
  description: string;
}

export type SuperadminFormErrors = Record<string, string>;
