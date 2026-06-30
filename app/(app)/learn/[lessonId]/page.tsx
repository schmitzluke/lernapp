"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { motion, AnimatePresence, useAnimate } from "framer-motion";
import confetti from "canvas-confetti";
import { QUALITY_LABELS } from "@/lib/sm2";
import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";

interface Lesson {
  id: string;
  title: string;
  type: "TEXT" | "FLASHCARDS" | "QUIZ" | "CODING";
  xpReward: number;
  courseSlug: string | null;
  courseLanguage: string | null;
  courseCategory: string | null;
  nextLessonId: string | null;
  content: {
    // TEXT
    text?: string;
    codeExample?: { language: string; code: string }; // TECH text lessons
    // FLASHCARDS
    cards?: { front: string; back: string }[];
    // QUIZ
    question?: string;
    options?: { text: string; correct: boolean }[];
    // CODING
    description?: string;
    language?: string;
    starterCode?: string;
    solution?: string;
    hints?: string[];
  };
}

// Map language codes → BCP-47 TTS locale + display name
const LANG_META: Record<string, { locale: string; label: string }> = {
  tr: { locale: "tr-TR", label: "Türkisch" },
  ar: { locale: "ar-SA", label: "Arabisch" },
  en: { locale: "en-US", label: "Englisch" },
  fr: { locale: "fr-FR", label: "Französisch" },
  es: { locale: "es-ES", label: "Spanisch" },
  it: { locale: "it-IT", label: "Italienisch" },
  de: { locale: "de-DE", label: "Deutsch" },
  ru: { locale: "ru-RU", label: "Russisch" },
  ja: { locale: "ja-JP", label: "Japanisch" },
  zh: { locale: "zh-CN", label: "Chinesisch" },
  ko: { locale: "ko-KR", label: "Koreanisch" },
  pt: { locale: "pt-BR", label: "Portugiesisch" },
  nl: { locale: "nl-NL", label: "Niederländisch" },
  pl: { locale: "pl-PL", label: "Polnisch" },
};

function getLangMeta(lang: string | null): { locale: string | null; label: string } {
  if (!lang) return { locale: null, label: "Zielsprache" };
  return LANG_META[lang.toLowerCase()] ?? { locale: lang, label: lang.toUpperCase() };
}

const ease = [0.16, 1, 0.3, 1] as const;

// ─── TTS ─────────────────────────────────────────────────────────────────────

function speak(text: string, locale: string | null) {
  if (!locale) return;
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const utt = new SpeechSynthesisUtterance(text);
  utt.lang = locale;
  utt.rate = 0.85;
  utt.pitch = 1;
  const voices = window.speechSynthesis.getVoices();
  const langPrefix = locale.split("-")[0];
  const preferred = voices.find(v => v.lang.startsWith(langPrefix));
  if (preferred) utt.voice = preferred;
  window.speechSynthesis.speak(utt);
}

function SpeakButton({ text, locale, style }: { text: string; locale: string | null; style?: React.CSSProperties }) {
  if (!locale) return null;
  const [playing, setPlaying] = useState(false);
  function handleClick(e: React.MouseEvent) {
    e.stopPropagation();
    setPlaying(true);
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      const utt = new SpeechSynthesisUtterance(text);
      utt.lang = locale ?? "";
      utt.rate = 0.85;
      const voices = window.speechSynthesis.getVoices();
      const langPrefix = (locale ?? "").split("-")[0];
      const preferred = voices.find(v => v.lang.startsWith(langPrefix));
      if (preferred) utt.voice = preferred;
      utt.onend = () => setPlaying(false);
      utt.onerror = () => setPlaying(false);
      window.speechSynthesis.speak(utt);
    }
    setTimeout(() => setPlaying(false), 3000);
  }
  return (
    <motion.button
      onClick={handleClick}
      whileTap={{ scale: 0.88 }}
      animate={playing ? { scale: [1, 1.12, 1], transition: { repeat: Infinity, duration: 0.6 } } : { scale: 1 }}
      style={{
        background: "none",
        border: "none",
        cursor: "pointer",
        padding: "2px 4px",
        borderRadius: 6,
        color: playing ? "var(--accent)" : "var(--text-3)",
        display: "inline-flex",
        alignItems: "center",
        transition: "color 0.15s",
        flexShrink: 0,
        ...style,
      }}
      title="Aussprechen"
    >
      <svg width="13" height="13" viewBox="0 0 16 16" fill="none">
        <path d="M3 6H1v4h2l4 3V3L3 6z" fill="currentColor"/>
        {playing ? (
          <>
            <path d="M11.5 5.5a4 4 0 010 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            <path d="M13.5 3.5a7 7 0 010 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
          </>
        ) : (
          <path d="M11 6a3 3 0 010 4M13 4a6 6 0 010 8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
        )}
      </svg>
    </motion.button>
  );
}

