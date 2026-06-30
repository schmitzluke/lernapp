"use client";

import { useState, useRef, useEffect, FormEvent, KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";

type Role = "user" | "assistant";
interface Message { role: Role; content: string }

type Phase =
  | "idle"         // waiting for input
  | "structuring"  // planning course outline
  | "building"     // generating each lesson
  | "saving"       // saving to DB
  | "done"
  | "error";

interface LessonStub { title: string; type: string; brief: string }
interface CourseStructure {
  title: string;
  slug: string;
  description: string;
  coverEmoji?: string;
  coverColor?: string;
  category?: string;
  language?: string;
  difficulty?: number;
  lessons: LessonStub[];
}

const ease = [0.16, 1, 0.3, 1] as const;

function Spinner() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none"
      style={{ animation: "spin 0.8s linear infinite", flexShrink: 0 }}>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      <circle cx="8" cy="8" r="6" stroke="var(--accent)" strokeOpacity="0.25" strokeWidth="2"/>
      <path d="M8 2a6 6 0 016 6" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  );
}

function AiIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <rect width="20" height="20" rx="6" fill="var(--accent)" opacity="0.15"/>
      <path d="M6 7h8M6 10h5M6 13h7" stroke="var(--accent)" strokeWidth="1.4" strokeLinecap="round"/>
      <circle cx="14" cy="13" r="2" fill="var(--accent)" opacity="0.6"/>
    </svg>
  );
}

const TYPE_ICON: Record<string, string> = {
  TEXT: "📖", FLASHCARDS: "🗂", QUIZ: "🎯", CODING: "💻",
};

