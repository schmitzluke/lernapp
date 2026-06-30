"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const result = await signIn("credentials", { email, password, redirect: false });
    if (result?.error) {
      setError("E-Mail oder Passwort falsch");
      setLoading(false);
    } else {
      router.push("/dashboard");
    }
  }

  return (
    <div style={{
      minHeight: "100vh",
      display: "grid",
      gridTemplateColumns: "1fr 1fr",
      background: "var(--bg)",
    }}>

      {/* ── LEFT: Branding ── */}
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        style={{
          background: "var(--surface)",
          borderRight: "1px solid var(--border)",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "48px",
        }}
      >
        {/* Logo */}
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{
            width: 36, height: 36, background: "var(--accent)",
            borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <ShieldCheck />
          </div>
          <span style={{
            fontFamily: "var(--font-geist), sans-serif",
            fontWeight: 800, fontSize: 18, color: "var(--text)", letterSpacing: "-0.03em",
          }}>LernApp</span>
        </div>

        {/* Tagline */}
        <div>
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            style={{
              fontFamily: "var(--font-geist), sans-serif",
              fontSize: 38, fontWeight: 800, color: "var(--text)",
              letterSpacing: "-0.04em", lineHeight: 1.15, marginBottom: 14,
            }}
          >
            Lerne mit<br />
            <span style={{ color: "var(--accent)" }}>System.</span>
          </motion.p>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.25, duration: 0.4 }}
            style={{ fontSize: 14, color: "var(--text-3)", lineHeight: 1.65 }}
          >
            Spaced Repetition, Gamification und strukturierte Kurse —
            alles in einer App.
          </motion.p>
        </div>

        {/* Stats */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.4 }}
          style={{ display: "flex", gap: 32 }}
        >
          {[["32", "Türkisch-Lektionen"], ["SM-2", "Algorithmus"], ["∞", "Wiederholungen"]].map(([n, l]) => (
            <div key={l}>
              <p style={{
                fontFamily: "var(--font-geist), sans-serif",
                fontSize: 22, fontWeight: 800, color: "var(--text)", letterSpacing: "-0.03em",
              }}>{n}</p>
              <p style={{ fontSize: 12, color: "var(--text-3)" }}>{l}</p>
            </div>
          ))}
        </motion.div>
      </motion.div>

      {/* ── RIGHT: Form ── */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "48px" }}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          style={{ width: "100%", maxWidth: 360 }}
        >
          <h1 style={{
            fontFamily: "var(--font-geist), sans-serif",
            fontSize: 26, fontWeight: 800, letterSpacing: "-0.035em", marginBottom: 6,
          }}>Anmelden</h1>
          <p style={{ fontSize: 14, color: "var(--text-3)", marginBottom: 32 }}>
            Noch kein Konto?{" "}
            <Link href="/register" style={{ color: "var(--accent)", fontWeight: 600 }}>Registrieren</Link>
          </p>

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {[
              { label: "E-Mail", type: "email", value: email, set: setEmail, placeholder: "deine@email.de" },
              { label: "Passwort", type: "password", value: password, set: setPassword, placeholder: "••••••••" },
            ].map(({ label, type, value, set, placeholder }, i) => (
              <motion.div
                key={label}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 + i * 0.06, duration: 0.35 }}
              >
                <label style={{ fontSize: 13, fontWeight: 500, color: "var(--text-2)", display: "block", marginBottom: 6 }}>
                  {label}
                </label>
                <input
                  className="input"
                  type={type}
                  value={value}
                  onChange={e => set(e.target.value)}
                  placeholder={placeholder}
                  required
                />
              </motion.div>
            ))}

            {error && (
              <motion.p
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                style={{
                  fontSize: 13, color: "var(--danger)",
                  background: "var(--danger-dim)", padding: "10px 14px",
                  borderRadius: "var(--radius)", border: "1px solid rgba(239,68,68,0.2)",
                }}
              >{error}</motion.p>
            )}

            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35, duration: 0.3 }}
            >
              <motion.button
                type="submit"
                className="btn btn-primary"
                disabled={loading}
                whileHover={{ opacity: 0.9 }}
                whileTap={{ scale: 0.97 }}
                style={{ width: "100%", padding: "13px", fontSize: 14 }}
              >
                {loading ? "Einloggen..." : "Einloggen"}
              </motion.button>
            </motion.div>
          </form>
        </motion.div>
      </div>
    </div>
  );
}

function ShieldCheck() {
  return (
    <svg width="18" height="18" viewBox="0 0 16 16" fill="none">
      <path d="M8 1L14 4V8C14 11.31 11.31 14.62 8 15.5C4.69 14.62 2 11.31 2 8V4L8 1Z"
        fill="black" opacity="0.8" />
      <path d="M5 8L7 10L11 6" stroke="black" strokeWidth="1.5"
        strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
