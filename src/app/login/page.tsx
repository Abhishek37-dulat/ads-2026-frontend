"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { PMark } from "@/components/primitives";
import { API_BASE, api } from "@/lib/api";
import { setSession } from "@/lib/auth";

interface AuthResp {
  token: string;
  user: { email: string; name: string };
  workspace: { name: string };
}
interface RegisterResp {
  pendingVerification: boolean;
  email: string;
  emailSent: boolean;
  message: string;
  devVerifyUrl?: string;
}

type Method = "email" | "phone" | "google";

export default function LoginPage() {
  const router = useRouter();
  const [method, setMethod] = useState<Method>("email");
  const [banner, setBanner] = useState<{ tone: "go" | "danger"; text: string } | null>(null);

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    if (p.get("verified") === "1") setBanner({ tone: "go", text: "Email verified — you can sign in now." });
    else if (p.get("verified") === "0") setBanner({ tone: "danger", text: "That verification link is invalid or expired." });
    else if (p.get("error") === "google") setBanner({ tone: "danger", text: "Google sign-in failed. Please try again." });
    else if (p.get("error") === "google_not_configured") setBanner({ tone: "danger", text: "Google sign-in isn't configured on this server." });
  }, []);

  function onAuthed(r: AuthResp) {
    setSession(r.token, { email: r.user.email, name: r.user.name, workspaceName: r.workspace.name });
    router.replace("/");
  }

  return (
    <div className="login-wrap">
      <BrandPanel />
      <div className="login-form-col">
        <div className="login-card fade-up">
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 22 }}>
            <span className="login-mark"><RelayGlyph /></span>
            <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 18 }}>Relay</span>
          </div>

          <h2 style={{ fontSize: 25, letterSpacing: "-.02em" }}>Welcome back</h2>
          <p className="muted" style={{ fontSize: 13.5, marginTop: 6, color: "var(--color-ink-3)" }}>
            Sign in to orchestrate your campaigns. You can&apos;t enter without verifying.
          </p>

          {banner && (
            <div style={{ marginTop: 16, padding: "10px 13px", borderRadius: 10, fontSize: 12.5, display: "flex", alignItems: "center", gap: 8,
              background: banner.tone === "go" ? "var(--color-go-soft)" : "var(--color-danger-soft)",
              color: banner.tone === "go" ? "var(--color-go)" : "var(--color-danger)" }}>
              <Icon name={banner.tone === "go" ? "check" : "alert"} size={14} /> {banner.text}
            </div>
          )}

          <div className="seg" style={{ width: "100%", marginTop: 18 }}>
            <button className={method === "email" ? "on" : ""} style={{ flex: 1 }} onClick={() => setMethod("email")}>
              <Icon name="inbox" size={14} /> Email
            </button>
            <button className={method === "phone" ? "on" : ""} style={{ flex: 1 }} onClick={() => setMethod("phone")}>
              <Icon name="phone" size={14} /> Phone
            </button>
            <button className={method === "google" ? "on" : ""} style={{ flex: 1 }} onClick={() => setMethod("google")}>
              <Icon name="globe" size={14} /> Google
            </button>
          </div>

          <div style={{ marginTop: 20 }}>
            {method === "email" && <EmailForm onAuthed={onAuthed} />}
            {method === "phone" && <PhoneForm onAuthed={onAuthed} />}
            {method === "google" && <GoogleForm />}
          </div>

          <p className="muted" style={{ fontSize: 11.5, marginTop: 22, lineHeight: 1.5, textAlign: "center", color: "var(--color-ink-4)" }}>
            By continuing you agree to Relay&apos;s Terms &amp; Privacy.
          </p>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- email + password */
