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
  platform: Platform;
  accountName: string;
  status: "connected" | "degraded" | "disconnected";
  checks: VerificationView[];
}

export interface DeploymentView {
  id: string;
  platform: Platform;
  status: string;
  extCampaignId: string | null;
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