export default function LearnPage() {
  const { lessonId } = useParams<{ lessonId: string }>();
  const router = useRouter();
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [phase, setPhase] = useState<"loading" | "learn" | "result">("loading");
  const [result, setResult] = useState<{ xpEarned: number; levelUp: boolean; newStreak: number } | null>(null);

  useEffect(() => {
    fetch(`/api/lessons/${lessonId}`)
      .then(r => r.json())
      .then(data => { setLesson(data); setPhase("learn"); });
  }, [lessonId]);

  async function handleComplete(score: number, cardReviews?: { cardIndex: number; quality: number }[]) {
    const res = await fetch("/api/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lessonId, score, cardReviews }),
    });
    const data = await res.json();
    setResult(data);
    setPhase("result");
  }

  if (phase === "loading") {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <motion.div
          animate={{ scale: [1, 1.15, 1], opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }}
          style={{ width: 36, height: 36, background: "var(--accent)", borderRadius: 10 }}
        />
      </div>
    );
  }

  if (phase === "result" && result && lesson) {
    return (
      <ResultScreen
        result={result}
        nextLessonId={lesson.nextLessonId}
        courseSlug={lesson.courseSlug}
        onContinue={() => {
          if (lesson.nextLessonId) {
            router.push(`/learn/${lesson.nextLessonId}`);
          } else {
            router.push(lesson.courseSlug ? `/courses/${lesson.courseSlug}` : "/courses");
          }
        }}
      />
    );
  }

  if (!lesson) return null;

  const langMeta = getLangMeta(lesson.courseLanguage);

  if (lesson.type === "TEXT") return <TextLesson lesson={lesson} locale={langMeta.locale} category={lesson.courseCategory} onComplete={() => handleComplete(100)} />;
  if (lesson.type === "FLASHCARDS") return (
    <FlashcardLesson lesson={lesson} locale={langMeta.locale} langLabel={langMeta.label} onComplete={reviews => {
      const avg = reviews.reduce((s, r) => s + r.quality, 0) / reviews.length;
      handleComplete(Math.round((avg / 5) * 100), reviews);
    }} />
  );
  if (lesson.type === "QUIZ") return (
    <QuizLesson lesson={lesson} onComplete={(correct, total) =>
      handleComplete(Math.round((correct / total) * 100))
    } />
  );
  if (lesson.type === "CODING") return (
    <CodingLesson lesson={lesson} onComplete={score => handleComplete(score)} />
  );

  return null;
}

// ─── SHARED HEADER ────────────────────────────────────────────────────────────

function LessonHeader({ type, title, progress }: { type: string; title: string; progress?: number }) {
  const labels: Record<string, string> = { TEXT: "Lektion", FLASHCARDS: "Karteikarten", QUIZ: "Quiz", CODING: "Coding" };
  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease }}
      style={{
        position: "sticky", top: 0, zIndex: 10,
        background: "var(--bg)",
        backdropFilter: "blur(12px)",
        borderBottom: "1px solid var(--border)",
        padding: "14px 28px",
        display: "flex", alignItems: "center", gap: 16,
      }}
    >
      <div style={{ flex: 1 }}>
        <p style={{ fontSize: 11, fontWeight: 700, color: "var(--text-3)", letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: 1 }}>
          {labels[type] ?? type}
        </p>
        <p style={{ fontSize: 15, fontWeight: 600, color: "var(--text)" }}>{title}</p>
      </div>
      {progress !== undefined && (
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div className="progress-track" style={{ width: 100, height: 4 }}>
            <motion.div
              className="progress-fill"
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.5, ease }}
              style={{ height: 4 }}
            />
          </div>
          <span style={{ fontSize: 12, color: "var(--text-3)", minWidth: 32 }}>{Math.round(progress)}%</span>
        </div>
      )}
    </motion.div>
  );
}

// ─── CODE EXECUTION ───────────────────────────────────────────────────────────

type RunResult = { stdout: string; stderr: string; code: number | null };

// Pyodide singleton — loaded once, reused
let pyodideInstance: unknown = null;
let pyodideLoading: Promise<unknown> | null = null;

async function getPyodide() {
  // Already loaded — return immediately
  if (pyodideInstance) return pyodideInstance;
  // Already loading — wait for the same promise (no duplicate loads)
  if (pyodideLoading) return pyodideLoading;

  pyodideLoading = (async () => {
    // Inject Pyodide script tag if not yet present
    if (!(window as unknown as Record<string, unknown>).loadPyodide) {
      await new Promise<void>((resolve, reject) => {
        const s = document.createElement("script");
        s.src = "https://cdn.jsdelivr.net/pyodide/v0.27.0/full/pyodide.js";
        s.onload = () => resolve();
        s.onerror = () => reject(new Error("Pyodide konnte nicht geladen werden"));
        document.head.appendChild(s);
      });
    }
    const py = await (window as unknown as { loadPyodide: (opts: object) => Promise<unknown> })
      .loadPyodide({ indexURL: "https://cdn.jsdelivr.net/pyodide/v0.27.0/full/" });
    pyodideInstance = py;
    return py;
  })();

  // After the first call resolves, pyodideInstance is set.
  // Subsequent callers check pyodideInstance first and skip this path entirely.
  return pyodideLoading;
}

// Detect top-level imports in Python source
function detectImports(source: string): string[] {
  const pkgs: string[] = [];
  for (const line of source.split("\n")) {
    const m = line.match(/^\s*(?:import|from)\s+([a-zA-Z_][a-zA-Z0-9_]*)/);
    if (m) pkgs.push(m[1]);
  }
  // Map common module names to pip package names
  const PIP: Record<string, string> = {
    sympy: "sympy", numpy: "numpy", pandas: "pandas",
    matplotlib: "matplotlib", scipy: "scipy", sklearn: "scikit-learn",
    requests: "requests", PIL: "Pillow",
  };
  return [...new Set(pkgs.map(p => PIP[p]).filter(Boolean))];
}

async function runPython(source: string): Promise<RunResult> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const py = await getPyodide() as any;

  let stdout = "";
  let stderr = "";

  py.setStdout({ batched: (t: string) => { stdout += t; } });
  py.setStderr({ batched: (t: string) => { stderr += t; } });

  // Install missing packages via micropip
  const pkgs = detectImports(source);
  if (pkgs.length > 0) {
    try {
      await py.loadPackagesFromImports(source);
    } catch {
      // Fallback: micropip
      try {
        const micropip = py.pyimport("micropip");
        for (const pkg of pkgs) {
          await micropip.install(pkg);
        }
      } catch { /* ignore */ }
    }
  }

  try {
    await py.runPythonAsync(source);
    return { stdout, stderr, code: stderr ? 1 : 0 };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { stdout, stderr: msg, code: 1 };
  }
}

