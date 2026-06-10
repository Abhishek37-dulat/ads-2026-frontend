"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Topbar } from "@/components/Topbar";
import { Icon } from "@/components/Icon";
import { PMark, PStack, Spark, StatusBadge } from "@/components/primitives";
import { useAnalytics, useCampaigns, useConnections, useDashboard } from "@/lib/hooks";
import { useSessionUser } from "@/lib/auth";
import { GRADS, fmt, platformKey } from "@/lib/registry";
import type { CampaignSummary } from "@/lib/types";

const OBJ_GRAD: Record<string, string> = {
  SALES: "gradient-amber",
  CALLS: "gradient-cyan",
  APP_PROMOTION: "gradient-violet",
  LEADS: "gradient-indigo",
  AWARENESS: "gradient-rose",
  TRAFFIC: "gradient-cyan",
  ENGAGEMENT: "gradient-violet",
};

const CONN_STATE: Record<string, { c: string; t: string }> = {
  connected: { c: "var(--go)", t: "Healthy" },
  degraded: { c: "var(--warn)", t: "Action needed" },
  disconnected: { c: "var(--ink-4)", t: "Disconnected" },
};

export default function HomePage() {
  const router = useRouter();
  const { data: stats } = useDashboard();
  const { data: campaigns } = useCampaigns();
  const { data: connections } = useConnections();
  const { data: analytics } = useAnalytics();
  const user = useSessionUser();

  const live = (campaigns ?? []).filter((c) => c.status === "live" || c.status === "launching");
  const needsAttn = (connections ?? []).filter((c) => c.status !== "connected");

  const totalImpr = (analytics ?? []).reduce((s, m) => s + m.impressions, 0);
  const totalClicks = (analytics ?? []).reduce((s, m) => s + m.clicks, 0);

  const statCards = [
    { label: "Spend", value: fmt.money(stats?.spend ?? 0), series: [12, 18, 15, 22, 19, 26, 24, 31, 28, 34, 30, 38], color: "var(--accent)", sub: "across all platforms" },
    { label: "Impressions", value: fmt.num(totalImpr), series: [20, 24, 22, 28, 26, 30, 29, 34, 33, 38, 36, 42], color: "#0E7490", sub: `${fmt.num(totalClicks)} clicks` },
    { label: "Conversions", value: fmt.num(stats?.conversions ?? 0), series: [14, 16, 15, 19, 18, 21, 20, 23, 24, 26, 25, 28], color: "var(--go)", sub: "last 30 days" },
    { label: "Revenue", value: fmt.money(stats?.revenue ?? 0), series: [8, 12, 11, 16, 14, 20, 19, 24, 23, 28, 27, 32], color: "#7C3AED", sub: `${stats?.liveDeployments ?? 0} live deployments` },
  ];

  return (
    <div className="content">
      <Topbar
        title="Command Center"
        sub={user?.workspaceName}
        actions={
          <Link className="btn btn-accent" href="/campaigns/new">
            <Icon name="rocket" size={16} /> New Campaign
          </Link>
        }
      />
      <div className="page">
        {/* hero + connection health */}
        <div className="fade-up" style={{ display: "grid", gridTemplateColumns: "1.55fr 1fr", gap: 18, marginBottom: 20 }}>
          <div className="card" style={{ padding: 0, overflow: "hidden", position: "relative", background: "var(--ink)", color: "#fff" }}>
            <HeroPattern />
            <div style={{ position: "relative", padding: "26px 28px" }}>
              <div className="eyebrow" style={{ color: "#C7C3F6" }}>
                <span className="live-dot" /> {live.length} campaigns live
              </div>
              <h2 style={{ fontSize: 26, color: "#fff", letterSpacing: "-.03em", maxWidth: 380, marginTop: 4 }}>
                Good morning, {user?.name?.split(" ")[0] ?? "there"}. Launch across every platform in 90 seconds.
              </h2>
              <p style={{ color: "rgba(255,255,255,.66)", marginTop: 10, fontSize: 14, maxWidth: 420 }}>
                Describe your goal in plain language — Relay maps it to objectives, resizes creative for every platform, and fans it out through one queue.
              </p>
              <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
                <Link className="btn btn-lg" style={{ background: "#fff", color: "var(--ink)" }} href="/campaigns/new">
                  <Icon name="wand" size={17} /> Start a campaign
                </Link>
                <Link className="btn btn-lg" style={{ background: "rgba(255,255,255,.12)", color: "#fff" }} href="/campaigns">
                  View all
                </Link>
              </div>
            </div>
          </div>

          <div className="card card-pad fade-up" style={{ animationDelay: ".05s" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
              <h3 style={{ fontSize: 15 }}>Connection health</h3>
              <Link className="tag" href="/connections" style={{ cursor: "pointer" }}>
                Manage →
              </Link>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
              {(connections ?? []).slice(0, 4).map((c) => {
                const st = CONN_STATE[c.status] ?? CONN_STATE.disconnected;
                return (
                  <div key={c.id} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <PMark id={platformKey(c.platform)} size="sm" />
                    <span style={{ fontWeight: 600, fontSize: 13 }}>{c.accountName}</span>
                    <span style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: st.c, fontWeight: 600 }}>
                      <span style={{ width: 7, height: 7, borderRadius: 99, background: st.c }} /> {st.t}
                    </span>
                  </div>
                );
              })}
            </div>
            {needsAttn.length > 0 && (
              <div style={{ marginTop: 14, padding: "10px 12px", background: "var(--warn-soft)", border: "1px solid var(--warn-line)", borderRadius: "var(--r-sm)", display: "flex", gap: 9, alignItems: "flex-start" }}>
                <Icon name="alert" size={15} style={{ color: "var(--warn)", flex: "0 0 15px", marginTop: 1 }} />
                <span style={{ fontSize: 12.5, color: "var(--warn)", fontWeight: 500 }}>
                  {needsAttn.length} connection{needsAttn.length > 1 ? "s" : ""} need attention before you can launch on them.
                </span>
              </div>
            )}
          </div>
        </div>

        {/* stat row */}
        <div className="stat-grid fade-up" style={{ gridTemplateColumns: "repeat(4,1fr)", animationDelay: ".08s", marginBottom: 22 }}>
          {statCards.map((s, i) => (
            <div key={i} className="stat">
              <div className="stat-label">{s.label}</div>
              <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 8 }}>
                <div>
                  <div className="stat-value">{s.value}</div>
                  <div className="stat-delta delta-flat">{s.sub}</div>
                </div>
                <Spark data={s.series} color={s.color} w={92} h={40} />
              </div>
            </div>
          ))}
        </div>

        {/* active campaigns + activity */}
        <div style={{ display: "grid", gridTemplateColumns: "1.7fr 1fr", gap: 18 }}>
          <div className="card fade-up" style={{ animationDelay: ".1s" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 20px 12px" }}>
              <h3 style={{ fontSize: 15 }}>Active campaigns</h3>
              <Link className="tag" href="/campaigns" style={{ cursor: "pointer" }}>
                All campaigns →
              </Link>
            </div>
            <hr className="divide" />
            {live.length === 0 && <div className="muted" style={{ padding: "20px", fontSize: 13 }}>No live campaigns yet.</div>}
            {live.map((c) => (
              <CampaignRow key={c.id} c={c} onClick={() => router.push(`/campaigns/${c.id}`)} />
            ))}
          </div>

          <div className="card card-pad fade-up" style={{ animationDelay: ".12s" }}>
            <h3 style={{ fontSize: 15, marginBottom: 14 }}>Launch activity</h3>
            <Activity />
          </div>
        </div>
      </div>
    </div>
  );
}

