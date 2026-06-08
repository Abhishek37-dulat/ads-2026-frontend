"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "./Icon";
import { clearSession, getUser, type SessionUser } from "@/lib/auth";

type NavItem =
  | { group: string }
  | { id: string; label: string; icon: string; href: string; badge?: string; dot?: string; cta?: boolean };

const NAV: NavItem[] = [
  { group: "Workspace" },
  { id: "home", label: "Command Center", icon: "home", href: "/" },
  { id: "campaigns", label: "Campaigns", icon: "layers", href: "/campaigns", badge: "6" },
  { id: "analytics", label: "Analytics", icon: "chart", href: "/analytics" },
  { group: "Build" },
  { id: "create", label: "New Campaign", icon: "rocket", href: "/campaigns/new", cta: true },
  { id: "creative", label: "Creative Engine", icon: "image", href: "/creative" },
  { id: "connections", label: "Connections", icon: "plug", href: "/connections", dot: "var(--warn)" },
  { group: "Account" },
  { id: "compliance", label: "Compliance", icon: "shield", href: "/compliance" },
];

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

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);

  useEffect(() => {
    setUser(getUser());
  }, []);

  function logout() {
    clearSession();
    router.replace("/login");
  }

  function isActive(href: string): boolean {
    if (href === "/") return pathname === "/";
    if (href === "/campaigns") return pathname === "/campaigns" || /^\/campaigns\/(?!new)/.test(pathname);
    return pathname === href || pathname.startsWith(href + "/");
  }

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark">
          <RelayGlyph />
        </div>
        <div className="brand-name">Relay</div>
        <span className="brand-dot" style={{ marginLeft: "auto" }} title="All systems operational" />
      </div>

      <div className="ws">
        <div className="ws-logo" style={{ background: "#B45309" }}>
          {(user?.workspaceName ?? "Relay").slice(0, 2).toUpperCase()}
        </div>
        <div className="ws-meta">
          <div className="ws-name">{user?.workspaceName ?? "Workspace"}</div>
          <div className="ws-sub">Workspace</div>
        </div>
        <Icon name="chevDown" size={15} className="muted" />
      </div>

      <nav className="nav">
        {NAV.map((n, i) =>
          "group" in n ? (
            <div key={i} className="nav-label">
              {n.group}
            </div>
          ) : (
            <Link
              key={n.id}
              href={n.href}
              className={"nav-item" + (isActive(n.href) ? " active" : "")}
              style={n.cta && !isActive(n.href) ? { color: "var(--accent)", fontWeight: 600 } : {}}
            >
              <Icon name={n.icon} size={18} className="nav-ico" style={n.cta && !isActive(n.href) ? { color: "var(--accent)" } : {}} />
              {n.label}
              {n.badge && <span className="nav-badge">{n.badge}</span>}
              {n.dot && !n.badge && <span className="nav-dot" style={{ background: n.dot }} />}
              {n.cta && <Icon name="plus" size={15} style={{ marginLeft: "auto" }} />}
            </Link>
          ),
        )}
      </nav>

      <div className="side-foot">
        <div className="user-row">
          <div className="avatar" style={{ background: "linear-gradient(135deg,#4B3FE4,#7C3AED)" }}>
            {(user?.name ?? "U").slice(0, 2).toUpperCase()}
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontWeight: 600, fontSize: 13, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{user?.name ?? "Signed in"}</div>
            <div style={{ fontSize: 11, color: "var(--ink-3)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{user?.email ?? ""}</div>
          </div>
          <button className="icon-btn" title="Sign out" onClick={logout} style={{ width: 30, height: 30 }}>
            <Icon name="external" size={15} />
          </button>
        </div>
      </div>
    </aside>
  );
}
