// Mirrors the backend DTOs (tech-design.html §05/§08).

export type Platform = "META" | "GOOGLE" | "TIKTOK" | "LINKEDIN" | "PINTEREST" | "SNAP" | "REDDIT";

export type Objective =
  | "AWARENESS"
  | "TRAFFIC"
  | "ENGAGEMENT"
  | "LEADS"
  | "APP_PROMOTION"
  | "SALES"
  | "CALLS";

export interface VerificationView {
  kind: string;
  status: "pass" | "warn" | "fail";
  detail: string;
}

export interface ConnectionView {
  id: string;
  authorizationId: string | null;
  platform: Platform;
  accountName: string;
  externalAccountId: string | null;
  status: "connected" | "degraded" | "disconnected";
  currency: string | null;
  timezoneName: string | null;
  healthDetail: string | null;
  lastSyncedAt: string | null;
  defaultPageId: string | null;
  defaultInstagramAccountId: string | null;
  defaultPixelId: string | null;
  checks: VerificationView[];
}

export interface DeploymentView {
  id: string;
  connectionId: string;
  platform: Platform;
  status: string;
  extCampaignId: string | null;
  extAdsetId: string | null;
  extCreativeId: string | null;
  extAdId: string | null;
}

export interface MetaAssetView {
  id: string;
  authorizationId: string;
  connectionId: string | null;
  type: "AD_ACCOUNT" | "PAGE" | "INSTAGRAM_ACCOUNT" | "PIXEL" | "CUSTOM_AUDIENCE" | string;
  externalId: string;
  name: string;
  metadata: Record<string, unknown>;
  selected: boolean;
}

export interface MetaTargetingOption {
  id: string;
  name: string;
  type: string;
  metadata: Record<string, unknown>;
}

export interface CreativeView {
  id: string;
  name: string;
  kind: "IMAGE" | "VIDEO" | "CAROUSEL";
  originalName: string | null;
  contentType: string | null;
  sizeBytes: number | null;
  status: string;
  headline: string | null;
  body: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface MetaCampaignConfig {
  connectionId: string;
  creativeId: string | null;
  pageId: string | null;
  instagramAccountId: string | null;
  pixelId: string | null;
  conversionEvent: string | null;
  callToAction: string | null;
  placements: string[];
  specialAdCategories: string[];
  nativeTargeting: Record<string, unknown>;
  nativeConfig: Record<string, unknown>;
}

export interface CampaignSummary {
  id: string;
  name: string;
  objective: Objective;
  status: string;
  budgetAmount: number;
  budgetMode: string;
  platformCount: number;
  platforms: Platform[];
  source: string;
  editable: boolean;
  currency: string | null;
  externalStatus: string | null;
}

export interface CampaignDetail {
  id: string;
  name: string;
  objective: Objective;
  status: string;
  destination: Record<string, unknown>;
  budgetMode: string;
  budgetAmount: number;
  split: string;
  allOrNothing: boolean;
  geo: string[];
  ageMin: number | null;
  ageMax: number | null;
  audiences: string[];
  interests: string[];
  deployments: DeploymentView[];
  source: string;
  editable: boolean;
  externalId: string | null;
  currency: string | null;
  externalStatus: string | null;
  lastSyncedAt: string | null;
  metaConfig: MetaCampaignConfig | null;
}

export interface FindingView {
  platform: Platform;
  ruleCode: string;
  severity: "PASS" | "WARN" | "BLOCK";
  message: string;
}

export interface LaunchResponse {
  workflowId: string;
  deployments: DeploymentView[];
  stream: string;
}

export interface MetricRollup {
  platform: string;
  currency: string;
  impressions: number;
  clicks: number;
  spend: number;
  conversions: number;
  revenue: number;
}

export interface DashboardStats {
  campaigns: number;
  liveDeployments: number;
  connectionsConnected: number;
  connectionsTotal: number;
  spend: number;
  conversions: number;
  revenue: number;
}

export interface IntentResponse {
  objective: Objective;
  destination: Record<string, unknown>;
  geo: string[];
  headline: string;
  body: string;
}

export type CapabilityMatrix = Record<Platform, Objective[]>;
