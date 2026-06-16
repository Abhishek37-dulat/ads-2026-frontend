"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Sidebar } from "./Sidebar";
import { getToken } from "@/lib/auth";

/**
 * Client-side session gate. Until a token is present, the only reachable route is /login —
 * every other route redirects there. When authenticated, renders the app shell + content.
 */
export function AuthGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);

  useEffect(() => {
    const check = () => setAuthed(!!getToken());
    check();
    setReady(true);
    window.addEventListener("relay-auth", check);
    window.addEventListener("storage", check);
    return () => {
      window.removeEventListener("relay-auth", check);
      window.removeEventListener("storage", check);
    };
  }, []);

  const isPublic = pathname === "/login"
    || pathname.startsWith("/auth/")
    || pathname === "/privacy"
    || pathname === "/terms"
    || pathname === "/data-deletion-status";

  useEffect(() => {
    if (!ready) return;
    if (!authed && !isPublic) router.replace("/login");
    if (authed && pathname === "/login") router.replace("/");
  }, [ready, authed, pathname, isPublic, router]);

  if (!ready) {
    return (
      <div style={{ minHeight: "100vh", display: "grid", placeItems: "center" }}>
        <span className="spinner" style={{ width: 26, height: 26, borderWidth: 3 }} />
      </div>
    );
  }

  if (isPublic) return <>{children}</>;
  if (!authed) return null; // redirecting to /login

  return (
    <div className="app">
      <Sidebar />
      <div className="main">{children}</div>
    </div>
  );
}
