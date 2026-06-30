import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";

export default async function CoursesPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const courses = await prisma.course.findMany({
    where: { isPublished: true },
    include: {
      _count: { select: { lessons: true } },
      progress: {
        where: { userId: session.user.id, completed: true },
        select: { id: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div style={{ padding: "40px 48px", maxWidth: 900, margin: "0 auto" }}>

      {/* Header */}
      <div className="anim-fade-up" style={{
        display: "flex", alignItems: "flex-end",
        justifyContent: "space-between", marginBottom: 32,
      }}>
        <div>
          <p style={{ fontSize: 13, color: "var(--text-3)", marginBottom: 4 }}>
            {courses.length} {courses.length === 1 ? "Kurs" : "Kurse"} verfügbar
          </p>
          <h1 style={{
            fontFamily: "var(--font-geist), sans-serif",
            fontSize: 32, fontWeight: 800, letterSpacing: "-0.04em",
          }}>Kurse</h1>
        </div>
        <Link href="/courses/new" className="btn btn-primary" style={{ padding: "10px 18px" }}>
          + Neuer Kurs
        </Link>
      </div>

      {/* List */}
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {courses.map((course, i) => {
          const completed = course.progress.length;
          const total = course._count.lessons;
          const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

          return (
            <Link
              key={course.id}
              href={`/courses/${course.slug}`}
              className="link-card anim-fade-up stagger"
              style={{
                "--i": i,
                alignItems: "center",
                gap: 16,
                padding: "18px 20px",
              } as React.CSSProperties}
            >
              <div style={{
                width: 48, height: 48, borderRadius: 12,
                background: `${course.coverColor}15`,
                border: `1px solid ${course.coverColor}30`,
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 24, flexShrink: 0,
              }}>{course.coverEmoji}</div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                  <p style={{ fontSize: 15, fontWeight: 600, color: "var(--text)" }}>{course.title}</p>
                  {pct === 100 && <span className="badge badge-green">✓ Fertig</span>}
                </div>
                <p style={{
                  fontSize: 13, color: "var(--text-3)",
                  whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
                }}>{course.description}</p>
                {completed > 0 && pct < 100 && (
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 8 }}>
                    <div className="progress-track" style={{ flex: 1, height: 3 }}>
                      <div className="progress-fill" style={{ width: `${pct}%`, height: 3 }} />
                    </div>
                    <span style={{ fontSize: 11, color: "var(--text-3)" }}>{pct}%</span>
                  </div>
                )}
              </div>

              <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4, flexShrink: 0 }}>
                <span style={{ fontSize: 13, color: "var(--text-3)" }}>{total} Lektionen</span>
                <span style={{ fontSize: 12, color: "var(--accent)", fontWeight: 600 }}>{course.totalXp} XP</span>
              </div>
            </Link>
          );
        })}

        {courses.length === 0 && (
          <Link href="/courses/new" style={{
            display: "flex", flexDirection: "column",
            alignItems: "center", justifyContent: "center",
            padding: 48, border: "1px dashed var(--border-2)",
            borderRadius: "var(--radius-lg)", color: "var(--text-3)",
            textDecoration: "none", gap: 8,
          }}>
            <span style={{ fontSize: 32 }}>📚</span>
            <p style={{ fontSize: 14 }}>Noch keine Kurse — erstelle den ersten</p>
          </Link>
        )}
      </div>
    </div>
  );
}
