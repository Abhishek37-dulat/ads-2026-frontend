// Thin typed fetch client for the Relay backend. Every request carries the JWT as a Bearer
// token; the backend derives the workspace from it and scopes Postgres RLS accordingly.

import { clearSession, getToken } from "./auth";

// Empty = same-origin: the browser calls /v1/... on whatever host served the app, and nginx
// proxies it to the backend. Set NEXT_PUBLIC_API_BASE_URL only for split-origin dev
// (e.g. http://localhost:8080 when running `next dev` without nginx).
export const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getToken();
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      ...(init?.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });
  if (res.status === 401) {
    // token missing/expired — drop the session so the gate sends us to /login
    clearSession();
    throw new Error("Your session expired — please sign in again.");
  }
  if (!res.ok) {
    let message = `${res.status} ${res.statusText}`;
    let body: unknown = null;
    try {
      body = await res.json();
      if ((body as { message?: string })?.message) message = (body as { message: string }).message;
    } catch {
      /* ignore */
    }
    const err = new Error(message) as Error & { status?: number; body?: unknown };
    err.status = res.status;
    err.body = body;
    throw err;
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "POST", body: body ? JSON.stringify(body) : undefined }),
  patch: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "PATCH", body: body ? JSON.stringify(body) : undefined }),
  del: <T>(path: string) => request<T>(path, { method: "DELETE" }),
  upload: <T>(path: string, body: FormData) => request<T>(path, { method: "POST", body }),
};

export function streamUrl(topics: string): string {
  const q = `?topics=${encodeURIComponent(topics)}`;
  const explicit = process.env.NEXT_PUBLIC_WS_BASE_URL;
  if (explicit) return `${explicit}/v1/stream${q}`;
  // same-origin: derive ws/wss from the page's location (works behind nginx)
  if (typeof window !== "undefined") {
    const proto = window.location.protocol === "https:" ? "wss" : "ws";
    return `${proto}://${window.location.host}/v1/stream${q}`;
  }
  return `/v1/stream${q}`;
}
