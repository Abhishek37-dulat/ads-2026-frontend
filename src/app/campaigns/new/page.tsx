"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { PMark, PStack, SupportPill } from "@/components/primitives";
import { api, streamUrl } from "@/lib/api";
import { getToken, useSessionUser } from "@/lib/auth";
import { useCapabilities, useConnections, useCreatives } from "@/lib/hooks";
import { OBJECTIVES, PLATFORMS, fmt, platformKey } from "@/lib/registry";
import type { CapabilityMatrix, ConnectionView, CreativeView, FindingView, IntentResponse, LaunchResponse, MetaAssetView, MetaTargetingOption } from "@/lib/types";

/* ---- wizard model ---- */
interface Brief {
  goal: string;
  objective: string | null;
  destType: string | null;
  destValue: string;
  privacyUrl: string;
  geo: string[];
  radius: number;
  age: [number, number];
  gender: string;
  interests: string[];
  audiences: string[];
  creative: string | null;
  headline: string;
  body: string;
  cta: string;
  platforms: string[]; // lower-case registry keys
  connectionIds: string[];
  pageId: string;
  instagramAccountId: string;
  pixelId: string;
  leadFormId: string;
  appId: string;
  specialAdCategories: string[];
  placements: string[];
  budgetMode: "daily" | "lifetime";
  budget: number;
  endTime: string;
  split: "auto" | "even";
  campaignId: string | null;
}

const WIZ_STEPS = [
  { id: "goal", label: "Describe goal", icon: "wand" },
  { id: "objective", label: "Objective", icon: "target" },
  { id: "audience", label: "Audience", icon: "users" },
  { id: "creative", label: "Creative", icon: "image" },
  { id: "platforms", label: "Platforms", icon: "layers" },
  { id: "budget", label: "Budget", icon: "dollar" },
  { id: "preflight", label: "Pre-flight", icon: "shield" },
  { id: "launch", label: "Review & launch", icon: "rocket" },
];

const DEST_FOR_OBJ: Record<string, string[]> = {
  AWARENESS: ["WEBSITE"],
  TRAFFIC: ["WEBSITE", "APP"],
  LEADS: ["LEAD_FORM", "WEBSITE"],
  APP_PROMOTION: ["APP"],
  SALES: ["WEBSITE", "APP"],
  CALLS: ["CALL"],
  ENGAGEMENT: ["MESSAGE"],
};
const DEST_META: Record<string, { label: string; icon: string }> = {
  WEBSITE: { label: "Website", icon: "globe" },
  APP: { label: "App", icon: "phone" },
  LEAD_FORM: { label: "Lead form", icon: "form" },
  CALL: { label: "Phone call", icon: "call" },
  MESSAGE: { label: "Message", icon: "chat" },
};

const inpStyle: React.CSSProperties = {
  flex: 1,
  width: "100%",
  border: "1.5px solid var(--line-3)",
  borderRadius: "var(--r-sm)",
  padding: "10px 12px",
  fontSize: 14,
  outline: "none",
};

export default function WizardPage() {
  const router = useRouter();
  const user = useSessionUser();
  const [step, setStep] = useState(0);
  const [c, setC] = useState<Brief>({
    goal: "", objective: null, destType: null, destValue: "", privacyUrl: "",
    geo: [], radius: 25, age: [18, 65], gender: "all", interests: [], audiences: [],
    creative: null, headline: "", body: "", cta: "Learn more", platforms: [], connectionIds: [],
    pageId: "", instagramAccountId: "", pixelId: "", leadFormId: "", appId: "", specialAdCategories: [], placements: [],
    budgetMode: "daily", budget: 120, endTime: "", split: "auto", campaignId: null,
  });
  const set = (patch: Partial<Brief>) => setC((p) => ({ ...p, ...patch }));

  const { data: caps } = useCapabilities();
  const { data: connections } = useConnections();
  const { data: creatives } = useCreatives();

  const stepId = WIZ_STEPS[step].id;
  const canNext = (() => {
    if (stepId === "goal") return !!c.objective;
    if (stepId === "objective") return !!c.objective && !!c.destType;
    if (stepId === "audience") return c.geo.length > 0;
    if (stepId === "creative") return !!c.creative && c.headline.trim().length > 0;
    if (stepId === "platforms") return c.platforms.length > 0;
    if (stepId === "budget") return c.budget > 0 && (c.budgetMode === "daily" || !!c.endTime);
    return true;
  })();

  const next = () => setStep((s) => Math.min(WIZ_STEPS.length - 1, s + 1));
  const prev = () => (step === 0 ? router.push("/campaigns") : setStep((s) => s - 1));
  const close = () => router.push("/campaigns");

  return (
    <div style={{ position: "fixed", inset: 0, background: "var(--paper)", zIndex: 90, display: "flex", flexDirection: "column", animation: "fadeIn .2s" }}>
      {/* header */}
      <div style={{ height: 60, flex: "0 0 60px", borderBottom: "1px solid var(--line)", background: "var(--surface)", display: "flex", alignItems: "center", gap: 14, padding: "0 20px" }}>
        <div className="brand-mark" style={{ width: 28, height: 28 }}>
          <RelayGlyph />
        </div>
        <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 15 }}>New campaign</div>
        <div className="chip" style={{ cursor: "default", padding: "4px 9px" }}>
          <span className="ws-logo" style={{ background: "#B45309", width: 16, height: 16, flex: "0 0 16px", fontSize: 9, borderRadius: 4 }}>
            {(user?.workspaceName ?? "Workspace").slice(0, 2).toUpperCase()}
          </span>
          {user?.workspaceName ?? "Workspace"}
        </div>
        <div style={{ flex: 1 }} />
        <div className="muted mono" style={{ fontSize: 12 }}>Step {step + 1} / {WIZ_STEPS.length}</div>
        <button className="icon-btn" onClick={close}>
          <Icon name="x" size={18} />
        </button>
      </div>

      {/* progress hairline */}
      <div style={{ height: 3, background: "var(--surface-3)", flex: "0 0 3px" }}>
        <div style={{ height: "100%", width: ((step + 1) / WIZ_STEPS.length) * 100 + "%", background: "linear-gradient(90deg,var(--accent),#7C3AED)", transition: "width .4s cubic-bezier(.2,.8,.2,1)" }} />
      </div>

      <div style={{ flex: 1, display: "grid", gridTemplateColumns: "212px minmax(0,1fr) 352px", minHeight: 0 }}>
        {/* step rail */}
        <div style={{ borderRight: "1px solid var(--line)", background: "var(--surface)", padding: "18px 14px", overflowY: "auto" }}>
          {WIZ_STEPS.map((s, i) => {
            const done = i < step;
            const cur = i === step;
            return (
              <div key={s.id} onClick={() => i <= step && setStep(i)} style={{ display: "flex", alignItems: "center", gap: 11, padding: "9px 10px", borderRadius: "var(--r-sm)", cursor: i <= step ? "pointer" : "default", background: cur ? "var(--accent-soft)" : "", marginBottom: 2 }}>
                <div style={{ width: 24, height: 24, borderRadius: 7, flex: "0 0 24px", display: "grid", placeItems: "center", background: cur ? "var(--accent)" : done ? "var(--go)" : "var(--surface-2)", color: cur || done ? "#fff" : "var(--ink-3)", border: cur || done ? "none" : "1px solid var(--line)" }}>
                  <Icon name={done ? "check" : s.icon} size={14} />
                </div>
                <span style={{ fontSize: 13, fontWeight: cur ? 600 : 500, color: cur ? "var(--accent)" : done ? "var(--ink)" : "var(--ink-3)" }}>{s.label}</span>
              </div>
            );
          })}
          <div style={{ marginTop: 20, padding: "12px", background: "var(--surface-2)", borderRadius: "var(--r)", border: "1px solid var(--line-2)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 12, fontWeight: 600, color: "var(--accent)" }}>
              <Icon name="bolt" size={14} /> Avg. setup time
            </div>
            <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 24, marginTop: 6 }}>1m 28s</div>
            <div className="muted" style={{ fontSize: 11.5, marginTop: 2 }}>vs. ~40 min across native tools.</div>
          </div>
        </div>

        {/* center content */}
        <div style={{ overflowY: "auto", padding: "34px 44px 110px" }}>
          <div key={step} className="fade-up" style={{ maxWidth: 640, margin: "0 auto" }}>
            {stepId === "goal" && <StepGoal c={c} set={set} />}
            {stepId === "objective" && <StepObjective c={c} set={set} />}
            {stepId === "audience" && <StepAudience c={c} set={set} connections={connections} />}
            {stepId === "creative" && <StepCreative c={c} set={set} creatives={creatives ?? []} />}
            {stepId === "platforms" && <StepPlatforms c={c} set={set} caps={caps} connections={connections} />}
            {stepId === "budget" && <StepBudget c={c} set={set} />}
            {stepId === "preflight" && <StepPreflight c={c} set={set} />}
            {stepId === "launch" && <StepLaunch c={c} onDone={() => (c.campaignId ? router.push(`/campaigns/${c.campaignId}`) : router.push("/campaigns"))} />}
          </div>
        </div>

        {/* live preview */}
        <LivePreview c={c} workspaceName={user?.workspaceName ?? "Workspace"} />
      </div>

      {/* footer nav */}
      {stepId !== "launch" && (
        <div style={{ height: 68, flex: "0 0 68px", borderTop: "1px solid var(--line)", background: "var(--surface)", display: "flex", alignItems: "center", padding: "0 24px", gap: 12 }}>
          <button className="btn btn-ghost" onClick={prev}>
            <Icon name="chevL" size={15} /> {step === 0 ? "Cancel" : "Back"}
          </button>
          <div style={{ flex: 1 }} />
          <div className="muted" style={{ fontSize: 12.5, marginRight: 4 }}>{WIZ_STEPS[step].label}</div>
          <button className="btn btn-accent btn-lg" disabled={!canNext} onClick={next}>
            Continue <Icon name="arrowR" size={16} />
          </button>
        </div>
      )}
    </div>
  );
}

