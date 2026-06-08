// Static presentation metadata ported from the prototype's data.js (window.RELAY).
// Dynamic data (campaigns, connections, metrics, capability matrix) comes from the backend.

export interface PlatformMeta {
  id: string;
  name: string;
  sub: string;
  glyph: string;
  color: string;
  bg?: string;
  fg?: string;
  tier: number;
  surfaces: string[];
}

export const PLATFORMS: Record<string, PlatformMeta> = {
  meta: { id: "meta", name: "Meta", sub: "FB · IG · Messenger · WA", glyph: "M", color: "#0866FF", tier: 1, surfaces: ["Facebook", "Instagram", "Messenger", "WhatsApp", "Audience Net"] },
  google: { id: "google", name: "Google Ads", sub: "Search · PMax · YouTube", glyph: "G", color: "#1A73E8", tier: 1, surfaces: ["Search", "Display", "YouTube", "Gmail", "Demand Gen", "Performance Max"] },
  tiktok: { id: "tiktok", name: "TikTok", sub: "In-feed · TopView", glyph: "T", color: "#111014", tier: 1, surfaces: ["In-Feed", "TopView", "Spark Ads"] },
  linkedin: { id: "linkedin", name: "LinkedIn", sub: "Sponsored · Lead Gen", glyph: "in", color: "#0A66C2", tier: 2, surfaces: ["Sponsored Content", "Message Ads", "Lead Gen"] },
  x: { id: "x", name: "X", sub: "Promoted posts", glyph: "X", color: "#16161A", tier: 2, surfaces: ["Promoted Ads", "Takeover"] },
  snap: { id: "snap", name: "Snapchat", sub: "Snap Ads · AR", glyph: "S", color: "#111014", bg: "#FFFC00", fg: "#111", tier: 2, surfaces: ["Snap Ads", "Story Ads", "AR Lens"] },
  pinterest: { id: "pinterest", name: "Pinterest", sub: "Pins · Idea ads", glyph: "P", color: "#E60023", tier: 2, surfaces: ["Standard Pin", "Idea Ads", "Shopping"] },
  microsoft: { id: "microsoft", name: "Microsoft", sub: "Bing · Audience", glyph: "b", color: "#0A7BC2", tier: 2, surfaces: ["Bing Search", "Audience Network"] },
  amazon: { id: "amazon", name: "Amazon Ads", sub: "Sponsored · DSP", glyph: "a", color: "#E8861B", tier: 2, surfaces: ["Sponsored Products", "Sponsored Brands", "DSP"] },
  reddit: { id: "reddit", name: "Reddit", sub: "Promoted posts", glyph: "r", color: "#FF4500", tier: 2, surfaces: ["Promoted Post", "Takeover"] },
};

/** Backend Platform enum (UPPER) → registry key (lower). */
export function platformKey(p: string): string {
  return p.toLowerCase();
}

export interface ObjectiveMeta {
  id: string;
  name: string;
  desc: string;
  icon: string;
}

export const OBJECTIVES: ObjectiveMeta[] = [
  { id: "AWARENESS", name: "Awareness", desc: "Maximize reach & impressions", icon: "eye" },
  { id: "TRAFFIC", name: "Traffic", desc: "Drive visits to a destination", icon: "arrow" },
  { id: "LEADS", name: "Leads", desc: "Collect contact details", icon: "form" },
  { id: "APP_PROMOTION", name: "App installs", desc: "Get installs & app events", icon: "phone" },
  { id: "SALES", name: "Sales", desc: "Conversions & purchases", icon: "cart" },
  { id: "CALLS", name: "Calls", desc: "Get phone calls", icon: "call" },
  { id: "ENGAGEMENT", name: "Engagement", desc: "Start conversations", icon: "chat" },
];

export const GRADS: Record<string, string> = {
  "gradient-amber": "linear-gradient(135deg,#F59E0B,#B45309 70%,#7C2D12)",
  "gradient-cyan": "linear-gradient(135deg,#22D3EE,#0E7490 70%,#155E75)",
  "gradient-violet": "linear-gradient(135deg,#A78BFA,#6D28D9 70%,#4C1D95)",
  "gradient-rose": "linear-gradient(135deg,#FB7185,#BE123C 70%,#881337)",
  "gradient-indigo": "linear-gradient(135deg,#818CF8,#4338CA 70%,#312E81)",
};

export const RATIOS = [
  { id: "1:1", label: "Square", w: 1, h: 1, where: "Feed" },
  { id: "4:5", label: "Portrait", w: 4, h: 5, where: "IG/FB Feed" },
  { id: "9:16", label: "Vertical", w: 9, h: 16, where: "Stories/Reels" },
  { id: "16:9", label: "Landscape", w: 16, h: 9, where: "YouTube/Display" },
  { id: "2:3", label: "Tall", w: 2, h: 3, where: "Pinterest" },
];

export const fmt = {
  money: (n: number) =>
    "$" + (n ?? 0).toLocaleString("en-US", { maximumFractionDigits: n < 100 ? 2 : 0 }),
  num: (n: number) =>
    n >= 1_000_000
      ? (n / 1_000_000).toFixed(1) + "M"
      : n >= 1000
        ? (n / 1000).toFixed(n < 10000 ? 1 : 0) + "K"
        : (n ?? 0).toLocaleString(),
  pct: (n: number) => (n > 0 ? "+" : "") + n.toFixed(1) + "%",
};
