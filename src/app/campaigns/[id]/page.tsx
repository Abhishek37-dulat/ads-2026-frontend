"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Topbar } from "@/components/Topbar";
import { Icon } from "@/components/Icon";
import { PMark, Spark, StatusBadge } from "@/components/primitives";
import { api } from "@/lib/api";
import { useAnalytics, useCampaign } from "@/lib/hooks";
import { useSessionUser } from "@/lib/auth";
import { GRADS, OBJECTIVES, fmt, platformKey } from "@/lib/registry";

const OBJ_GRAD: Record<string, string> = {
  SALES: "gradient-amber",
  CALLS: "gradient-cyan",
  APP_PROMOTION: "gradient-violet",
  LEADS: "gradient-indigo",
  AWARENESS: "gradient-rose",
  TRAFFIC: "gradient-cyan",
  ENGAGEMENT: "gradient-violet",
};

export default function CampaignDetailPage() {
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const { data: c, isLoading } = useCampaign(id);
  const { data: analytics } = useAnalytics(id);
  const [busy, setBusy] = useState(false);
  const user = useSessionUser();

  async function act(fn: () => Promise<unknown>) {
    setBusy(true);
    try {
      await fn();
      qc.invalidateQueries({ queryKey: ["campaign", id] });
      qc.invalidateQueries({ queryKey: ["analytics", id] });
    } finally {
      setBusy(false);
    }
  }

  if (isLoading || !c) {
    return (
      <div className="content">
        <Topbar title="Campaign" sub={user?.workspaceName} />
        <div className="page muted" style={{ fontSize: 13 }}>Loading…</div>
      </div>
    );
  }

  const obj = OBJECTIVES.find((o) => o.id === c.objective);
  const totals = (analytics ?? []).reduce(
    (a, m) => ({ spend: a.spend + m.spend, impr: a.impr + m.impressions, clicks: a.clicks + m.clicks, conv: a.conv + m.conversions }),
    { spend: 0, impr: 0, clicks: 0, conv: 0 },
  );
  const hasMetrics = (analytics ?? []).length > 0;
  const series = [12, 18, 14, 22, 19, 28, 24, 30, 27, 34, 31, 38];
  const money = (value: number) => `${c.currency || "USD"} ${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  return (
    <div className="content">
      <Topbar title="Campaigns" sub={c.name} />
      <div className="page">
        <Link href="/campaigns" className="tag" style={{ display: "inline-flex", alignItems: "center", gap: 5, marginBottom: 16 }}>
          <Icon name="chevL" size={13} /> All campaigns
        </Link>

        {/* header banner */}
        <div className="card" style={{ overflow: "hidden", marginBottom: 18 }}>
          <div style={{ height: 150, background: GRADS[OBJ_GRAD[c.objective] ?? "gradient-amber"], position: "relative", padding: 20, display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
            <div style={{ position: "absolute", top: 16, left: 20 }}>
              <StatusBadge status={c.status} />
            </div>
            <h2 style={{ color: "#fff", fontSize: 24, textShadow: "0 1px 8px rgba(0,0,0,.3)" }}>{c.name}</h2>
            <div className="mono" style={{ color: "rgba(255,255,255,.85)", fontSize: 12, marginTop: 4 }}>{c.id.slice(0, 8)} · {c.objective} · {c.source === "META_IMPORTED" ? "Imported from Meta" : "Created by Relay"}</div>
          </div>

          <div style={{ padding: 18, display: "flex", gap: 9 }}>
            {c.status === "live" || c.status === "launching" ? (
              <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => act(() => api.post(`/v1/campaigns/${id}/pause`))}>
                <Icon name="pause" size={14} /> Pause
              </button>
            ) : (
              c.deployments.some((deployment) => deployment.extCampaignId) ? <button className="btn btn-accent btn-sm" disabled={busy} onClick={() => act(() => api.post(`/v1/campaigns/${id}/resume`))}><Icon name="play" size={14} /> Activate</button> : <Link className="btn btn-accent btn-sm" href="/campaigns/new"><Icon name="rocket" size={14} /> Publish</Link>
            )}
            <button className="btn btn-ghost btn-sm" style={{ marginLeft: "auto" }}>
              <Icon name="dots" size={16} />
            </button>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1.6fr 1fr", gap: 18 }}>
          <div>
            {!c.editable && <div className="card card-pad" style={{ marginBottom: 16, color: "var(--warn)" }}>This imported campaign uses a Meta-native structure Relay does not safely edit. You can still pause, resume, sync, and open it in Meta Ads Manager.</div>}
            {/* metrics */}
            {hasMetrics ? (
              <>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 10, marginBottom: 16 }}>
                  {([["Spend", money(totals.spend)], ["Impr.", fmt.num(totals.impr)], ["Clicks", fmt.num(totals.clicks)], ["Conv.", String(totals.conv)]] as [string, string][]).map(([l, v]) => (
                    <div key={l} className="card" style={{ padding: "11px 13px" }}>
                      <div className="muted" style={{ fontSize: 11 }}>{l}</div>
                      <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 19, marginTop: 3 }}>{v}</div>
                    </div>
                  ))}
                </div>
                <div className="card card-pad" style={{ marginBottom: 16 }}>
                  <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 12 }}>Performance trend</div>
                  <Spark data={series} color="var(--accent)" w={560} h={70} />
                </div>
              </>
            ) : (
              <div className="card card-pad" style={{ marginBottom: 16, textAlign: "center", color: "var(--ink-3)" }}>
                <Icon name="chart" size={26} className="muted" />
                <div style={{ fontWeight: 600, marginTop: 8 }}>No metrics yet</div>
                <div style={{ fontSize: 12.5, marginTop: 3 }}>Metrics appear after Meta finishes reporting and Relay syncs the account.</div>
              </div>
            )}

            {/* per-platform delivery */}
            <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 10 }}>Per-platform delivery</div>
            <div className="card" style={{ overflow: "hidden" }}>
              {c.deployments.length === 0 && <div className="muted" style={{ padding: 16, fontSize: 13 }}>Not launched yet — no deployments.</div>}
              {c.deployments.map((d, i) => (
                <div key={d.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 15px", borderBottom: i < c.deployments.length - 1 ? "1px solid var(--line-2)" : 0 }}>
                  <PMark id={platformKey(d.platform)} size="md" />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{d.platform}</div>
                    <div className="muted mono" style={{ fontSize: 11 }}>{d.extCampaignId ?? "—"}</div>
                  </div>
                  <span style={{ textTransform: "capitalize", fontSize: 12.5, fontWeight: 600 }}>{d.status}</span>
                  {d.platform === "META" && d.extCampaignId && <a className="btn btn-ghost btn-sm" href={`https://adsmanager.facebook.com/adsmanager/manage/campaigns?selected_campaign_ids=${encodeURIComponent(d.extCampaignId)}`} target="_blank" rel="noreferrer">Ads Manager</a>}
                  {d.status === "live" && <span className="live-dot" />}
                </div>
              ))}
            </div>
          </div>

          {/* brief */}
          <div>
            <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 10 }}>Brief</div>
            <div className="card" style={{ overflow: "hidden" }}>
              {([
                ["Objective", obj?.name ?? c.objective, obj?.icon ?? "target"],
                ["Location", c.geo.join(", ") || "—", "pin"],
                ["Budget", `${money(c.budgetAmount)} ${c.budgetMode === "daily" ? "/ day" : "lifetime"}`, "dollar"],
                ["Split", c.split, "sliders"],
                ["Audiences", c.audiences.join(", ") || "—", "users"],
                ["Source", c.source === "META_IMPORTED" ? "Imported from Meta" : "Relay", "layers"],
                ["External status", c.externalStatus ?? "—", "refresh"],
              ] as [string, string, string][]).map(([l, v, ic], i, arr) => (
                <div key={l} style={{ display: "flex", alignItems: "center", gap: 11, padding: "11px 15px", borderBottom: i < arr.length - 1 ? "1px solid var(--line-2)" : 0 }}>
                  <Icon name={ic} size={15} className="muted" />
                  <span className="muted" style={{ fontSize: 12.5, minWidth: 78 }}>{l}</span>
                  <span style={{ fontWeight: 600, fontSize: 13, textTransform: l === "Split" ? "capitalize" : "none" }}>{v}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
