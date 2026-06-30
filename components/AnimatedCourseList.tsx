"use client";

import { motion } from "framer-motion";
import Link from "next/link";

interface Course {
  id: string;
  title: string;
  slug: string;
  description: string;
  coverEmoji: string;
  coverColor: string;
  totalXp: number;
  lessonCount: number;
  completedCount: number;
}

const ease = [0.16, 1, 0.3, 1] as const;

export default function AnimatedCourseList({ courses }: { courses: Course[] }) {
  if (courses.length === 0) {
    return (
      <Link href="/courses/new" style={{
        display: "flex", alignItems: "center", justifyContent: "center",
        padding: "32px", border: "1px dashed var(--border-2)",
        borderRadius: "var(--radius-lg)", color: "var(--text-3)",
        textDecoration: "none", fontSize: 14, gap: 8,
      }}>
        <span>+</span> Ersten Kurs erstellen
      </Link>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      {courses.map((course, i) => {
        const pct = course.lessonCount > 0
          ? Math.round((course.completedCount / course.lessonCount) * 100)
          : 0;
        const started = course.completedCount > 0;

        return (
          <motion.div
            key={course.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05, duration: 0.35, ease }}
            whileHover={{
              y: -2,
              transition: { duration: 0.2, ease: "easeOut" },
            }}
          >
            <Link
              href={`/courses/${course.slug}`}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 14,
                padding: "14px 18px",
                background: "var(--surface)",
                border: "1px solid var(--border)",
                borderRadius: "var(--radius-lg)",
                textDecoration: "none",
                transition: "border-color 0.15s, background 0.15s, box-shadow 0.2s",
              }}
              onMouseEnter={e => {
                e.currentTarget.style.borderColor = "var(--border-2)";
                e.currentTarget.style.background = "var(--surface-2)";
                e.currentTarget.style.boxShadow = "0 6px 20px rgba(0,0,0,0.3)";
              }}
              onMouseLeave={e => {
                e.currentTarget.style.borderColor = "var(--border)";
                e.currentTarget.style.background = "var(--surface)";
                e.currentTarget.style.boxShadow = "none";
              }}
            >
              <motion.div
                whileHover={{ scale: 1.08, rotate: 4 }}
                transition={{ type: "spring", stiffness: 300, damping: 15 }}
                style={{
                  width: 40, height: 40, borderRadius: 10,
                  background: `${course.coverColor}15`,
                  border: `1px solid ${course.coverColor}30`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 20, flexShrink: 0,
                }}
              >
                {course.coverEmoji}
              </motion.div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                  <p style={{
                    fontSize: 14, fontWeight: 600, color: "var(--text)",
                    whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
                  }}>{course.title}</p>
                  {pct === 100 && (
                    <span style={{
                      fontSize: 10, fontWeight: 700, color: "var(--success)",
                      background: "var(--success-dim)", padding: "2px 7px",
                      borderRadius: 99, flexShrink: 0,
                    }}>✓ Fertig</span>
                  )}
                </div>
                {started && pct < 100 ? (
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <div className="progress-track" style={{ height: 3, flex: 1 }}>
                      <div className="progress-fill" style={{ width: `${pct}%`, height: 3 }} />
                    </div>
                    <span style={{ fontSize: 11, color: "var(--text-3)", flexShrink: 0 }}>
                      {course.completedCount}/{course.lessonCount}
                    </span>
                  </div>
                ) : (
                  <p style={{ fontSize: 12, color: "var(--text-3)" }}>
                    {course.lessonCount} Lektionen · {course.totalXp} XP
                  </p>
                )}
              </div>

              <motion.span
                initial={{ x: 0 }}
                whileHover={{ x: 3 }}
                style={{ color: "var(--text-3)", fontSize: 16, flexShrink: 0 }}
              >→</motion.span>
            </Link>
          </motion.div>
        );
      })}
    </div>
  );
}
