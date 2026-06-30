"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  Cell,
} from "recharts";

interface ActivityDay {
  date: string;
  day: string;
  count: number;
  xp: number;
}

interface Stats {
  activity: ActivityDay[];
  typeMap: Record<string, number>;
  totalCompleted: number;
  totalLessons: number;
  completionRate: number;
}

const ease = [0.16, 1, 0.3, 1] as const;

const TYPE_LABELS: Record<string, { label: string; color: string }> = {
  TEXT:       { label: "Lektionen",    color: "var(--accent)" },
  FLASHCARDS: { label: "Karteikarten", color: "var(--success)" },
  QUIZ:       { label: "Quizze",       color: "#6366f1" },
};

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: "var(--surface-2)",
      border: "1px solid var(--border-2)",
      borderRadius: 8,
      padding: "8px 12px",
      fontSize: 12,
    }}>
      <p style={{ color: "var(--text-3)", marginBottom: 4 }}>{label}</p>
      <p style={{ color: "var(--accent)", fontWeight: 700 }}>+{payload[0]?.value} XP</p>
      <p style={{ color: "var(--text-2)" }}>{payload[1]?.value ?? payload[0]?.payload?.count} Lektionen</p>
    </div>
  );
}

export default function DashboardCharts() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/stats")
      .then(r => r.json())
      .then(data => { setStats(data); setLoading(false); });
  }, []);

  if (loading) {
    return (
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        {[0, 1].map(i => (
          <div key={i} className="skeleton" style={{ height: 180, borderRadius: "var(--radius-lg)" }} />
        ))}
      </div>
    );
  }

  if (!stats) return null;

  const maxXp = Math.max(...stats.activity.map(d => d.xp), 1);
  const hasActivity = stats.activity.some(d => d.count > 0);

  return (
    <div style={{ marginTop: 40 }}>
      <motion.h2
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease }}
        style={{
          fontFamily: "var(--font-geist), sans-serif",
          fontSize: 18, fontWeight: 700,
          letterSpacing: "-0.025em",
          marginBottom: 16,
        }}
      >
        Auswertung
      </motion.h2>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>

        {/* Aktivitäts-Chart */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05, duration: 0.4, ease }}
          style={{
            background: "var(--surface)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-lg)",
            padding: "20px 20px 12px",
          }}
        >
          <p style={{ fontSize: 12, color: "var(--text-3)", marginBottom: 4 }}>XP der letzten 14 Tage</p>
          <p style={{
            fontFamily: "var(--font-geist), sans-serif",
            fontSize: 22, fontWeight: 800, color: "var(--accent)",
            letterSpacing: "-0.03em", marginBottom: 16,
          }}>
            {stats.activity.reduce((s, d) => s + d.xp, 0).toLocaleString("de-DE")} XP
          </p>
          {hasActivity ? (
            <ResponsiveContainer width="100%" height={100}>
              <BarChart data={stats.activity} barSize={8} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <XAxis
                  dataKey="day"
                  tick={{ fontSize: 10, fill: "var(--text-3)" }}
                  tickLine={false}
                  axisLine={false}
                  interval={2}
                />
                <YAxis hide />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(255,255,255,0.03)" }} />
                <Bar dataKey="xp" radius={[4, 4, 0, 0]}>
                  {stats.activity.map((entry, i) => (
                    <Cell
                      key={i}
                      fill={entry.xp > 0 ? "var(--accent)" : "var(--surface-2)"}
                      opacity={entry.xp > 0 ? 0.9 : 1}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div style={{
              height: 100, display: "flex",
              alignItems: "center", justifyContent: "center",
            }}>
              <p style={{ fontSize: 13, color: "var(--text-3)" }}>Noch keine Aktivität — fang an zu lernen!</p>
            </div>
          )}
        </motion.div>

        {/* Rechte Spalte */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>

          {/* Fortschritt gesamt */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.4, ease }}
            style={{
              background: "var(--surface)",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-lg)",
              padding: "18px 20px",
            }}
          >
            <p style={{ fontSize: 12, color: "var(--text-3)", marginBottom: 4 }}>Gesamtfortschritt</p>
            <div style={{ display: "flex", alignItems: "baseline", gap: 6, marginBottom: 10 }}>
              <p style={{
                fontFamily: "var(--font-geist), sans-serif",
                fontSize: 22, fontWeight: 800, color: "var(--text)",
                letterSpacing: "-0.03em",
              }}>{stats.totalCompleted}</p>
              <span style={{ fontSize: 13, color: "var(--text-3)" }}>/ {stats.totalLessons} Lektionen</span>
            </div>
            <div className="progress-track">
              <motion.div
                className="progress-fill"
                initial={{ width: "0%" }}
                animate={{ width: `${stats.completionRate}%` }}
                transition={{ delay: 0.5, duration: 0.9, ease }}
              />
            </div>
            <p style={{ fontSize: 11, color: "var(--text-3)", marginTop: 6 }}>
              {stats.completionRate}% abgeschlossen
            </p>
          </motion.div>

          {/* Lektionen nach Typ */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, duration: 0.4, ease }}
            style={{
              background: "var(--surface)",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-lg)",
              padding: "18px 20px",
              flex: 1,
            }}
          >
            <p style={{ fontSize: 12, color: "var(--text-3)", marginBottom: 12 }}>Nach Typ</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {Object.entries(TYPE_LABELS).map(([type, { label, color }]) => {
                const count = stats.typeMap[type] ?? 0;
                const pct = stats.totalCompleted > 0 ? (count / stats.totalCompleted) * 100 : 0;
                return (
                  <div key={type}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                      <span style={{ fontSize: 12, color: "var(--text-2)" }}>{label}</span>
                      <span style={{ fontSize: 12, color: "var(--text-3)" }}>{count}</span>
                    </div>
                    <div className="progress-track" style={{ height: 4 }}>
                      <motion.div
                        initial={{ width: "0%" }}
                        animate={{ width: `${pct}%` }}
                        transition={{ delay: 0.6, duration: 0.7, ease }}
                        style={{
                          height: 4, borderRadius: 99,
                          background: color,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
