import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";

function buildPrompt(
  lessonType: string,
  lessonTitle: string,
  lessonBrief: string,
  courseTitle: string,
  courseCategory: string,
  courseLang: string | null,
  lessonIndex: number,
  totalLessons: number,
  previousContext: string
): string {
  const contextBlock = previousContext
    ? `\nBereits gelehrte Konzepte (NUR diese dürfen in Aufgaben vorausgesetzt werden):\n${previousContext}\n`
    : "\nDies ist die erste Lektion — keine Vorkenntnisse voraussetzen.\n";

  const base = `Erstelle den vollständigen Inhalt für eine einzelne Lektion. Antworte NUR mit validem JSON.

Kurs: "${courseTitle}" (${courseCategory}${courseLang ? `, Sprache: ${courseLang}` : ""})
Lektion ${lessonIndex + 1}/${totalLessons}: "${lessonTitle}"
Typ: ${lessonType}
Was diese Lektion vermitteln soll: ${lessonBrief}
${contextBlock}`;

  // ── TEXT ────────────────────────────────────────────────────────────────────
  if (lessonType === "TEXT") {
    if (courseCategory === "TECH") {
      return base + `JSON-Felder:
- "text": Markdown-String (Zeilenumbrüche als \\n, KEIN Fenced Code Block darin)
- "codeExample": {"language": string, "code": string} — lauffähiges Beispiel (Zeilenumbrüche als \\n)

Aufbau von text (Markdown):
Emoji + Titel als erste Zeile (Fließtext, keine Überschrift)
Kurze Einleitung warum dieses Konzept wichtig ist (2-3 Sätze)
## Abschnitt 1 — erste Konzepte mit Bullet-Liste (- Begriff: Erklärung)
## Abschnitt 2 — weitere Konzepte oder Besonderheiten
Inline-Code mit Backticks wo sinnvoll. Math mit $...$ wo sinnvoll.
Maximal 300 Wörter — klar und fokussiert, kein Padding.`;
    } else {
      return base + `JSON-Feld: "text" (Markdown-String, Zeilenumbrüche als \\n)

Aufbau (Markdown):
Emoji + Titel
Einleitungssatz warum diese Vokabeln nützlich sind
## Thematischer Gruppenname (z.B. "## Im Restaurant", nie "## Gruppe 1")
• Zielsprachenwort — Deutsche Übersetzung  (eine pro Zeile, mit Beispiel in Klammern wenn hilfreich)
## Zweite Gruppe
• weitere Vokabeln

6-8 Vokabeln gesamt. Nur Wörter die im brief stehen.`;
    }
  }

  // ── CODING ──────────────────────────────────────────────────────────────────
  if (lessonType === "CODING") {
    return base + `JSON-Felder:
- "description": Markdown-String — klare Aufgabenstellung (was soll das Programm tun?), Anforderungen als Bullet-Liste, Zeilenumbrüche als \\n
- "language": Programmiersprache (z.B. "python")
- "starterCode": Gerüst mit TODO-Kommentaren an den Stellen die ausgefüllt werden sollen (\\n für Zeilenumbrüche)
- "solution": vollständige Musterlösung (\\n für Zeilenumbrüche)
- "hints": genau 2 Strings — konkrete Tipps die in die richtige Richtung zeigen ohne die Lösung zu verraten

STRIKT: Nur Syntax/Konzepte nutzen die explizit in der direkt vorherigen TEXT-Lektion eingeführt wurden.`;
  }

  // ── FLASHCARDS ──────────────────────────────────────────────────────────────
  if (lessonType === "FLASHCARDS") {
    const isLang = courseCategory === "LANGUAGE";
    return base + `JSON-Feld: "cards" — Array von Objekten mit "front" und "back"

${isLang
  ? `front: Wort/Phrase in der Zielsprache (${courseLang ?? "Fremdsprache"})
back: Deutsche Übersetzung + kurzes Beispiel in Klammern wenn hilfreich
Mindestens 8 Karten. Genau die Vokabeln aus dem brief, keine anderen.`
  : `front: Begriff, Konzept oder Frage
back: klare, kurze Antwort/Definition (1-2 Sätze)
6-10 Karten. Deckt alle Kernbegriffe aus dem brief ab.`}`;
  }

  // ── QUIZ ────────────────────────────────────────────────────────────────────
  if (lessonType === "QUIZ") {
    return base + `JSON-Felder:
- "question": string — präzise Frage die echtes Verständnis prüft (kein triviales Auswendiglernen)
- "options": Array mit genau 4 Objekten {"text": string, "correct": boolean}
  Genau 1 correct:true. Die 3 falschen Antworten sollen plausibel klingen (typische Missverständnisse).

Wähle eine dieser Frageformen je nach Inhalt:
- Was ist der Unterschied zwischen X und Y?
- Was gibt dieser Code aus?
- Welche Aussage ist korrekt/falsch?
- Wie lautet X auf [Zielsprache]?`;
  }

  return base + `JSON-Feld: "text" (string)`;
}

function parseRetrySeconds(errorMessage: string): number {
  const match = errorMessage.match(/try again in ([0-9.]+)s/i);
  return match ? Math.ceil(parseFloat(match[1])) + 2 : 20; // +2s buffer
}

async function callGroq(body: object, retries = 4): Promise<Response> {
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (res.status === 429 && retries > 0) {
    const errText = await res.text();
    let detail = errText;
    try { detail = JSON.parse(errText).error?.message ?? errText; } catch {}
    const waitSec = parseRetrySeconds(detail);
    console.log(`Rate limit hit — waiting ${waitSec}s before retry (${retries} retries left)`);
    await new Promise(r => setTimeout(r, waitSec * 1000));
    return callGroq(body, retries - 1);
  }

  return res;
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Nicht eingeloggt" }, { status: 401 });
  }

  const { course, lessonIndex, lesson, previousLessons } = await req.json();

  const previousContext = (previousLessons as { title: string; type: string; brief: string }[])
    .map((l, i) => `Lektion ${i + 1} (${l.type}): ${l.title} — ${l.brief}`)
    .join("\n");

  const systemPrompt = buildPrompt(
    lesson.type,
    lesson.title,
    lesson.brief,
    course.title,
    course.category,
    course.language ?? null,
    lessonIndex,
    course.lessons.length,
    previousContext
  );

  const groqRes = await callGroq({
    model: "openai/gpt-oss-120b",
    stream: false,
    temperature: 0.4,
    max_tokens: 1800,
    // No response_format — json_object mode fails when code strings contain newlines
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: `Erstelle jetzt den vollständigen Inhalt für Lektion ${lessonIndex + 1}: "${lesson.title}". Antworte NUR mit dem JSON-Objekt, ohne Erklärungen drumherum.` },
    ],
  });

  if (!groqRes.ok) {
    const errText = await groqRes.text();
    let detail = errText;
    try { detail = JSON.parse(errText).error?.message ?? errText; } catch {}
    return NextResponse.json({ error: `Groq Fehler (${groqRes.status}): ${detail}` }, { status: 502 });
  }

  const data = await groqRes.json();
  const raw = data.choices?.[0]?.message?.content ?? "";

  // Extract JSON from response — model may wrap it in ```json ... ``` fences
  const extracted = (() => {
    const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (fenced) return fenced[1].trim();
    const obj = raw.match(/\{[\s\S]*\}/);
    if (obj) return obj[0];
    return raw.trim();
  })();

  try {
    const content = JSON.parse(extracted);
    return NextResponse.json({ content });
  } catch {
    return NextResponse.json({ error: "Ungültiges JSON", raw }, { status: 500 });
  }
}
