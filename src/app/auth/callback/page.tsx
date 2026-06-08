"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { setSession } from "@/lib/auth";

/**
 * Landing for the Google OAuth redirect. The backend appends the session to the URL fragment
 * (#token=…&email=…&name=…&workspace=…) — fragments never hit the server, so the token isn't logged.
 */
export default function OAuthCallback() {
  const router = useRouter();
  const [error, setError] = useState(false);

  useEffect(() => {
    const h = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const token = h.get("token");
    if (!token) {
      setError(true);
      const t = setTimeout(() => router.replace("/login?error=google"), 1200);
      return () => clearTimeout(t);
    }
    setSession(token, {
      email: h.get("email") ?? "",
      name: h.get("name") ?? "",
      workspaceName: h.get("workspace") ?? "Workspace",
    });
    router.replace("/");
  }, [router]);

  return (
    <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", color: "var(--color-ink-3)" }}>
      <div style={{ textAlign: "center" }}>
        <div className="spinner" style={{ margin: "0 auto 12px", width: 26, height: 26 }} />
        {error ? "Sign-in failed — redirecting…" : "Signing you in…"}
      </div>
    </div>
  );
}
