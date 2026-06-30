import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { xpToLevel, levelProgress, xpForNextLevel, getLevelTitle, formatXp } from "@/lib/xp";
import Link from "next/link";
import DashboardStats from "@/components/DashboardStats";
import DashboardCharts from "@/components/DashboardCharts";
import AnimatedCourseList from "@/components/AnimatedCourseList";

const rarityColor: Record<string, string> = {
  common:    "#6b6b6b",
  rare:      "#6366f1",
  epic:      "#a855f7",
  legendary: "#f59e0b",
};

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    include: {
      progress: {
        where: { completed: true },
        include: { course: { select: { title: true, coverEmoji: true, slug: true } } },
        orderBy: { completedAt: "desc" },
        take: 3,
      },
      badges: { include: { badge: true }, orderBy: { earnedAt: "desc" }, take: 6 },
    },
  });

  if (!user) redirect("/login");

  const courses = await prisma.course.findMany({
    where: { isPublished: true },
    include: {
      _count: { select: { lessons: true } },
      progress: {
        where: { userId: user.id, completed: true },
        select: { id: true },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 8,
  });

  const level    = xpToLevel(user.xp);
  const prog     = levelProgress(user.xp);
  const nextXp   = xpForNextLevel(user.xp);
  const title    = getLevelTitle(level);
  const xpToGo  = nextXp - user.xp;

  const dueCards = await prisma.cardReview.count({
    where: { userId: user.id, nextReviewAt: { lte: new Date() } },
  });

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Guten Morgen" : hour < 18 ? "Hallo" : "Guten Abend";

  return (
    <div style={{ padding: "40px 48px", maxWidth: 900, margin: "0 auto" }}>

      {/* ── GREETING ── */}
      <div className="anim-fade-up" style={{ marginBottom: 40 }}>
        <p style={{ fontSize: 13, color: "var(--text-3)", marginBottom: 4 }}>{greeting},</p>
        <h1 style={{
          fontFamily: "var(--font-geist), sans-serif",
          fontSize: 36, fontWeight: 800,
          letterSpacing: "-0.04em", lineHeight: 1.1,
        }}>{user.username}</h1>
      </div>

      {/* ── STATS ROW (animiert via Client Component) ── */}
      <DashboardStats
        xpFormatted={formatXp(user.xp)}
        level={level}
        title={title}
        streak={user.streak}
        longestStreak={user.longestStreak}
        prog={prog}
        xpToGoFormatted={formatXp(xpToGo)}
      />

      {/* ── REVIEW CTA ── */}
      {dueCards > 0 && (
        <div className="anim-fade-up stagger" style={{ "--i": 2, marginTop: 28 } as React.CSSProperties}>
          <Link href="/review" className="link-amber" style={{ padding: "18px 24px", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <div style={{
                width: 36, height: 36, background: "rgba(245,158,11,0.12)",
                borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18,
              }}>🃏</div>
              <div>
                <p style={{ fontWeight: 600, fontSize: 14, color: "var(--text)" }}>
                  {dueCards} Karte{dueCards !== 1 ? "n" : ""} zur Wiederholung
                </p>
                <p style={{ fontSize: 12, color: "var(--text-3)", marginTop: 1 }}>
                  Jetzt üben um den Streak zu halten
                </p>
              </div>
            </div>
            <span style={{
              fontSize: 13, fontWeight: 600, color: "var(--accent)",
              background: "rgba(245,158,11,0.1)", padding: "7px 14px",
              borderRadius: "var(--radius)", flexShrink: 0,
            }}>Üben →</span>
          </Link>
        </div>
      )}

      {/* ── KURSE ── */}
      <div className="anim-fade-up stagger" style={{ "--i": 3, marginTop: 40 } as React.CSSProperties}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
          <h2 style={{
            fontFamily: "var(--font-geist), sans-serif",
            fontSize: 18, fontWeight: 700, letterSpacing: "-0.025em",
          }}>Kurse</h2>
          <Link href="/courses/new" style={{
            fontSize: 13, fontWeight: 600, color: "var(--accent)",
            padding: "6px 12px", background: "var(--accent-dim)",
            borderRadius: "var(--radius-sm)", textDecoration: "none",
          }}>+ Neu</Link>
        </div>

        <AnimatedCourseList
          courses={courses.map(c => ({
            id: c.id,
            title: c.title,
            slug: c.slug,
            description: c.description ?? "",
            coverEmoji: c.coverEmoji,
            coverColor: c.coverColor,
            totalXp: c.totalXp,
            lessonCount: c._count.lessons,
            completedCount: c.progress.length,
          }))}
        />
      </div>

      {/* ── CHARTS ── */}
      <DashboardCharts />

      {/* ── BADGES ── */}
      {user.badges.length > 0 && (
        <div className="anim-fade-up stagger" style={{ "--i": 4, marginTop: 40 } as React.CSSProperties}>
          <h2 style={{
            fontFamily: "var(--font-geist), sans-serif",
            fontSize: 18, fontWeight: 700,
            letterSpacing: "-0.025em", marginBottom: 14,
          }}>Badges</h2>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {user.badges.map(({ badge }) => (
              <div key={badge.id}
                className="badge-icon"
                title={`${badge.name}: ${badge.description}`}
                style={{
                  width: 44, height: 44, borderRadius: 10,
                  background: "var(--surface)",
                  border: `1px solid ${rarityColor[badge.rarity] ?? "#33333380"}`,
                  fontSize: 20,
                }}>
                {badge.icon}
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}
