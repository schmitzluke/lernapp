import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";

const STRUCTURE_PROMPT = `Du bist ein erfahrener Lehrplan-Designer. Erstelle eine optimale Kursstruktur als JSON.

LEKTIONSTYPEN — wähle immer den didaktisch besten:
- TEXT: Neues Konzept erklären. Immer wenn etwas zum ersten Mal eingeführt wird.
- CODING: Gelerntes direkt anwenden (nur für TECH). Nach jeder TEXT-Lektion die Konzepte benutzt.
- FLASHCARDS: Auswendiglernen durch Wiederholen — ideal für Vokabeln, Definitionen, Formeln, Befehle.
- QUIZ: Verständnis prüfen — ideal nach 2-3 Lektionen als Zwischencheck, oder wenn Konzepte verwechselt werden können.

GOLDENE REGEL: Jede Lektion hat EINE klare Aufgabe. Nie zu viel auf einmal.

DIDAKTISCHE MUSTER (Beispiele — nicht starr):
- Neues Thema: TEXT → CODING (TECH) oder TEXT → FLASHCARDS (Sprache)
- Viele ähnliche Begriffe: TEXT → FLASHCARDS → QUIZ
- Komplexes Konzept: TEXT → QUIZ (Verständnis prüfen) → CODING (anwenden)
- Vokabeln: TEXT (Einführung) → FLASHCARDS (einprägen) → QUIZ (abrufen)
- Wähle das Muster das am besten zum konkreten Inhalt passt

REGELN:
- 6-8 Lektionen pro Kurs. Klare Progression: einfach → komplex.
- CODING-Aufgaben: NUR Konzepte aus der direkt vorherigen TEXT-Lektion verwenden.
- Jeder brief: 2-3 Sätze, konkret ("lehrt X, Y, Z" oder "übt X mit Y").
- TECH-Kurs: category="TECH", kein language-Feld
- SPRACHE-Kurs: category="LANGUAGE", language=Sprachcode (tr/ar/en/fr/es usw.)
  Türkisch: coverEmoji="🇹🇷" coverColor="#d4956a"
  Arabisch: coverEmoji="🇸🇦" coverColor="#10b981"
- difficulty: 1=Anfänger 2=Grundlagen 3=Fortgeschritten

JSON-Format:
{"title":"...","slug":"kebab-case","description":"1-2 Sätze","coverEmoji":"💻","coverColor":"#6366f1","category":"TECH","difficulty":1,"language":null,"lessons":[{"title":"...","type":"TEXT","brief":"..."},{"title":"...","type":"CODING","brief":"..."}]}`;

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Nicht eingeloggt" }, { status: 401 });
  }

  const { message } = await req.json();
  if (!message?.trim()) {
    return NextResponse.json({ error: "Keine Nachricht" }, { status: 400 });
  }

  function parseRetrySeconds(msg: string) {
    const m = msg.match(/try again in ([0-9.]+)s/i);
    return m ? Math.ceil(parseFloat(m[1])) + 2 : 20;
  }

  async function callGroq(body: object, retries = 4): Promise<Response> {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.status === 429 && retries > 0) {
      const errText = await res.text();
      let detail = errText;
      try { detail = JSON.parse(errText).error?.message ?? errText; } catch {}
      const waitSec = parseRetrySeconds(detail);
      console.log(`Rate limit — waiting ${waitSec}s (${retries} retries left)`);
      await new Promise(r => setTimeout(r, waitSec * 1000));
      return callGroq(body, retries - 1);
    }
    return res;
  }

  const groqRes = await callGroq({
    model: "openai/gpt-oss-120b",
    stream: false,
    temperature: 0.5,
    max_tokens: 1500,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: STRUCTURE_PROMPT },
      { role: "user", content: message },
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

  const extracted = (() => {
    const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (fenced) return fenced[1].trim();
    const obj = raw.match(/\{[\s\S]*\}/);
    if (obj) return obj[0];
    return raw.trim();
  })();

  try {
    const structure = JSON.parse(extracted);
    return NextResponse.json(structure);
  } catch {
    return NextResponse.json({ error: "KI hat kein gültiges JSON erzeugt", raw }, { status: 500 });
  }
}
