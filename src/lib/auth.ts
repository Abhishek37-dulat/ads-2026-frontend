"use client";

import { useEffect, useState } from "react";

// Client-side session: the JWT lives in localStorage and is sent as a Bearer token on every
// request. The backend derives the workspace from the token (no more workspace header).

const TOKEN_KEY = "relay.token";
const USER_KEY = "relay.user";

export interface SessionUser {
  email: string;
  name: string;
  workspaceName: string;
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function setSession(token: string, user: SessionUser) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  window.dispatchEvent(new Event("relay-auth"));
}

export function getUser(): SessionUser | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(USER_KEY);
  return raw ? (JSON.parse(raw) as SessionUser) : null;
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  window.dispatchEvent(new Event("relay-auth"));
}

export function useSessionUser(): SessionUser | null {
  const [user, setUser] = useState<SessionUser | null>(null);
  useEffect(() => {
    const refresh = () => setUser(getUser());
    refresh();
    window.addEventListener("relay-auth", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("relay-auth", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);
  return user;
}
