"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Props = {
  username: string;
  level: number;
  title: string;
  streak: number;
};

const NAV = [
  { href: "/dashboard", label: "Übersicht", icon: IconHome },
  { href: "/courses",   label: "Kurse",     icon: IconBook },
];

export default function AppSidebar({ username, level, title, streak }: Props) {
  const pathname = usePathname();

  return (
    <aside style={{
      position: "fixed",
      top: 0,
      left: 0,
      width: 220,
      height: "100vh",
      background: "var(--surface)",
      borderRight: "1px solid var(--border)",
      display: "flex",
      flexDirection: "column",
      zIndex: 40,
    }}>
      {/* Wordmark — klickbar, führt zur Startseite */}
      <Link
        href="/dashboard"
        style={{
          padding: "20px 20px 0",
          display: "flex",
          alignItems: "center",
          gap: 10,
          textDecoration: "none",
        }}
      >
        {/* Mark: offenes Buch / Seiten-Icon */}
        <svg width="32" height="32" viewBox="0 0 32 32" fill="none" style={{ flexShrink: 0 }}>
          <rect width="32" height="32" rx="8" fill="var(--accent)" opacity="0.15"/>
          <rect width="32" height="32" rx="8" fill="none" stroke="var(--accent)" strokeOpacity="0.35" strokeWidth="1"/>
          {/* Offenes Buch */}
          <path d="M8 11C8 11 11 10 16 10C21 10 24 11 24 11V22C24 22 21 21 16 21C11 21 8 22 8 22V11Z"
            fill="none" stroke="var(--accent)" strokeWidth="1.4" strokeLinejoin="round"/>
          <line x1="16" y1="10" x2="16" y2="21" stroke="var(--accent)" strokeWidth="1.4"/>
          <path d="M10 13.5C11.5 13 13.5 12.8 15 13" stroke="var(--accent)" strokeWidth="1.1" strokeLinecap="round" opacity="0.6"/>
          <path d="M10 15.8C11.5 15.3 13.5 15.1 15 15.3" stroke="var(--accent)" strokeWidth="1.1" strokeLinecap="round" opacity="0.6"/>
          <path d="M17 13C18.5 12.8 20.5 13 22 13.5" stroke="var(--accent)" strokeWidth="1.1" strokeLinecap="round" opacity="0.6"/>
          <path d="M17 15.3C18.5 15.1 20.5 15.3 22 15.8" stroke="var(--accent)" strokeWidth="1.1" strokeLinecap="round" opacity="0.6"/>
        </svg>
        <span style={{
          fontFamily: "var(--font-geist), sans-serif",
          fontSize: 16,
          fontWeight: 700,
          color: "var(--text)",
          letterSpacing: "-0.03em",
        }}>LernApp</span>
      </Link>

      {/* Divider */}
      <div style={{ margin: "18px 20px", height: 1, background: "var(--border)" }} />

      {/* Nav */}
      <nav style={{ padding: "0 10px", display: "flex", flexDirection: "column", gap: 2 }}>
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "9px 12px",
                borderRadius: "var(--radius)",
                fontSize: 14,
                fontWeight: active ? 600 : 400,
                color: active ? "var(--text)" : "var(--text-2)",
                background: active ? "var(--surface-2)" : "transparent",
                transition: "background 0.15s, color 0.15s",
                textDecoration: "none",
              }}
              onMouseEnter={e => {
                if (!active) {
                  (e.currentTarget as HTMLAnchorElement).style.background = "var(--surface-2)";
                  (e.currentTarget as HTMLAnchorElement).style.color = "var(--text)";
                }
              }}
              onMouseLeave={e => {
                if (!active) {
                  (e.currentTarget as HTMLAnchorElement).style.background = "transparent";
                  (e.currentTarget as HTMLAnchorElement).style.color = "var(--text-2)";
                }
              }}
            >
              <Icon active={active} />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* Streak pill */}
      {streak > 0 && (
        <div style={{ margin: "18px 10px 0" }}>
          <div style={{
            padding: "10px 12px",
            borderRadius: "var(--radius)",
            background: "rgba(245,158,11,0.08)",
            border: "1px solid rgba(245,158,11,0.15)",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}>
            <span style={{ fontSize: 18 }}>🔥</span>
            <div>
              <p style={{ fontSize: 13, fontWeight: 700, color: "var(--accent)" }}>{streak} Tage</p>
              <p style={{ fontSize: 11, color: "var(--text-3)" }}>Streak aktiv</p>
            </div>
          </div>
        </div>
      )}

      {/* Spacer */}
      <div style={{ flex: 1 }} />

      {/* Divider */}
      <div style={{ margin: "0 20px 14px", height: 1, background: "var(--border)" }} />

      {/* User info */}
      <Link
        href={`/profile/${username}`}
        style={{
          margin: "0 10px 16px",
          padding: "10px 12px",
          borderRadius: "var(--radius)",
          display: "flex",
          alignItems: "center",
          gap: 10,
          textDecoration: "none",
          transition: "background 0.15s",
        }}
        onMouseEnter={e => (e.currentTarget.style.background = "var(--surface-2)")}
        onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
      >
        <div style={{
          width: 32,
          height: 32,
          borderRadius: "50%",
          background: "var(--accent)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 13,
          fontWeight: 700,
          color: "#000",
          flexShrink: 0,
        }}>
          {username[0].toUpperCase()}
        </div>
        <div style={{ minWidth: 0 }}>
          <p style={{ fontSize: 13, fontWeight: 600, color: "var(--text)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {username}
          </p>
          <p style={{ fontSize: 11, color: "var(--text-3)" }}>Lv.{level} · {title}</p>
        </div>
      </Link>
    </aside>
  );
}

/* ─── Icons ─────────────────────────────────────────────────────────────── */
function IconHome({ active }: { active: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none"
      stroke={active ? "var(--text)" : "var(--text-3)"} strokeWidth="1.5"
      strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 6.5L8 2l6 4.5V14a.5.5 0 01-.5.5h-3.5V10H6v4.5H2.5A.5.5 0 012 14V6.5z"/>
    </svg>
  );
}

function IconBook({ active }: { active: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none"
      stroke={active ? "var(--text)" : "var(--text-3)"} strokeWidth="1.5"
      strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 2.5A1.5 1.5 0 014.5 1H13v13H4.5A1.5 1.5 0 013 12.5v-10z"/>
      <path d="M3 12.5A1.5 1.5 0 004.5 14H13"/>
      <path d="M6 5h4M6 7.5h4"/>
    </svg>
  );
}
