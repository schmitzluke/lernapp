// ─── SM-2 SPACED REPETITION ALGORITHMUS ─────────────────────────────────────
// Basiert auf dem SuperMemo SM-2 Algorithmus (Basis von Anki)
//
// Qualitätsbewertung (q):
//   0 = Komplett vergessen
//   1 = Falschi, aber Antwort bekannt
//   2 = Falsch, aber leicht zu erinnern
//   3 = Richtig, aber schwer
//   4 = Richtig nach kurzem Zögern
//   5 = Perfekt, sofort

export interface CardState {
  easinessFactor: number; // EF, startet bei 2.5
  interval: number;       // Tage bis nächste Wiederholung
  repetitions: number;    // Wie oft in Folge richtig beantwortet
}

export interface ReviewResult extends CardState {
  nextReviewAt: Date;
}

export function calculateNextReview(
  card: CardState,
  quality: number // 0-5
): ReviewResult {
  let { easinessFactor, interval, repetitions } = card;

  // Neue EF berechnen
  easinessFactor = Math.max(
    1.3,
    easinessFactor + 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)
  );

  if (quality < 3) {
    // Falsch beantwortet → zurück auf Anfang
    repetitions = 0;
    interval = 1;
  } else {
    // Richtig beantwortet
    if (repetitions === 0) {
      interval = 1;
    } else if (repetitions === 1) {
      interval = 6;
    } else {
      interval = Math.round(interval * easinessFactor);
    }
    repetitions += 1;
  }

  const nextReviewAt = new Date();
  nextReviewAt.setDate(nextReviewAt.getDate() + interval);

  return { easinessFactor, interval, repetitions, nextReviewAt };
}

// Karten die heute fällig sind
export function isDue(nextReviewAt: Date): boolean {
  return new Date() >= nextReviewAt;
}

// Human-readable Label für Bewertung
export const QUALITY_LABELS = {
  0: { label: "Vergessen", color: "red", emoji: "😰" },
  1: { label: "Sehr schwer", color: "orange", emoji: "😓" },
  2: { label: "Schwer", color: "yellow", emoji: "😐" },
  3: { label: "Gut", color: "lime", emoji: "🙂" },
  4: { label: "Leicht", color: "green", emoji: "😊" },
  5: { label: "Perfekt", color: "emerald", emoji: "🎯" },
} as const;
