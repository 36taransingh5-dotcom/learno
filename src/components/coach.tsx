import type { ReactNode } from "react";

/** The coach shares the app's name (src/lib/brand.ts). Named after pi. */
export { COACH_NAME } from "@/lib/brand";
import { COACH_NAME } from "@/lib/brand";

/**
 * Piko, the AI maths coach: the face of the AI part of the app. Pure CSS (see .coach in globals.css).
 * The coach only ever appears next to AI work: hints and explanations in practice. It never marks
 * answers or picks questions (code does both), so the UI must never say it does.
 */
export type CoachMood = "idle" | "thinking" | "happy";

export function CoachOrb({ size = 40, mood = "idle", className = "" }: { size?: number; mood?: CoachMood; className?: string }) {
  return (
    <span aria-hidden className={`coach ${className}`} data-mood={mood} style={{ fontSize: size }}>
      <span className="coach-eye coach-eye-l" />
      <span className="coach-eye coach-eye-r" />
    </span>
  );
}

/** A speech bubble from the coach. `thinking` shows the animated thinking state instead of children. */
export function CoachSays({
  children,
  label = `${COACH_NAME} · AI coach`,
  thinking = false,
}: {
  children?: ReactNode;
  label?: string;
  thinking?: boolean;
}) {
  return (
    <div className="flex items-start gap-3">
      <CoachOrb size={40} mood={thinking ? "thinking" : "idle"} className="mt-1 shrink-0" />
      <div className="min-w-0 flex-1 rounded-[1.5rem] rounded-tl-md bg-white p-4 shadow-card ring-1 ring-indigo-100">
        <p className="mb-1 text-xs font-semibold tracking-wide text-indigo-600 uppercase">{label}</p>
        {thinking ? (
          <p className="coach-dots text-lg text-slate-600" role="status">
            {COACH_NAME} is thinking
          </p>
        ) : (
          children
        )}
      </div>
    </div>
  );
}

/** Small chip saying who did what: code marks, AI explains. */
export function TrustChip({ kind, light = false }: { kind: "code" | "ai" | "private"; light?: boolean }) {
  const text = { code: "✓ Marked by code", ai: "✦ Explained by AI", private: "🔒 No names" }[kind];
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-semibold whitespace-nowrap ${
        light ? "bg-white/20 text-white ring-1 ring-white/40 backdrop-blur-sm" : "bg-white/70 text-slate-700 ring-1 ring-slate-200"
      }`}
    >
      {text}
    </span>
  );
}