export default function NewCoursePage() {
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [errorMsg, setErrorMsg] = useState("");

  // Build progress
  const [structure, setStructure] = useState<CourseStructure | null>(null);
  const [buildIndex, setBuildIndex] = useState(0);
  const [builtLessons, setBuiltLessons] = useState<string[]>([]);

  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const gradientRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  // Keep gradient centered on the chat form, reposition on resize + isEmpty change
  useEffect(() => {
    function update() {
      const el = formRef.current ?? textareaRef.current;
      const g = gradientRef.current;
      if (!g) return;
      if (el) {
        const r = el.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        g.style.background = `radial-gradient(ellipse 120vw 90vh at ${cx}px ${cy}px, rgba(212,149,106,0.13) 0%, rgba(180,110,60,0.05) 40%, transparent 70%)`;
      }
    }
    update();
    window.addEventListener("resize", update);
    // Re-run when layout settles after isEmpty transition
    const id = setTimeout(update, 400);
    return () => { window.removeEventListener("resize", update); clearTimeout(id); };
  }, [messages.length]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, phase, buildIndex]);

  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = `${Math.min(ta.scrollHeight, 140)}px`;
  }, [input]);

  async function handleSubmit(e?: FormEvent) {
    e?.preventDefault();
    const msg = input.trim();
    if (!msg || phase !== "idle") return;

    setInput("");
    setErrorMsg("");
    setStructure(null);
    setBuildIndex(0);
    setBuiltLessons([]);
    setMessages(prev => [...prev, { role: "user", content: msg }]);
    setPhase("structuring");

    try {
      // ── Phase 1: Plan the course structure ──────────────────────────────
      const structRes = await fetch("/api/ai/structure", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: msg }),
      });

      if (!structRes.ok) {
        const err = await structRes.json().catch(() => ({}));
        throw new Error(err.error ?? `Strukturierung fehlgeschlagen (${structRes.status})`);
      }

      const courseStructure: CourseStructure = await structRes.json();

      if (!courseStructure.title || !Array.isArray(courseStructure.lessons) || courseStructure.lessons.length === 0) {
        throw new Error("KI hat keine gültige Kursstruktur erstellt.");
      }

      setStructure(courseStructure);
      setPhase("building");

      // ── Phase 2: Generate each lesson individually ───────────────────────
      const completedLessons: { title: string; type: string; content: Record<string, unknown> }[] = [];

      for (let i = 0; i < courseStructure.lessons.length; i++) {
        setBuildIndex(i);

        const lessonRes = await fetch("/api/ai/lesson", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: AbortSignal.timeout(120_000), // 2 min — server retries on rate limit
          body: JSON.stringify({
            course: courseStructure,
            lessonIndex: i,
            lesson: courseStructure.lessons[i],
            previousLessons: courseStructure.lessons.slice(0, i),
          }),
        });

        if (!lessonRes.ok) {
          const err = await lessonRes.json().catch(() => ({}));
          throw new Error(err.error ?? `Lektion ${i + 1} fehlgeschlagen`);
        }

        const { content } = await lessonRes.json();
        completedLessons.push({
          title: courseStructure.lessons[i].title,
          type: courseStructure.lessons[i].type,
          content,
        });

        setBuiltLessons(prev => [...prev, courseStructure.lessons[i].title]);
      }

      // ── Phase 3: Save ────────────────────────────────────────────────────
      setPhase("saving");

      const fullCourse = {
        ...courseStructure,
        lessons: completedLessons,
      };

      const saveRes = await fetch("/api/ai/save-course", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(fullCourse),
      });

      if (!saveRes.ok) {
        const err = await saveRes.json().catch(() => ({}));
        throw new Error(err.error ?? "Speicherfehler");
      }

      const { slug } = await saveRes.json();

      setMessages(prev => [...prev, {
        role: "assistant",
        content: `"${courseStructure.title}" wurde erstellt — ${courseStructure.lessons.length} Lektionen, aufgebaut von Lektion zu Lektion aufeinander aufbauend.`,
      }]);

      setPhase("done");
      setTimeout(() => router.push(`/courses/${slug}`), 1000);

    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Unbekannter Fehler";
      setPhase("error");
      setErrorMsg(message);
    }
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSubmit(); }
  }

  const isBusy = phase !== "idle" && phase !== "error";
  const isEmpty = messages.length === 0;
  const totalLessons = structure?.lessons.length ?? 0;

  return (
    <div style={{
      display: "flex", flexDirection: "column", height: "100vh",
      background: "var(--bg)",
      position: "relative",
      overflow: "hidden",
    }}>
      {/* Chat-bar gradient — giant soft glow always centered on the input */}
      <div ref={gradientRef} style={{
        position: "fixed", inset: 0, pointerEvents: "none", zIndex: 0,
        transition: "background 0.6s ease",
      }} />

      {/* Top bar */}
      <div style={{
        position: "relative", zIndex: 1,
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "16px 28px",
        borderBottom: "1px solid var(--border)",
        flexShrink: 0,
      }}>
        <Link href="/courses" className="link-back">← Kurse</Link>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <AiIcon size={18} />
          <span style={{ fontSize: 14, fontWeight: 600, color: "var(--text)", letterSpacing: "-0.02em" }}>
            KI-Kurs-Generator
          </span>
        </div>
        <div style={{ width: 80 }} />
      </div>

      {/* ── EMPTY STATE: fully centered ── */}
      <AnimatePresence>
        {isEmpty && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.35, ease }}
            style={{
              position: "absolute", inset: 0, zIndex: 2,
              display: "flex", flexDirection: "column",
              alignItems: "center", justifyContent: "center",
              padding: "80px 16px 24px", // 80px top = below top bar
              pointerEvents: "none",
            }}
          >
            {/* Icon */}
            <div style={{
              width: 64, height: 64, borderRadius: 18, marginBottom: 20,
              background: "var(--accent-dim)", border: "1px solid rgba(212,149,106,0.25)",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
                <path d="M6 12C6 12 9 10 16 10C23 10 26 12 26 12V24C24 24 21 23 16 23C9 23 6 24 6 24V12Z"
                  fill="none" stroke="var(--accent)" strokeWidth="1.5" strokeLinejoin="round"/>
                <line x1="16" y1="10" x2="16" y2="23" stroke="var(--accent)" strokeWidth="1.5"/>
                <path d="M9 15C11 14.5 13.5 14.3 15 14.5" stroke="var(--accent)" strokeWidth="1.2" strokeLinecap="round" opacity="0.5"/>
                <path d="M17 14.5C18.5 14.3 21 14.5 23 15" stroke="var(--accent)" strokeWidth="1.2" strokeLinecap="round" opacity="0.5"/>
                <path d="M24 6l1 2 2 1-2 1-1 2-1-2-2-1 2-1z" fill="var(--accent)" opacity="0.7"/>
              </svg>
            </div>
            <h1 style={{ fontSize: 22, fontWeight: 700, color: "var(--text)", letterSpacing: "-0.03em", marginBottom: 8, textAlign: "center" }}>
              Erstelle deinen Kurs mit KI
            </h1>
            <p style={{ fontSize: 14, color: "var(--text-2)", lineHeight: 1.6, maxWidth: 400, textAlign: "center", marginBottom: 20 }}>
              Beschreibe was du lernen möchtest. Die KI plant Struktur und baut jede Lektion einzeln auf.
            </p>
            {/* Example chips — pointer-events re-enabled */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center", pointerEvents: "auto", marginBottom: 24 }}>
              {["Python Grundlagen für Anfänger", "Türkisch Grundlagen für Anfänger", "JavaScript: Funktionen & Arrays"].map(p => (
                <button key={p} onClick={() => { setInput(p); textareaRef.current?.focus(); }}
                  style={{
                    background: "var(--surface)", border: "1px solid var(--border-2)",
                    borderRadius: "var(--radius)", padding: "7px 14px",
                    fontSize: 13, color: "var(--text-2)", cursor: "pointer", transition: "border-color 0.15s, color 0.15s",
                  }}
                  onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = "var(--accent)"; (e.currentTarget as HTMLButtonElement).style.color = "var(--text)"; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = "var(--border-2)"; (e.currentTarget as HTMLButtonElement).style.color = "var(--text-2)"; }}
                >{p}</button>
              ))}
            </div>
            {/* Input form — centered in empty state */}
            <div style={{ width: "100%", maxWidth: 680, pointerEvents: "auto" }}>
              <form ref={formRef} onSubmit={handleSubmit} style={{ display: "flex", gap: 10, alignItems: "flex-end" }}>
                <div style={{
                  flex: 1, background: "var(--surface)", border: "1px solid var(--border-2)",
                  borderRadius: "var(--radius-lg)", padding: "11px 14px",
                  display: "flex", alignItems: "flex-end", gap: 8,
                }}>
                  <textarea
                    ref={textareaRef}
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    disabled={isBusy}
                    placeholder='z.B. „Python Grundlagen für Anfänger" oder „Türkisch: Begrüßungen"'
                    rows={1}
                    style={{
                      flex: 1, background: "transparent", border: "none", outline: "none",
                      resize: "none", color: "var(--text)",
                      fontFamily: "var(--font-geist), sans-serif",
                      fontSize: 14, lineHeight: 1.6, caretColor: "var(--accent)",
                      maxHeight: 140, overflowY: "auto",
                    }}
                  />
                </div>
                <button type="submit" disabled={isBusy || !input.trim()}
                  style={{
                    width: 42, height: 42, borderRadius: "var(--radius)",
                    background: isBusy || !input.trim() ? "var(--surface-2)" : "var(--accent)",
                    border: "none", cursor: isBusy || !input.trim() ? "not-allowed" : "pointer",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    flexShrink: 0, transition: "background 0.15s",
                    opacity: isBusy || !input.trim() ? 0.4 : 1,
                  }}
                >
                  {isBusy ? <Spinner /> : (
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <path d="M3 8L13 8M9 4l4 4-4 4" stroke="#1a0f06" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  )}
                </button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── CHAT MESSAGES ── */}
      <div style={{ position: "relative", zIndex: 1, flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", alignItems: "center", padding: "0 16px" }}>
        <div style={{ width: "100%", maxWidth: 680 }}>

          {/* Messages */}
          <div style={{ paddingTop: isEmpty ? 0 : 32, paddingBottom: 24 }}>
            {messages.map((msg, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, ease }}
                style={{ marginBottom: 24, display: "flex", flexDirection: "column", alignItems: msg.role === "user" ? "flex-end" : "flex-start" }}
              >
                {msg.role === "user" ? (
                  <div style={{
                    background: "var(--surface-2)", border: "1px solid var(--border-2)",
                    borderRadius: "var(--radius-lg)", borderBottomRightRadius: 4,
                    padding: "12px 16px", maxWidth: "85%", fontSize: 14, color: "var(--text)", lineHeight: 1.6,
                  }}>{msg.content}</div>
                ) : (
                  <div style={{ display: "flex", gap: 12, alignItems: "flex-start", maxWidth: "100%" }}>
                    <div style={{
                      width: 28, height: 28, borderRadius: 8, background: "var(--accent-dim)",
                      border: "1px solid rgba(212,149,106,0.2)", display: "flex", alignItems: "center",
                      justifyContent: "center", flexShrink: 0, marginTop: 2,
                    }}><AiIcon size={16} /></div>
                    <div style={{ fontSize: 14, color: "var(--text)", lineHeight: 1.7, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
                      {msg.content}
                    </div>
                  </div>
                )}
              </motion.div>
            ))}

            {/* Live status panel */}
            <AnimatePresence>
              {(phase === "structuring" || phase === "building" || phase === "saving") && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  style={{
                    background: "var(--surface)",
                    border: "1px solid var(--border-2)",
                    borderRadius: "var(--radius-lg)",
                    padding: "20px 22px",
                    marginBottom: 24,
                  }}
                >
                  {/* Header */}
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: structure ? 16 : 0 }}>
                    <div style={{
                      width: 28, height: 28, borderRadius: 8, background: "var(--accent-dim)",
                      border: "1px solid rgba(212,149,106,0.2)", display: "flex",
                      alignItems: "center", justifyContent: "center", flexShrink: 0,
                    }}><AiIcon size={16} /></div>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <Spinner />
                        <span style={{ fontSize: 14, fontWeight: 600, color: "var(--text-2)" }}>
                          {phase === "structuring" && "Kursstruktur wird geplant…"}
                          {phase === "building" && structure && `Lektion ${buildIndex + 1}/${totalLessons} wird aufgebaut…`}
                          {phase === "saving" && "Kurs wird gespeichert…"}
                        </span>
                      </div>
                      {phase === "structuring" && (
                        <p style={{ fontSize: 12, color: "var(--text-3)", marginTop: 3 }}>
                          KI plant Kursaufbau und Progression der Lektionen
                        </p>
                      )}
                      {phase === "building" && structure && (
                        <p style={{ fontSize: 12, color: "var(--text-3)", marginTop: 3 }}>
                          {structure.lessons[buildIndex]?.title}
                        </p>
                      )}
                    </div>
                    {phase === "building" && totalLessons > 0 && (
                      <span style={{
                        fontSize: 12, fontWeight: 700, color: "var(--accent)",
                        background: "var(--accent-dim)", padding: "3px 9px",
                        borderRadius: 99, flexShrink: 0,
                      }}>
                        {Math.round((buildIndex / totalLessons) * 100)}%
                      </span>
                    )}
                  </div>

                  {/* Progress bar */}
                  {phase === "building" && totalLessons > 0 && (
                    <div style={{ marginBottom: 14 }}>
                      <div className="progress-track">
                        <motion.div
                          className="progress-fill"
                          animate={{ width: `${(buildIndex / totalLessons) * 100}%` }}
                          transition={{ duration: 0.4, ease }}
                          style={{ height: 4 }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Lesson list */}
                  {structure && (
                    <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                      {structure.lessons.map((l, i) => {
                        const done = builtLessons.includes(l.title);
                        const active = phase === "building" && i === buildIndex;
                        return (
                          <div key={i} style={{
                            display: "flex", alignItems: "center", gap: 10,
                            padding: "7px 10px",
                            borderRadius: "var(--radius)",
                            background: active ? "var(--accent-dim)" : "transparent",
                            border: `1px solid ${active ? "rgba(212,149,106,0.2)" : "transparent"}`,
                            transition: "background 0.2s",
                          }}>
                            <span style={{ fontSize: 13, width: 18, textAlign: "center", flexShrink: 0 }}>
                              {done ? "✓" : active ? <Spinner /> : TYPE_ICON[l.type] ?? "·"}
                            </span>
                            <span style={{
                              fontSize: 13,
                              color: done ? "var(--text-3)" : active ? "var(--text)" : "var(--text-3)",
                              fontWeight: active ? 600 : 400,
                              flex: 1,
                            }}>{l.title}</span>
                            <span style={{
                              fontSize: 10, fontWeight: 700, letterSpacing: "0.06em",
                              color: active ? "var(--accent)" : done ? "var(--success)" : "var(--text-3)",
                              textTransform: "uppercase",
                            }}>{l.type}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </motion.div>
              )}

              {phase === "done" && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  style={{
                    display: "flex", alignItems: "center", gap: 10,
                    padding: "14px 18px",
                    background: "var(--success-dim)", border: "1px solid rgba(127,176,105,0.3)",
                    borderRadius: "var(--radius-lg)", marginBottom: 24,
                  }}
                >
                  <span style={{ fontSize: 18 }}>✅</span>
                  <span style={{ fontSize: 14, color: "var(--success)" }}>Kurs erstellt! Du wirst weitergeleitet…</span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Error */}
            <AnimatePresence>
              {phase === "error" && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                  style={{
                    display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12,
                    padding: "14px 18px",
                    background: "var(--danger-dim)", border: "1px solid rgba(224,115,80,0.3)",
                    borderRadius: "var(--radius-lg)", marginBottom: 24,
                  }}
                >
                  <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                    <span style={{ fontSize: 16 }}>⚠️</span>
                    <span style={{ fontSize: 13, color: "var(--danger)" }}>{errorMsg}</span>
                  </div>
                  <button onClick={() => { setPhase("idle"); setErrorMsg(""); }}
                    style={{ fontSize: 12, fontWeight: 600, color: "var(--danger)", background: "transparent", border: "none", cursor: "pointer", padding: "4px 8px", borderRadius: "var(--radius-sm)" }}>
                    ✕
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <div ref={bottomRef} />
        </div>
      </div>

      {/* Input area — only shown when chat has messages */}
      {!isEmpty && (
        <div style={{
          position: "relative", zIndex: 1,
          flexShrink: 0, borderTop: "1px solid var(--border)", background: "var(--bg)",
          padding: "16px 16px 20px", display: "flex", justifyContent: "center",
        }}>
          <form ref={formRef} onSubmit={handleSubmit} style={{ width: "100%", maxWidth: 680, display: "flex", gap: 10, alignItems: "flex-end" }}>
            <div style={{
              flex: 1, background: "var(--surface)", border: "1px solid var(--border-2)",
              borderRadius: "var(--radius-lg)", padding: "11px 14px",
              display: "flex", alignItems: "flex-end", gap: 8,
            }}>
              <textarea
                ref={textareaRef}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={isBusy}
                placeholder={isBusy ? "KI arbeitet…" : 'z.B. „Python Grundlagen für Anfänger" oder „Türkisch: Begrüßungen"'}
                rows={1}
                style={{
                  flex: 1, background: "transparent", border: "none", outline: "none",
                  resize: "none", color: "var(--text)",
                  fontFamily: "var(--font-geist), sans-serif",
                  fontSize: 14, lineHeight: 1.6, caretColor: "var(--accent)",
                  maxHeight: 140, overflowY: "auto",
                }}
              />
            </div>
            <button type="submit" disabled={isBusy || !input.trim()}
              style={{
                width: 42, height: 42, borderRadius: "var(--radius)",
                background: isBusy || !input.trim() ? "var(--surface-2)" : "var(--accent)",
                border: "none", cursor: isBusy || !input.trim() ? "not-allowed" : "pointer",
                display: "flex", alignItems: "center", justifyContent: "center",
                flexShrink: 0, transition: "background 0.15s",
                opacity: isBusy || !input.trim() ? 0.4 : 1,
              }}
            >
              {isBusy ? <Spinner /> : (
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M3 8L13 8M9 4l4 4-4 4" stroke="#1a0f06" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              )}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