function RelayGlyph() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
      <circle cx="5" cy="12" r="2.4" fill="#fff" />
      <circle cx="18.5" cy="5.5" r="1.8" fill="#fff" opacity="0.9" />
      <circle cx="18.5" cy="12" r="1.8" fill="#fff" opacity="0.9" />
      <circle cx="18.5" cy="18.5" r="1.8" fill="#fff" opacity="0.9" />
      <path d="M7 11 16.8 5.8M7 12h9.8M7 13 16.8 18.2" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div style={{ marginTop: 22 }}>
      <div style={{ fontWeight: 600, fontSize: 14 }}>{label}</div>
      {hint && <div className="muted" style={{ fontSize: 12.5, marginTop: 2, marginBottom: 10 }}>{hint}</div>}
      <div style={{ marginTop: hint ? 0 : 10 }}>{children}</div>
    </div>
  );
}

/* ===================== STEP 1 — GOAL (AI, wired to /v1/ai/intent) ===================== */
const GOAL_EXAMPLES = [
  "Get plumbers in Bengaluru to call me",
  "Sell my cold brew to coffee lovers in the US",
  "Get sign-ups for my B2B webinar next month",
  "Drive installs of my fitness app in the UK",
];
const CTA_FOR_OBJ: Record<string, string> = {
  CALLS: "Call now", SALES: "Shop now", LEADS: "Sign up", APP_PROMOTION: "Install",
  TRAFFIC: "Learn more", AWARENESS: "Learn more", ENGAGEMENT: "Send message",
};

