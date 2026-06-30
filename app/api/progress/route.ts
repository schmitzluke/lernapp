import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { XP_REWARDS, xpToLevel } from "@/lib/xp";
import { calculateNextReview } from "@/lib/sm2";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Nicht eingeloggt" }, { status: 401 });
  }

  const { lessonId, score, cardReviews } = await req.json();
  // cardReviews: [{ cardIndex: number, quality: number }]

  const lesson = await prisma.lesson.findUnique({
    where: { id: lessonId },
    include: { course: true },
  });
  if (!lesson) return NextResponse.json({ error: "Lektion nicht gefunden" }, { status: 404 });

  const userId = session.user.id;

  // XP berechnen
  let xpEarned = lesson.xpReward;
  if (score === 100) xpEarned += XP_REWARDS.LESSON_PERFECT - XP_REWARDS.LESSON_COMPLETE;

  // Progress speichern
  await prisma.userProgress.upsert({
    where: { userId_lessonId: { userId, lessonId } },
    update: { completed: true, score, xpEarned, completedAt: new Date() },
    create: {
      userId,
      lessonId,
      courseId: lesson.courseId,
      completed: true,
      score,
      xpEarned,
      completedAt: new Date(),
    },
  });

  // Spaced Repetition für Flashcards aktualisieren
  if (cardReviews?.length > 0) {
    for (const { cardIndex, quality } of cardReviews) {
      const existing = await prisma.cardReview.findUnique({
        where: { userId_lessonId_cardIndex: { userId, lessonId, cardIndex } },
      });

      const currentState = {
        easinessFactor: existing?.easinessFactor ?? 2.5,
        interval: existing?.interval ?? 0,
        repetitions: existing?.repetitions ?? 0,
      };

      const result = calculateNextReview(currentState, quality);

      await prisma.cardReview.upsert({
        where: { userId_lessonId_cardIndex: { userId, lessonId, cardIndex } },
        update: {
          easinessFactor: result.easinessFactor,
          interval: result.interval,
          repetitions: result.repetitions,
          nextReviewAt: result.nextReviewAt,
          lastQuality: quality,
        },
        create: {
          userId,
          lessonId,
          cardIndex,
          easinessFactor: result.easinessFactor,
          interval: result.interval,
          repetitions: result.repetitions,
          nextReviewAt: result.nextReviewAt,
          lastQuality: quality,
        },
      });
    }
  }

  // User XP + Streak aktualisieren
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return NextResponse.json({ error: "User nicht gefunden" }, { status: 404 });

  const newXp = user.xp + xpEarned;
  const oldLevel = xpToLevel(user.xp);
  const newLevel = xpToLevel(newXp);

  // Streak-Logik
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const lastActive = user.lastActiveAt ? new Date(user.lastActiveAt) : null;
  lastActive?.setHours(0, 0, 0, 0);

  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  let newStreak = user.streak;
  if (!lastActive || lastActive < yesterday) {
    // Mehr als 1 Tag inaktiv → Streak reset
    newStreak = 1;
  } else if (lastActive.getTime() === yesterday.getTime()) {
    // Gestern aktiv → Streak erhöhen
    newStreak = user.streak + 1;
  }
  // Heute schon aktiv → keine Änderung

  const newLongestStreak = Math.max(user.longestStreak, newStreak);

  // Streak-Bonus XP
  let bonusXp = 0;
  if (newStreak === 7) bonusXp = XP_REWARDS.STREAK_7_DAYS;
  if (newStreak === 30) bonusXp = XP_REWARDS.STREAK_30_DAYS;
  if (newStreak === 100) bonusXp = XP_REWARDS.STREAK_100_DAYS;

  await prisma.user.update({
    where: { id: userId },
    data: {
      xp: newXp + bonusXp,
      level: newLevel,
      streak: newStreak,
      longestStreak: newLongestStreak,
      lastActiveAt: new Date(),
    },
  });

  return NextResponse.json({
    xpEarned: xpEarned + bonusXp,
    newXp: newXp + bonusXp,
    levelUp: newLevel > oldLevel,
    newLevel,
    newStreak,
    streakBonus: bonusXp > 0,
  });
}
