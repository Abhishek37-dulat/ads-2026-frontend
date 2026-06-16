"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Topbar } from "@/components/Topbar";
import { Icon } from "@/components/Icon";
import { PStack, StatusBadge } from "@/components/primitives";
import { useCampaigns } from "@/lib/hooks";
import { useSessionUser } from "@/lib/auth";
import { GRADS, OBJECTIVES, fmt, platformKey } from "@/lib/registry";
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

const FILTERS: [string, string][] = [
  ["all", "All"],
  ["live", "Live"],
  ["launching", "Launching"],
  ["paused", "Paused"],
  ["draft", "Drafts"],
];

export default function CampaignsPage() {
  const router = useRouter();
  const { data: campaigns } = useCampaigns();
  const user = useSessionUser();
  const [filter, setFilter] = useState("all");
  const [view, setView] = useState<"table" | "grid">("table");

  const filtered = (campaigns ?? []).filter((c) => (filter === "all" ? true : c.status === filter));

  return (
    <div className="content">
      <Topbar
        title="Campaigns"
        sub={user?.workspaceName}
        actions={
          <Link className="btn btn-accent" href="/campaigns/new">
            <Icon name="plus" size={16} /> New
          </Link>
        }
      />
      <div className="page page-wide">
        <div className="page-head" style={{ marginBottom: 16 }}>
          <div>
            <div className="page-title">Campaigns</div>
            <div className="page-desc">Every brief, fanned out across platforms — managed from one table.</div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
          <div className="seg">
            {FILTERS.map(([v, l]) => (
              <button key={v} className={filter === v ? "on" : ""} onClick={() => setFilter(v)}>
                {l}
              </button>
            ))}
          </div>
          <button className="chip">
            <Icon name="filter" size={14} /> Objective
          </button>
          <button className="chip">
            <Icon name="layers" size={14} /> Platform
          </button>
          <div style={{ flex: 1 }} />
          <div className="seg">
            <button className={view === "table" ? "on" : ""} onClick={() => setView("table")}>
              <Icon name="list" size={15} />
            </button>
            <button className={view === "grid" ? "on" : ""} onClick={() => setView("grid")}>
              <Icon name="grid" size={15} />
            </button>
          </div>
        </div>

        {view === "table" ? (
          <div className="card" style={{ overflow: "hidden" }}>
            <table className="tbl">
              <thead>
                <tr>
                  <th>Campaign</th>
                  <th>Status</th>
                  <th>Objective</th>
                  <th>Platforms</th>
                  <th style={{ textAlign: "right" }}>Budget</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => {
                  const obj = OBJECTIVES.find((o) => o.id === c.objective);
                  return (
                    <tr key={c.id} onClick={() => router.push(`/campaigns/${c.id}`)} style={{ cursor: "pointer" }}>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
                          <div style={{ width: 34, height: 34, borderRadius: 8, background: GRADS[OBJ_GRAD[c.objective] ?? "gradient-amber"], flex: "0 0 34px" }} />
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: 230 }}>{c.name}</div>
                            <div className="mono muted" style={{ fontSize: 11 }}>{c.id.slice(0, 8)} · {c.source === "META_IMPORTED" ? "Meta import" : "Relay"}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <StatusBadge status={c.status} />
                      </td>
                      <td>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13 }}>
                          {obj && <Icon name={obj.icon} size={14} className="muted" />}
                          {obj?.name ?? c.objective}
                        </span>
                      </td>
                      <td>{c.platforms.length ? <PStack ids={c.platforms.map(platformKey)} /> : <span className="muted">—</span>}</td>
                      <td style={{ textAlign: "right", fontWeight: 600 }}>{fmt.money(c.budgetAmount)}</td>
                      <td style={{ textAlign: "right" }}>
                        <Icon name="chevR" size={16} className="muted" />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {filtered.length === 0 && <div className="muted" style={{ padding: 28, textAlign: "center", fontSize: 13 }}>No campaigns in this view.</div>}
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 16 }}>
            {filtered.map((c) => (
              <CampaignCard key={c.id} c={c} onClick={() => router.push(`/campaigns/${c.id}`)} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function CampaignCard({ c, onClick }: { c: CampaignSummary; onClick: () => void }) {
  const obj = OBJECTIVES.find((o) => o.id === c.objective);
  return (
    <div
      className="card"
      onClick={onClick}
      style={{ cursor: "pointer", overflow: "hidden", transition: ".15s" }}
      onMouseEnter={(e) => {
        e.currentTarget.style.boxShadow = "var(--shadow-md)";
        e.currentTarget.style.transform = "translateY(-2px)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.boxShadow = "var(--shadow-sm)";
        e.currentTarget.style.transform = "";
      }}
    >
      <div style={{ height: 96, background: GRADS[OBJ_GRAD[c.objective] ?? "gradient-amber"], position: "relative" }}>
        <div style={{ position: "absolute", top: 10, left: 10 }}>
          <StatusBadge status={c.status} />
        </div>
        {c.platforms.length > 0 && (
          <div style={{ position: "absolute", bottom: 10, right: 10 }}>
            <PStack ids={c.platforms.map(platformKey)} />
          </div>
        )}
      </div>
      <div style={{ padding: 14 }}>
        <div style={{ fontWeight: 600, fontSize: 14, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{c.name}</div>
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 4 }}>
          {obj && <Icon name={obj.icon} size={13} className="muted" />}
          <span className="muted" style={{ fontSize: 12 }}>{obj?.name ?? c.objective}</span>
        </div>
        <div style={{ display: "flex", gap: 16, marginTop: 12 }}>
          <div>
            <div className="muted" style={{ fontSize: 10.5 }}>Budget</div>
            <div style={{ fontWeight: 700, fontFamily: "var(--font-display)", fontSize: 16 }}>{fmt.money(c.budgetAmount)}</div>
          </div>
          <div>
            <div className="muted" style={{ fontSize: 10.5 }}>Mode</div>
            <div style={{ fontWeight: 700, fontFamily: "var(--font-display)", fontSize: 16, textTransform: "capitalize" }}>{c.budgetMode.toLowerCase()}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
