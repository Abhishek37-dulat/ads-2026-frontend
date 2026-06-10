"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Topbar } from "@/components/Topbar";
import { Icon } from "@/components/Icon";
import { PMark } from "@/components/primitives";
import { api } from "@/lib/api";
import { useConnections } from "@/lib/hooks";
import { PLATFORMS, platformKey } from "@/lib/registry";
import type { ConnectionView, Platform } from "@/lib/types";

const CHECK_KINDS = ["oauth", "business", "domain", "payment", "pixel"];

const CHECK_META: Record<string, { c: string; bg: string; i: string; t: string }> = {
  ok: { c: "var(--go)", bg: "var(--go-soft)", i: "check", t: "Verified" },
  pending: { c: "var(--warn)", bg: "var(--warn-soft)", i: "clock", t: "Pending" },
  missing: { c: "var(--danger)", bg: "var(--danger-soft)", i: "x", t: "Missing" },
  none: { c: "var(--ink-4)", bg: "var(--surface-2)", i: "x", t: "—" },
};
function dotStatus(status?: string): string {
  if (status === "pass") return "ok";
  if (status === "warn") return "pending";
  if (status === "fail") return "missing";
  return "none";
}
const CONN_STATE: Record<string, [string, string]> = {
  connected: ["Healthy", "var(--go)"],
  degraded: ["Action needed", "var(--warn)"],
  disconnected: ["Disconnected", "var(--ink-4)"],
};
function checkMap(conn: ConnectionView): Record<string, string> {
  const m: Record<string, string> = {};
  for (const c of conn.checks) m[c.kind] = dotStatus(c.status);
  return m;
}
function CheckDot({ status }: { status: string }) {
  const m = CHECK_META[status] ?? CHECK_META.none;
  return (
    <div style={{ display: "grid", placeItems: "center" }}>
      <div style={{ width: 26, height: 26, borderRadius: 8, background: m.bg, color: m.c, display: "grid", placeItems: "center" }} title={m.t}>
        {status === "none" ? <span style={{ width: 6, height: 2, background: "var(--ink-4)", borderRadius: 2 }} /> : <Icon name={m.i} size={14} />}
      </div>
    </div>
  );
}

const ALL_PLATFORMS: Platform[] = ["META", "GOOGLE", "TIKTOK", "LINKEDIN", "PINTEREST", "SNAP", "REDDIT"];