function CampaignRow({ c, onClick }: { c: CampaignSummary; onClick: () => void }) {
  return (
    <div
      onClick={onClick}
      style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 20px", borderBottom: "1px solid var(--line-2)", cursor: "pointer" }}
      onMouseEnter={(e) => (e.currentTarget.style.background = "var(--inset)")}
      onMouseLeave={(e) => (e.currentTarget.style.background = "")}
    >
      <div style={{ width: 42, height: 42, borderRadius: 10, background: GRADS[OBJ_GRAD[c.objective] ?? "gradient-amber"], flex: "0 0 42px" }} />
      <div style={{ minWidth: 0, flex: 1 }}>
        <div style={{ fontWeight: 600, fontSize: 13.5, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{c.name}</div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 4 }}>
          {c.platforms.length > 0 && <PStack ids={c.platforms.map(platformKey)} />}
          <span className="muted" style={{ fontSize: 12 }}>{c.objective}</span>
        </div>
      </div>
      <div style={{ textAlign: "right", minWidth: 80 }}>
        <div className="muted" style={{ fontSize: 11 }}>Budget</div>
        <div style={{ fontWeight: 700, fontFamily: "var(--font-display)" }}>{fmt.money(c.budgetAmount)}</div>
      </div>
      <StatusBadge status={c.status} />
    </div>
  );
}

function Activity() {
  const items = [
    { icon: "check", c: "var(--go)", bg: "var(--go-soft)", t: "Cold Brew Launch went live", s: "on Meta, Google, TikTok · 2m ago" },
    { icon: "sparkles", c: "var(--accent)", bg: "var(--accent-soft)", t: "AI resized 1 asset → 5 formats", s: "pour-shot-15s.mp4 · 12m ago" },
    { icon: "alert", c: "var(--warn)", bg: "var(--warn-soft)", t: "TikTok needs business verification", s: "connection health · 1h ago" },
    { icon: "shield", c: "var(--go)", bg: "var(--go-soft)", t: "Pre-flight passed: 0 policy flags", s: "Lumen Free Trial · 1h ago" },
    { icon: "clock", c: "var(--ink-3)", bg: "var(--surface-2)", t: "B2B Webinar paused", s: "budget cap reached · 2d ago" },
  ];
  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      {items.map((it, i) => (
        <div key={i} style={{ display: "flex", gap: 11, padding: "9px 0", borderBottom: i < items.length - 1 ? "1px solid var(--line-2)" : 0 }}>
          <div style={{ width: 28, height: 28, borderRadius: 8, background: it.bg, color: it.c, display: "grid", placeItems: "center", flex: "0 0 28px" }}>
            <Icon name={it.icon} size={15} />
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 500, lineHeight: 1.35 }}>{it.t}</div>
            <div className="muted" style={{ fontSize: 11.5, marginTop: 2 }}>{it.s}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

function HeroPattern() {
  return (
    <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0.5 }} preserveAspectRatio="xMidYMid slice" viewBox="0 0 600 260">
      <defs>
        <radialGradient id="hg" cx="78%" cy="30%" r="60%">
          <stop offset="0" stopColor="#4B3FE4" stopOpacity="0.55" />
          <stop offset="1" stopColor="#4B3FE4" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="600" height="260" fill="url(#hg)" />
      <g stroke="rgba(255,255,255,.10)" strokeWidth="1" fill="none">
        <circle cx="470" cy="90" r="3.2" fill="rgba(255,255,255,.5)" stroke="none" />
        {[[520, 40], [560, 90], [520, 140]].map((p, i) => (
          <g key={i}>
            <line x1="470" y1="90" x2={p[0]} y2={p[1]} />
            <circle cx={p[0]} cy={p[1]} r="2.4" fill="rgba(255,255,255,.4)" stroke="none" />
          </g>
        ))}
      </g>
    </svg>
  );
}
