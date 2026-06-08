// Shared presentational primitives ported from the prototype's components.jsx.
import { PLATFORMS, platformKey } from "@/lib/registry";

/* ---- Platform mark ---- */
export function PMark({ id, size = "md" }: { id: string; size?: "sm" | "md" | "lg" }) {
  const p = PLATFORMS[platformKey(id)];
  if (!p) return null;
  const cls = size === "sm" ? "pmark sm" : size === "lg" ? "pmark lg" : "pmark";
  return (
    <span className={cls} style={{ background: p.bg || p.color, color: p.fg || "#fff" }} title={p.name}>
      {p.glyph || p.name[0]}
    </span>
  );
}

/* ---- Overlapping platform stack ---- */
export function PStack({ ids, size = "sm", max = 5 }: { ids: string[]; size?: "sm" | "md"; max?: number }) {
  const shown = ids.slice(0, max);
  const extra = ids.length - shown.length;
  return (
    <div style={{ display: "flex", alignItems: "center" }}>
      {shown.map((id, i) => (
        <span
          key={id}
          style={{
            marginLeft: i === 0 ? 0 : -6,
            boxShadow: "0 0 0 2px var(--surface)",
            borderRadius: 6,
            zIndex: shown.length - i,
            position: "relative",
          }}
        >
          <PMark id={id} size={size} />
        </span>
      ))}
      {extra > 0 && (
        <span className="muted mono" style={{ marginLeft: 6, fontSize: 11 }}>
          +{extra}
        </span>
      )}
    </div>
  );
}

/* ---- Sparkline ---- */
export function Spark({
  data,
  color = "var(--accent)",
  w = 96,
  h = 30,
  fill = true,
}: {
  data: number[];
  color?: string;
  w?: number;
  h?: number;
  fill?: boolean;
}) {
  const max = Math.max(...data);
  const min = Math.min(...data);
  const rng = max - min || 1;
  const pts = data.map((v, i) => [(i / (data.length - 1)) * w, h - ((v - min) / rng) * (h - 4) - 2]);
  const line = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
  const area = line + ` L${w} ${h} L0 ${h} Z`;
  const gid = "sg" + Math.random().toString(36).slice(2, 7);
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ display: "block", overflow: "visible" }}>
      {fill && (
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={color} stopOpacity="0.18" />
            <stop offset="1" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
      )}
      {fill && <path d={area} fill={`url(#${gid})`} />}
      <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r="2.4" fill={color} />
    </svg>
  );
}

/* ---- Mini bars ---- */
export function MiniBars({ data, color = "var(--accent)", w = 96, h = 30 }: { data: number[]; color?: string; w?: number; h?: number }) {
  const max = Math.max(...data) || 1;
  const bw = w / data.length;
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ display: "block" }}>
      {data.map((v, i) => {
        const bh = (v / max) * (h - 3) + 3;
        return <rect key={i} x={i * bw + 1} y={h - bh} width={bw - 2.5} height={bh} rx="1.5" fill={color} opacity={0.35 + (i / data.length) * 0.65} />;
      })}
    </svg>
  );
}

/* ---- Donut ---- */
export function Donut({ segments, size = 110, thickness = 14 }: { segments: { value: number; color: string }[]; size?: number; thickness?: number }) {
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  let acc = 0;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: "rotate(-90deg)" }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-3)" strokeWidth={thickness} />
      {segments.map((s, i) => {
        const len = (s.value / total) * c;
        const dash = `${len} ${c - len}`;
        const off = -acc;
        acc += len;
        return <circle key={i} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={s.color} strokeWidth={thickness} strokeDasharray={dash} strokeDashoffset={off} strokeLinecap="butt" />;
      })}
    </svg>
  );
}

/* ---- Campaign status badge ---- */
export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { cls: string; label: string; dot: string; live?: boolean }> = {
    live: { cls: "live", label: "Live", dot: "var(--go)", live: true },
    launching: { cls: "review", label: "Launching", dot: "var(--warn)" },
    review: { cls: "review", label: "In review", dot: "var(--warn)" },
    draft: { cls: "draft", label: "Draft", dot: "var(--ink-3)" },
    paused: { cls: "paused", label: "Paused", dot: "var(--ink-3)" },
    failed: { cls: "error", label: "Error", dot: "var(--danger)" },
    error: { cls: "error", label: "Error", dot: "var(--danger)" },
  };
  const s = map[status] || map.draft;
  return (
    <span className={"badge " + s.cls}>
      {s.live ? <span className="live-dot" style={{ width: 6, height: 6 }} /> : <span className="badge-dot" style={{ background: s.dot }} />}
      {s.label}
    </span>
  );
}

/* ---- Capability support pill ---- */
export function SupportPill({ level }: { level: "full" | "partial" | "none" }) {
  if (level === "full")
    return (
      <span className="badge go" style={{ padding: "1px 7px" }}>
        Full
      </span>
    );
  if (level === "partial")
    return (
      <span className="badge review" style={{ padding: "1px 7px" }}>
        Partial
      </span>
    );
  return (
    <span className="badge" style={{ padding: "1px 7px", background: "var(--surface-2)", color: "var(--ink-4)" }}>
      —
    </span>
  );
}
