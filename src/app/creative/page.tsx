"use client";

import { Fragment, useState } from "react";
import { Topbar } from "@/components/Topbar";
import { Icon } from "@/components/Icon";
import { GRADS, RATIOS } from "@/lib/registry";
import { useSessionUser } from "@/lib/auth";

interface Asset {
  id: string;
  name: string;
  kind: "IMAGE" | "VIDEO" | "CAROUSEL";
  grad: string;
  derivatives: number;
  used: number;
  dur?: string;
  cards?: number;
}

const CREATIVES: Asset[] = [
  { id: "AST-9001", name: "cold-brew-hero.jpg", kind: "IMAGE", grad: "gradient-amber", derivatives: 5, used: 3 },
  { id: "AST-9002", name: "pour-shot-15s.mp4", kind: "VIDEO", grad: "gradient-cyan", derivatives: 4, used: 2, dur: "0:15" },
  { id: "AST-9003", name: "lumen-trial-promo.mp4", kind: "VIDEO", grad: "gradient-violet", derivatives: 6, used: 1, dur: "0:30" },
  { id: "AST-9004", name: "gift-set-carousel", kind: "CAROUSEL", grad: "gradient-rose", derivatives: 8, used: 4, cards: 4 },
  { id: "AST-9005", name: "single-origin.jpg", kind: "IMAGE", grad: "gradient-amber", derivatives: 5, used: 0 },
  { id: "AST-9006", name: "webinar-card.jpg", kind: "IMAGE", grad: "gradient-indigo", derivatives: 5, used: 2 },
];

const PIPELINE = [
  { i: "upload", t: "Original", s: "Store master in object storage" },
  { i: "target", t: "Subject detect", s: "Face/subject-aware crop" },
  { i: "crop", t: "Resize", s: "5 aspect ratios" },
  { i: "play", t: "Transcode", s: "Trim to platform limits" },
  { i: "shield", t: "Validate", s: "Char limits & text-on-image" },
];

export default function CreativePage() {
  const [sel, setSel] = useState<Asset>(CREATIVES[0]);
  const user = useSessionUser();

  const validation: [string, string, string][] = [
    ["Headline length", "Google: 27/30 · Meta: 27/40", "pass"],
    ["Text-on-image", "8% — under 20% cap", "pass"],
    ["Video duration", sel.kind === "VIDEO" ? "Trimmed: 0:15 / 0:06 / 0:60" : "N/A — static", sel.kind === "VIDEO" ? "pass" : "na"],
    ["File size", "All derivatives < 4MB", "pass"],
  ];

  return (
    <div className="content">
      <Topbar title="Creative Engine" sub={user?.workspaceName} actions={<button className="btn btn-accent"><Icon name="upload" size={16} /> Upload asset</button>} />
      <div className="page page-wide">
        <div className="page-head">
          <div>
            <div className="page-title">Creative engine</div>
            <div className="page-desc">One upload becomes every platform&apos;s required spec — smart-cropped, transcoded, length-trimmed, and pre-validated.</div>
          </div>
        </div>

        <div className="card" style={{ padding: 18, marginBottom: 22, display: "flex", alignItems: "center", gap: 8, overflowX: "auto" }}>
          {PIPELINE.map((s, i, arr) => (
            <Fragment key={s.t}>
              <div style={{ display: "flex", alignItems: "center", gap: 11, minWidth: 0 }}>
                <div style={{ width: 38, height: 38, borderRadius: 10, background: "var(--accent-soft)", color: "var(--accent)", display: "grid", placeItems: "center", flex: "0 0 38px" }}>
                  <Icon name={s.i} size={18} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{s.t}</div>
                  <div className="muted" style={{ fontSize: 11.5, whiteSpace: "nowrap" }}>{s.s}</div>
                </div>
              </div>
              {i < arr.length - 1 && <Icon name="arrowR" size={16} className="muted" style={{ flex: "0 0 16px" }} />}
            </Fragment>
          ))}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 20 }}>
          <div>
            <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 12 }}>Asset library</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 12 }}>
              {CREATIVES.map((a) => {
                const on = sel.id === a.id;
                return (
                  <div key={a.id} onClick={() => setSel(a)} className="card" style={{ overflow: "hidden", cursor: "pointer", borderColor: on ? "var(--accent)" : "var(--line)", borderWidth: on ? 1.5 : 1 }}>
                    <div style={{ aspectRatio: "1", background: GRADS[a.grad], position: "relative", display: "grid", placeItems: "center" }}>
                      <span className="badge" style={{ position: "absolute", top: 8, left: 8, background: "rgba(0,0,0,.35)", color: "#fff", fontSize: 10, padding: "2px 7px" }}>{a.kind}</span>
                      {a.kind === "VIDEO" && (
                        <div style={{ width: 36, height: 36, borderRadius: 99, background: "rgba(255,255,255,.9)", display: "grid", placeItems: "center" }}>
                          <Icon name="play" size={16} style={{ color: "var(--ink)" }} />
                        </div>
                      )}
                      {a.dur && <span className="mono" style={{ position: "absolute", bottom: 8, right: 8, fontSize: 10, color: "#fff", background: "rgba(0,0,0,.4)", padding: "1px 6px", borderRadius: 4 }}>{a.dur}</span>}
                    </div>
                    <div style={{ padding: "9px 11px" }}>
                      <div style={{ fontSize: 12, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{a.name}</div>
                      <div className="muted" style={{ fontSize: 10.5, marginTop: 2 }}>{a.derivatives} formats · used in {a.used}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 12 }}>
              Generated formats — <span className="mono muted">{sel.name}</span>
            </div>
            <div className="card card-pad">
              <div style={{ display: "grid", gridTemplateColumns: "repeat(5,1fr)", gap: 9 }}>
                {RATIOS.map((r) => (
                  <div key={r.id}>
                    <div style={{ aspectRatio: `${r.w}/${r.h}`, borderRadius: 8, background: GRADS[sel.grad], position: "relative", overflow: "hidden", border: "1px solid var(--line)" }}>
                      <div style={{ position: "absolute", inset: 4, border: "1px dashed rgba(255,255,255,.55)", borderRadius: 4 }} />
                    </div>
                    <div className="mono" style={{ fontSize: 9.5, fontWeight: 600, marginTop: 5, textAlign: "center" }}>{r.id}</div>
                  </div>
                ))}
              </div>
              <hr className="divide" style={{ margin: "16px 0" }} />
              <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 10 }}>Pre-validation</div>
              {validation.map(([l, d, st]) => (
                <div key={l} style={{ display: "flex", alignItems: "center", gap: 10, padding: "7px 0" }}>
                  <Icon name={st === "pass" ? "checkCircle" : "clock"} size={15} style={{ color: st === "pass" ? "var(--go)" : "var(--ink-4)" }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 12.5, fontWeight: 500 }}>{l}</div>
                  </div>
                  <div className="muted mono" style={{ fontSize: 11 }}>{d}</div>
                </div>
              ))}
            </div>
            <div className="card card-pad" style={{ marginTop: 14, background: "var(--ink)", color: "#fff" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, color: "#C7C3F6", fontWeight: 600 }}>
                <Icon name="sparkles" size={14} /> Smart-crop preview
              </div>
              <p style={{ fontSize: 13, color: "rgba(255,255,255,.7)", marginTop: 8, lineHeight: 1.5 }}>
                Subject detection keeps faces and products centered when cropping to 9:16 — so you never lose heads off the top of a Reel.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