export default function ConnectionsPage() {
  const qc = useQueryClient();
  const { data: connections } = useConnections();
  const [form, setForm] = useState<{ platform: Platform; accountName: string; extAccountId: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const list = connections ?? [];
  const healthy = list.filter((c) => c.status === "connected").length;
  const attn = list.filter((c) => c.status !== "connected").length;

  function openForm(platform: Platform) {
    setForm({ platform, accountName: "", extAccountId: "" });
  }

  async function submit() {
    if (!form) return;
    setBusy(true);
    try {
      await api.post("/v1/connections", form);
      setForm(null);
      qc.invalidateQueries({ queryKey: ["connections"] });
    } finally {
      setBusy(false);
    }
  }

  async function disconnect(id: string) {
    if (!confirm("Disconnect this account?")) return;
    setBusy(true);
    try {
      await api.del(`/v1/connections/${id}`);
      qc.invalidateQueries({ queryKey: ["connections"] });
    } finally {
      setBusy(false);
    }
  }

  const grid = "2fr 1.3fr repeat(5, 1fr) 0.9fr";

  return (
    <div className="content">
      <Topbar title="Connections" sub="Northwind Coffee" actions={
        <button className="btn btn-accent" onClick={() => openForm("META")}><Icon name="plus" size={16} /> Connect platform</button>
      } />
      <div className="page page-wide">
        <div className="page-head">
          <div>
            <div className="page-title">Connections &amp; verification</div>
            <div className="page-desc">Link a platform ad account — Relay tracks its verification health per client, per platform.</div>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 14, marginBottom: 22 }}>
          {[
            { l: "Healthy", v: String(healthy), c: "var(--go)", bg: "var(--go-soft)", i: "checkCircle" },
            { l: "Needs action", v: String(attn), c: "var(--warn)", bg: "var(--warn-soft)", i: "alert" },
            { l: "Connected platforms", v: `${healthy}/${list.length || 0}`, c: "var(--accent)", bg: "var(--accent-soft)", i: "plug" },
            { l: "Access model", v: "Managed", c: "var(--ink-2)", bg: "var(--surface-2)", i: "lock" },
          ].map((s) => (
            <div key={s.l} className="card" style={{ padding: 16, display: "flex", alignItems: "center", gap: 13 }}>
              <div style={{ width: 40, height: 40, borderRadius: 11, background: s.bg, color: s.c, display: "grid", placeItems: "center", flex: "0 0 40px" }}>
                <Icon name={s.i} size={20} />
              </div>
              <div>
                <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 22, lineHeight: 1 }}>{s.v}</div>
                <div className="muted" style={{ fontSize: 12, marginTop: 3 }}>{s.l}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="card" style={{ overflow: "hidden" }}>
          <div style={{ display: "grid", gridTemplateColumns: grid, padding: "11px 18px", borderBottom: "1px solid var(--line)", fontSize: 11.5, fontWeight: 600, color: "var(--ink-3)", textTransform: "uppercase", letterSpacing: ".04em" }}>
            <div>Platform</div><div>Status</div>
            <div style={{ textAlign: "center" }}>OAuth</div><div style={{ textAlign: "center" }}>Business</div><div style={{ textAlign: "center" }}>Domain</div><div style={{ textAlign: "center" }}>Payment</div><div style={{ textAlign: "center" }}>Pixel</div><div></div>
          </div>
          {list.map((c, i) => {
            const checks = checkMap(c);
            const st = CONN_STATE[c.status] ?? CONN_STATE.disconnected;
            const p = PLATFORMS[platformKey(c.platform)];
            return (
              <div key={c.id} style={{ display: "grid", gridTemplateColumns: grid, padding: "13px 18px", borderBottom: i < list.length - 1 ? "1px solid var(--line-2)" : 0, alignItems: "center" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
                  <PMark id={platformKey(c.platform)} size="lg" />
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13.5 }}>{p?.name ?? c.platform}</div>
                    <div className="mono muted" style={{ fontSize: 11 }}>{c.accountName}</div>
                  </div>
                </div>
                <div>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12.5, fontWeight: 600, color: st[1] }}>
                    <span style={{ width: 7, height: 7, borderRadius: 99, background: st[1] }} />{st[0]}
                  </span>
                </div>
                {CHECK_KINDS.map((k) => <CheckDot key={k} status={checks[k] ?? "none"} />)}
                <div style={{ textAlign: "right" }}>
                  {c.status === "connected"
                    ? <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => disconnect(c.id)}>Disconnect</button>
                    : <button className="btn btn-sm btn-accent" onClick={() => openForm(c.platform)}>Link</button>}
                </div>
              </div>
            );
          })}
          {list.length === 0 && <div className="muted" style={{ padding: 28, textAlign: "center", fontSize: 13 }}>No connections yet — click “Connect platform”.</div>}
        </div>
      </div>

      {form && (
        <div onClick={() => setForm(null)} style={{ position: "fixed", inset: 0, background: "rgba(23,22,27,.4)", zIndex: 80, display: "grid", placeItems: "center" }}>
          <div onClick={(e) => e.stopPropagation()} className="card" style={{ width: 420, padding: 22 }}>
            <h2 className="font-display" style={{ fontSize: 18, fontWeight: 700, marginBottom: 4 }}>Connect a platform</h2>
            <p className="muted" style={{ fontSize: 12.5, marginBottom: 16 }}>Link an ad account to this workspace.</p>

            <label className="block" style={{ marginBottom: 12 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: "var(--ink-2)", display: "block", marginBottom: 6 }}>Platform</span>
              <select className="input" value={form.platform} onChange={(e) => setForm({ ...form, platform: e.target.value as Platform })}>
                {ALL_PLATFORMS.map((p) => <option key={p} value={p}>{PLATFORMS[platformKey(p)]?.name ?? p}</option>)}
              </select>
            </label>
            <label className="block" style={{ marginBottom: 12 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: "var(--ink-2)", display: "block", marginBottom: 6 }}>Account name</span>
              <input className="input" placeholder="Northstar — Meta" value={form.accountName} onChange={(e) => setForm({ ...form, accountName: e.target.value })} />
            </label>
            <label className="block" style={{ marginBottom: 16 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: "var(--ink-2)", display: "block", marginBottom: 6 }}>Ad account ID</span>
              <input className="input" placeholder="act_100200300" value={form.extAccountId} onChange={(e) => setForm({ ...form, extAccountId: e.target.value })} />
            </label>

            <div style={{ display: "flex", gap: 10 }}>
              <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setForm(null)}>Cancel</button>
              <button className="btn btn-accent" style={{ flex: 1 }} disabled={busy || !form.accountName.trim()} onClick={submit}>
                {busy ? "Connecting…" : "Connect"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
