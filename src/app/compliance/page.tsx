"use client";

import { Topbar } from "@/components/Topbar";
import { Icon } from "@/components/Icon";
import { PMark, SupportPill } from "@/components/primitives";
import { useCapabilities } from "@/lib/hooks";
import { useSessionUser } from "@/lib/auth";
import { OBJECTIVES, PLATFORMS, platformKey } from "@/lib/registry";
import type { CapabilityMatrix } from "@/lib/types";

const CATEGORIES = [
  { name: "Alcohol", risk: "high", platforms: "Age-gated · banned in some geos", i: "alert" },
  { name: "Gambling", risk: "high", platforms: "License required · geo-restricted", i: "alert" },
  { name: "Crypto & finance", risk: "high", platforms: "Pre-approval on Meta & Google", i: "alert" },
  { name: "Health claims", risk: "med", platforms: 'No "before/after", no guarantees', i: "shield" },
  { name: "Politics", risk: "high", platforms: "Authorization & disclaimers required", i: "flag" },
  { name: "Dating", risk: "med", platforms: "Restricted creative on TikTok", i: "shield" },
];

const LIMITS: [string, number, number, string][] = [
  ["google", 30, 90, "—"],
  ["meta", 40, 125, "<20%"],
  ["tiktok", 100, 100, "<20%"],
  ["linkedin", 70, 150, "—"],
  ["pinterest", 100, 500, "<20%"],
  ["snap", 34, 34, "<20%"],
];

export default function CompliancePage() {
  const { data: caps } = useCapabilities();
  const user = useSessionUser();
  // platforms with real adapters (present in the backend capability matrix)
  const order = caps ? (Object.keys(caps) as string[]).map(platformKey).sort() : ["meta", "google", "tiktok", "linkedin"];

  const level = (objective: string, id: string): "full" | "none" =>
    caps?.[id.toUpperCase() as keyof CapabilityMatrix]?.includes(objective as never) ? "full" : "none";

  return (
    <div className="content">
      <Topbar title="Compliance" sub={user?.workspaceName} />
      <div className="page page-wide">
        <div className="page-head">
          <div>
            <div className="page-title">Compliance</div>
            <div className="page-desc">The pre-flight rulebook. Relay validates every ad against these before submission — catching ~80% of rejections before they happen.</div>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 14, marginBottom: 22 }}>
          {([["Pre-flight pass rate", "94%", "Last 30 days", "var(--go)"], ["Rejections avoided", "212", "Caught before submission", "var(--accent)"], ["Live policy rules", "1,840", "Across all platforms", "var(--ink-2)"]] as [string, string, string, string][]).map(([l, v, s, c]) => (
            <div key={l} className="card card-pad">
              <div className="muted" style={{ fontSize: 12.5 }}>{l}</div>
              <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 30, marginTop: 6, color: c, letterSpacing: "-.03em" }}>{v}</div>
              <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>{s}</div>
            </div>
          ))}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18, marginBottom: 18 }}>
          <div className="card" style={{ overflow: "hidden" }}>
            <div style={{ padding: "15px 18px 12px", fontWeight: 600, fontSize: 14, display: "flex", alignItems: "center", gap: 8 }}>
              <Icon name="shield" size={16} style={{ color: "var(--accent)" }} /> Restricted categories
            </div>
            {CATEGORIES.map((c) => {
              const rc = c.risk === "high" ? { c: "var(--danger)", bg: "var(--danger-soft)", t: "High risk" } : { c: "var(--warn)", bg: "var(--warn-soft)", t: "Review" };
              return (
                <div key={c.name} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 18px", borderTop: "1px solid var(--line-2)" }}>
                  <div style={{ width: 30, height: 30, borderRadius: 8, background: rc.bg, color: rc.c, display: "grid", placeItems: "center", flex: "0 0 30px" }}>
                    <Icon name={c.i} size={15} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 13.5 }}>{c.name}</div>
                    <div className="muted" style={{ fontSize: 11.5 }}>{c.platforms}</div>
                  </div>
                  <span className="badge" style={{ background: rc.bg, color: rc.c }}>{rc.t}</span>
                </div>
              );
            })}
          </div>

          <div className="card" style={{ overflow: "hidden" }}>
            <div style={{ padding: "15px 18px 12px", fontWeight: 600, fontSize: 14, display: "flex", alignItems: "center", gap: 8 }}>
              <Icon name="form" size={16} style={{ color: "var(--accent)" }} /> Text &amp; spec limits
            </div>
            <table className="tbl">
              <thead>
                <tr>
                  <th>Platform</th>
                  <th style={{ textAlign: "right" }}>Headline</th>
                  <th style={{ textAlign: "right" }}>Body</th>
                  <th style={{ textAlign: "right" }}>Text-on-img</th>
                </tr>
              </thead>
              <tbody>
                {LIMITS.map(([id, hl, bd, toi]) => (
                  <tr key={id}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <PMark id={id} size="sm" />
                        <span style={{ fontWeight: 600, fontSize: 13 }}>{PLATFORMS[id]?.name ?? id}</span>
                      </div>
                    </td>
                    <td style={{ textAlign: "right" }} className="mono">{hl}</td>
                    <td style={{ textAlign: "right" }} className="mono">{bd}</td>
                    <td style={{ textAlign: "right" }} className="mono muted">{toi}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card" style={{ overflow: "hidden" }}>
          <div style={{ padding: "15px 18px 12px" }}>
            <div style={{ fontWeight: 600, fontSize: 14, display: "flex", alignItems: "center", gap: 8 }}>
              <Icon name="target" size={16} style={{ color: "var(--accent)" }} /> Objective × platform capability matrix
            </div>
            <div className="muted" style={{ fontSize: 12.5, marginTop: 3 }}>Served live from each adapter&apos;s declared capabilities — what the wizard queries to grey out impossible combinations.</div>
          </div>
          <div style={{ overflowX: "auto" }}>
            <table className="tbl" style={{ minWidth: 640 }}>
              <thead>
                <tr>
                  <th>Objective</th>
                  {order.map((id) => (
                    <th key={id} style={{ textAlign: "center" }}>
                      <div style={{ display: "flex", justifyContent: "center" }}>
                        <PMark id={id} size="sm" />
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {OBJECTIVES.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 7, fontWeight: 600 }}>
                        <Icon name={o.icon} size={14} className="muted" />
                        {o.name}
                      </span>
                    </td>
                    {order.map((id) => (
                      <td key={id} style={{ textAlign: "center" }}>
                        <div style={{ display: "flex", justifyContent: "center" }}>
                          <SupportPill level={level(o.id, id)} />
                        </div>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
