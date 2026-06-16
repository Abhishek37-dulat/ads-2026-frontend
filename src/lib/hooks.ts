"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "./api";
import type {
  CampaignDetail,
  CampaignSummary,
  CapabilityMatrix,
  ConnectionView,
  DashboardStats,
  MetricRollup,
  CreativeView,
} from "./types";

export const useDashboard = () =>
  useQuery({ queryKey: ["dashboard"], queryFn: () => api.get<DashboardStats>("/v1/dashboard") });

export const useCampaigns = () =>
  useQuery({ queryKey: ["campaigns"], queryFn: () => api.get<CampaignSummary[]>("/v1/campaigns") });

export const useCampaign = (id: string) =>
  useQuery({
    queryKey: ["campaign", id],
    queryFn: () => api.get<CampaignDetail>(`/v1/campaigns/${id}`),
    enabled: !!id,
  });

export const useConnections = () =>
  useQuery({
    queryKey: ["connections"],
    queryFn: () => api.get<ConnectionView[]>("/v1/connections"),
  });

export const useCapabilities = () =>
  useQuery({
    queryKey: ["capabilities"],
    queryFn: () => api.get<CapabilityMatrix>("/v1/capabilities"),
  });

export const useCreatives = () =>
  useQuery({
    queryKey: ["creatives"],
    queryFn: () => api.get<CreativeView[]>("/v1/creatives"),
  });

export const useAnalytics = (campaignId?: string) =>
  useQuery({
    queryKey: ["analytics", campaignId ?? "all"],
    queryFn: () =>
      api.get<MetricRollup[]>(
        `/v1/analytics${campaignId ? `?campaignId=${campaignId}` : ""}`,
      ),
  });