function EmailForm({ onAuthed }: { onAuthed: (r: AuthResp) => void }) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsVerify, setNeedsVerify] = useState<string | null>(null); // email pending verification
  const [pending, setPending] = useState<RegisterResp | null>(null); // just signed up
  const [resent, setResent] = useState(false);

  async function submit() {
    setBusy(true);
    setError(null);
    setNeedsVerify(null);
    try {
      if (mode === "signup") {
        const r = await api.post<RegisterResp>("/v1/auth/register", { email, password, name });
        setPending(r);
      } else {
        onAuthed(await api.post<AuthResp>("/v1/auth/login", { email, password }));
      }
    } catch (e) {
      const err = e as Error & { body?: { needsVerification?: boolean; email?: string } };
      if (err.body?.needsVerification) setNeedsVerify(err.body.email ?? email);
      else setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function resend(target: string) {
    setBusy(true);
    try {
      await api.post("/v1/auth/verify/resend", { email: target });
      setResent(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (pending) {
    return (
      <div className="fade-up" style={{ textAlign: "center", padding: "8px 0" }}>
        <div style={{ width: 48, height: 48, borderRadius: 14, background: "var(--color-accent-soft)", color: "var(--color-accent)", display: "grid", placeItems: "center", margin: "0 auto" }}>
          <Icon name="inbox" size={22} />
        </div>
        <h3 className="font-display" style={{ fontSize: 17, marginTop: 12, fontWeight: 700 }}>Verify your email</h3>
        <p className="muted" style={{ fontSize: 13, marginTop: 6, color: "var(--color-ink-3)" }}>
          We sent a verification link to <b>{pending.email}</b>. Click it, then sign in.
        </p>
        {pending.devVerifyUrl && (
          <a href={pending.devVerifyUrl} className="login-link" style={{ display: "inline-block", marginTop: 10, fontSize: 12 }}>
            Dev: open verification link
          </a>
        )}
        <button className="btn btn-ghost btn-lg" style={{ width: "100%", marginTop: 16 }} onClick={() => { setPending(null); setMode("signin"); }}>
          Back to sign in
        </button>
      </div>
    );
  }

  if (needsVerify) {
    return (
      <div className="fade-up" style={{ textAlign: "center", padding: "8px 0" }}>
        <div style={{ width: 48, height: 48, borderRadius: 14, background: "var(--color-warn-soft)", color: "var(--color-warn)", display: "grid", placeItems: "center", margin: "0 auto" }}>
          <Icon name="alert" size={22} />
        </div>
        <h3 className="font-display" style={{ fontSize: 17, marginTop: 12, fontWeight: 700 }}>Email not verified</h3>
        <p className="muted" style={{ fontSize: 13, marginTop: 6, color: "var(--color-ink-3)" }}>
          Verify <b>{needsVerify}</b> before signing in.
        </p>
        {resent ? (
          <p style={{ color: "var(--color-go)", fontSize: 12.5, marginTop: 12 }}>Verification email re-sent.</p>
        ) : (
          <button className="btn btn-accent btn-lg" style={{ width: "100%", marginTop: 16 }} disabled={busy} onClick={() => resend(needsVerify)}>
            {busy ? <Spin /> : <Icon name="refresh" size={15} />} Resend verification email
          </button>
        )}
        <button className="login-link" style={{ display: "block", margin: "12px auto 0", fontSize: 12.5 }} onClick={() => setNeedsVerify(null)}>Back</button>
      </div>
    );
  }

  const valid = email.includes("@") && password.length >= (mode === "signup" ? 8 : 1) && (mode === "signin" || name.trim());

  return (
    <div>
      {mode === "signup" && (
        <IconField icon="users" label="Full name">
          <input className="login-input" placeholder="Ada Lovelace" value={name} onChange={(e) => setName(e.target.value)} />
        </IconField>
      )}
      <IconField icon="inbox" label="Email">
        <input className="login-input" type="email" placeholder="you@company.com" value={email} onChange={(e) => setEmail(e.target.value)} />
      </IconField>
      <IconField icon="lock" label="Password" trailing={<button type="button" className="login-eye" onClick={() => setShow((s) => !s)} tabIndex={-1}><Icon name="eye" size={15} /></button>}>
        <input className="login-input" type={show ? "text" : "password"} placeholder={mode === "signup" ? "At least 8 characters" : "••••••••"} value={password}
          onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === "Enter" && valid && submit()} />
      </IconField>

      {error && <ErrorLine msg={error} />}

      <button className="btn btn-accent btn-lg" style={{ width: "100%", marginTop: 16 }} disabled={busy || !valid} onClick={submit}>
        {busy ? <Spin /> : <Icon name={mode === "signup" ? "sparkles" : "arrowR"} size={16} />}
        {mode === "signup" ? "Create account" : "Sign in"}
      </button>

      <p className="muted" style={{ fontSize: 12.5, marginTop: 14, textAlign: "center", color: "var(--color-ink-3)" }}>
        {mode === "signin" ? "New to Relay?" : "Already have an account?"}{" "}
        <button className="login-link" onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setError(null); }}>
          {mode === "signin" ? "Create one" : "Sign in"}
        </button>
      </p>
    </div>
  );
}

/* ---------------------------------------------------------------- phone OTP */
function PhoneForm({ onAuthed }: { onAuthed: (r: AuthResp) => void }) {
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [stage, setStage] = useState<"phone" | "code">("phone");
  const [devCode, setDevCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send() {
    setBusy(true); setError(null);
    try {
      const r = await api.post<{ devCode: string }>("/v1/auth/otp/start", { phone });
      setDevCode(r.devCode);
      setStage("code");
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  async function verify() {
    setBusy(true); setError(null);
    try { onAuthed(await api.post<AuthResp>("/v1/auth/otp/verify", { phone, code })); }
    catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }

  return (
    <div>
      <IconField icon="phone" label="Phone number">
        <input className="login-input" placeholder="+1 555 010 1234" value={phone} disabled={stage === "code"}
          onChange={(e) => setPhone(e.target.value)} onKeyDown={(e) => e.key === "Enter" && stage === "phone" && phone && send()} />
      </IconField>

      {stage === "code" && (
        <div className="fade-up">
          {devCode && <div className="login-devcode"><Icon name="sparkles" size={14} /> Demo code: <b className="mono" style={{ fontSize: 14 }}>{devCode}</b></div>}
          <IconField icon="lock" label="6-digit code">
            <input className="login-input mono" style={{ letterSpacing: 6, textAlign: "center", fontSize: 17 }} placeholder="••••••" maxLength={6}
              value={code} onChange={(e) => setCode(e.target.value.replace(/[^0-9]/g, ""))} onKeyDown={(e) => e.key === "Enter" && code.length === 6 && verify()} />
          </IconField>
        </div>
      )}

      {error && <ErrorLine msg={error} />}

      <button className="btn btn-accent btn-lg" style={{ width: "100%", marginTop: 16 }}
        disabled={busy || (stage === "phone" ? !phone : code.length !== 6)} onClick={stage === "phone" ? send : verify}>
        {busy ? <Spin /> : <Icon name={stage === "phone" ? "arrowR" : "check"} size={16} />}
        {stage === "phone" ? "Send code" : "Verify & continue"}
      </button>
      {stage === "code" && (
        <button className="login-link" style={{ display: "block", margin: "12px auto 0", fontSize: 12.5 }} onClick={() => { setStage("phone"); setCode(""); setDevCode(null); }}>
          Use a different number
        </button>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- google (real OAuth redirect) */
function GoogleForm() {
  const [busy, setBusy] = useState(false);
  function signIn() {
    setBusy(true);
    window.location.href = `${API_BASE}/api/auth/google/start`;
  }
  return (
    <div>
      <button className="btn btn-ghost btn-lg" style={{ width: "100%", gap: 10, padding: "13px" }} disabled={busy} onClick={signIn}>
        {busy ? <Spin dark /> : <GoogleMark />} Continue with Google
      </button>
      <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "18px 0" }}>
        <div style={{ flex: 1, height: 1, background: "var(--color-line)" }} />
        <span className="muted" style={{ fontSize: 11.5, color: "var(--color-ink-4)" }}>secure OAuth 2.0</span>
        <div style={{ flex: 1, height: 1, background: "var(--color-line)" }} />
      </div>
      <p className="muted" style={{ fontSize: 12, textAlign: "center", color: "var(--color-ink-3)" }}>Redirects to Google, then back to Relay.</p>
    </div>
  );
}

/* ---------------------------------------------------------------- bits */
function IconField({ icon, label, children, trailing }: { icon: string; label: string; children: React.ReactNode; trailing?: React.ReactNode }) {
  return (
    <label className="login-field">
      <span className="login-label">{label}</span>
      <span className="login-input-wrap">
        <Icon name={icon} size={16} className="login-input-ico" />
        {children}
        {trailing}
      </span>
    </label>
  );
}
function ErrorLine({ msg }: { msg: string }) {
  return <div style={{ display: "flex", alignItems: "center", gap: 7, color: "var(--color-danger)", fontSize: 12.5, marginTop: 12 }}><Icon name="alert" size={14} /> {msg}</div>;
}
function Spin({ dark }: { dark?: boolean }) {
  return <span className="spinner" style={dark ? {} : { borderTopColor: "#fff", borderColor: "rgba(255,255,255,.4)" }} />;
}
function RelayGlyph() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <circle cx="5" cy="12" r="2.4" fill="#fff" /><circle cx="18.5" cy="5.5" r="1.8" fill="#fff" opacity="0.9" />
      <circle cx="18.5" cy="12" r="1.8" fill="#fff" opacity="0.9" /><circle cx="18.5" cy="18.5" r="1.8" fill="#fff" opacity="0.9" />
      <path d="M7 11 16.8 5.8M7 12h9.8M7 13 16.8 18.2" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}
function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.7-6.7C35.6 2.6 30.1 0 24 0 14.6 0 6.4 5.4 2.5 13.3l7.8 6.1C12.1 13.2 17.6 9.5 24 9.5Z" />
      <path fill="#4285F4" d="M46.1 24.6c0-1.6-.1-3.1-.4-4.6H24v9.1h12.4c-.5 2.9-2.2 5.3-4.7 7l7.6 5.9C43.9 37.9 46.1 31.8 46.1 24.6Z" />
      <path fill="#FBBC05" d="M10.3 28.6c-.5-1.4-.8-2.9-.8-4.6s.3-3.2.8-4.6l-7.8-6.1C.9 16.5 0 20.1 0 24s.9 7.5 2.5 10.7l7.8-6.1Z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.8 2.3-8.3 2.3-6.4 0-11.9-3.7-13.7-9.9l-7.8 6.1C6.4 42.6 14.6 48 24 48Z" />
    </svg>
  );
}
function BrandPanel() {
  const platforms = ["meta", "google", "tiktok", "linkedin"];
  return (
    <div className="login-brand">
      <BrandMesh />
      <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 11 }}>
        <span className="login-mark" style={{ background: "rgba(255,255,255,.12)" }}><RelayGlyph /></span>
        <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 22, color: "#fff" }}>Relay</span>
      </div>
      <div style={{ position: "relative" }}>
        <div className="eyebrow" style={{ color: "#C7C3F6" }}><span className="live-dot" /> One brief · every platform</div>
        <h1 style={{ fontSize: 38, color: "#fff", letterSpacing: "-.03em", maxWidth: 460, lineHeight: 1.06 }}>Describe one campaign. Launch everywhere.</h1>
        <p style={{ color: "rgba(255,255,255,.66)", marginTop: 16, fontSize: 15, maxWidth: 430 }}>
          A single canonical brief fans out to Meta, Google, TikTok and LinkedIn in parallel — with pre-flight compliance and unified analytics.
        </p>
        <div className="login-fan">
          <span className="login-fan-core"><RelayGlyph /></span>
          <div className="login-fan-nodes">{platforms.map((p) => <span key={p} className="login-fan-node"><PMark id={p} size="sm" /></span>)}</div>
        </div>
      </div>
      <div style={{ position: "relative", display: "flex", gap: 18, fontSize: 12.5, color: "rgba(255,255,255,.5)" }}>
        <span><b style={{ color: "#fff" }}>90s</b> to launch</span>
        <span><b style={{ color: "#fff" }}>~80%</b> rejections caught</span>
        <span><b style={{ color: "#fff" }}>1</b> unified dashboard</span>
      </div>
    </div>
  );
}
function BrandMesh() {
  return (
    <svg className="login-mesh" preserveAspectRatio="xMidYMid slice" viewBox="0 0 600 800">
      <defs>
        <radialGradient id="lm1" cx="75%" cy="18%" r="55%"><stop offset="0" stopColor="#4B3FE4" stopOpacity="0.55" /><stop offset="1" stopColor="#4B3FE4" stopOpacity="0" /></radialGradient>
        <radialGradient id="lm2" cx="20%" cy="85%" r="50%"><stop offset="0" stopColor="#7C3AED" stopOpacity="0.4" /><stop offset="1" stopColor="#7C3AED" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="600" height="800" fill="url(#lm1)" /><rect width="600" height="800" fill="url(#lm2)" />
    </svg>
  );
}
