"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Topbar } from "@/components/Topbar";
import { Icon } from "@/components/Icon";
import { PMark } from "@/components/primitives";
import { api } from "@/lib/api";
import { useConnections } from "@/lib/hooks";
import { useSessionUser } from "@/lib/auth";
import { PLATFORMS, platformKey } from "@/lib/registry";
import type { ConnectionView, MetaAssetView } from "@/lib/types";

const CHECK_KINDS = ["oauth", "business", "identity", "payment", "pixel"];
const CHECK_META: Record<string, { c: string; bg: string; i: string; t: string }> = {
  ok: { c: "var(--go)", bg: "var(--go-soft)", i: "check", t: "Verified" },
  pending: { c: "var(--warn)", bg: "var(--warn-soft)", i: "clock", t: "Pending" },
  missing: { c: "var(--danger)", bg: "var(--danger-soft)", i: "x", t: "Missing" },
  none: { c: "var(--ink-4)", bg: "var(--surface-2)", i: "x", t: "None" },
};
const CONN_STATE: Record<string, [string, string]> = {
  connected: ["Healthy", "var(--go)"],
  degraded: ["Action needed", "var(--warn)"],
  disconnected: ["Disconnected", "var(--ink-4)"],
};

function CheckDot({ status }: { status: string }) {
  const mapped = status === "pass" ? "ok" : status === "warn" ? "pending" : status === "fail" ? "missing" : "none";
  const item = CHECK_META[mapped];
  return <div style={{ display: "grid", placeItems: "center" }}><div title={item.t} style={{ width: 26, height: 26, borderRadius: 8, background: item.bg, color: item.c, display: "grid", placeItems: "center" }}><Icon name={item.i} size={14} /></div></div>;
}