async function runCode(lang: string, source: string): Promise<RunResult> {
  if (lang === "python" || lang === "py") {
    return runPython(source);
  }
  // All other languages → server-side Wandbox proxy
  const res = await fetch("/api/run", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ language: lang, code: source }),
  });
  if (!res.ok) throw new Error(`Run API ${res.status}`);
  return res.json();
}

// ─── LESSON CONTENT RENDERER ─────────────────────────────────────────────────

function CodeBlock({ code, lang }: { code: string; lang: string }) {
  const [copied, setCopied] = useState(false);
  const [running, setRunning] = useState(false);
  const [output, setOutput] = useState<RunResult | null>(null);

  const runnable = !!lang && lang !== "code" && lang !== "text";

  function copy() {
    navigator.clipboard.writeText(code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  }

  const [runStatus, setRunStatus] = useState<"idle" | "loading-pyodide" | "running">("idle");

  async function run() {
    setRunning(true);
    setOutput(null);
    const isPython = lang === "python" || lang === "py";
    if (isPython && !pyodideInstance) setRunStatus("loading-pyodide");
    else setRunStatus("running");
    try {
      const result = await runCode(lang, code);
      setOutput(result);
    } catch {
      setOutput({ stdout: "", stderr: "Fehler beim Ausführen", code: 1 });
    } finally {
      setRunning(false);
      setRunStatus("idle");
    }
  }

  const runLabel = runStatus === "loading-pyodide"
    ? "Python lädt…"
    : runStatus === "running"
    ? "Läuft…"
    : "▶ Ausführen";

  return (
    <div style={{
      position: "relative", background: "#0d1117",
      border: "1px solid rgba(255,255,255,0.08)",
      borderRadius: "var(--radius-lg)", margin: "16px 0", overflow: "hidden",
    }}>
      {/* Header */}
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "8px 14px",
        borderBottom: "1px solid rgba(255,255,255,0.06)",
        background: "rgba(255,255,255,0.03)",
      }}>
        <span style={{ fontSize: 11, color: "rgba(255,255,255,0.35)", fontFamily: "monospace", letterSpacing: "0.04em" }}>
          {lang || "code"}
        </span>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          {runnable && (
            <button onClick={run} disabled={running} style={{
              background: running ? "rgba(127,176,105,0.1)" : "rgba(127,176,105,0.18)",
              border: "1px solid rgba(127,176,105,0.3)",
              borderRadius: 6, padding: "2px 10px",
              fontSize: 11, fontWeight: 600, color: running ? "rgba(127,176,105,0.5)" : "#7fb069",
              cursor: running ? "not-allowed" : "pointer", transition: "all 0.15s",
              display: "flex", alignItems: "center", gap: 5,
            }}>
              {running
                ? <><span style={{ display: "inline-block", animation: "spin 0.8s linear infinite" }}>⟳</span> {runLabel}</>
                : runLabel}
            </button>
          )}
          <button onClick={copy} style={{
            background: "none", border: "none", cursor: "pointer",
            fontSize: 11, color: copied ? "var(--success)" : "rgba(255,255,255,0.4)",
            padding: "2px 6px", borderRadius: 4, transition: "color 0.15s",
          }}>
            {copied ? "✓ Kopiert" : "Kopieren"}
          </button>
        </div>
      </div>

      <pre style={{
        margin: 0, padding: "16px 18px", fontSize: 13, lineHeight: 1.7,
        color: "#e6edf3", fontFamily: "ui-monospace, 'Cascadia Code', monospace",
        overflowX: "auto", whiteSpace: "pre",
      }}><code>{code}</code></pre>

      {/* Output panel */}
      {output && (
        <div style={{
          borderTop: "1px solid rgba(255,255,255,0.06)",
          background: "#0a0e14", padding: "12px 18px",
        }}>
          <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.1em", color: "rgba(255,255,255,0.25)", marginBottom: 6 }}>
            AUSGABE {output.code !== null && output.code !== 0 && <span style={{ color: "#e07350" }}>· Exit {output.code}</span>}
          </div>
          {output.stdout && (
            <pre style={{ margin: 0, fontSize: 13, lineHeight: 1.6, color: "#a8ff78", fontFamily: "ui-monospace, monospace", whiteSpace: "pre-wrap" }}>
              {output.stdout}
            </pre>
          )}
          {output.stderr && (
            <pre style={{ margin: 0, fontSize: 12, lineHeight: 1.6, color: "#e07350", fontFamily: "ui-monospace, monospace", whiteSpace: "pre-wrap" }}>
              {output.stderr}
            </pre>
          )}
          {!output.stdout && !output.stderr && (
            <span style={{ fontSize: 12, color: "rgba(255,255,255,0.3)" }}>(keine Ausgabe)</span>
          )}
        </div>
      )}
    </div>
  );
}