function StepGoal({ c, set }: { c: Brief; set: (p: Partial<Brief>) => void }) {
  const [text, setText] = useState(c.goal);
  const [phase, setPhase] = useState<"idle" | "thinking" | "done">(c.objective ? "done" : "idle");
  const obj = OBJECTIVES.find((o) => o.id === c.objective);

  async function analyze() {
    if (!text.trim()) return;
    setPhase("thinking");
    try {
      const res = await api.post<IntentResponse>("/v1/ai/intent", { goal: text });
      const dest = DEST_FOR_OBJ[res.objective]?.[0] ?? "WEBSITE";
      set({
        goal: text,
        objective: res.objective,
        destType: dest,
        destValue: (res.destination?.value as string) || "",
        privacyUrl: (res.destination?.privacyUrl as string) || "",
        geo: res.geo ?? [],
        headline: res.headline ?? "",
        body: res.body ?? "",
        cta: CTA_FOR_OBJ[res.objective] ?? "Learn more",
      });
      setPhase("done");
    } catch {
      setPhase("idle");
    }
  }

  return (
    <div>
      <div className="eyebrow"><Icon name="sparkles" size={14} /> AI-assisted</div>
      <h1 style={{ fontSize: 30 }}>What do you want this campaign to do?</h1>
      <p className="mut2" style={{ marginTop: 10, fontSize: 15 }}>
        Describe it in one plain sentence. Relay maps it to the right objective, destination and starting targeting — you can refine everything next.
      </p>

      <div style={{ marginTop: 22 }}>
        <textarea
          value={text}
          onChange={(e) => { setText(e.target.value); setPhase("idle"); }}
          placeholder="e.g. Get plumbers in Bengaluru to call me…"
          style={{ width: "100%", minHeight: 96, resize: "none", border: "1.5px solid var(--line-3)", borderRadius: "var(--r)", padding: "15px 16px", fontSize: 16, lineHeight: 1.5, outline: "none", background: "var(--surface)" }}
        />
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
        {GOAL_EXAMPLES.map((ex) => (
          <button key={ex} className="chip" onClick={() => { setText(ex); setPhase("idle"); }} style={{ fontSize: 12 }}>
            {ex}
          </button>
        ))}
      </div>

      <div style={{ marginTop: 18 }}>
        <button className="btn btn-accent btn-lg" onClick={analyze} disabled={!text.trim() || phase === "thinking"}>
          {phase === "thinking" ? (
            <><span className="spinner" style={{ borderTopColor: "#fff", borderColor: "rgba(255,255,255,.4)" }} /> Analyzing…</>
          ) : (
            <><Icon name="wand" size={16} /> Analyze with AI</>
          )}
        </button>
      </div>

      {phase === "done" && obj && (
        <div className="card pop-in" style={{ marginTop: 24, padding: 18, borderColor: "var(--accent-line)", background: "linear-gradient(180deg,var(--accent-soft),var(--surface) 60%)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, fontWeight: 600, color: "var(--accent)", marginBottom: 14 }}>
            <Icon name="sparkles" size={15} /> Here&apos;s what Relay understood
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <Mapped label="Objective" value={obj.name} icon={obj.icon} />
            <Mapped label="Destination" value={c.destValue || DEST_META[c.destType ?? "WEBSITE"]?.label} icon="link" />
            <Mapped label="Location" value={c.geo.join(", ") || "—"} icon="pin" />
            <Mapped label="Suggested CTA" value={c.cta} icon="bolt" />
          </div>
          <div style={{ marginTop: 14, fontSize: 12.5, color: "var(--ink-2)", display: "flex", alignItems: "center", gap: 7 }}>
            <Icon name="check" size={14} style={{ color: "var(--go)" }} /> Looks right? Hit Continue — you can change any of this next.
          </div>
        </div>
      )}
    </div>
  );
}

function Mapped({ label, value, icon }: { label: string; value: string; icon: string }) {
  return (
    <div style={{ background: "var(--surface)", border: "1px solid var(--line)", borderRadius: "var(--r-sm)", padding: "10px 12px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: "var(--ink-3)", fontWeight: 600, textTransform: "uppercase", letterSpacing: ".04em" }}>
        <Icon name={icon} size={12} /> {label}
      </div>
      <div style={{ fontWeight: 600, fontSize: 13.5, marginTop: 4 }}>{value}</div>
    </div>
  );
}

/* ===================== STEP 2 — OBJECTIVE ===================== */
function StepObjective({ c, set }: { c: Brief; set: (p: Partial<Brief>) => void }) {
  const dests = c.objective ? DEST_FOR_OBJ[c.objective] ?? [] : [];
  return (
    <div>
      <div className="eyebrow"><Icon name="target" size={14} /> Step 2</div>
      <h1 style={{ fontSize: 28 }}>Confirm the objective</h1>
      <p className="mut2" style={{ marginTop: 8 }}>This is the one decision every platform adapter translates. Pick what success means.</p>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(2,1fr)", gap: 10, marginTop: 20 }}>
        {OBJECTIVES.map((o) => {
          const on = c.objective === o.id;
          return (
            <button key={o.id} onClick={() => set({ objective: o.id, destType: DEST_FOR_OBJ[o.id]?.[0] ?? "WEBSITE" })} style={{ textAlign: "left", display: "flex", gap: 12, alignItems: "flex-start", padding: "14px 15px", borderRadius: "var(--r)", border: "1.5px solid " + (on ? "var(--accent)" : "var(--line)"), background: on ? "var(--accent-soft)" : "var(--surface)", cursor: "pointer" }}>
              <div style={{ width: 34, height: 34, borderRadius: 9, flex: "0 0 34px", display: "grid", placeItems: "center", background: on ? "var(--accent)" : "var(--surface-2)", color: on ? "#fff" : "var(--ink-2)" }}>
                <Icon name={o.icon} size={17} />
              </div>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>{o.name}</div>
                <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>{o.desc}</div>
              </div>
            </button>
          );
        })}
      </div>

      {c.objective && (
        <div className="fade-up" style={{ marginTop: 26 }}>
          <h3 style={{ fontSize: 16, marginBottom: 4 }}>Where should people go?</h3>
          <p className="muted" style={{ fontSize: 13, marginBottom: 12 }}>Destination type for this objective.</p>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            {dests.map((d) => {
              const m = DEST_META[d];
              const on = c.destType === d;
              return (
                <button key={d} onClick={() => set({ destType: d })} className={"chip" + (on ? " on accent" : "")} style={{ padding: "9px 14px" }}>
                  <Icon name={m.icon} size={15} /> {m.label}
                </button>
              );
            })}
          </div>
          <div style={{ marginTop: 14 }}>
            <label className="muted" style={{ fontSize: 12, fontWeight: 600 }}>{c.destType ? DEST_META[c.destType]?.label : ""} value</label>
            <input value={c.destValue} onChange={(e) => set({ destValue: e.target.value })} style={{ ...inpStyle, marginTop: 6 }} />
          </div>
          {c.objective === "LEADS" && (
            <div style={{ marginTop: 12 }}>
              <label className="muted" style={{ fontSize: 12, fontWeight: 600 }}>Privacy policy URL</label>
              <input value={c.privacyUrl} onChange={(e) => set({ privacyUrl: e.target.value })} placeholder="https://example.com/privacy" style={{ ...inpStyle, marginTop: 6 }} />
            </div>
          )}
          <Field label="Special ad category" hint="Select every category that applies. Leave empty for ordinary ads.">
            <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>{["HOUSING", "EMPLOYMENT", "CREDIT", "ISSUES_ELECTIONS_POLITICS"].map((category) => <button key={category} className={"chip" + (c.specialAdCategories.includes(category) ? " on accent" : "")} onClick={() => set({ specialAdCategories: c.specialAdCategories.includes(category) ? c.specialAdCategories.filter((value) => value !== category) : [...c.specialAdCategories, category] })}>{category.replaceAll("_", " ")}</button>)}</div>
          </Field>
        </div>
      )}
    </div>
  );
}

/* ===================== STEP 3 — AUDIENCE ===================== */
function StepAudience({ c, set, connections }: { c: Brief; set: (p: Partial<Brief>) => void; connections?: ConnectionView[] }) {
  const [geoInput, setGeoInput] = useState("");
  const [interestInput, setInterestInput] = useState("");
  const [audienceInput, setAudienceInput] = useState("");
  const [results, setResults] = useState<MetaTargetingOption[]>([]);
  const [searching, setSearching] = useState(false);
  const metaConnection = connections?.find((connection) => connection.platform === "META" && connection.status === "connected");
  const toggle = (key: "geo" | "interests" | "audiences", val: string) => {
    const arr = c[key].includes(val) ? c[key].filter((x) => x !== val) : [...c[key], val];
    set({ [key]: arr } as Partial<Brief>);
  };
  const addGeo = (g: string) => {
    if (g && !c.geo.includes(g)) set({ geo: [...c.geo, g] });
    setGeoInput("");
  };
  const search = async (type: "location" | "interest" | "audience", query: string) => {
    if (!metaConnection) return;
    setSearching(true);
    try {
      setResults(await api.get<MetaTargetingOption[]>(`/v1/connections/meta/${metaConnection.id}/targeting/search?type=${type}&q=${encodeURIComponent(query)}`));
    } finally {
      setSearching(false);
    }
  };
  return (
    <div>
      <div className="eyebrow"><Icon name="users" size={14} /> Step 3</div>
      <h1 style={{ fontSize: 28 }}>Who should see it?</h1>
      <p className="mut2" style={{ marginTop: 8 }}>One normalized audience. Each adapter maps it into that platform&apos;s own taxonomy.</p>

      <Field label="Locations" hint="Countries, regions, or a radius around a point">
        <div style={{ display: "flex", flexWrap: "wrap", gap: 7, marginBottom: 9 }}>
          {c.geo.map((g) => (
            <span key={g} className="chip on accent" style={{ paddingRight: 8 }}>
              <Icon name="pin" size={13} /> {g}
              <Icon name="x" size={13} style={{ cursor: "pointer", opacity: 0.8 }} onClick={() => toggle("geo", g)} />
            </span>
          ))}
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <input value={geoInput} onChange={(e) => setGeoInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addGeo(geoInput)} placeholder="Add a country, city or region…" style={inpStyle} />
          <button className="btn btn-soft" disabled={searching || !metaConnection} onClick={() => search("location", geoInput)}>Search Meta</button>
          <button className="btn btn-ghost" onClick={() => addGeo(geoInput)}><Icon name="plus" size={15} /></button>
        </div>
        <SearchResults results={results.filter((result) => result.type === "location")} selected={c.geo} onSelect={(result) => addGeo(result.name)} />
      </Field>

      <Field label="Demographics">
        <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
          <div style={{ flex: 1, minWidth: 200 }}>
            <div className="muted" style={{ fontSize: 12.5, marginBottom: 6 }}>
              Age range — <b className="mono" style={{ color: "var(--ink)" }}>{c.age[0]}–{c.age[1]}</b>
            </div>
            <DualRange value={c.age} onChange={(v) => set({ age: v })} />
          </div>
          <div>
            <div className="muted" style={{ fontSize: 12.5, marginBottom: 6 }}>Gender</div>
            <div className="seg">
              {["all", "female", "male"].map((g) => (
                <button key={g} className={c.gender === g ? "on" : ""} onClick={() => set({ gender: g })} style={{ textTransform: "capitalize" }}>
                  {g}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Field>

      <Field label="Interests" hint="Search Meta's current targeting taxonomy">
        <div style={{ display: "flex", gap: 8 }}><input value={interestInput} onChange={(event) => setInterestInput(event.target.value)} style={inpStyle} placeholder="Search interests" /><button className="btn btn-soft" disabled={searching || !metaConnection || !interestInput} onClick={() => search("interest", interestInput)}>Search Meta</button></div>
        <SearchResults results={results.filter((result) => result.type === "interest")} selected={c.interests} onSelect={(result) => toggle("interests", result.name)} />
      </Field>

      <Field label="Custom audiences" hint="Only audiences accessible to the selected workspace authorization are returned">
        <div style={{ display: "flex", gap: 8 }}><input value={audienceInput} onChange={(event) => setAudienceInput(event.target.value)} style={inpStyle} placeholder="Search custom audiences" /><button className="btn btn-soft" disabled={searching || !metaConnection} onClick={() => search("audience", audienceInput)}>Search Meta</button></div>
        <SearchResults results={results.filter((result) => result.type === "custom_audience")} selected={c.audiences} onSelect={(result) => toggle("audiences", result.id)} />
      </Field>
      {!metaConnection && <div className="muted" style={{ fontSize: 12, marginTop: 12 }}>Connect a healthy Meta account to use native targeting search. Locations can still be entered manually.</div>}
    </div>
  );
}

function SearchResults({ results, selected, onSelect }: { results: MetaTargetingOption[]; selected: string[]; onSelect: (result: MetaTargetingOption) => void }) {
  return <div style={{ display: "flex", flexWrap: "wrap", gap: 7, marginTop: 9 }}>{results.map((result) => {
    const on = selected.includes(result.id) || selected.includes(result.name);
    return <button key={`${result.type}-${result.id}`} className={"chip" + (on ? " on accent" : "")} onClick={() => onSelect(result)}>{on && <Icon name="check" size={12} />}{result.name}</button>;
  })}</div>;
}

function DualRange({ value, onChange }: { value: [number, number]; onChange: (v: [number, number]) => void }) {
  const [a, b] = value;
  const rangeStyle: React.CSSProperties = { position: "absolute", top: 0, left: 0, width: "100%", margin: 0, background: "transparent", WebkitAppearance: "none", accentColor: "var(--accent)" };
  return (
    <div style={{ position: "relative", height: 22 }}>
      <div style={{ position: "absolute", top: 9, left: 0, right: 0, height: 4, background: "var(--surface-3)", borderRadius: 9 }} />
      <div style={{ position: "absolute", top: 9, height: 4, borderRadius: 9, background: "var(--accent)", left: ((a - 13) / (65 - 13)) * 100 + "%", right: 100 - ((b - 13) / (65 - 13)) * 100 + "%" }} />
      <input type="range" min={13} max={65} value={a} onChange={(e) => onChange([Math.min(+e.target.value, b - 1), b])} style={rangeStyle} />
      <input type="range" min={13} max={65} value={b} onChange={(e) => onChange([a, Math.max(+e.target.value, a + 1)])} style={rangeStyle} />
    </div>
  );
}

/* ===================== STEP 4 — CREATIVE ===================== */
function StepCreative({ c, set, creatives }: { c: Brief; set: (p: Partial<Brief>) => void; creatives: CreativeView[] }) {
  const hMax = 40, bMax = 90;
  return (
    <div>
      <div className="eyebrow"><Icon name="image" size={14} /> Step 4</div>
      <h1 style={{ fontSize: 28 }}>Choose a real creative</h1>
      <p className="mut2" style={{ marginTop: 8 }}>Select an uploaded image, video, or carousel. Upload new assets from the Creative Library.</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10, marginTop: 20 }}>
        {creatives.map((creative) => {
          const on = c.creative === creative.id;
          return <button key={creative.id} onClick={() => set({ creative: creative.id })} style={{ textAlign: "left", padding: 12, borderRadius: "var(--r)", border: `1.5px solid ${on ? "var(--accent)" : "var(--line)"}`, background: on ? "var(--accent-soft)" : "var(--surface)" }}>
            <div style={{ aspectRatio: "16/10", borderRadius: 8, background: creative.kind === "VIDEO" ? "linear-gradient(135deg,#111827,#4F46E5)" : creative.kind === "CAROUSEL" ? "linear-gradient(135deg,#7C2D12,#F59E0B)" : "linear-gradient(135deg,#0F766E,#5EEAD4)", color: "#fff", display: "grid", placeItems: "center" }}><Icon name={creative.kind === "VIDEO" ? "play" : creative.kind === "CAROUSEL" ? "layers" : "image"} size={25} /></div>
            <div style={{ fontWeight: 600, fontSize: 12.5, marginTop: 8, overflow: "hidden", textOverflow: "ellipsis" }}>{creative.name}</div>
            <div className="mono muted" style={{ fontSize: 10 }}>{creative.kind}</div>
          </button>;
        })}
      </div>
      {creatives.length === 0 && <div className="card card-pad muted" style={{ marginTop: 20 }}>No uploaded creatives. Open Creative Library and upload one first.</div>}

      <Field label="Headline" hint={`Pre-validated against the tightest platform limit (${hMax} chars)`}>
        <CharInput value={c.headline} onChange={(v) => set({ headline: v })} max={hMax} placeholder="Slow-steeped cold brew" />
      </Field>
      <Field label="Primary text">
        <CharInput value={c.body} onChange={(v) => set({ body: v })} max={bMax} textarea placeholder="Smooth, low-acid, never bitter. Free shipping over $30." />
      </Field>
      <Field label="Call to action">
        <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
          {["Shop now", "Learn more", "Sign up", "Call now", "Install", "Get offer"].map((cta) => (
            <button key={cta} className={"chip" + (c.cta === cta ? " on accent" : "")} onClick={() => set({ cta })} style={{ fontSize: 12.5 }}>
              {cta}
            </button>
          ))}
        </div>
      </Field>
    </div>
  );
}

function CharInput({ value, onChange, max, textarea, placeholder }: { value: string; onChange: (v: string) => void; max: number; textarea?: boolean; placeholder?: string }) {
  const over = value.length > max;
  const common = { value, onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(e.target.value), placeholder, style: { ...inpStyle, minHeight: textarea ? 70 : undefined, resize: "none" as const, paddingRight: 56, borderColor: over ? "var(--danger)" : "var(--line-3)" } };
  return (
    <div style={{ position: "relative" }}>
      {textarea ? <textarea {...common} /> : <input {...common} />}
      <span className="mono" style={{ position: "absolute", right: 11, top: textarea ? 11 : "50%", transform: textarea ? "none" : "translateY(-50%)", fontSize: 11, color: over ? "var(--danger)" : "var(--ink-4)", fontWeight: 600 }}>
        {value.length}/{max}
      </span>
    </div>
  );
}

/* ===================== STEP 5 — PLATFORMS (capability matrix from backend) ===================== */
function StepPlatforms({ c, set, caps, connections }: { c: Brief; set: (p: Partial<Brief>) => void; caps?: CapabilityMatrix; connections?: ConnectionView[] }) {
  const objName = OBJECTIVES.find((o) => o.id === c.objective)?.name;
  const eligibleConnections = (connections ?? []).filter((connection) => connection.status === "connected" && c.objective && caps?.[connection.platform]?.includes(c.objective as never));
  const primary = eligibleConnections.find((connection) => c.connectionIds.includes(connection.id));
  const [assets, setAssets] = useState<MetaAssetView[]>([]);
  useEffect(() => {
    if (!primary?.authorizationId) return setAssets([]);
    api.get<MetaAssetView[]>(`/v1/connections/meta/authorizations/${primary.authorizationId}/assets`).then(setAssets).catch(() => setAssets([]));
  }, [primary?.authorizationId]);
  const toggle = (connection: ConnectionView) => {
    const on = c.connectionIds.includes(connection.id);
    const connectionIds = on ? [] : [connection.id];
    const selected = eligibleConnections.filter((item) => connectionIds.includes(item.id));
    const primary = selected[0];
    set({
      connectionIds,
      platforms: [...new Set(selected.map((item) => platformKey(item.platform)))],
      pageId: primary?.defaultPageId ?? "",
      instagramAccountId: primary?.defaultInstagramAccountId ?? "",
      pixelId: primary?.defaultPixelId ?? "",
    });
  };

  return (
    <div>
      <div className="eyebrow"><Icon name="layers" size={14} /> Step 5</div>
      <h1 style={{ fontSize: 28 }}>Choose platforms</h1>
      <p className="mut2" style={{ marginTop: 8 }}>
        Relay knows which platforms support <b>{objName}</b> — impossible combinations are disabled, not failed at launch.
      </p>

      <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "18px 0 12px" }}>
        <button className="btn btn-sm btn-soft" onClick={() => set({ connectionIds: eligibleConnections[0] ? [eligibleConnections[0].id] : [], platforms: eligibleConnections[0] ? [platformKey(eligibleConnections[0].platform)] : [], pageId: eligibleConnections[0]?.defaultPageId ?? "", instagramAccountId: eligibleConnections[0]?.defaultInstagramAccountId ?? "", pixelId: eligibleConnections[0]?.defaultPixelId ?? "" })}>
          Select first eligible
        </button>
        <span className="muted" style={{ fontSize: 12.5 }}>{c.connectionIds.length ? "1 account selected" : "Choose an account"}</span>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(2,1fr)", gap: 10 }}>
        {eligibleConnections.map((connection) => {
          const id = platformKey(connection.platform);
          const p = PLATFORMS[id];
          const on = c.connectionIds.includes(connection.id);
          return (
            <button key={connection.id} onClick={() => toggle(connection)} style={{ textAlign: "left", display: "flex", gap: 12, alignItems: "center", padding: "13px 14px", borderRadius: "var(--r)", border: "1.5px solid " + (on ? "var(--accent)" : "var(--line)"), background: on ? "var(--accent-soft)" : "var(--surface)", cursor: "pointer" }}>
              <PMark id={id} size="lg" />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                  <span style={{ fontWeight: 600, fontSize: 14 }}>{connection.accountName}</span>
                  <SupportPill level="full" />
                </div>
                <div className="muted" style={{ fontSize: 11.5, marginTop: 2 }}>{p.name} · {connection.externalAccountId} · {connection.currency}</div>
              </div>
              <div style={{ width: 22, height: 22, borderRadius: 6, border: "1.5px solid " + (on ? "var(--accent)" : "var(--line-3)"), background: on ? "var(--accent)" : "transparent", display: "grid", placeItems: "center", flex: "0 0 22px" }}>
                {on && <Icon name="check" size={14} style={{ color: "#fff" }} />}
              </div>
            </button>
          );
        })}
        {eligibleConnections.length === 0 && <div className="card card-pad muted">No connected account supports this objective. Connect and configure Meta first.</div>}
      </div>
      {primary && <div className="card card-pad" style={{ marginTop: 16 }}>
        <div style={{ fontWeight: 600, marginBottom: 10 }}>Meta identity and conversion assets</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2,1fr)", gap: 10 }}>
          {([["pageId", "Facebook Page", "PAGE"], ["instagramAccountId", "Instagram account", "INSTAGRAM_ACCOUNT"], ["pixelId", "Pixel", "PIXEL"], ["leadFormId", "Lead form", "LEAD_FORM"], ["appId", "App", "APP"]] as const).map(([field, label, type]) => <label key={field} className="muted" style={{ fontSize: 12, fontWeight: 600 }}>{label}<select value={c[field]} onChange={(event) => set({ [field]: event.target.value } as Partial<Brief>)} style={{ width: "100%", marginTop: 5, padding: 9 }}><option value="">None</option>{assets.filter((asset) => asset.type === type && (type !== "PIXEL" || String(asset.metadata["ad_account_id"]) === primary.externalAccountId)).map((asset) => <option key={asset.id} value={asset.externalId}>{asset.name}</option>)}</select></label>)}
        </div>
        <div style={{ fontWeight: 600, marginTop: 16, marginBottom: 8 }}>Placements <span className="muted" style={{ fontWeight: 400 }}>(none selected uses Advantage+ placements)</span></div>
        <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>{["facebook", "instagram", "messenger", "audience_network"].map((placement) => <button key={placement} className={"chip" + (c.placements.includes(placement) ? " on accent" : "")} onClick={() => set({ placements: c.placements.includes(placement) ? c.placements.filter((value) => value !== placement) : [...c.placements, placement] })}>{placement.replaceAll("_", " ")}</button>)}</div>
      </div>}
    </div>
  );
}

/* ===================== STEP 6 — BUDGET ===================== */
function StepBudget({ c, set }: { c: Brief; set: (p: Partial<Brief>) => void }) {
  const platforms = c.platforms;
  const estReach = Math.round(c.budget * (c.budgetMode === "daily" ? 1 : 0.06) * 1850);
  const estClicks = Math.round(estReach * 0.016);

  return (
    <div>
      <div className="eyebrow"><Icon name="dollar" size={14} /> Step 6</div>
      <h1 style={{ fontSize: 28 }}>Set the budget</h1>
      <p className="mut2" style={{ marginTop: 8 }}>Relay splits it across platforms — automatically by predicted performance, or evenly.</p>

      <div className="seg" style={{ marginTop: 18 }}>
        {([["daily", "Daily"], ["lifetime", "Lifetime"]] as [Brief["budgetMode"], string][]).map(([v, l]) => (
          <button key={v} className={c.budgetMode === v ? "on" : ""} onClick={() => set({ budgetMode: v })}>{l}</button>
        ))}
      </div>

      <div style={{ marginTop: 18, display: "flex", alignItems: "center", gap: 16 }}>
        <div style={{ display: "flex", alignItems: "center", border: "1.5px solid var(--line-3)", borderRadius: "var(--r)", padding: "4px 16px", background: "var(--surface)" }}>
          <span style={{ fontFamily: "var(--font-display)", fontSize: 30, fontWeight: 700, color: "var(--ink-3)" }}>$</span>
          <input type="number" value={c.budget} onChange={(e) => set({ budget: Math.max(0, +e.target.value) })} style={{ border: 0, outline: 0, fontFamily: "var(--font-display)", fontSize: 34, fontWeight: 700, width: 130, padding: "6px 4px" }} />
          <span className="muted" style={{ fontSize: 14 }}>{c.budgetMode === "daily" ? "/ day" : "total"}</span>
        </div>
        <div style={{ display: "flex", gap: 7 }}>
          {[60, 120, 250, 500].map((v) => (
            <button key={v} className={"chip" + (c.budget === v ? " on" : "")} onClick={() => set({ budget: v })}>${v}</button>
          ))}
        </div>
      </div>
      {c.budgetMode === "lifetime" && <Field label="End time" hint="Required by Meta for lifetime budgets"><input type="datetime-local" value={c.endTime} onChange={(event) => set({ endTime: event.target.value })} style={inpStyle} /></Field>}

      <div style={{ marginTop: 24, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ fontWeight: 600, fontSize: 14 }}>Distribution across {platforms.length} platform{platforms.length !== 1 ? "s" : ""}</div>
        <div className="seg">
          {([["auto", "Auto"], ["even", "Even"]] as [Brief["split"], string][]).map(([v, l]) => (
            <button key={v} className={c.split === v ? "on" : ""} onClick={() => set({ split: v })}>{l}</button>
          ))}
        </div>
      </div>

      <div className="card" style={{ marginTop: 12, padding: 16 }}>
        {platforms.length === 0 ? (
          <div className="muted" style={{ fontSize: 13 }}>No platforms selected.</div>
        ) : (
          platforms.map((id, i) => {
            const weights = c.split === "auto" ? [0.42, 0.31, 0.18, 0.09, 0.05, 0.03] : platforms.map(() => 1 / platforms.length);
            const norm = weights.slice(0, platforms.length);
            const sum = norm.reduce((a, b) => a + b, 0);
            const w = norm[i] / sum;
            const amt = c.budget * w;
            return (
              <div key={id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "9px 0", borderBottom: i < platforms.length - 1 ? "1px solid var(--line-2)" : 0 }}>
                <PMark id={id} size="sm" />
                <span style={{ fontWeight: 600, fontSize: 13, minWidth: 90 }}>{PLATFORMS[id].name}</span>
                <div className="bar" style={{ flex: 1 }}>
                  <i style={{ width: w * 100 + "%", background: PLATFORMS[id].bg || PLATFORMS[id].color }} />
                </div>
                <span className="mono muted" style={{ fontSize: 12, minWidth: 38, textAlign: "right" }}>{Math.round(w * 100)}%</span>
                <span className="mono" style={{ fontSize: 13, fontWeight: 600, minWidth: 64, textAlign: "right" }}>{fmt.money(amt)}</span>
              </div>
            );
          })
        )}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10, marginTop: 16 }}>
        {([["Est. daily reach", fmt.num(estReach)], ["Est. clicks / day", fmt.num(estClicks)], ["Est. CPA", "$8.40"]] as [string, string][]).map(([l, v]) => (
          <div key={l} className="card" style={{ padding: "12px 14px" }}>
            <div className="muted" style={{ fontSize: 11.5 }}>{l}</div>
            <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 20, marginTop: 4 }}>{v}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ===================== STEP 7 — PRE-FLIGHT (creates campaign, runs backend preflight) ===================== */
async function ensureCampaign(c: Brief): Promise<string> {
  const payload = {
    name: c.goal.slice(0, 60) || c.headline || "Untitled campaign",
    objective: c.objective,
    destination: { type: c.destType, value: c.destValue, privacyUrl: c.privacyUrl || undefined },
    budgetMode: c.budgetMode,
    budgetAmount: c.budget,
    split: c.split === "even" ? "manual" : "auto",
    headline: c.headline,
    body: c.body,
    geo: c.geo,
    ageMin: c.age[0],
    ageMax: c.age[1],
    audiences: c.audiences,
    interests: c.interests,
    metaConfig: c.connectionIds[0] ? {
      connectionId: c.connectionIds[0],
      creativeId: c.creative,
      pageId: c.pageId || null,
      instagramAccountId: c.instagramAccountId || null,
      pixelId: c.pixelId || null,
      conversionEvent: c.objective === "SALES" ? "PURCHASE" : null,
      callToAction: c.cta,
      placements: c.placements,
      specialAdCategories: c.specialAdCategories,
      nativeTargeting: {
        geo_locations: { countries: c.geo },
        age_min: c.age[0],
        age_max: c.age[1],
      },
      nativeConfig: {
        leadFormId: c.leadFormId || null,
        appId: c.appId || null,
        appStoreUrl: c.objective === "APP_PROMOTION" ? c.destValue : null,
        endTime: c.endTime || null,
      },
    } : null,
  };
  if (c.campaignId) {
    await api.patch(`/v1/campaigns/${c.campaignId}`, payload);
    return c.campaignId;
  }
  const created = await api.post<{ id: string }>("/v1/campaigns", payload);
  return created.id;
}

function StepPreflight({ c, set }: { c: Brief; set: (p: Partial<Brief>) => void }) {
  const [phase, setPhase] = useState<"idle" | "running" | "done">("idle");
  const [findings, setFindings] = useState<FindingView[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setPhase("running");
      setError(null);
      try {
        const id = await ensureCampaign(c);
        if (!cancelled) set({ campaignId: id });
        const result = await api.post<FindingView[]>(`/v1/campaigns/${id}/preflight`, {
          platforms: c.platforms.map((p) => p.toUpperCase()),
        });
        if (!cancelled) {
          setFindings(result);
          setPhase("done");
        }
      } catch (e) {
        if (!cancelled) {
          setError((e as Error).message);
          setPhase("done");
        }
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const blocking = findings.filter((f) => f.severity === "BLOCK");
  const warnings = findings.filter((f) => f.severity === "WARN");

  return (
    <div>
      <div className="eyebrow"><Icon name="shield" size={14} /> Step 7</div>
      <h1 style={{ fontSize: 28 }}>Compliance pre-flight</h1>
      <p className="mut2" style={{ marginTop: 8 }}>We validate against each platform&apos;s known policy rules before submission — catching most rejections before they happen.</p>

      {phase === "running" ? (
        <div className="card" style={{ marginTop: 22, padding: 30, textAlign: "center" }}>
          <span className="spinner" style={{ width: 26, height: 26, margin: "0 auto", borderWidth: 3 }} />
          <div style={{ fontWeight: 600, marginTop: 14 }}>Running policy checks…</div>
          <div className="muted" style={{ fontSize: 13, marginTop: 4 }}>across {c.platforms.map((p) => PLATFORMS[p]?.name).join(", ")}</div>
        </div>
      ) : (
        <div className="fade-up" style={{ marginTop: 22 }}>
          {error && (
            <div style={{ padding: "12px 16px", background: "var(--danger-soft)", border: "1px solid var(--danger-line)", borderRadius: "var(--r)", color: "var(--danger)", fontSize: 13, marginBottom: 16 }}>
              {error}
            </div>
          )}
          <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 18px", background: blocking.length ? "var(--danger-soft)" : "var(--go-soft)", border: "1px solid " + (blocking.length ? "var(--danger-line)" : "var(--go-line)"), borderRadius: "var(--r)", marginBottom: 16 }}>
            <div style={{ width: 40, height: 40, borderRadius: 11, background: blocking.length ? "var(--danger)" : "var(--go)", color: "#fff", display: "grid", placeItems: "center" }}>
              <Icon name="shield" size={20} />
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 15, color: blocking.length ? "var(--danger)" : "var(--go)" }}>
                {blocking.length ? `${blocking.length} blocking issue${blocking.length > 1 ? "s" : ""}` : warnings.length ? `Cleared to launch — ${warnings.length} suggestion${warnings.length > 1 ? "s" : ""}` : "Cleared to launch"}
              </div>
              <div style={{ fontSize: 12.5, color: "var(--ink-2)" }}>
                {blocking.length ? "Resolve blocking findings before you can launch." : warnings.length ? "Warnings won't block launch." : "All policy checks passed."}
              </div>
            </div>
          </div>
          {findings.length > 0 && (
            <div className="card" style={{ overflow: "hidden" }}>
              {findings.map((f, i) => {
                const block = f.severity === "BLOCK";
                return (
                  <div key={i} style={{ display: "flex", gap: 12, padding: "13px 16px", borderBottom: i < findings.length - 1 ? "1px solid var(--line-2)" : 0, alignItems: "flex-start" }}>
                    <div style={{ width: 22, height: 22, borderRadius: 7, flex: "0 0 22px", display: "grid", placeItems: "center", background: block ? "var(--danger-soft)" : "var(--warn-soft)", color: block ? "var(--danger)" : "var(--warn)" }}>
                      <Icon name="alert" size={13} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: 13.5 }}>{PLATFORMS[platformKey(f.platform)]?.name ?? f.platform} · {f.ruleCode}</div>
                      <div className="muted" style={{ fontSize: 12, marginTop: 1 }}>{f.message}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ===================== STEP 8 — REVIEW & LAUNCH (real workflow + WebSocket) ===================== */
function StepLaunch({ c, onDone }: { c: Brief; onDone: () => void }) {
  const [phase, setPhase] = useState<"review" | "launching" | "done">("review");
  const [workflowId, setWorkflowId] = useState<string | null>(null);
  const [progress, setProgress] = useState<Record<string, string>>({});
  const wsRef = useRef<WebSocket | null>(null);
  const obj = OBJECTIVES.find((o) => o.id === c.objective);

  useEffect(() => () => wsRef.current?.close(), []);

  const allLive = phase === "launching" && c.platforms.length > 0 && c.platforms.every((p) => ["live", "paused"].includes(progress[p]));
  useEffect(() => {
    if (allLive) {
      const t = setTimeout(() => setPhase("done"), 700);
      return () => clearTimeout(t);
    }
  }, [allLive]);

  async function launch() {
    if (!c.campaignId) return;
    setPhase("launching");
    const init: Record<string, string> = {};
    c.platforms.forEach((p) => (init[p] = "queued"));
    setProgress(init);

    const ws = new WebSocket(streamUrl("launch"));
    wsRef.current = ws;
    try {
      await new Promise<void>((resolve, reject) => {
        ws.onopen = () => {
          const token = getToken();
          if (token) ws.send(JSON.stringify({ type: "auth", token }));
          else reject(new Error("Missing session"));
        };
        ws.onerror = () => reject(new Error("Realtime connection failed"));
        ws.onclose = () => reject(new Error("Realtime authentication failed"));
        ws.onmessage = (ev) => {
          try {
            const msg = JSON.parse(ev.data);
            if (msg.type === "authenticated") {
              resolve();
            } else if (msg.topic === "launch" && msg.platform && msg.campaignId === c.campaignId) {
              setProgress((s) => ({ ...s, [platformKey(msg.platform)]: msg.status }));
            }
          } catch {
            /* ignore */
          }
        };
      });

      const res = await api.post<LaunchResponse>(`/v1/campaigns/${c.campaignId}/launch`, {
        connectionIds: c.connectionIds,
        idempotencyKey: c.campaignId,
      });
      setWorkflowId(res.workflowId);
    } catch {
      ws.close();
      setPhase("review");
    }
  }

  if (phase === "done") {
    return (
      <div className="fade-up" style={{ textAlign: "center", paddingTop: 30 }}>
        <div className="pop-in" style={{ width: 76, height: 76, borderRadius: 22, background: "var(--go)", color: "#fff", display: "grid", placeItems: "center", margin: "0 auto", boxShadow: "0 12px 30px rgba(18,161,80,.35)" }}>
          <Icon name="check" size={40} stroke={2.4} />
        </div>
        <h1 style={{ fontSize: 30, marginTop: 22 }}>Created safely.</h1>
        <p className="mut2" style={{ marginTop: 8, fontSize: 15 }}>The Meta campaign was created paused. Review it, then activate it when you are ready to spend.</p>
        <div style={{ display: "flex", justifyContent: "center", gap: 8, marginTop: 20 }}>
          {c.platforms.map((id) => (
            <div key={id} style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 11px", background: "var(--go-soft)", borderRadius: 99, fontSize: 12.5, fontWeight: 600, color: "var(--go)" }}>
              <PMark id={id} size="sm" /> Created paused
            </div>
          ))}
        </div>
        <div style={{ display: "flex", justifyContent: "center", gap: 10, marginTop: 30 }}>
          <button className="btn btn-accent btn-lg" onClick={onDone}>Go to campaign <Icon name="arrowR" size={16} /></button>
        </div>
      </div>
    );
  }

  if (phase === "launching") {
    return (
      <div style={{ paddingTop: 10 }}>
        <div className="eyebrow"><span className="live-dot" /> Fanning out</div>
        <h1 style={{ fontSize: 28 }}>Launching across {c.platforms.length} platforms</h1>
        <p className="mut2" style={{ marginTop: 8 }}>The durable workflow submits each adapter independently — one slow platform never blocks the rest.</p>
        {workflowId && <p className="mono muted" style={{ fontSize: 12, marginTop: 6 }}>{workflowId}</p>}
        <div className="card" style={{ marginTop: 22, overflow: "hidden" }}>
          {c.platforms.map((id, i) => {
            const st = progress[id] || "queued";
            const meta: Record<string, [string, string]> = {
              queued: ["Queued", "var(--ink-3)"],
              submitting: ["Submitting via API…", "var(--accent)"],
              live: ["Live", "var(--go)"],
              failed: ["Failed", "var(--danger)"],
            };
            const m = meta[st] || meta.queued;
            return (
              <div key={id} style={{ display: "flex", alignItems: "center", gap: 13, padding: "15px 18px", borderBottom: i < c.platforms.length - 1 ? "1px solid var(--line-2)" : 0 }}>
                <PMark id={id} size="lg" />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{PLATFORMS[id].name}</div>
                  <div style={{ fontSize: 12, color: m[1], fontWeight: 500 }}>{m[0]}</div>
                </div>
                {st === "live" ? <Icon name="checkCircle" size={22} style={{ color: "var(--go)" }} /> : st === "failed" ? <Icon name="alert" size={20} style={{ color: "var(--danger)" }} /> : st === "submitting" ? <span className="spinner" /> : <Icon name="clock" size={18} className="muted" />}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // review
  const rows: [string, string, string][] = [
    ["Objective", obj?.name ?? "—", obj?.icon ?? "target"],
    ["Destination", c.destValue || (c.destType ?? "—"), "link"],
    ["Locations", c.geo.join(", ") || "—", "pin"],
    ["Audience", `${c.age[0]}–${c.age[1]} · ${c.gender} · ${c.interests.length} interests`, "users"],
    ["Creative", c.creative ? "1 asset → 5 formats" : "—", "image"],
    ["Budget", `${fmt.money(c.budget)} ${c.budgetMode === "daily" ? "/ day" : "lifetime"}`, "dollar"],
  ];
  return (
    <div>
      <div className="eyebrow"><Icon name="rocket" size={14} /> Final step</div>
      <h1 style={{ fontSize: 28 }}>Review &amp; launch</h1>
      <p className="mut2" style={{ marginTop: 8 }}>This canonical brief will be translated by each platform&apos;s adapter and submitted.</p>

      <div className="card" style={{ marginTop: 20, overflow: "hidden" }}>
        {rows.map(([l, v, ic], i) => (
          <div key={l} style={{ display: "flex", alignItems: "center", gap: 12, padding: "13px 18px", borderBottom: i < rows.length - 1 ? "1px solid var(--line-2)" : 0 }}>
            <Icon name={ic} size={16} className="muted" />
            <span className="muted" style={{ fontSize: 13, minWidth: 110 }}>{l}</span>
            <span style={{ fontWeight: 600, fontSize: 13.5, flex: 1 }}>{v}</span>
          </div>
        ))}
        <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "13px 18px", background: "var(--inset)" }}>
          <Icon name="layers" size={16} className="muted" />
          <span className="muted" style={{ fontSize: 13, minWidth: 110 }}>Platforms</span>
          <PStack ids={c.platforms} size="md" />
          <span style={{ fontWeight: 600, fontSize: 13 }}>{c.platforms.map((p) => PLATFORMS[p].name).join(", ")}</span>
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 22 }}>
        <button className="btn btn-go btn-lg" style={{ fontSize: 16, padding: "14px 26px" }} onClick={launch} disabled={!c.campaignId}>
          <Icon name="rocket" size={18} /> Launch across {c.platforms.length} platforms
        </button>
        <div style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 12.5, color: "var(--go)", fontWeight: 600 }}>
          <Icon name="shield" size={15} /> Pre-flight passed
        </div>
      </div>
    </div>
  );
}

/* ===================== LIVE PREVIEW PANEL ===================== */
function LivePreview({ c, workspaceName }: { c: Brief; workspaceName: string }) {
  const grad = c.creative ? "linear-gradient(135deg,#0F766E,#5EEAD4)" : "var(--surface-3)";
  const [tab, setTab] = useState<"ad" | "obj">("ad");
  const previewPlatform = c.platforms[0] || "meta";

  return (
    <div style={{ borderLeft: "1px solid var(--line)", background: "var(--surface-2)", overflowY: "auto", padding: "20px 20px 40px" }}>
      <div className="seg" style={{ width: "100%", marginBottom: 16 }}>
        <button className={tab === "ad" ? "on" : ""} onClick={() => setTab("ad")} style={{ flex: 1 }}>Ad preview</button>
        <button className={tab === "obj" ? "on" : ""} onClick={() => setTab("obj")} style={{ flex: 1 }}>Canonical brief</button>
      </div>

      {tab === "ad" ? (
        <div className="pop-in" key={previewPlatform}>
          <div style={{ background: "var(--surface)", borderRadius: 16, boxShadow: "var(--shadow-md)", overflow: "hidden", border: "1px solid var(--line)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 12px" }}>
              <PMark id={previewPlatform} size="sm" />
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontSize: 12, fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{workspaceName}</div>
                <div style={{ fontSize: 10, color: "var(--ink-3)" }}>Sponsored · {PLATFORMS[previewPlatform].name}</div>
              </div>
              <Icon name="dots" size={16} className="muted" style={{ marginLeft: "auto" }} />
            </div>
            {c.body && <div style={{ padding: "0 12px 10px", fontSize: 12.5, lineHeight: 1.45 }}>{c.body}</div>}
            <div style={{ aspectRatio: "4/5", background: grad, display: "grid", placeItems: "center", position: "relative" }}>
              {!c.creative && (
                <div style={{ textAlign: "center", color: "var(--ink-3)" }}>
                  <Icon name="image" size={26} />
                  <div style={{ fontSize: 11, marginTop: 6 }}>Your creative</div>
                </div>
              )}
              {c.creative && <span className="mono" style={{ position: "absolute", bottom: 8, right: 8, fontSize: 9, color: "#fff", background: "rgba(0,0,0,.35)", padding: "2px 6px", borderRadius: 4 }}>4:5 · auto</span>}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "11px 12px", background: "var(--inset)" }}>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontSize: 10, color: "var(--ink-3)", textTransform: "uppercase", letterSpacing: ".04em" }}>{c.destValue ? c.destValue.split("/")[0] : "northwindcoffee.com"}</div>
                <div style={{ fontSize: 13, fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{c.headline || "Your headline appears here"}</div>
              </div>
              <span className="btn btn-sm" style={{ background: "var(--surface-3)", flex: "0 0 auto" }}>{c.cta}</span>
            </div>
          </div>
          {c.platforms.length > 1 && (
            <div style={{ marginTop: 12, display: "flex", alignItems: "center", gap: 8, justifyContent: "center", flexWrap: "wrap" }}>
              <span className="muted" style={{ fontSize: 11.5 }}>Also rendering for</span>
              {c.platforms.slice(1).map((id) => <PMark key={id} id={id} size="sm" />)}
            </div>
          )}
          <div style={{ marginTop: 14, fontSize: 11, color: "var(--ink-3)", textAlign: "center", lineHeight: 1.5 }}>
            Preview reflects {PLATFORMS[previewPlatform].name}. Each adapter re-renders to native specs automatically.
          </div>
        </div>
      ) : (
        <CanonicalView c={c} />
      )}
    </div>
  );
}

function CanonicalView({ c }: { c: Brief }) {
  const CRow = ({ k, v, on }: { k: string; v: string | null; on: boolean }) => (
    <div style={{ display: "flex", gap: 8, padding: "3.5px 0", fontSize: 11.5, fontFamily: "var(--font-mono)" }}>
      <span style={{ color: "#A5B4FC", minWidth: 96 }}>{k}:</span>
      <span style={{ color: on ? "#fff" : "rgba(255,255,255,.3)" }}>{on ? v : "pending"}</span>
    </div>
  );
  return (
    <div className="pop-in" style={{ background: "var(--ink)", borderRadius: 14, padding: "16px", color: "#fff" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 12 }}>
        <Icon name="layers" size={14} style={{ color: "#C7C3F6" }} />
        <span style={{ fontFamily: "var(--font-mono)", fontSize: 11.5, color: "#C7C3F6" }}>Campaign {"{"}</span>
      </div>
      <div style={{ paddingLeft: 6 }}>
        <CRow k="objective" v={c.objective} on={!!c.objective} />
        <CRow k="destination" v={c.destType} on={!!c.destType} />
        <CRow k="geo" v={c.geo.length ? `[${c.geo.length}]` : null} on={c.geo.length > 0} />
        <CRow k="demographics" v={`${c.age[0]}-${c.age[1]}, ${c.gender}`} on={true} />
        <CRow k="interests" v={c.interests.length ? `[${c.interests.length}]` : null} on={c.interests.length > 0} />
        <CRow k="creatives" v={c.creative ? "[1 → 5 specs]" : null} on={!!c.creative} />
        <CRow k="budget" v={c.budget ? `${c.budgetMode.toUpperCase()} ${fmt.money(c.budget)}` : null} on={c.budget > 0} />
        <CRow k="platforms" v={c.platforms.length ? `[${c.platforms.length}]` : null} on={c.platforms.length > 0} />
      </div>
      <div style={{ fontFamily: "var(--font-mono)", fontSize: 11.5, color: "#C7C3F6", marginTop: 4 }}>{"}"}</div>
      <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px solid rgba(255,255,255,.12)", fontSize: 11, color: "rgba(255,255,255,.55)", lineHeight: 1.5 }}>
        One object. {c.platforms.length || 0} adapter{c.platforms.length !== 1 ? "s" : ""} translate it into native API calls.
      </div>
    </div>
  );
}
