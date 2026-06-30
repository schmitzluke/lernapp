import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import DeleteCourseButton from "@/components/DeleteCourseButton";

const TYPE_LABEL: Record<string, string> = {
  TEXT: "Text",
  FLASHCARDS: "Karteikarten",
  QUIZ: "Quiz",
  IMAGE: "Bild",
  AUDIO: "Audio",
  CODING: "Coding-Aufgabe",
};

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const course = await prisma.course.findUnique({
    where: { slug },
    include: {
      lessons: { orderBy: { order: "asc" } },
      creator: { select: { username: true } },
    },
  });

  if (!course) notFound();

  const progress = await prisma.userProgress.findMany({
    where: { userId: session.user.id, courseId: course.id },
  });

  const isCreator = course.creatorId === session.user.id;
  const completedIds = new Set(progress.filter(p => p.completed).map(p => p.lessonId));
  const completedCount = completedIds.size;
  const total = course.lessons.length;
  const progressPct = total > 0 ? Math.round((completedCount / total) * 100) : 0;
  const nextLesson = course.lessons.find(l => !completedIds.has(l.id));
  const isDone = !nextLesson;

  return (
    <div style={{ padding: "40px 48px", maxWidth: 720, margin: "0 auto" }}>

      {/* Back + actions */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 28 }}>
        <Link href="/courses" className="link-back">
          ← Kurse
        </Link>
        {isCreator && <DeleteCourseButton slug={course.slug} />}
      </div>

      {/* Course Header */}
      <div className="anim-fade-up" style={{ marginBottom: 32 }}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 16, marginBottom: 20 }}>
          <div style={{
            width: 52, height: 52, borderRadius: 14,
            background: `${course.coverColor}15`,
            border: `1px solid ${course.coverColor}30`,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 26, flexShrink: 0,
          }}>{course.coverEmoji}</div>
          <div style={{ flex: 1 }}>
            <h1 style={{
              fontFamily: "var(--font-geist), sans-serif",
              fontSize: 26, fontWeight: 800,
              letterSpacing: "-0.035em", marginBottom: 4,
            }}>{course.title}</h1>
            <p style={{ fontSize: 14, color: "var(--text-3)", lineHeight: 1.5 }}>
              {course.description}
            </p>
            <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
              {[`${total} Lektionen`, `${course.totalXp} XP`, `von ${course.creator.username}`].map(label => (
                <span key={label} className="badge badge-neutral">{label}</span>
              ))}
            </div>
          </div>
        </div>

        {/* Progress */}
        <div style={{
          background: "var(--surface)", border: "1px solid var(--border)",
          borderRadius: "var(--radius-lg)", padding: "16px 20px", marginBottom: 12,
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
            <span style={{ fontSize: 13, color: "var(--text-2)" }}>
              {completedCount} von {total} abgeschlossen
            </span>
            <span style={{
              fontSize: 13, fontWeight: 700,
              color: progressPct === 100 ? "var(--success)" : "var(--text-2)",
            }}>{progressPct}%</span>
          </div>
          <div className="progress-track">
            <div
              className={`progress-fill anim-progress${progressPct === 100 ? " progress-fill-green" : ""}`}
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* CTA */}
        {isDone ? (
          <div style={{
            padding: "14px 20px",
            background: "var(--success-dim)",
            border: "1px solid rgba(16,185,129,0.2)",
            borderRadius: "var(--radius-lg)",
            textAlign: "center", fontSize: 14, fontWeight: 600,
            color: "var(--success)",
          }}>✓ Kurs abgeschlossen</div>
        ) : (
          <Link
            href={`/learn/${nextLesson!.id}`}
            className="btn btn-primary"
            style={{ width: "100%", padding: "14px", fontSize: 15, display: "flex" }}
          >
            {completedCount === 0 ? "Kurs starten" : "Weiterlernen"} →
          </Link>
        )}
      </div>

      {/* Divider */}
      <div className="divider" style={{ marginBottom: 24 }} />

      {/* Lektionen */}
      <div className="anim-fade-up stagger" style={{ "--i": 1 } as React.CSSProperties}>
        <h2 style={{
          fontFamily: "var(--font-geist), sans-serif",
          fontSize: 16, fontWeight: 700,
          letterSpacing: "-0.02em", marginBottom: 12,
          color: "var(--text-2)",
        }}>Alle Lektionen</h2>

        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          {course.lessons.map((lesson, i) => {
            const done = completedIds.has(lesson.id);
            const isCurrent = !done && nextLesson?.id === lesson.id;

            return (
              <Link
                key={lesson.id}
                href={`/learn/${lesson.id}`}
                className="link-card"
                style={{
                  alignItems: "center",
                  gap: 12,
                  padding: "12px 16px",
                  background: isCurrent ? "var(--accent-dim)" : "var(--surface)",
                  borderColor: isCurrent ? "rgba(212,149,106,0.25)" : "var(--border)",
                }}
              >
                <div style={{
                  width: 28, height: 28, borderRadius: "50%", flexShrink: 0,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 12, fontWeight: 700,
                  background: done ? "var(--success-dim)" : isCurrent ? "var(--accent-dim)" : "var(--surface-2)",
                  color: done ? "var(--success)" : isCurrent ? "var(--accent)" : "var(--text-3)",
                  border: `1px solid ${done ? "rgba(16,185,129,0.2)" : isCurrent ? "rgba(212,149,106,0.3)" : "var(--border)"}`,
                }}>
                  {done ? "✓" : i + 1}
                </div>

                <div style={{ flex: 1 }}>
                  <p style={{
                    fontSize: 14, fontWeight: done ? 400 : 500,
                    color: done ? "var(--text-3)" : "var(--text)",
                  }}>{lesson.title}</p>
                  <p style={{ fontSize: 12, color: "var(--text-3)", marginTop: 1 }}>
                    {TYPE_LABEL[lesson.type] ?? lesson.type} · +{lesson.xpReward} XP
                  </p>
                </div>

                {isCurrent && (
                  <span style={{
                    fontSize: 11, fontWeight: 700, color: "var(--accent)",
                    background: "var(--accent-dim)", padding: "3px 8px",
                    borderRadius: 99, flexShrink: 0,
                  }}>Aktuell</span>
                )}
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
