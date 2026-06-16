"use client";

import { useState } from "react";
import { Topbar } from "@/components/Topbar";
import { Icon } from "@/components/Icon";
import { Donut, PMark } from "@/components/primitives";
import { useAnalytics } from "@/lib/hooks";
import { useSessionUser } from "@/lib/auth";
import { PLATFORMS, fmt, platformKey } from "@/lib/registry";

type MetricKey = "spend" | "impr" | "clicks" | "conv";

const SERIES: Record<MetricKey, number[]> = {
  spend: [12, 18, 15, 22, 19, 26, 24, 31, 28, 34, 30, 38],
  impr: [20, 24, 22, 28, 26, 30, 29, 34, 33, 38, 36, 42],
  clicks: [8, 12, 11, 16, 14, 20, 19, 24, 23, 28, 27, 32],
  conv: [14, 16, 15, 19, 18, 21, 20, 23, 24, 26, 25, 28],
};
const COLORS: Record<MetricKey, string> = { spend: "var(--accent)", impr: "#0E7490", clicks: "#7C3AED", conv: "var(--go)" };

export default function AnalyticsPage() {
  const { data: rows } = useAnalytics();
  const user = useSessionUser();
  const data = rows ?? [];
  const [range, setRange] = useState("30d");
  const [metric, setMetric] = useState<MetricKey>("spend");
  const currencies = [...new Set(data.map((row) => row.currency).filter(Boolean))];
  const mixedCurrencies = currencies.length > 1;
  const money = (value: number, currency?: string) => `${currency || currencies[0] || "USD"} ${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const totals = data.reduce(
    (a, m) => ({ spend: a.spend + m.spend, impr: a.impr + m.impressions, clicks: a.clicks + m.clicks, conv: a.conv + m.conversions, revenue: a.revenue + m.revenue }),
    { spend: 0, impr: 0, clicks: 0, conv: 0, revenue: 0 },
  );

  const totalSpend = totals.spend || 1;
  const share = data
    .map((m) => ({ id: platformKey(m.platform), value: Math.round((m.spend / totalSpend) * 100), color: PLATFORMS[platformKey(m.platform)]?.color ?? "#999" }))
    .sort((a, b) => b.value - a.value);

  const cards: [MetricKey, string, string][] = [
    ["spend", "Spend", mixedCurrencies ? "Mixed currencies" : money(totals.spend)],
    ["impr", "Impressions", fmt.num(totals.impr)],
    ["clicks", "Clicks", fmt.num(totals.clicks)],
    ["conv", "Conversions", fmt.num(totals.conv)],
  ];
  const bigLabel = cards.find(([k]) => k === metric)![1];

  return (
    <div className="content">
      <Topbar title="Analytics" sub={user?.workspaceName} actions={<button className="btn btn-ghost"><Icon name="download" size={15} /> Export</button>} />
      <div className="page page-wide">
        <div className="page-head">
          <div>
            <div className="page-title">Analytics</div>
            <div className="page-desc">Unified metrics across every platform — normalized into one schema and served from ClickHouse.</div>
          </div>
          <div className="seg">
            {["7d", "30d", "90d", "All"].map((r) => (
              <button key={r} className={range === r ? "on" : ""} onClick={() => setRange(r)}>{r}</button>
            ))}
          </div>
        </div>

        {data.length === 0 && (
          <div className="card card-pad" style={{ textAlign: "center", color: "var(--ink-3)", marginBottom: 18 }}>
            <Icon name="chart" size={26} className="muted" />
            <div style={{ fontWeight: 600, marginTop: 8 }}>No metrics yet</div>
            <div style={{ fontSize: 12.5, marginTop: 3 }}>Connect Meta and sync the account to import real campaign insights.</div>
          </div>
        )}

        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 14, marginBottom: 16 }}>
          {cards.map(([k, l, v]) => {
            const on = metric === k;
            return (
              <button key={k} onClick={() => setMetric(k)} className="card" style={{ padding: 16, textAlign: "left", cursor: "pointer", borderColor: on ? "var(--accent)" : "var(--line)", borderWidth: on ? 1.5 : 1, background: on ? "var(--accent-soft)" : "var(--surface)" }}>
                <div className="muted" style={{ fontSize: 12.5, fontWeight: 500 }}>{l}</div>
                <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 26, marginTop: 6, letterSpacing: "-.03em" }}>{v}</div>
              </button>
            );
          })}
        </div>

        <div className="card card-pad" style={{ marginBottom: 18 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
            <div>
              <div style={{ fontWeight: 600, fontSize: 15 }}>{bigLabel} over time</div>
              <div className="muted" style={{ fontSize: 12.5 }}>Last {range} · all platforms</div>
            </div>
            <div style={{ display: "flex", gap: 14, fontSize: 12 }}>
              {share.slice(0, 4).map((p) => (
                <span key={p.id} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <span style={{ width: 9, height: 9, borderRadius: 2, background: p.color }} />
                  {PLATFORMS[p.id]?.name ?? p.id}
                </span>
              ))}
            </div>
          </div>
          <BigChart series={SERIES[metric]} color={COLORS[metric]} />
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1.6fr", gap: 18 }}>
          <div className="card card-pad">
            <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 16 }}>Spend by platform</div>
            {data.length === 0 ? (
              <div className="muted" style={{ fontSize: 13 }}>—</div>
            ) : (
              <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
                <div style={{ position: "relative", flex: "0 0 120px" }}>
                  <Donut segments={share} size={120} thickness={16} />
                  <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", textAlign: "center" }}>
                    <div>
                      <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 18 }}>{mixedCurrencies ? "Mixed" : money(totals.spend)}</div>
                      <div className="muted" style={{ fontSize: 10 }}>total</div>
                    </div>
                  </div>
                </div>
                <div style={{ flex: 1 }}>
                  {share.map((p) => (
                    <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 9, padding: "6px 0" }}>
                      <PMark id={p.id} size="sm" />
                      <span style={{ fontSize: 13, fontWeight: 500, flex: 1 }}>{PLATFORMS[p.id]?.name ?? p.id}</span>
                      <span className="mono" style={{ fontSize: 12.5, fontWeight: 600 }}>{p.value}%</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="card" style={{ overflow: "hidden" }}>
            <div style={{ padding: "15px 18px 12px", fontWeight: 600, fontSize: 14 }}>Per-platform performance</div>
            <table className="tbl">
              <thead>
                <tr>
                  <th>Platform</th>
                  <th style={{ textAlign: "right" }}>Spend</th>
                  <th style={{ textAlign: "right" }}>Clicks</th>
                  <th style={{ textAlign: "right" }}>Conv.</th>
                  <th style={{ textAlign: "right" }}>Revenue</th>
                </tr>
              </thead>
              <tbody>
                {data.map((m) => (
                  <tr key={`${m.platform}-${m.currency}`}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                        <PMark id={platformKey(m.platform)} size="sm" />
                        <span style={{ fontWeight: 600, fontSize: 13 }}>{PLATFORMS[platformKey(m.platform)]?.name ?? m.platform}</span>
                      </div>
                    </td>
                    <td style={{ textAlign: "right", fontWeight: 600 }}>{money(m.spend, m.currency)}</td>
                    <td style={{ textAlign: "right" }} className="mono">{fmt.num(m.clicks)}</td>
                    <td style={{ textAlign: "right" }} className="mono">{m.conversions}</td>
                    <td style={{ textAlign: "right" }} className="mono">{money(m.revenue, m.currency)}</td>
                  </tr>
                ))}
                {data.length === 0 && (
                  <tr>
                    <td colSpan={5} className="muted" style={{ textAlign: "center", padding: 20 }}>No data yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

function BigChart({ series, color }: { series: number[]; color: string }) {
  const w = 1000, h = 220, pad = 10;
  const max = Math.max(...series);
  const min = Math.min(...series);
  const rng = max - min || 1;
  const pts = series.map((v, i) => [pad + (i / (series.length - 1)) * (w - pad * 2), h - pad - ((v - min) / rng) * (h - pad * 3)]);
  const line = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
  const area = line + ` L${w - pad} ${h} L${pad} ${h} Z`;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} style={{ width: "100%", height: 220, display: "block" }}>
      <defs>
        <linearGradient id="bigfill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity="0.16" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0.25, 0.5, 0.75].map((g) => (
        <line key={g} x1={pad} x2={w - pad} y1={h * g} y2={h * g} stroke="var(--line-2)" strokeWidth="1" />
      ))}
      <path d={area} fill="url(#bigfill)" />
      <path d={line} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      {pts.map((p, i) => (
        <circle key={i} cx={p[0]} cy={p[1]} r="3" fill="var(--surface)" stroke={color} strokeWidth="2" />
      ))}
    </svg>
  );
}