function MarkdownContent({ text, locale }: { text: string; locale: string | null }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkMath]}
      rehypePlugins={[rehypeKatex]}
      components={/* eslint-disable-next-line @typescript-eslint/no-explicit-any */ ({
        h1: ({ children }: { children?: React.ReactNode; [k: string]: unknown }) => (
          <h1 style={{ fontSize: 18, fontWeight: 700, color: "var(--text)", letterSpacing: "-0.03em", margin: "20px 0 10px" }}>{children}</h1>
        ),
        h2: ({ children }: { children?: React.ReactNode; [k: string]: unknown }) => (
          <div style={{ marginTop: 28, marginBottom: 10 }}>
            <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: "0.12em", color: "var(--accent)", textTransform: "uppercase" }}>{children}</span>
          </div>
        ),
        h3: ({ children }: { children?: React.ReactNode; [k: string]: unknown }) => (
          <h3 style={{ fontSize: 14, fontWeight: 700, color: "var(--text)", margin: "16px 0 6px" }}>{children}</h3>
        ),
        p: ({ children }: { children?: React.ReactNode; [k: string]: unknown }) => {
          const raw = typeof children === "string" ? children : "";
          if (raw.startsWith("•")) {
            const content = raw.slice(1).trim();
            const sep = content.indexOf(" — ");
            if (sep > -1) {
              const word = content.slice(0, sep);
              const translation = content.slice(sep + 3);
              return (
                <div style={{ display: "flex", alignItems: "center", padding: "7px 0", borderBottom: "1px solid var(--border)" }}>
                  <span style={{ fontSize: 15, fontWeight: 700, color: "var(--text)", letterSpacing: "-0.01em", marginRight: 4 }}>{word}</span>
                  <SpeakButton text={word} locale={locale} />
                  <span style={{ fontSize: 13, color: "var(--text-3)", margin: "0 8px" }}>—</span>
                  <span style={{ fontSize: 14, color: "var(--text-2)", flex: 1 }}>{translation}</span>
                </div>
              );
            }
          }
          return <p style={{ fontSize: 14, color: "var(--text-2)", lineHeight: 1.75, marginBottom: 8 }}>{children}</p>;
        },
        ul: ({ children }: { children?: React.ReactNode; [k: string]: unknown }) => <ul style={{ margin: "8px 0 12px", paddingLeft: 0, listStyle: "none" }}>{children}</ul>,
        ol: ({ children }: { children?: React.ReactNode; [k: string]: unknown }) => <ol style={{ margin: "8px 0 12px", paddingLeft: "1.4em", color: "var(--text-2)", fontSize: 14, lineHeight: 1.7 }}>{children}</ol>,
        li: ({ children }: { children?: React.ReactNode; [k: string]: unknown }) => (
          <div style={{ display: "flex", gap: 10, padding: "4px 0", alignItems: "flex-start" }}>
            <span style={{ color: "var(--accent)", fontSize: 11, marginTop: 4, flexShrink: 0 }}>◆</span>
            <span style={{ fontSize: 14, color: "var(--text)", lineHeight: 1.65 }}>{children}</span>
          </div>
        ),
        code: ({ className, children }: { className?: string; children?: React.ReactNode; [key: string]: unknown }) => {
          const match = /language-(\w+)/.exec(className ?? "");
          const isBlock = !!match || String(children).includes("\n");
          if (isBlock) {
            return <CodeBlock code={String(children).replace(/\n$/, "")} lang={match?.[1] ?? ""} />;
          }
          return (
            <code style={{
              fontFamily: "ui-monospace, 'Cascadia Code', monospace",
              fontSize: "0.88em", background: "var(--surface-2)",
              border: "1px solid var(--border-2)", borderRadius: 4,
              padding: "1px 6px", color: "var(--accent-2)",
            }}>{children}</code>
          );
        },
        hr: () => <div style={{ height: 1, background: "var(--border-2)", margin: "20px 0" }} />,
        strong: ({ children }: { children?: React.ReactNode; [k: string]: unknown }) => <strong style={{ fontWeight: 700, color: "var(--text)" }}>{children}</strong>,
        blockquote: ({ children }: { children?: React.ReactNode; [k: string]: unknown }) => (
          <blockquote style={{ borderLeft: "3px solid var(--accent)", paddingLeft: 14, margin: "12px 0", color: "var(--text-2)", fontStyle: "italic" }}>{children}</blockquote>
        ),
        table: ({ children }: { children?: React.ReactNode; [k: string]: unknown }) => (
          <div style={{ overflowX: "auto", margin: "12px 0" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>{children}</table>
          </div>
        ),
        th: ({ children }: { children?: React.ReactNode; [k: string]: unknown }) => (
          <th style={{ padding: "8px 12px", background: "var(--surface-2)", color: "var(--text)", fontWeight: 700, textAlign: "left", borderBottom: "1px solid var(--border-2)" }}>{children}</th>
        ),
        td: ({ children }: { children?: React.ReactNode; [k: string]: unknown }) => (
          <td style={{ padding: "8px 12px", color: "var(--text-2)", borderBottom: "1px solid var(--border)" }}>{children}</td>
        ),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } as any)}
    >
      {text}
    </ReactMarkdown>
  );
}

// ─── TEXT LESSON ──────────────────────────────────────────────────────────────

function TextLesson({ lesson, locale, category, onComplete }: { lesson: Lesson; locale: string | null; category: string | null; onComplete: () => void }) {
  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)" }}>
      <LessonHeader type={lesson.type} title={lesson.title} />
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.45, ease }}
        style={{ maxWidth: 680, margin: "0 auto", padding: "40px 24px" }}
      >
        <div style={{
          background: "var(--surface)", border: "1px solid var(--border)",
          borderRadius: "var(--radius-lg)", padding: "32px 36px", marginBottom: 24,
        }}>
          {category === "TECH" && (
            <div style={{
              display: "inline-flex", alignItems: "center", gap: 6,
              background: "rgba(99,102,241,0.12)", border: "1px solid rgba(99,102,241,0.25)",
              borderRadius: 99, padding: "3px 10px", marginBottom: 20,
              fontSize: 11, fontWeight: 700, color: "#818cf8", letterSpacing: "0.06em",
            }}>
              <span>⚙</span> TECH
            </div>
          )}
          {lesson.content.text
            ? <MarkdownContent text={lesson.content.text} locale={locale} />
            : <p style={{ color: "var(--text-3)", fontSize: 14 }}>Kein Inhalt</p>
          }
          {lesson.content.codeExample && (
            <CodeBlock
              code={lesson.content.codeExample.code}
              lang={lesson.content.codeExample.language}
            />
          )}
        </div>
        <motion.button
          onClick={onComplete}
          className="btn btn-primary"
          whileHover={{ scale: 1.02, opacity: 0.95 }}
          whileTap={{ scale: 0.97 }}
          style={{ width: "100%", padding: "16px", fontSize: 15 }}
        >
          Verstanden — weiter (+{lesson.xpReward} XP)
        </motion.button>
      </motion.div>
    </div>
  );
}