export default function ConnectionsPage() {
  const qc = useQueryClient();
  const { data: connections } = useConnections();
  const user = useSessionUser();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [assets, setAssets] = useState<MetaAssetView[]>([]);
  const [authorizationId, setAuthorizationId] = useState<string | null>(null);
  const [selectedAccounts, setSelectedAccounts] = useState<string[]>([]);
  const [configure, setConfigure] = useState<ConnectionView | null>(null);
  const [defaults, setDefaults] = useState({ pageId: "", instagramAccountId: "", pixelId: "" });
  const list = connections ?? [];
  const healthy = list.filter((connection) => connection.status === "connected").length;
  const attn = list.length - healthy;
  const grid = "2fr 1.2fr repeat(5, .7fr) 2fr";

  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const authorization = query.get("authorization");
    if (query.get("message")) setError(query.get("message"));
    if (!authorization) return;
    setAuthorizationId(authorization);
    api.get<MetaAssetView[]>(`/v1/connections/meta/authorizations/${authorization}/assets`)
      .then((result) => {
        setAssets(result);
        setSelectedAccounts(result.filter((asset) => asset.type === "AD_ACCOUNT" && asset.selected).map((asset) => asset.externalId));
      })
      .catch((e) => setError((e as Error).message));
  }, []);

  async function connectMeta() {
    setBusy(true);
    setError(null);
    try {
      const result = await api.post<{ authorizationUrl: string }>("/v1/connections/meta/oauth/start");
      window.location.assign(result.authorizationUrl);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  async function saveAccounts() {
    if (!authorizationId) return;
    setBusy(true);
    try {
      await api.post(`/v1/connections/meta/authorizations/${authorizationId}/accounts`, { accountIds: selectedAccounts });
      await qc.invalidateQueries({ queryKey: ["connections"] });
      setAuthorizationId(null);
      setAssets([]);
      window.history.replaceState({}, "", "/connections");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function openConfigure(connection: ConnectionView) {
    if (!connection.authorizationId) return;
    setBusy(true);
    try {
      setAssets(await api.get<MetaAssetView[]>(`/v1/connections/meta/authorizations/${connection.authorizationId}/assets`));
      setConfigure(connection);
      setDefaults({
        pageId: connection.defaultPageId ?? "",
        instagramAccountId: connection.defaultInstagramAccountId ?? "",
        pixelId: connection.defaultPixelId ?? "",
      });
    } finally {
      setBusy(false);
    }
  }

  async function saveDefaults() {
    if (!configure) return;
    setBusy(true);
    try {
      await api.patch(`/v1/connections/meta/${configure.id}/defaults`, {
        pageId: defaults.pageId || null,
        instagramAccountId: defaults.instagramAccountId || null,
        pixelId: defaults.pixelId || null,
      });
      await qc.invalidateQueries({ queryKey: ["connections"] });
      setConfigure(null);
    } finally {
      setBusy(false);
    }
  }

  async function sync(id: string) {
    setBusy(true);
    try {
      await api.post(`/v1/connections/meta/${id}/sync`);
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["connections"] }),
        qc.invalidateQueries({ queryKey: ["campaigns"] }),
        qc.invalidateQueries({ queryKey: ["analytics"] }),
      ]);
    } finally {
      setBusy(false);
    }
  }

  async function refresh(authorizationId: string) {
    setBusy(true);
    try {
      await api.post(`/v1/connections/meta/authorizations/${authorizationId}/refresh`);
      await qc.invalidateQueries({ queryKey: ["connections"] });
    } finally {
      setBusy(false);
    }
  }

  async function disconnect(id: string) {
    if (!confirm("Disconnect this Meta ad account?")) return;
    setBusy(true);
    try {
      await api.del(`/v1/connections/${id}`);
      await qc.invalidateQueries({ queryKey: ["connections"] });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="content">
      <Topbar title="Connections" sub={user?.workspaceName} actions={<button className="btn btn-accent" disabled={busy} onClick={connectMeta}><Icon name="plus" size={16} /> Connect Meta</button>} />
      <div className="page page-wide">
        <div className="page-head"><div><div className="page-title">Connections &amp; verification</div><div className="page-desc">Securely authorize Meta, choose ad accounts, and keep their assets and health isolated to this workspace.</div></div></div>
        {error && <div className="card" style={{ padding: 14, marginBottom: 18, color: "var(--danger)" }}>{error}</div>}

        {authorizationId && <div className="card card-pad" style={{ marginBottom: 18 }}>
          <div style={{ fontWeight: 700 }}>Choose Meta ad accounts</div>
          <div className="muted" style={{ fontSize: 12.5, marginTop: 3 }}>Each selected account becomes a separate connection.</div>
          <div style={{ display: "grid", gap: 8, marginTop: 14 }}>
            {assets.filter((asset) => asset.type === "AD_ACCOUNT").map((asset) => <label key={asset.id} className="card" style={{ padding: 12, display: "flex", gap: 10, cursor: "pointer" }}>
              <input type="checkbox" checked={selectedAccounts.includes(asset.externalId)} onChange={(event) => setSelectedAccounts((current) => event.target.checked ? [...current, asset.externalId] : current.filter((id) => id !== asset.externalId))} />
              <div><div style={{ fontWeight: 600 }}>{asset.name}</div><div className="mono muted" style={{ fontSize: 11 }}>{asset.externalId} · {String(asset.metadata.currency ?? "")}</div></div>
            </label>)}
          </div>
          <button className="btn btn-accent" style={{ marginTop: 14 }} disabled={busy || selectedAccounts.length === 0} onClick={saveAccounts}>Add selected accounts</button>
        </div>}

        {configure && <div className="card card-pad" style={{ marginBottom: 18 }}>
          <div style={{ fontWeight: 700 }}>Configure {configure.accountName}</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10, marginTop: 14 }}>
            {([["pageId", "Facebook Page", "PAGE"], ["instagramAccountId", "Instagram account", "INSTAGRAM_ACCOUNT"], ["pixelId", "Pixel", "PIXEL"]] as const).map(([field, label, type]) => <label key={field} style={{ fontSize: 12, fontWeight: 600 }}>{label}<select value={defaults[field]} onChange={(event) => setDefaults((current) => ({ ...current, [field]: event.target.value }))} style={{ width: "100%", marginTop: 6, padding: 9 }}><option value="">None</option>{assets.filter((asset) => asset.type === type && (type !== "PIXEL" || String(asset.metadata["ad_account_id"]) === configure.externalAccountId)).map((asset) => <option key={asset.id} value={asset.externalId}>{asset.name}</option>)}</select></label>)}
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 14 }}><button className="btn btn-accent" disabled={busy} onClick={saveDefaults}>Save defaults</button><button className="btn btn-ghost" onClick={() => setConfigure(null)}>Cancel</button></div>
        </div>}

        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 14, marginBottom: 22 }}>
          {[["Healthy", healthy, "checkCircle"], ["Needs action", attn, "alert"], ["Connected accounts", list.length, "plug"], ["Access model", "OAuth", "lock"]].map(([label, value, icon]) => <div key={label} className="card" style={{ padding: 16, display: "flex", gap: 12, alignItems: "center" }}><Icon name={String(icon)} size={20} /><div><div style={{ fontWeight: 700, fontSize: 22 }}>{value}</div><div className="muted" style={{ fontSize: 12 }}>{label}</div></div></div>)}
        </div>

        <div className="card" style={{ overflow: "hidden" }}>
          <div style={{ display: "grid", gridTemplateColumns: grid, padding: "11px 18px", borderBottom: "1px solid var(--line)", fontSize: 11.5, fontWeight: 600, color: "var(--ink-3)" }}><div>Account</div><div>Status</div>{CHECK_KINDS.map((kind) => <div key={kind} style={{ textAlign: "center" }}>{kind}</div>)}<div /></div>
          {list.map((connection) => {
            const checks = Object.fromEntries(connection.checks.map((check) => [check.kind, check.status]));
            const state = CONN_STATE[connection.status] ?? CONN_STATE.disconnected;
            return <div key={connection.id} style={{ display: "grid", gridTemplateColumns: grid, padding: "13px 18px", borderBottom: "1px solid var(--line-2)", alignItems: "center" }}>
              <div style={{ display: "flex", gap: 10, alignItems: "center" }}><PMark id={platformKey(connection.platform)} size="lg" /><div><div style={{ fontWeight: 600 }}>{connection.accountName}</div><div className="mono muted" style={{ fontSize: 11 }}>{connection.externalAccountId} {connection.currency ? `· ${connection.currency}` : ""}</div></div></div>
              <div><div style={{ color: state[1], fontWeight: 600, fontSize: 12.5 }}>{state[0]}</div><div className="muted" style={{ fontSize: 10.5, marginTop: 2 }}>{connection.healthDetail}</div></div>
              {CHECK_KINDS.map((kind) => <CheckDot key={kind} status={checks[kind] ?? "none"} />)}
              <div style={{ display: "flex", gap: 5, justifyContent: "flex-end", flexWrap: "wrap" }}><button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => sync(connection.id)}>Sync campaigns</button>{connection.authorizationId && <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => refresh(connection.authorizationId!)}>Refresh assets</button>}{connection.status === "degraded" && <button className="btn btn-soft btn-sm" disabled={busy} onClick={connectMeta}>Reconnect</button>}<button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => openConfigure(connection)}>Configure</button><button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => disconnect(connection.id)}>Disconnect</button></div>
            </div>;
          })}
          {list.length === 0 && <div className="muted" style={{ padding: 28, textAlign: "center" }}>No Meta ad accounts connected yet.</div>}
        </div>
      </div>
    </div>
  );
}
