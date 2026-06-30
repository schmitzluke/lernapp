"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";

export default function DeleteCourseButton({ slug }: { slug: string }) {
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleDelete() {
    setLoading(true);
    const res = await fetch(`/api/courses/${slug}`, { method: "DELETE" });
    if (res.ok) {
      router.push("/courses");
      router.refresh();
    } else {
      setLoading(false);
      setConfirm(false);
    }
  }

  return (
    <>
      {/* Trigger */}
      {!confirm && (
        <button
          onClick={() => setConfirm(true)}
          style={{
            background: "transparent",
            border: "1px solid var(--border-2)",
            borderRadius: "var(--radius)",
            padding: "8px 14px",
            fontSize: 13,
            color: "var(--text-3)",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 6,
            transition: "border-color 0.15s, color 0.15s",
          }}
          onMouseEnter={e => {
            (e.currentTarget as HTMLButtonElement).style.borderColor = "var(--danger)";
            (e.currentTarget as HTMLButtonElement).style.color = "var(--danger)";
          }}
          onMouseLeave={e => {
            (e.currentTarget as HTMLButtonElement).style.borderColor = "var(--border-2)";
            (e.currentTarget as HTMLButtonElement).style.color = "var(--text-3)";
          }}
        >
          <svg width="13" height="13" viewBox="0 0 16 16" fill="none"
            stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 4h12M5 4V2h6v2M6 7v5M10 7v5M3 4l1 10h8l1-10"/>
          </svg>
          Löschen
        </button>
      )}

      {/* Confirm dialog */}
      <AnimatePresence>
        {confirm && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: "var(--surface-2)",
              border: "1px solid rgba(224,115,80,0.35)",
              borderRadius: "var(--radius)",
              padding: "6px 10px",
            }}
          >
            <span style={{ fontSize: 12, color: "var(--text-2)", whiteSpace: "nowrap" }}>
              Wirklich löschen?
            </span>
            <button
              onClick={handleDelete}
              disabled={loading}
              style={{
                background: "var(--danger)",
                color: "#fff",
                border: "none",
                borderRadius: "var(--radius-sm)",
                padding: "5px 12px",
                fontSize: 12,
                fontWeight: 700,
                cursor: loading ? "not-allowed" : "pointer",
                opacity: loading ? 0.6 : 1,
              }}
            >
              {loading ? "…" : "Ja"}
            </button>
            <button
              onClick={() => setConfirm(false)}
              style={{
                background: "transparent",
                color: "var(--text-3)",
                border: "none",
                borderRadius: "var(--radius-sm)",
                padding: "5px 8px",
                fontSize: 12,
                cursor: "pointer",
              }}
            >
              Nein
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
