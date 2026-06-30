"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { motion } from "framer-motion";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ email: "", username: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await fetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) { setError(data.error); setLoading(false); return; }
    await signIn("credentials", { email: form.email, password: form.password, redirect: false });
    router.push("/dashboard");
  }

  const fields = [
    { key: "email",    label: "E-Mail",      type: "email",    placeholder: "deine@email.de" },
    { key: "username", label: "Benutzername", type: "text",     placeholder: "dein_name" },
    { key: "password", label: "Passwort",     type: "password", placeholder: "Mindestens 8 Zeichen" },
  ] as const;

  const features = [
    ["🏆", "XP & Level-System",  "Werde mit jedem Fortschritt belohnt"],
    ["🔁", "Spaced Repetition",  "SM-2 Algorithmus für dauerhaftes Lernen"],
    ["🔥", "Daily Streaks",      "Baue Konsistenz über Wochen auf"],
  ];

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
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{
            width: 36, height: 36, background: "var(--accent)",
            borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <svg width="18" height="18" viewBox="0 0 16 16" fill="none">
              <path d="M8 1L14 4V8C14 11.31 11.31 14.62 8 15.5C4.69 14.62 2 11.31 2 8V4L8 1Z"
                fill="black" opacity="0.8"/>
              <path d="M5 8L7 10L11 6" stroke="black" strokeWidth="1.5"
                strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <span style={{
            fontFamily: "var(--font-geist), sans-serif",
            fontWeight: 800, fontSize: 18, color: "var(--text)", letterSpacing: "-0.03em",
          }}>LernApp</span>
        </div>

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
            Dein Lernstil.<br />
            <span style={{ color: "var(--accent)" }}>Dein Tempo.</span>
          </motion.p>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.25, duration: 0.4 }}
            style={{ fontSize: 14, color: "var(--text-3)", lineHeight: 1.65 }}
          >
            Erstelle ein kostenloses Konto und starte deinen ersten Kurs noch heute.
          </motion.p>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {features.map(([icon, title, desc], i) => (
            <motion.div
              key={title}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 + i * 0.07, duration: 0.4 }}
              style={{ display: "flex", gap: 12, alignItems: "flex-start" }}
            >
              <span style={{ fontSize: 18, marginTop: 1 }}>{icon}</span>
              <div>
                <p style={{ fontSize: 13, fontWeight: 600, color: "var(--text)" }}>{title}</p>
                <p style={{ fontSize: 12, color: "var(--text-3)" }}>{desc}</p>
              </div>
            </motion.div>
          ))}
        </div>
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
          }}>Konto erstellen</h1>
          <p style={{ fontSize: 14, color: "var(--text-3)", marginBottom: 32 }}>
            Schon ein Konto?{" "}
            <Link href="/login" style={{ color: "var(--accent)", fontWeight: 600 }}>Einloggen</Link>
          </p>

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {fields.map(({ key, label, type, placeholder }, i) => (
              <motion.div
                key={key}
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
                  value={form[key]}
                  onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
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
                  fontSize: 13, color: "var(--danger)", background: "var(--danger-dim)",
                  padding: "10px 14px", borderRadius: "var(--radius)",
                  border: "1px solid rgba(239,68,68,0.2)",
                }}
              >{error}</motion.p>
            )}

            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4, duration: 0.3 }}
            >
              <motion.button
                type="submit"
                className="btn btn-primary"
                disabled={loading}
                whileHover={{ opacity: 0.9 }}
                whileTap={{ scale: 0.97 }}
                style={{ width: "100%", padding: "13px", fontSize: 14 }}
              >
                {loading ? "Wird erstellt..." : "Konto erstellen"}
              </motion.button>
            </motion.div>
          </form>
        </motion.div>
      </div>
    </div>
  );
}
