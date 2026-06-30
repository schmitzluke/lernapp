"use client";

import { motion } from "framer-motion";

type Props = {
  xpFormatted: string;
  level: number;
  title: string;
  streak: number;
  longestStreak: number;
  prog: number;
  xpToGoFormatted: string;
};

const ease = [0.16, 1, 0.3, 1] as const;

export default function DashboardStats({
  xpFormatted, level, title, streak, longestStreak, prog, xpToGoFormatted,
}: Props) {
  return (
    <div>
      {/* Stats Row */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 12 }}>
        {[
          {
            label: "Gesamt XP",
            value: xpFormatted,
            valueColor: "var(--accent)",
            sub: null,
          },
          {
            label: "Level",
            value: String(level),
            valueColor: "var(--text)",
            sub: title,
          },
          {
            label: "Streak",
            value: String(streak),
            valueColor: "var(--text)",
            sub: longestStreak > 1 ? `Rekord: ${longestStreak}` : "Tage am Stück",
            suffix: "🔥",
          },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.07, duration: 0.4, ease }}
            style={{
              background: "var(--surface)",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-lg)",
              padding: "22px 24px",
            }}
          >
            <p style={{ fontSize: 12, color: "var(--text-3)", marginBottom: 6 }}>{stat.label}</p>
            <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
              <p style={{
                fontFamily: "var(--font-geist), sans-serif",
                fontSize: 30, fontWeight: 800, color: stat.valueColor,
                letterSpacing: "-0.04em", lineHeight: 1,
              }}>{stat.value}</p>
              {stat.suffix && <span style={{ fontSize: 20 }}>{stat.suffix}</span>}
            </div>
            {stat.sub && (
              <p style={{ fontSize: 12, color: "var(--text-3)", marginTop: 4 }}>{stat.sub}</p>
            )}
          </motion.div>
        ))}
      </div>

      {/* Progress Bar */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.22, duration: 0.4, ease }}
        style={{
          background: "var(--surface)",
          border: "1px solid var(--border)",
          borderRadius: "var(--radius-lg)",
          padding: "16px 24px",
          display: "flex",
          alignItems: "center",
          gap: 16,
        }}
      >
        <div style={{ flex: 1 }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
            <span style={{ fontSize: 12, color: "var(--text-3)" }}>
              Level {level} → {level + 1}
            </span>
            <span style={{ fontSize: 12, color: "var(--text-2)" }}>{xpToGoFormatted} fehlen</span>
          </div>
          <div className="progress-track">
            <motion.div
              className="progress-fill"
              initial={{ width: "0%" }}
              animate={{ width: `${prog}%` }}
              transition={{ delay: 0.4, duration: 0.8, ease }}
            />
          </div>
        </div>
        <span style={{
          fontSize: 13, fontWeight: 700, color: "var(--accent)",
          minWidth: 36, textAlign: "right",
        }}>{prog}%</span>
      </motion.div>
    </div>
  );
}
