// ─── XP & LEVEL SYSTEM ───────────────────────────────────────────────────────
// Level = floor(sqrt(xp / 100))
// Level 1: 0 XP | Level 10: 10.000 XP | Level 20: 40.000 XP

export function xpToLevel(xp: number): number {
  return Math.max(1, Math.floor(Math.sqrt(xp / 100)));
}

export function levelToXp(level: number): number {
  return level * level * 100;
}

// XP für nächstes Level
export function xpForNextLevel(currentXp: number): number {
  const currentLevel = xpToLevel(currentXp);
  return levelToXp(currentLevel + 1);
}

// Fortschritt in % zum nächsten Level (0-100)
export function levelProgress(xp: number): number {
  const currentLevel = xpToLevel(xp);
  const currentLevelXp = levelToXp(currentLevel);
  const nextLevelXp = levelToXp(currentLevel + 1);
  const raw = ((xp - currentLevelXp) / (nextLevelXp - currentLevelXp)) * 100;
  return Math.min(100, Math.max(0, Math.floor(raw)));
}

// XP-Rewards
export const XP_REWARDS = {
  LESSON_COMPLETE: 20,
  LESSON_PERFECT: 40,     // 100% Score
  STREAK_7_DAYS: 100,
  STREAK_30_DAYS: 500,
  STREAK_100_DAYS: 2000,
  FIRST_COURSE: 200,
  COURSE_COMPLETE: 150,
  DAILY_BONUS: 10,
} as const;

// XP formatieren (z.B. 1200 → "1.200 XP")
export function formatXp(xp: number): string {
  return xp.toLocaleString("de-DE") + " XP";
}

// Level-Titel
export function getLevelTitle(level: number): string {
  if (level < 5) return "Anfänger";
  if (level < 10) return "Lernender";
  if (level < 20) return "Fortgeschrittener";
  if (level < 35) return "Experte";
  if (level < 50) return "Meister";
  return "Legende";
}