// ─── 3D FLASHCARD LESSON ──────────────────────────────────────────────────────

function FlashcardLesson({
  lesson,
  locale,
  langLabel,
  onComplete,
}: {
  lesson: Lesson;
  locale: string | null;
  langLabel: string;
  onComplete: (reviews: { cardIndex: number; quality: number }[]) => void;
}) {
  const cards = lesson.content.cards ?? [];
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [reviews, setReviews] = useState<{ cardIndex: number; quality: number }[]>([]);
  const [direction, setDirection] = useState<1 | -1>(1);
  const progress = cards.length > 0 ? (index / cards.length) * 100 : 0;
  const card = cards[index];

  // Karte immer auf Vorderseite bei Kartenwechsel
  useEffect(() => {
    setFlipped(false);
  }, [index]);

  // Auto-play Zielsprache wenn Karte aufgedeckt wird
  useEffect(() => {
    if (flipped && card?.front) {
      const timer = setTimeout(() => speak(card.front, locale), 150);
      return () => clearTimeout(timer);
    }
  }, [flipped, card?.front, locale]);

  function rate(quality: number) {
    const newReviews = [...reviews, { cardIndex: index, quality }];
    setReviews(newReviews);
    if (index === cards.length - 1) {
      onComplete(newReviews);
    } else {
      setDirection(1);
      setFlipped(false);
      // kleine Verzögerung damit die Karte sich zurückdreht bevor sie wechselt
      setTimeout(() => setIndex(i => i + 1), 150);
    }
  }

  const ratingButtons = [
    { q: 0 as const, label: QUALITY_LABELS[0].label, emoji: QUALITY_LABELS[0].emoji, color: "var(--danger)", border: "rgba(239,68,68,0.35)" },
    { q: 2 as const, label: QUALITY_LABELS[2].label, emoji: QUALITY_LABELS[2].emoji, color: "#fbbf24",        border: "rgba(251,191,36,0.35)" },
    { q: 5 as const, label: QUALITY_LABELS[5].label, emoji: QUALITY_LABELS[5].emoji, color: "var(--success)", border: "rgba(16,185,129,0.35)" },
  ];

  // Fallback wenn keine Karten vorhanden
  if (cards.length === 0 || !card) {
    return (
      <div style={{ minHeight: "100vh", background: "var(--bg)" }}>
        <LessonHeader type={lesson.type} title={lesson.title} />
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "60vh", gap: 16 }}>
          <p style={{ fontSize: 14, color: "var(--text-3)" }}>Keine Karteikarten in dieser Lektion.</p>
          <button className="btn btn-primary" onClick={() => onComplete([])}>Weiter</button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)" }}>
      <LessonHeader type={lesson.type} title={lesson.title} progress={progress} />

      <div style={{ maxWidth: 480, margin: "0 auto", padding: "40px 24px 80px" }}>
        <p style={{ fontSize: 13, color: "var(--text-3)", textAlign: "center", marginBottom: 24 }}>
          {index + 1} / {cards.length}
        </p>

        {/* 3D Card Container */}
        <AnimatePresence mode="wait">
          <motion.div
            key={index}
            initial={{ opacity: 0, x: direction * 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: direction * -40 }}
            transition={{ duration: 0.28, ease }}
            style={{ perspective: 1200, marginBottom: 20 }}
          >
            <motion.div
              onClick={() => setFlipped(!flipped)}
              animate={{ rotateY: flipped ? 180 : 0 }}
              transition={{ duration: 0.55, ease: [0.4, 0, 0.2, 1] }}
              style={{
                position: "relative",
                transformStyle: "preserve-3d",
                cursor: "pointer",
                minHeight: 220,
              }}
            >
              {/* Front */}
              <div style={{
                position: "absolute", inset: 0,
                backfaceVisibility: "hidden",
                WebkitBackfaceVisibility: "hidden",
                background: "var(--surface)",
                border: "1px solid var(--border-2)",
                borderRadius: "var(--radius-xl)",
                boxShadow: "0 4px 24px rgba(0,0,0,0.08), 0 1px 4px rgba(0,0,0,0.06)",
                display: "flex", flexDirection: "column",
                alignItems: "center", justifyContent: "center",
                padding: "40px 32px",
                textAlign: "center",
              }}>
                <p style={{ fontSize: 11, color: "var(--text-3)", letterSpacing: "0.07em", textTransform: "uppercase", marginBottom: 14 }}>
                  tippen zum aufdecken
                </p>
                <p style={{
                  fontFamily: "var(--font-geist), sans-serif",
                  fontSize: 30, fontWeight: 800, color: "var(--text)", letterSpacing: "-0.025em",
                  marginBottom: 12,
                }}>{card.back}</p>
              </div>

              {/* Back */}
              <div style={{
                position: "absolute", inset: 0,
                backfaceVisibility: "hidden",
                WebkitBackfaceVisibility: "hidden",
                transform: "rotateY(180deg)",
                background: "var(--surface-2)",
                border: "1px solid var(--border-2)",
                borderRadius: "var(--radius-xl)",
                boxShadow: "0 4px 24px rgba(0,0,0,0.08), 0 1px 4px rgba(0,0,0,0.06)",
                display: "flex", flexDirection: "column",
                alignItems: "center", justifyContent: "center",
                padding: "40px 32px",
                textAlign: "center",
              }}>
                <p style={{ fontSize: 11, color: "var(--text-3)", letterSpacing: "0.07em", textTransform: "uppercase", marginBottom: 14 }}>
                  {langLabel}
                </p>
                <p style={{
                  fontFamily: "var(--font-geist), sans-serif",
                  fontSize: 30, fontWeight: 800, color: "var(--accent)", letterSpacing: "-0.025em",
                  marginBottom: 12,
                }}>{card.front}</p>
                <SpeakButton text={card.front} locale={locale} style={{ padding: "6px 10px", borderRadius: 8, background: "var(--surface-3)" }} />
              </div>
            </motion.div>
          </motion.div>
        </AnimatePresence>

        {/* Rating Buttons */}
        <AnimatePresence>
          {flipped && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.22, ease }}
              style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}
            >
              {ratingButtons.map(({ q, label, emoji, color, border }) => (
                <motion.button
                  key={q}
                  onClick={() => rate(q)}
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.95 }}
                  style={{
                    padding: "14px 8px",
                    borderRadius: "var(--radius-lg)",
                    fontSize: 13, fontWeight: 600,
                    background: "var(--surface-2)",
                    border: `1px solid ${border}`,
                    color, cursor: "pointer",
                  }}
                >
                  <span style={{ display: "block", fontSize: 18, marginBottom: 4 }}>{emoji}</span>
                  {label}
                </motion.button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

// ─── QUIZ LESSON ──────────────────────────────────────────────────────────────

function QuizLesson({
  lesson,
  onComplete,
}: {
  lesson: Lesson;
  onComplete: (correct: number, total: number) => void;
}) {
  const [selected, setSelected] = useState<number | null>(null);
  const [answered, setAnswered] = useState(false);
  const [scope, animate] = useAnimate();
  const options = lesson.content.options ?? [];
  const correctIndex = options.findIndex(o => o.correct);

  async function handleAnswer(i: number) {
    if (answered) return;
    setSelected(i);
    setAnswered(true);

    const isCorrect = i === correctIndex;

    if (!isCorrect) {
      // Shake animation
      await animate(`#option-${i}`, {
        x: [0, -10, 10, -8, 8, -4, 4, 0],
      }, { duration: 0.5, ease: "easeInOut" });
    }

    setTimeout(() => onComplete(isCorrect ? 1 : 0, 1), 1200);
  }

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)" }}>
      <LessonHeader type={lesson.type} title={lesson.title} />

      <motion.div
        ref={scope}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.4, ease }}
        style={{ maxWidth: 560, margin: "0 auto", padding: "40px 24px" }}
      >
        {/* Question */}
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.05, duration: 0.35, ease }}
          style={{
            background: "var(--surface)", border: "1px solid var(--border)",
            borderRadius: "var(--radius-lg)", padding: "28px 32px", marginBottom: 20,
          }}
        >
          <p style={{ fontSize: 11, color: "var(--text-3)", letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: 10 }}>Frage</p>
          <p style={{
            fontFamily: "var(--font-geist), sans-serif",
            fontSize: 20, fontWeight: 700, color: "var(--text)",
            lineHeight: 1.4, letterSpacing: "-0.02em",
          }}>{lesson.content.question}</p>
        </motion.div>

        {/* Options */}
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {options.map((opt, i) => {
            const isSelected = selected === i;
            const isCorrect = i === correctIndex;
            const showResult = answered;

            let bg = "var(--surface)";
            let borderColor = "var(--border)";
            let textColor = "var(--text)";
            let checkmark = null;

            if (showResult && isCorrect) {
              bg = "rgba(16,185,129,0.08)";
              borderColor = "rgba(16,185,129,0.45)";
              textColor = "var(--success)";
              checkmark = "✓";
            } else if (showResult && isSelected && !isCorrect) {
              bg = "rgba(239,68,68,0.08)";
              borderColor = "rgba(239,68,68,0.45)";
              textColor = "var(--danger)";
              checkmark = "✗";
            }

            return (
              <motion.button
                id={`option-${i}`}
                key={i}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.06, duration: 0.3, ease }}
                whileHover={!answered ? { x: 4, borderColor: "var(--border-2)" } : {}}
                whileTap={!answered ? { scale: 0.99 } : {}}
                onClick={() => handleAnswer(i)}
                style={{
                  width: "100%", textAlign: "left",
                  padding: "16px 20px",
                  borderRadius: "var(--radius-lg)",
                  background: bg, border: `1px solid ${borderColor}`,
                  color: textColor, fontSize: 14, fontWeight: 500,
                  cursor: answered ? "default" : "pointer",
                  transition: "background 0.2s, border-color 0.2s, color 0.2s",
                  display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12,
                }}
              >
                <span>{opt.text}</span>
                {checkmark && (
                  <motion.span
                    initial={{ scale: 0, rotate: -20 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: "spring", stiffness: 300, damping: 15 }}
                    style={{ fontSize: 18, fontWeight: 700 }}
                  >
                    {checkmark}
                  </motion.span>
                )}
              </motion.button>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
}

// ─── CODING LESSON ───────────────────────────────────────────────────────────

function CodingLesson({ lesson, onComplete }: { lesson: Lesson; onComplete: (score: number) => void }) {
  const [code, setCode] = useState(lesson.content.starterCode ?? "");
  const [phase, setPhase] = useState<"task" | "solution">("task");
  const [showHint, setShowHint] = useState(false);
  const [hintIndex, setHintIndex] = useState(0);
  const [running, setRunning] = useState(false);
  const [output, setOutput] = useState<RunResult | null>(null);
  const [runStatus, setRunStatus] = useState<"idle" | "loading-pyodide" | "running">("idle");
  const hints = lesson.content.hints ?? [];
  const lang = lesson.content.language ?? "python";

  function nextHint() {
    if (hintIndex < hints.length - 1) setHintIndex(i => i + 1);
    setShowHint(true);
  }

  async function run() {
    const source = phase === "solution" ? (lesson.content.solution ?? "") : code;
    setRunning(true);
    setOutput(null);
    const isPython = lang === "python" || lang === "py";
    if (isPython && !pyodideInstance) setRunStatus("loading-pyodide");
    else setRunStatus("running");
    try {
      const result = await runCode(lang, source);
      setOutput(result);
    } catch {
      setOutput({ stdout: "", stderr: "Verbindungsfehler", code: 1 });
    } finally {
      setRunning(false);
      setRunStatus("idle");
    }
  }

  const runLabel = runStatus === "loading-pyodide"
    ? "Python lädt…"
    : runStatus === "running"
    ? "Läuft…"
    : "▶ Ausführen";

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)" }}>
      <LessonHeader type={lesson.type} title={lesson.title} />

      <div style={{ maxWidth: 720, margin: "0 auto", padding: "36px 24px 80px" }}>

        {/* Task description */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease }}
          style={{
            background: "var(--surface)", border: "1px solid var(--border)",
            borderRadius: "var(--radius-lg)", padding: "24px 28px", marginBottom: 20,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
            <span style={{
              fontSize: 11, fontWeight: 800, letterSpacing: "0.08em",
              color: "#818cf8", background: "rgba(99,102,241,0.12)",
              border: "1px solid rgba(99,102,241,0.25)",
              borderRadius: 99, padding: "3px 10px",
            }}>AUFGABE</span>
          </div>
          <p style={{ fontSize: 14, color: "var(--text)", lineHeight: 1.75, whiteSpace: "pre-wrap" }}>
            {lesson.content.description ?? "Keine Aufgabenbeschreibung"}
          </p>
        </motion.div>

        {/* Code editor */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.35, ease }}
          style={{
            background: "#0d1117",
            border: "1px solid rgba(255,255,255,0.08)",
            borderRadius: "var(--radius-lg)",
            overflow: "hidden", marginBottom: 16,
          }}
        >
          <div style={{
            display: "flex", alignItems: "center", justifyContent: "space-between",
            padding: "8px 14px",
            borderBottom: "1px solid rgba(255,255,255,0.06)",
            background: "rgba(255,255,255,0.03)",
          }}>
            <span style={{ fontSize: 11, color: "rgba(255,255,255,0.35)", fontFamily: "monospace" }}>
              {lang} · {phase === "solution" ? "Musterlösung" : "Deine Lösung"}
            </span>
            <button onClick={run} disabled={running} style={{
              background: running ? "rgba(127,176,105,0.1)" : "rgba(127,176,105,0.18)",
              border: "1px solid rgba(127,176,105,0.3)",
              borderRadius: 6, padding: "3px 12px",
              fontSize: 11, fontWeight: 600,
              color: running ? "rgba(127,176,105,0.5)" : "#7fb069",
              cursor: running ? "not-allowed" : "pointer",
              transition: "all 0.15s",
              display: "flex", alignItems: "center", gap: 5,
            }}>
              {running
                ? <><span style={{ animation: "spin 0.8s linear infinite", display: "inline-block" }}>⟳</span> {runLabel}</>
                : runLabel}
            </button>
          </div>
          <textarea
            value={phase === "solution" ? (lesson.content.solution ?? "") : code}
            onChange={e => { if (phase === "task") setCode(e.target.value); }}
            readOnly={phase === "solution"}
            spellCheck={false}
            style={{
              display: "block", width: "100%", minHeight: 220,
              background: "transparent",
              color: phase === "solution" ? "#a8ff78" : "#e6edf3",
              fontFamily: "ui-monospace, 'Cascadia Code', monospace",
              fontSize: 13, lineHeight: 1.7,
              padding: "16px 18px",
              border: "none", outline: "none", resize: "vertical",
              boxSizing: "border-box",
            }}
          />
          {/* Output panel */}
          {output && (
            <div style={{ borderTop: "1px solid rgba(255,255,255,0.06)", background: "#0a0e14", padding: "12px 18px" }}>
              <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.1em", color: "rgba(255,255,255,0.25)", marginBottom: 6 }}>
                AUSGABE {output.code !== null && output.code !== 0 && <span style={{ color: "#e07350" }}>· Exit {output.code}</span>}
              </div>
              {output.stdout && (
                <pre style={{ margin: 0, fontSize: 13, lineHeight: 1.6, color: "#a8ff78", fontFamily: "ui-monospace, monospace", whiteSpace: "pre-wrap" }}>
                  {output.stdout}
                </pre>
              )}
              {output.stderr && (
                <pre style={{ margin: 0, fontSize: 12, lineHeight: 1.6, color: "#e07350", fontFamily: "ui-monospace, monospace", whiteSpace: "pre-wrap" }}>
                  {output.stderr}
                </pre>
              )}
              {!output.stdout && !output.stderr && (
                <span style={{ fontSize: 12, color: "rgba(255,255,255,0.3)" }}>(keine Ausgabe)</span>
              )}
            </div>
          )}
        </motion.div>

        {/* Hints */}
        {hints.length > 0 && phase === "task" && (
          <div style={{ marginBottom: 16 }}>
            <AnimatePresence>
              {showHint && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  style={{
                    background: "rgba(251,191,36,0.08)", border: "1px solid rgba(251,191,36,0.2)",
                    borderRadius: "var(--radius)", padding: "10px 16px",
                    fontSize: 13, color: "#fbbf24", marginBottom: 8,
                  }}
                >
                  💡 {hints[hintIndex]}
                </motion.div>
              )}
            </AnimatePresence>
            <button
              onClick={nextHint}
              disabled={showHint && hintIndex >= hints.length - 1}
              style={{
                background: "none", border: "1px solid var(--border-2)",
                borderRadius: "var(--radius)", padding: "7px 14px",
                fontSize: 12, color: "var(--text-3)", cursor: "pointer",
                opacity: showHint && hintIndex >= hints.length - 1 ? 0.4 : 1,
              }}
            >
              {!showHint ? "💡 Tipp anzeigen" : hintIndex < hints.length - 1 ? "Nächster Tipp" : "Kein weiterer Tipp"}
            </button>
          </div>
        )}

        {/* Actions */}
        {phase === "task" ? (
          <motion.button
            onClick={() => setPhase("solution")}
            className="btn btn-primary"
            whileHover={{ scale: 1.02, opacity: 0.95 }}
            whileTap={{ scale: 0.97 }}
            style={{ width: "100%", padding: "15px", fontSize: 15, marginBottom: 12 }}
          >
            Musterlösung anzeigen
          </motion.button>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
            {[
              { label: "Hatte ich ✓", score: 100, color: "var(--success)", border: "rgba(16,185,129,0.35)" },
              { label: "Fast 〜", score: 60, color: "#fbbf24", border: "rgba(251,191,36,0.35)" },
              { label: "Noch nicht ✗", score: 20, color: "var(--danger)", border: "rgba(239,68,68,0.35)" },
            ].map(({ label, score, color, border }) => (
              <motion.button
                key={label}
                onClick={() => onComplete(score)}
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.95 }}
                style={{
                  padding: "14px 8px", borderRadius: "var(--radius-lg)",
                  fontSize: 13, fontWeight: 600,
                  background: "var(--surface-2)", border: `1px solid ${border}`,
                  color, cursor: "pointer",
                }}
              >
                {label}
              </motion.button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── RESULT SCREEN ────────────────────────────────────────────────────────────

function ResultScreen({
  result,
  nextLessonId,
  courseSlug,
  onContinue,
}: {
  result: { xpEarned: number; levelUp: boolean; newStreak: number };
  nextLessonId: string | null;
  courseSlug: string | null;
  onContinue: () => void;
}) {
  const fired = useRef(false);

  useEffect(() => {
    if (fired.current) return;
    fired.current = true;

    // Konfetti!
    const count = result.levelUp ? 200 : 80;
    const colors = result.levelUp
      ? ["#f59e0b", "#fbbf24", "#ffffff", "#f59e0b"]
      : ["#10b981", "#34d399", "#ffffff"];

    confetti({
      particleCount: count,
      spread: 70,
      origin: { y: 0.6 },
      colors,
      startVelocity: result.levelUp ? 45 : 30,
      gravity: 0.8,
    });

    if (result.levelUp) {
      setTimeout(() => confetti({
        particleCount: 60,
        angle: 60,
        spread: 55,
        origin: { x: 0, y: 0.7 },
        colors,
      }), 200);
      setTimeout(() => confetti({
        particleCount: 60,
        angle: 120,
        spread: 55,
        origin: { x: 1, y: 0.7 },
        colors,
      }), 350);
    }
  }, [result.levelUp]);

  return (
    <div style={{
      minHeight: "100vh", display: "flex", alignItems: "center",
      justifyContent: "center", padding: 24, background: "var(--bg)",
    }}>
      <motion.div
        initial={{ opacity: 0, scale: 0.88 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, ease: [0.34, 1.56, 0.64, 1] }}
        style={{ textAlign: "center", maxWidth: 360 }}
      >
        {/* Icon */}
        <motion.div
          initial={{ scale: 0, rotate: -15 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ delay: 0.1, type: "spring", stiffness: 240, damping: 14 }}
          style={{
            width: 80, height: 80,
            background: result.levelUp ? "var(--accent)" : "rgba(16,185,129,0.15)",
            borderRadius: 22,
            display: "flex", alignItems: "center", justifyContent: "center",
            margin: "0 auto 24px",
            fontSize: 38,
            border: result.levelUp ? "none" : "1px solid rgba(16,185,129,0.3)",
          }}
        >
          {result.levelUp ? "🏆" : "✓"}
        </motion.div>

        <motion.h2
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.4 }}
          style={{
            fontFamily: "var(--font-geist), sans-serif",
            fontSize: 28, fontWeight: 800, color: "var(--text)",
            letterSpacing: "-0.035em", marginBottom: 8,
          }}
        >
          {result.levelUp ? "Level Up!" : "Abgeschlossen!"}
        </motion.h2>

        <motion.p
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3, type: "spring", stiffness: 200, damping: 12 }}
          style={{
            fontFamily: "var(--font-geist), sans-serif",
            fontSize: 44, fontWeight: 800, color: "var(--accent)",
            letterSpacing: "-0.04em", marginBottom: 6,
          }}
        >
          +{result.xpEarned} XP
        </motion.p>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5, duration: 0.3 }}
          style={{ fontSize: 14, color: "var(--text-3)", marginBottom: 36 }}
        >
          🔥 {result.newStreak} Tage Streak
        </motion.p>

        <motion.button
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.3 }}
          onClick={onContinue}
          className="btn btn-primary"
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          style={{ padding: "14px 48px", fontSize: 15 }}
        >
          {nextLessonId ? "Nächste Lektion →" : "Zum Kurs →"}
        </motion.button>
      </motion.div>
    </div>
  );
}
