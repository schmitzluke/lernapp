import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";

const SYSTEM_PROMPT = `Kurserstellung für LernApp. Antworte NUR mit validem JSON, kein Text davor/danach.

SPRACH-KURS Struktur (category=LANGUAGE/DAWAH/SOCIAL/OTHER):
{"message":"2-3 Sätze","course":{"title":"...","slug":"slug-bindestrich","description":"1-2 Sätze","coverEmoji":"🇹🇷","coverColor":"#d4956a","category":"LANGUAGE","language":"tr","difficulty":1,"lessons":[{"title":"Titel","type":"TEXT","content":{"text":"🌟 Thema\n\nEinleitung.\n\n────────────────────────────────\n\nÜBERSCHRIFT\n• Zielwort — Deutsch\n• Wort2 — Deutsch2\n\nWEITERE ÜBERSCHRIFT\n• Wort3 — Deutsch3"}},{"title":"Karteikarten: Thema","type":"FLASHCARDS","content":{"cards":[{"front":"Zielwort","back":"Deutsch"}]}},{"title":"Quiz: Thema","type":"QUIZ","content":{"question":"Was bedeutet X?","options":[{"text":"Falsch","correct":false},{"text":"Richtig","correct":true},{"text":"Falsch","correct":false},{"text":"Falsch","correct":false}]}}]}}

TECH-KURS Struktur (category=TECH):
{"message":"2-3 Sätze","course":{"title":"...","slug":"slug-bindestrich","description":"1-2 Sätze","coverEmoji":"💻","coverColor":"#6366f1","category":"TECH","difficulty":1,"lessons":[{"title":"Konzept erklären","type":"TEXT","content":{"text":"💡 Konzeptname\n\nErklärung in 2-3 Sätzen.\n\n────────────────────────────────\n\nWICHTIGE PUNKTE\n• Begriff — Erklärung\n• Begriff2 — Erklärung2\n\nCODE-BEISPIEL\n\`\`\`javascript\n// Beispiel-Code hier\nconst x = 5;\nconsole.log(x);\n\`\`\`"}},{"title":"Aufgabe: Konzept anwenden","type":"CODING","content":{"description":"Schreibe eine Funktion die X macht. Anforderungen:\n- Bedingung 1\n- Bedingung 2","language":"javascript","starterCode":"// Deine Lösung hier\nfunction meineFunktion() {\n  \n}","solution":"// Musterlösung\nfunction meineFunktion() {\n  return 42;\n}","hints":["Tipp 1: Denk an..","Tipp 2: Nutze.."]}}]}}

Regeln für SPRACH-Kurse:
- Genau 6 Lektionen: 2× (TEXT + FLASHCARDS + QUIZ)
- TEXT: 6-8 Vokabeln in 2 thematischen Gruppen, Überschriften inhaltlich (nie GRUPPE 1)
- FLASHCARDS: identische Inhalte wie vorherige TEXT (front=Zielsprache, back=Deutsch)
- QUIZ: genau 4 Optionen, genau 1 correct:true
- Türkisch: language="tr", coverEmoji="🇹🇷", coverColor="#d4956a"
- Arabisch: language="ar", coverEmoji="🇸🇦", coverColor="#10b981"

Regeln für TECH-Kurse:
- Genau 6 Lektionen: 3× (TEXT + CODING)
- TEXT: Konzept erklären + Code-Beispiel im richtigen Syntax-Highlighting (\`\`\`sprache)
- CODING: Konkrete Aufgabe passend zum vorherigen TEXT. starterCode mit Gerüst, solution mit vollständiger Lösung, 2 hints
- Aufgaben progressiv: Lektion 1 einfach, Lektion 3 komplexer
- Kein language-Feld bei TECH-Kursen`;

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Nicht eingeloggt" }, { status: 401 });
  }

  if (!process.env.GROQ_API_KEY || process.env.GROQ_API_KEY === "dein_key_hier_einsetzen") {
    return NextResponse.json(
      { error: "GROQ_API_KEY nicht konfiguriert." },
      { status: 503 }
    );
  }

  const { message } = await req.json();
  if (!message?.trim()) {
    return NextResponse.json({ error: "Keine Nachricht" }, { status: 400 });
  }

  const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "openai/gpt-oss-120b",
      stream: true,
      temperature: 0.6,
      max_tokens: 6000,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: message },
      ],
    }),
  });

  if (!groqRes.ok) {
    const errText = await groqRes.text();
    console.error("Groq error:", groqRes.status, errText);
    let detail = "";
    try {
      const parsed = JSON.parse(errText);
      detail = parsed.error?.message ?? parsed.message ?? errText;
    } catch {
      detail = errText;
    }
    return NextResponse.json(
      { error: `Groq API Fehler (${groqRes.status}): ${detail}` },
      { status: 502 }
    );
  }

  // Pipe DeepSeek-R1 SSE stream to client
  // Client reads delta.reasoning_content (thinking) and delta.content (JSON answer)
  return new Response(groqRes.body, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      "X-Accel-Buffering": "no",
    },
  });
}
