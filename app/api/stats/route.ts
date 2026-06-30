import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const now = new Date();
  const fourteenDaysAgo = new Date(now);
  fourteenDaysAgo.setDate(now.getDate() - 13);
  fourteenDaysAgo.setHours(0, 0, 0, 0);

  // Abgeschlossene Lektionen der letzten 14 Tage
  const completions = await prisma.userProgress.findMany({
    where: {
      userId: session.user.id,
      completed: true,
      completedAt: { gte: fourteenDaysAgo },
    },
    include: { lesson: { select: { xpReward: true, type: true } } },
    orderBy: { completedAt: "asc" },
  });

  // Gruppieren nach Tag
  const byDay: Record<string, { count: number; xp: number }> = {};
  for (let i = 0; i < 14; i++) {
    const d = new Date(fourteenDaysAgo);
    d.setDate(fourteenDaysAgo.getDate() + i);
    const key = d.toISOString().split("T")[0];
    byDay[key] = { count: 0, xp: 0 };
  }

  for (const c of completions) {
    if (!c.completedAt) continue;
    const key = c.completedAt.toISOString().split("T")[0];
    if (byDay[key]) {
      byDay[key].count++;
      byDay[key].xp += c.lesson.xpReward;
    }
  }

  const activity = Object.entries(byDay).map(([date, data]) => ({
    date,
    day: new Date(date + "T12:00:00").toLocaleDateString("de-DE", { weekday: "short", day: "numeric" }),
    ...data,
  }));

  // Lektionen nach Typ
  const typeCounts = await prisma.userProgress.findMany({
    where: { userId: session.user.id, completed: true },
    include: { lesson: { select: { type: true } } },
  });

  const typeMap: Record<string, number> = { TEXT: 0, FLASHCARDS: 0, QUIZ: 0 };
  for (const t of typeCounts) {
    const type = t.lesson.type;
    if (type in typeMap) typeMap[type]++;
  }

  const totalCompleted = await prisma.userProgress.count({
    where: { userId: session.user.id, completed: true },
  });

  const totalLessons = await prisma.lesson.count();

  return NextResponse.json({
    activity,
    typeMap,
    totalCompleted,
    totalLessons,
    completionRate: totalLessons > 0 ? Math.round((totalCompleted / totalLessons) * 100) : 0,
  });
}
